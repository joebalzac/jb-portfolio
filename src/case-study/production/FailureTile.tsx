import { useCallback, useEffect, useRef, useState } from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { Composer } from '../../components/assistant/Composer';
import { useLoop } from '../../lib/useLoop';
import { useReducedMotion } from '../../lib/useReducedMotion';
import {
  ApiError,
  isAbort,
  streamReply,
  withRetry,
  withTimeout,
  type ApiErrorKind,
  type Scenario,
} from './api';
import { AppButton, Caption, Notice, Segmented, Stage, Thinking, UserBubble } from './shared';

const PROMPT = 'Who haven’t I marked shown from today’s tours?';
const MAX_RETRIES = 2;
const TIMEOUT_MS = 4000;

const SCENARIOS: readonly { value: Scenario; label: string }[] = [
  { value: 'dropped', label: 'connection drops' },
  { value: 'rate_limit', label: 'too busy' },
  { value: 'server', label: 'server error' },
  { value: 'offline', label: 'offline' },
  { value: 'timeout', label: 'no answer' },
  { value: 'ok', label: 'works' },
];

/** How many attempts the injected failure lasts, then the server recovers. */
const FAILS_FOR: Record<Scenario, number> = {
  ok: 0,
  dropped: 1,
  rate_limit: 1,
  offline: 1,
  timeout: 1,
  server: MAX_RETRIES + 1,
};

const DWELL_MS: Record<Scenario, number> = {
  dropped: 7000,
  rate_limit: 13000,
  server: 12500,
  offline: 10500,
  timeout: 7500,
  ok: 7000,
};

const FAILED_COPY: Partial<Record<ApiErrorKind, { title: string; body: string }>> = {
  server: {
    title: 'The AI couldn’t finish that.',
    body: `It tried ${MAX_RETRIES + 1} times. Your question is still here, so you can try again.`,
  },
  timeout: {
    title: 'That’s taking too long.',
    body: 'The AI stopped waiting so you aren’t stuck. Try again, or narrow the question.',
  },
  dropped: {
    title: 'The connection dropped partway through.',
    body: 'What arrived is above, but it’s incomplete. Don’t act on it yet.',
  },
};

type Status =
  | { type: 'idle' }
  | { type: 'sending'; text: string; attempt: number }
  | {
      type: 'waiting';
      kind: ApiErrorKind;
      until: number;
      attempt: number;
    }
  | { type: 'done'; text: string }
  | { type: 'failed'; kind: ApiErrorKind; text: string; requestId: string };

function useSecondsUntil(until: number) {
  const [left, setLeft] = useState(() => until - Date.now());
  useEffect(() => {
    const sync = () => setLeft(until - Date.now());
    sync();
    const timer = window.setInterval(sync, 200);
    return () => window.clearInterval(timer);
  }, [until]);
  return Math.max(1, Math.ceil(left / 1000));
}

function WaitNotice({
  status,
  onStop,
}: {
  status: Extract<Status, { type: 'waiting' }>;
  onStop: () => void;
}) {
  const seconds = useSecondsUntil(status.until);
  const stop = (
    <AppButton onClick={onStop}>Stop</AppButton>
  );

  if (status.kind === 'offline') {
    return (
      <Notice title="You’re offline." actions={stop}>
        Your question is saved and sends itself when you reconnect.
      </Notice>
    );
  }
  if (status.kind === 'rate_limit') {
    return (
      <Notice title="The AI is at capacity." actions={stop}>
        Sending again in {seconds}s.
      </Notice>
    );
  }
  return (
    <Notice title="Something went wrong on our side." actions={stop}>
      Trying again in {seconds}s. This will be try {status.attempt + 1} of {MAX_RETRIES + 1}.
    </Notice>
  );
}

