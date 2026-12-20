import {
  createContext,
  memo,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { AppIcon } from '../../components/assistant/AppIcon';
import { Button, cx } from '../../ds';
import { Readout, Segmented, Thinking, UserBubble } from '../production/shared';
import { CARD, DemoStage } from './parts';
import { createStore, useStore, type Store } from './store';
import { useRenderFlash } from './useRenderFlash';

type AppState = { property: string; unread: string; reply: string };
type Log = { ran: boolean; updates: number; parts: string[] };
type Via = 'context' | 'store';

const PROPERTIES = ['Caladan Lofts', 'Harbor Row'];
const REPLY =
  'Three tours are left today. Annabel is next at 9:30, then Priya at 11:00 and Tomás at 1:45.'.split(' ');
const WORD_MS = 110;
const THINK_MS = 2200;
/** Stands in for the reply until the first word arrives. */
const THINKING = '…';
const EMPTY_LOG: Log = { ran: false, updates: 0, parts: [] };

type Part = {
  label: string;
  field: keyof AppState;
  className: string;
  view: (value: string) => ReactNode;
};

const PARTS: readonly Part[] = [
  {
    label: 'Sidebar',
    field: 'unread',
    className: 'row-span-3',
    view: (unread) => (
      <span className="flex flex-col gap-2">
        <span className="flex items-center gap-1.5 rounded-field bg-app-selected px-2 py-1.5 text-xs font-medium text-app-ink">
          <AppIcon name="new-chat" className="size-3.5 shrink-0" />
          <span className="truncate">New chat</span>
        </span>
        <span className="mt-1 flex items-center justify-between gap-1 text-xs text-app-muted">
          Chats
          <span className="text-product-accent tabular-nums">{unread}</span>
        </span>
        {['Move-outs', 'Renewals', 'Follow-ups'].map((chat) => (
          <span key={chat} className="flex items-center gap-1.5 text-xs text-app-ink">
            <span aria-hidden className="size-1 shrink-0 rounded-full bg-product-accent" />
            <span className="truncate">{chat}</span>
          </span>
        ))}
      </span>
    ),
  },
  {
    label: 'Header',
    field: 'property',
    className: '',
    view: (property) => <span className="truncate text-sm font-medium text-app-ink">{property}</span>,
  },
  {
    label: 'Chat',
    field: 'reply',
    className: 'min-h-76 sm:min-h-72',
    view: (reply) => (
      <div className="flex flex-col gap-3">
        <UserBubble>What’s left today?</UserBubble>
        {reply ? (
          reply === THINKING ? (
            <Thinking />
          ) : (
            <AssistantBlocks blocks={[{ type: 'text', text: reply }]} />
          )
        ) : null}
      </div>
    ),
  },
  {
    label: 'Message box',
    field: 'property',
    className: '',
    view: (property) => <span className="truncate text-sm text-app-faint">Ask about {property}</span>,
  },
];

const AppContext = createContext<AppState | null>(null);

/** The context version: one value object, so every reader re-renders together. */
function ContextProvider({ store, children }: { store: Store<AppState>; children: ReactNode }) {
  const state = useSyncExternalStore(store.subscribe, store.get);
  return <AppContext.Provider value={state}>{children}</AppContext.Provider>;
}

/** Counts real renders. Nothing here is scripted. */
function PartCard({ part, value, log }: { part: Part; value: string; log: Store<Log> }) {
  const counter = useRenderFlash<HTMLSpanElement>(() =>
    log.set(({ updates, parts }) => ({
      updates: updates + 1,
      parts: parts.includes(part.label) ? parts : [...parts, part.label],
    })),
  );
  return (
    <div data-part className={cx(CARD, 'flex flex-col gap-2 p-2.5', part.className)}>
      <span className="flex flex-wrap items-center justify-between gap-x-2 font-mono text-xs text-muted">
        {part.label}
        <span className="text-product-accent tabular-nums">
          <span ref={counter} />
          <span className="sr-only"> updates</span>
        </span>
      </span>
      {part.view(value)}
    </div>
  );
}

const ContextPart = memo(function ContextPart({ part, log }: { part: Part; log: Store<Log> }) {
  const state = useContext(AppContext);
  return <PartCard part={part} value={state?.[part.field] ?? ''} log={log} />;
});

const StorePart = memo(function StorePart({
  part,
  store,
  log,
}: {
  part: Part;
  store: Store<AppState>;
  log: Store<Log>;
}) {
  /* Subscribes to one field. A change anywhere else in the store is
     compared, found equal, and skipped without rendering. */
  const value = useStore(store, (state) => state[part.field]);
  return <PartCard part={part} value={value} log={log} />;
});

function Summary({ log }: { log: Store<Log> }) {
  const { ran, updates, parts } = useStore(log, (state) => state);
  return (
    <p className="m-0 min-h-10 text-sm leading-relaxed text-muted">
      {ran ? (
        <>
          <span className="font-medium text-product-accent tabular-nums">
            {updates} {updates === 1 ? 'update' : 'updates'}
          </span>{' '}
          in {parts.length} of {PARTS.length} parts: {parts.join(', ')}.
        </>
      ) : (
        'Stream a reply, then try it again with “everything”.'
      )}
    </p>
  );
}

export function AppTile() {
  const [via, setVia] = useState<Via>('store');
  const [streaming, setStreaming] = useState(false);
  const [store] = useState(() =>
    createStore<AppState>({ property: PROPERTIES[0], unread: '3', reply: '' }),
  );
  const [log] = useState(() => createStore<Log>(EMPTY_LOG));
  /* Each run remounts the parts, so their counts always add up to the total. */
  const [run, setRun] = useState(0);
  const timer = useRef(0);

  const stop = () => {
    window.clearInterval(timer.current);
    setStreaming(false);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);

  const stream = () => {
    stop();
    store.set({ reply: THINKING });
    setRun((count) => count + 1);
    setStreaming(true);
    let shown = 0;
    timer.current = window.setTimeout(() => {
      log.set({ ...EMPTY_LOG, ran: true });
      timer.current = window.setInterval(() => {
        shown += 1;
        store.set({ reply: REPLY.slice(0, shown).join(' ') });
        if (shown === REPLY.length) stop();
      }, WORD_MS);
    }, THINK_MS);
  };

  const parts = (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,5fr)] grid-rows-[auto_1fr_auto] gap-2">
      {PARTS.map((part) =>
        via === 'context' ? (
          <ContextPart key={part.label} part={part} log={log} />
        ) : (
          <StorePart key={part.label} part={part} store={store} log={log} />
        ),
      )}
    </div>
  );

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Readout>when something changes, update</Readout>
        <Segmented
          label="What updates when something changes"
          options={[
            { value: 'context', label: 'everything' },
            { value: 'store', label: 'only what’s needed' },
          ]}
          value={via}
          onChange={(next) => {
            stop();
            store.set({ reply: '' });
            log.set(EMPTY_LOG);
            setVia(next);
          }}
        />
      </div>

      {/* Remounted on switch and on each run, so counts start from zero. */}
      <DemoStage key={`${via}-${run}`} class="flex-1">
        {via === 'context' ? <ContextProvider store={store}>{parts}</ContextProvider> : parts}
      </DemoStage>

      <div role="group" aria-label="Change app state" className="flex flex-wrap gap-1.5">
        <Button size="sm" tone="solid" disabled={streaming} onClick={stream}>
          {streaming ? 'streaming…' : 'stream a reply'}
        </Button>
        <Button
          size="sm"
          disabled={streaming}
          onClick={() => {
            stop();
            setRun((count) => count + 1);
            timer.current = window.setTimeout(() => {
              log.set({ ...EMPTY_LOG, ran: true });
              store.set(({ property }) => ({
                property: PROPERTIES[(PROPERTIES.indexOf(property) + 1) % PROPERTIES.length],
              }));
            }, WORD_MS);
          }}
        >
          switch property
        </Button>
      </div>

      <Summary log={log} />
    </div>
  );
}
