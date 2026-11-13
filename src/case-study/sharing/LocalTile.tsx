import { useEffect, useReducer, useRef, useState } from 'react';
import { Button, cx } from '../../ds';
import { sleep } from '../production/api';
import { Readout } from '../production/shared';

const MAX_CHARS = 280;
const FILES = ['lease.pdf', 'tour-notes.csv', 'floorplan.png'];

type Draft = {
  text: string;
  attachments: string[];
  status: 'editing' | 'sending' | 'failed';
  error: string | null;
};

type DraftEvent =
  | { type: 'edited'; text: string }
  | { type: 'attached'; name: string }
  | { type: 'detached'; name: string }
  | { type: 'submitted' }
  | { type: 'sent' }
  | { type: 'failed'; error: string };

const INITIAL: Draft = {
  text: 'Who toured Caladan Lofts this week?',
  attachments: [],
  status: 'editing',
  error: null,
};

/**
 * Every transition in one place. Returning the same state object means "this
 * event is not allowed now", which is how editing mid-send becomes impossible
 * rather than merely unlikely.
 */
function reducer(state: Draft, event: DraftEvent): Draft {
  switch (event.type) {
    case 'edited':
      if (state.status === 'sending') return state;
      return { ...state, text: event.text, status: 'editing', error: null };
    case 'attached':
      if (state.status === 'sending' || state.attachments.includes(event.name)) {
        return state;
      }
      return { ...state, attachments: [...state.attachments, event.name] };
    case 'detached':
      if (state.status === 'sending') return state;
      return {
        ...state,
        attachments: state.attachments.filter((name) => name !== event.name),
      };
    case 'submitted':
      if (state.status === 'sending') return state;
      return { ...state, status: 'sending', error: null };
    case 'sent':
      return { ...INITIAL, text: '' };
    case 'failed':
      return { ...state, status: 'failed', error: event.error };
  }
}

type LogEntry = { id: number; label: string; ignored: boolean };

const describe = (event: DraftEvent) => {
  if (event.type === 'edited') return `edited “${event.text.slice(-12)}”`;
  if (event.type === 'attached' || event.type === 'detached') {
    return `${event.type} ${event.name}`;
  }
  if (event.type === 'failed') return 'failed';
  return event.type;
};

export function LocalTile() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [failNext, setFailNext] = useState(false);
  const latest = useRef(state);
  const logId = useRef(0);

  useEffect(() => {
    latest.current = state;
  });

  /* Logs each event and whether the reducer accepted it, then dispatches. */
  const send = (event: DraftEvent) => {
    const ignored = reducer(latest.current, event) === latest.current;
    logId.current += 1;
    setLog((entries) =>
      [{ id: logId.current, label: describe(event), ignored }, ...entries].slice(0, 5),
    );
    latest.current = reducer(latest.current, event);
    dispatch(event);
  };

  /* Derived during render. Storing any of these would be a second source of
     truth that has to be kept in step with the first. */
  const chars = state.text.length;
  const tooLong = chars > MAX_CHARS;
  const canSend =
    state.status !== 'sending' && state.text.trim().length > 0 && !tooLong;
  const nextFile = FILES.find((name) => !state.attachments.includes(name));

  const submit = async () => {
    if (!canSend) return;
    const fail = failNext;
    setFailNext(false);
    send({ type: 'submitted' });
    await sleep(1400);
    send(fail ? { type: 'failed', error: 'HTTP 500' } : { type: 'sent' });
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-field border border-app-line bg-product-bg p-3">
        <label className="sr-only" htmlFor="local-draft">
          Draft
        </label>
        <textarea
          id="local-draft"
          rows={2}
          value={state.text}
          onChange={(event) => send({ type: 'edited', text: event.target.value })}
          className="w-full resize-none bg-transparent text-sm leading-product tracking-product wrap-anywhere text-product placeholder:text-product-muted focus:outline-none"
          placeholder="Type while it’s sending to see the event refused"
        />
        {state.attachments.length > 0 ? (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {state.attachments.map((name) => (
              <li key={name}>
                <Button size="sm" onClick={() => send({ type: 'detached', name })}>
                  {name} ×
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            disabled={!nextFile}
            onClick={() => nextFile && send({ type: 'attached', name: nextFile })}
          >
            attach
          </Button>
          <Button
            size="sm"
            tone={failNext ? 'active' : 'ghost'}
            aria-pressed={failNext}
            onClick={() => setFailNext((value) => !value)}
          >
            fail next send
          </Button>
          <Button
            size="sm"
            tone="solid"
            class="ml-auto"
            disabled={!canSend}
            onClick={() => void submit()}
          >
            {state.status === 'sending' ? 'sending…' : state.status === 'failed' ? 'retry' : 'send'}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <Readout>state · useReducer</Readout>
          <pre className="m-0 mt-1 overflow-x-auto rounded-field border border-line bg-card p-2.5 font-mono text-xs leading-relaxed text-ink">
            {JSON.stringify(
              {
                text: state.text.length > 18 ? `${state.text.slice(0, 18)}…` : state.text,
                attachments: state.attachments,
                status: state.status,
                error: state.error,
              },
              null,
              1,
            )}
          </pre>
        </div>
        <div className="min-w-0">
          <Readout>derived · never stored</Readout>
          <dl className="m-0 mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-field border border-dashed border-line p-2.5 font-mono text-xs text-ink">
            <dt className="text-muted">chars</dt>
            <dd className={cx('m-0', tooLong && 'text-product-alert')}>
              {chars} / {MAX_CHARS}
            </dd>
            <dt className="text-muted">canSend</dt>
            <dd className="m-0">{String(canSend)}</dd>
            <dt className="text-muted">files left</dt>
            <dd className="m-0">{FILES.length - state.attachments.length}</dd>
          </dl>
        </div>
      </div>

      <div>
        <Readout>events</Readout>
        <ol className="m-0 mt-1 flex min-h-24 list-none flex-col gap-0.5 p-0">
          {log.length === 0 ? (
            <li className="font-mono text-xs text-faint">type, attach or send</li>
          ) : (
            log.map((entry) => (
              <li
                key={entry.id}
                className="flex justify-between gap-3 font-mono text-xs text-ink motion-safe:animate-chip-in"
              >
                <span className="truncate">{entry.label}</span>
                {entry.ignored ? (
                  <span className="shrink-0 text-product-alert">refused</span>
                ) : (
                  <span className="shrink-0 text-muted">applied</span>
                )}
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}