export function FailureTile({ inView }: { inView: boolean }) {
  const reduced = useReducedMotion();
  const [scenario, setScenario] = useState<Scenario>('dropped');
  const [prompt, setPrompt] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [draft, setDraft] = useState('');
  const [scope, setScope] = useState('cross-org');
  const [mode, setMode] = useState('full');
  const [taken, setTaken] = useState(false);

  const controller = useRef<AbortController | null>(null);
  const failuresLeft = useRef(0);
  const armed = useRef<Scenario>('ok');
  const turn = useRef(0);

  useEffect(() => () => controller.current?.abort(), []);

  /** One send, including its automatic retries. Reused by the retry button. */
  const send = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    let text = '';
    setStatus({ type: 'sending', text: '', attempt: 1 });

    try {
      await withRetry(
        async (attempt) => {
          text = '';
          setStatus({ type: 'sending', text: '', attempt });
          const failing = failuresLeft.current > 0;
          if (failing) failuresLeft.current -= 1;
          await withTimeout(TIMEOUT_MS, current.signal, (signal) =>
            streamReply({
              scenario: failing ? armed.current : 'ok',
              signal,
              onToken: (token) => {
                text += token;
                setStatus({ type: 'sending', text, attempt });
              },
            }),
          );
        },
        {
          retries: MAX_RETRIES,
          signal: current.signal,
          onWait: ({ error, attempt, delayMs }) =>
            setStatus({
              type: 'waiting',
              kind: error.kind,
              until: Date.now() + delayMs,
              attempt,
            }),
        },
      );
      setStatus({ type: 'done', text });
    } catch (error) {
      if (isAbort(error)) return;
      const apiError =
        error instanceof ApiError ? error : new ApiError('server', String(error));
      setStatus({
        type: 'failed',
        kind: apiError.kind,
        text,
        requestId: apiError.requestId,
      });
    }
  }, []);

  const begin = useCallback(
    (text: string, next: Scenario) => {
      armed.current = next;
      failuresLeft.current = FAILS_FOR[next];
      setPrompt(text);
      void send();
    },
    [send],
  );

  /** Stopping or editing gives the question back to the composer. */
  const restoreToComposer = () => {
    controller.current?.abort();
    if (prompt) setDraft(prompt);
    setPrompt(null);
    setStatus({ type: 'idle' });
  };

  useLoop(async (wait) => {
    const next = SCENARIOS[turn.current % SCENARIOS.length].value;
    turn.current += 1;
    setScenario(next);
    begin(PROMPT, next);
    await wait(DWELL_MS[next]);
  }, inView && !taken && !reduced);

  const busy = status.type === 'sending' || status.type === 'waiting';
  const partial =
    status.type === 'sending' || status.type === 'done' || status.type === 'failed'
      ? status.text
      : '';
  const copy = status.type === 'failed' ? FAILED_COPY[status.kind] : undefined;

  return (
    <div
      className="flex flex-col gap-3"
      onPointerDownCapture={() => setTaken(true)}
      onKeyDownCapture={() => setTaken(true)}
    >
      <Segmented
        label="Next response"
        options={SCENARIOS}
        value={scenario}
        onChange={(next) => {
          setScenario(next);
          setDraft('');
          begin(PROMPT, next);
        }}
      />

      <Stage class="flex min-h-72 flex-col gap-3">
        {prompt ? (
          <>
            <UserBubble>{prompt}</UserBubble>

            {status.type === 'sending' && !partial ? (
              <div key={status.attempt} className="flex flex-col gap-3">
                <Thinking />
                <div className="flex items-center gap-2.5">
                  <AppButton onClick={restoreToComposer}>Stop</AppButton>
                  {status.attempt > 1 ? (
                    <span className="text-product-chip text-app-muted">
                      Try {status.attempt} of {MAX_RETRIES + 1}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            {partial ? (
              <AssistantBlocks blocks={[{ type: 'text', text: partial }]} />
            ) : null}

            {status.type === 'waiting' ? (
              <WaitNotice status={status} onStop={restoreToComposer} />
            ) : null}

            {status.type === 'failed' ? (
              <Notice
                tone="alert"
                title={copy?.title ?? 'Something went wrong.'}
                actions={
                  <>
                    <AppButton primary onClick={() => void send()}>
                      Try again
                    </AppButton>
                    <AppButton onClick={restoreToComposer}>Edit question</AppButton>
                    <span className="ml-auto font-mono text-xs text-muted">
                      ref {status.requestId}
                    </span>
                  </>
                }
              >
                {copy?.body}
              </Notice>
            ) : null}
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <Caption>Pick a problem above, or ask your own question.</Caption>
          </div>
        )}
      </Stage>

      <Composer
        value={draft}
        onChange={(next) => {
          setTaken(true);
          setDraft(next);
        }}
        onSubmit={() => {
          begin(draft.trim(), scenario);
          setDraft('');
        }}
        busy={busy}
        scope={scope}
        onScopeChange={setScope}
        mode={mode}
        onModeChange={setMode}
        placeholder="Ask anything. The problem you picked will happen to it."
      />
    </div>
  );
}
