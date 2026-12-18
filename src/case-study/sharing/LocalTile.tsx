import { useReducer, useState } from 'react';
import { Button, cx } from '../../ds';
import { sleep } from '../production/api';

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

export function LocalTile() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [failNext, setFailNext] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);

  /* Derived during render. Storing any of these would be a second source of
     truth that has to be kept in step with the first. */
  const chars = state.text.length;
  const tooLong = chars > MAX_CHARS;
  const canSend =
    state.status !== 'sending' && state.text.trim().length > 0 && !tooLong;
  const nextFile = FILES.find((name) => !state.attachments.includes(name));

  const status =
    state.status === 'sending'
      ? 'Sending…'
      : state.status === 'failed'
        ? 'Didn’t send. Your message is still here.'
        : tooLong
          ? 'Too long to send'
          : canSend
            ? 'Ready to send'
            : sentOnce
              ? 'Sent'
              : 'Write a message first';

  const submit = async () => {
    if (!canSend) return;
    const fail = failNext;
    setFailNext(false);
    setSentOnce(false);
    dispatch({ type: 'submitted' });
    await sleep(1400);
    if (fail) {
      dispatch({ type: 'failed', error: 'HTTP 500' });
      return;
    }
    dispatch({ type: 'sent' });
    setSentOnce(true);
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
          readOnly={state.status === 'sending'}
          onChange={(event) => {
            setSentOnce(false);
            dispatch({ type: 'edited', text: event.target.value });
          }}
          className="w-full resize-none bg-transparent text-sm leading-product tracking-product wrap-anywhere text-product placeholder:text-product-muted focus:outline-none"
          placeholder="Write a message"
        />
        {state.attachments.length > 0 ? (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {state.attachments.map((name) => (
              <li key={name}>
                <Button size="sm" onClick={() => dispatch({ type: 'detached', name })}>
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
            onClick={() => nextFile && dispatch({ type: 'attached', name: nextFile })}
          >
            attach a file
          </Button>
          <Button
            size="sm"
            tone={failNext ? 'active' : 'ghost'}
            aria-pressed={failNext}
            onClick={() => setFailNext((value) => !value)}
          >
            make it fail
          </Button>
          <Button
            size="sm"
            tone="solid"
            class="ml-auto"
            disabled={!canSend}
            onClick={() => void submit()}
          >
            {state.status === 'sending' ? 'sending…' : state.status === 'failed' ? 'try again' : 'send'}
          </Button>
        </div>
      </div>

      <dl
        aria-label="What the message box knows"
        className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-field border border-line bg-card p-3 text-sm"
      >
        <dt className="text-muted">Length</dt>
        <dd className={cx('m-0 tabular-nums', tooLong ? 'text-product-alert' : 'text-ink')}>
          {chars} of {MAX_CHARS} characters
        </dd>
        <dt className="text-muted">Files</dt>
        <dd className="m-0 text-ink">
          {state.attachments.length === 0 ? 'None' : `${state.attachments.length} attached`}
        </dd>
        <dt className="text-muted">Status</dt>
        <dd
          role="status"
          className={cx('m-0', state.status === 'failed' ? 'text-product-alert' : 'text-ink')}
        >
          {status}
        </dd>
      </dl>
    </div>
  );
}
