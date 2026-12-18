import {
  createContext,
  memo,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { Button } from '../../ds';
import { AGENT_MODES, SCOPES } from '../../components/assistant/options';
import { Readout, Segmented } from '../production/shared';
import { createStore, useStore, type Store } from './store';
import { useRenderFlash } from './useRenderFlash';

type AppState = { scope: string; mode: string; unread: number };
type Field = keyof AppState;
type RenderLog = { action: string; rendered: string[] };

const ISLANDS: readonly {
  id: string;
  label: string;
  field: Field;
  format: (state: AppState) => string;
}[] = [
  { id: 'sidebar', label: 'Sidebar badge', field: 'unread', format: (s) => `${s.unread} unread` },
  { id: 'header', label: 'Header', field: 'scope', format: (s) => s.scope },
  { id: 'thread', label: 'Thread title', field: 'scope', format: (s) => `Chat · ${s.scope}` },
  { id: 'composer', label: 'Composer', field: 'mode', format: (s) => s.mode },
];

type Island = (typeof ISLANDS)[number];

const AppContext = createContext<AppState | null>(null);

/** The context version: one value object, so every reader re-renders together. */
function ContextProvider({ store, children }: { store: Store<AppState>; children: ReactNode }) {
  const state = useSyncExternalStore(store.subscribe, store.get);
  return <AppContext.Provider value={state}>{children}</AppContext.Provider>;
}

function Card({
  island,
  value,
  counter,
}: {
  island: Island;
  value: string;
  counter: RefObject<HTMLSpanElement | null>;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-field border border-app-line bg-product-bg p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-xs text-muted">{island.label}</span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-muted">
          renders
          <span
            ref={counter}
            className="inline-block min-w-5 rounded-control px-1 text-center text-ink tabular-nums"
          />
        </span>
      </div>
      <span className="truncate text-sm tracking-product text-product">{value}</span>
      <span className="font-mono text-xs text-faint">reads {island.field}</span>
    </div>
  );
}

function useReport(log: Store<RenderLog>, label: string) {
  return useRenderFlash<HTMLSpanElement>(() =>
    log.set((current) =>
      current.rendered.includes(label)
        ? {}
        : { rendered: [...current.rendered, label] },
    ),
  );
}

const ContextIsland = memo(function ContextIsland({
  island,
  log,
}: {
  island: Island;
  log: Store<RenderLog>;
}) {
  const state = useContext(AppContext);
  const counter = useReport(log, island.label);
  return <Card island={island} value={state ? island.format(state) : ''} counter={counter} />;
});

const StoreIsland = memo(function StoreIsland({
  island,
  store,
  log,
}: {
  island: Island;
  store: Store<AppState>;
  log: Store<RenderLog>;
}) {
  /* Subscribes to one field. A change anywhere else in the store is
     compared, found equal, and skipped without rendering. */
  const value = useStore(store, (state) => state[island.field]);
  const counter = useReport(log, island.label);
  return (
    <Card
      island={island}
      value={island.format({ ...store.get(), [island.field]: value })}
      counter={counter}
    />
  );
});

function Summary({ log }: { log: Store<RenderLog> }) {
  const { action, rendered } = useStore(log, (state) => state);
  return (
    <p role="status" className="m-0 min-h-10 text-xs leading-relaxed text-muted">
      <span className="text-ink">{action}</span> re-rendered{' '}
      <span className="font-mono text-ink tabular-nums">
        {rendered.length} of {ISLANDS.length}
      </span>
      {rendered.length > 0 ? `: ${rendered.join(', ')}.` : '. Nothing that reads it changed.'}
    </p>
  );
}

const cycle = (options: { label: string }[], current: string) =>
  options[(options.findIndex((option) => option.label === current) + 1) % options.length].label;

type Via = 'context' | 'store';

export function AppTile() {
  const [via, setVia] = useState<Via>('store');
  const [store] = useState(() =>
    createStore<AppState>({ scope: SCOPES[0].label, mode: AGENT_MODES[0].label, unread: 3 }),
  );
  const [log] = useState(() => createStore<RenderLog>({ action: 'First render', rendered: [] }));

  const act = (action: string, update: (state: AppState) => Partial<AppState>) => {
    log.set({ action, rendered: [] });
    store.set(update);
  };

  const islands = (
    <div className="grid grid-cols-2 gap-2">
      {ISLANDS.map((island) =>
        via === 'context' ? (
          <ContextIsland key={island.id} island={island} log={log} />
        ) : (
          <StoreIsland key={island.id} island={island} store={store} log={log} />
        ),
      )}
    </div>
  );

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Readout>delivered by</Readout>
        <Segmented
          label="How the state reaches components"
          options={[
            { value: 'context', label: 'One context' },
            { value: 'store', label: 'Store + selectors' },
          ]}
          value={via}
          onChange={(next) => {
            log.set({ action: 'Switching', rendered: [] });
            setVia(next);
          }}
        />
      </div>

      {/* Remounted on switch so both modes start from a zero count. */}
      <div key={via}>
        {via === 'context' ? (
          <ContextProvider store={store}>{islands}</ContextProvider>
        ) : (
          islands
        )}
      </div>

      <div role="group" aria-label="Change app state" className="flex flex-wrap gap-1.5">
        <Button size="sm" onClick={() => act('Changing scope', (s) => ({ scope: cycle(SCOPES, s.scope) }))}>
          change scope
        </Button>
        <Button size="sm" onClick={() => act('A new message', (s) => ({ unread: s.unread + 1 }))}>
          new message
        </Button>
        <Button size="sm" onClick={() => act('Changing mode', (s) => ({ mode: cycle(AGENT_MODES, s.mode) }))}>
          change mode
        </Button>
        <Button size="sm" onClick={() => act('Setting the same scope again', (s) => ({ scope: s.scope }))}>
          no-op update
        </Button>
      </div>

      <Summary log={log} />
    </div>
  );
}
