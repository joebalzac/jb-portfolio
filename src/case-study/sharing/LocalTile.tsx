import { useReducer, useState } from 'react';
import { Button, cx } from '../../ds';
import { sleep } from '../production/api';
import { Readout, UserBubble } from '../production/shared';

const MAX_CHARS = 280;

type Draft = {
  text: string;
  status: 'editing' | 'sending' | 'failed' | 'sent';
};

type DraftEvent =
  | { type: 'edited'; text: string }
  | { type: 'submitted' }
  | { type: 'sent' }
  | { type: 'failed' };

const INITIAL: Draft = {
  text: 'Who toured Caladan Lofts this week?',
  status: 'editing',
};

/** Every change to the draft in one place. Nothing can edit it mid-send. */
function reducer(state: Draft, event: DraftEvent): Draft {
  switch (event.type) {
    case 'edited':
      if (state.status === 'sending') return state;
      return { text: event.text, status: 'editing' };
    case 'submitted':
      return { ...state, status: 'sending' };
    case 'sent':
      return { text: '', status: 'sent' };
    case 'failed':
      return { ...state, status: 'failed' };
  }
}

/** Owns the draft. The chat hears about it once, through `onSent`. */
function MessageBox({ onSent }: { onSent: (text: string) => void }) {
  const [draft, dispatch] = useReducer(reducer, INITIAL);
  const [failNext, setFailNext] = useState(false);

  const text = draft.text.trim();
  const tooLong = text.length > MAX_CHARS;
  const sending = draft.status === 'sending';
  const canSend = !sending && text.length > 0 && !tooLong;
  const alert = draft.status === 'failed' || tooLong;

  const submit = async () => {
    if (!canSend) return;
    const fail = failNext;
    setFailNext(false);
    dispatch({ type: 'submitted' });
    await sleep(1100);
    if (fail) {
      dispatch({ type: 'failed' });
      return;
    }
    dispatch({ type: 'sent' });
    onSent(text);
  };

  let status = 'Only you can see this draft.';
  if (sending) status = 'Sending…';
  else if (draft.status === 'failed') status = 'Didn’t send. Your draft is still here.';
  else if (draft.status === 'sent') status = 'Sent. Now it’s in the chat.';
  else if (tooLong) status = `Too long to send. The limit is ${MAX_CHARS} characters.`;
  else if (!text) status = 'Write a message.';

  return (
    <div>
      <label htmlFor="local-draft">
        <Readout>message box</Readout>
      </label>
      <div className="mt-1 flex flex-col gap-2 rounded-field border border-app-line bg-product-bg p-3">
        <textarea
          id="local-draft"
          rows={2}
          value={draft.text}
          readOnly={sending}
          onChange={(event) => dispatch({ type: 'edited', text: event.target.value })}
          className="w-full resize-none bg-transparent text-sm leading-product tracking-product wrap-anywhere text-product placeholder:text-product-muted focus:outline-none"
          placeholder="Write a message"
        />
        <div className="flex flex-wrap items-center gap-1.5">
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
            {sending ? 'sending…' : draft.status === 'failed' ? 'try again' : 'send'}
          </Button>
        </div>
      </div>
      <p
        role="status"
        className={cx('m-0 mt-2 text-sm', alert ? 'text-product-alert' : 'text-muted')}
      >
        {status}
      </p>
    </div>
  );
}

export function LocalTile() {
  const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-1 flex-col">
        <Readout>chat</Readout>
        <div className="mt-1 flex min-h-24 flex-1 flex-col justify-end gap-2 rounded-field border border-line p-3">
          {messages.length === 0 ? (
            <p className="m-auto text-sm text-muted">No messages yet.</p>
          ) : (
            messages.map((message) => (
              <UserBubble key={message.id}>{message.text}</UserBubble>
            ))
          )}
        </div>
      </div>
      <MessageBox
        onSent={(text) =>
          setMessages((list) =>
            [...list, { id: (list.at(-1)?.id ?? 0) + 1, text }].slice(-2),
          )
        }
      />
    </div>
  );
}
