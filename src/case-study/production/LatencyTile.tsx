import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, cx } from '../../ds';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { ThinkingStatus } from '../../components/assistant/ThinkingStatus';
import { useLoop } from '../../lib/useLoop';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { isAbort, waitForReply } from './api';
import { Notice, Readout, Segmented, Stage, UserBubble } from './shared';

type Speed = 'fast' | 'typical' | 'slow' | 'hung';

const SPEEDS: readonly { value: Speed; label: string; ms: number }[] = [
  { value: 'fast', label: '150ms', ms: 150 },
  { value: 'typical', label: '2.4s', ms: 2400 },
  { value: 'slow', label: '7s', ms: 7000 },
  { value: 'hung', label: 'Never', ms: Infinity },
];

/** Feedback is a function of elapsed time, not of the request's outcome. */
const LADDER = [
  { at: 0, label: '0s', note: 'Nothing. Under 400ms a spinner only flashes.' },
  { at: 400, label: '0.4s', note: 'Acknowledge the request.' },
  { at: 1500, label: '1.5s', note: 'Show the work, with an honest clock.' },
  { at: 5000, label: '5s', note: 'Admit it’s slow, while it keeps working.' },
  { at: 10000, label: '10s', note: 'Offer a way out, and let the reader decide.' },
] as const;

const stepFor = (elapsed: number) =>
  LADDER.reduce((found, step, index) => (elapsed >= step.at ? index : found), 0);

type Run =
  | { status: 'idle' }
  | { status: 'running'; startedAt: number }
  | { status: 'done'; text: string; tookMs: number }
  | { status: 'stopped'; tookMs: number };

export function LatencyTile({ inView }: { inView: boolean }) {
  const reduced = useReducedMotion();
  const [speed, setSpeed] = useState<Speed>('typical');
  const [run, setRun] = useState<Run>({ status: 'idle' });
  const [elapsed, setElapsed] = useState(0);
  const [keepWaiting, setKeepWaiting] = useState(false);
  const [taken, setTaken] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const turn = useRef(0);

  useEffect(() => () => controller.current?.abort(), []);

  const start = useCallback(async (next: Speed) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const startedAt = Date.now();

    setSpeed(next);
    setElapsed(0);
    setKeepWaiting(false);
    setRun({ status: 'running', startedAt });

    const ms = SPEEDS.find((option) => option.value === next)?.ms ?? 0;
    try {
      const text = await waitForReply(ms, current.signal);
      setRun({ status: 'done', text, tookMs: Date.now() - startedAt });
    } catch (error) {
      if (!isAbort(error)) throw error;
    }
  }, []);

  const stop = () => {
    controller.current?.abort();
    setRun({ status: 'stopped', tookMs: elapsed });
  };

  useEffect(() => {
    if (run.status !== 'running') return;
    const { startedAt } = run;
    const timer = window.setInterval(
      () => setElapsed(Date.now() - startedAt),
      100,
    );
    return () => window.clearInterval(timer);
  }, [run]);

  useLoop(async (wait) => {
    const order = ['fast', 'typical', 'slow'] as const;
    const next = order[turn.current % order.length];
    turn.current += 1;
    void start(next);
    await wait(next === 'fast' ? 3000 : next === 'typical' ? 6000 : 10500);
  }, inView && !taken && !reduced);

  const running = run.status === 'running';
  const measured =
    run.status === 'done' || run.status === 'stopped' ? run.tookMs : elapsed;
  const step = stepFor(measured);

  return (
    <div
      className="flex flex-1 flex-col gap-3"
      onPointerDownCapture={() => setTaken(true)}
      onKeyDownCapture={() => setTaken(true)}
    >
      <Segmented
        label="Backend response time"
        options={SPEEDS}
        value={speed}
        onChange={(next) => void start(next)}
      />

      <Stage class="flex min-h-72 flex-col gap-3">
        <UserBubble>How did renewals do this quarter?</UserBubble>

        {running && step === 1 ? (
          <p className="m-0 text-sm tracking-product text-product-muted motion-safe:animate-working-pulse">
            Planning next moves
          </p>
        ) : null}

        {running && step >= 2 ? (
          step === 4 && !keepWaiting ? (
            <Notice
              title="Still nothing after 10 seconds."
              actions={
                <>
                  <Button size="sm" tone="solid" onClick={() => setKeepWaiting(true)}>
                    keep waiting
                  </Button>
                  <Button size="sm" onClick={stop}>
                    stop
                  </Button>
                </>
              }
            >
              It may be a big question, or it may be stuck.
            </Notice>
          ) : (
            <>
              <ThinkingStatus elapsedSeconds={elapsed / 1000} />
              {step >= 3 ? (
                <p
                  role="status"
                  className="m-0 text-sm tracking-product text-product-muted motion-safe:animate-message-enter"
                >
                  This is taking longer than usual. Still working.
                </p>
              ) : null}
            </>
          )
        ) : null}

        {run.status === 'done' ? (
          <div className="motion-safe:animate-message-enter">
            <AssistantBlocks blocks={[{ type: 'text', text: run.text }]} />
          </div>
        ) : null}

        {run.status === 'stopped' ? (
          <Notice title="Stopped.">The request was aborted, not just hidden.</Notice>
        ) : null}

        {running && step >= 1 && !(step === 4 && !keepWaiting) ? (
          <div className="mt-auto flex justify-end">
            <Button size="sm" onClick={stop}>
              stop
            </Button>
          </div>
        ) : null}
      </Stage>

      <ol className="m-0 grid list-none grid-cols-5 gap-1 p-0" aria-hidden>
        {LADDER.map((rung, index) => (
          <li key={rung.at}>
            <span
              className={cx(
                'block h-1 rounded-control transition-colors duration-200',
                run.status !== 'idle' && index <= step ? 'bg-accent' : 'bg-line',
              )}
            />
            <span className="mt-1 block font-mono text-xs text-muted">
              {rung.label}
            </span>
          </li>
        ))}
      </ol>
      <Readout>
        {run.status === 'done' ? `Answered in ${(run.tookMs / 1000).toFixed(1)}s. ` : ''}
        {LADDER[step].note}
      </Readout>
    </div>
  );
}
