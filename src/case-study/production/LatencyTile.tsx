import { useCallback, useEffect, useRef, useState } from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { ThinkingStatus } from '../../components/assistant/ThinkingStatus';
import { useLoop } from '../../lib/useLoop';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { isAbort, waitForReply } from './api';
import { AppButton, Caption, Notice, Planning, Segmented, Stage, UserBubble } from './shared';

type Speed = 'fast' | 'typical' | 'slow' | 'hung';

const SPEEDS: readonly { value: Speed; label: string; ms: number }[] = [
  { value: 'fast', label: 'instant', ms: 150 },
  { value: 'typical', label: '2 seconds', ms: 2400 },
  { value: 'slow', label: '7 seconds', ms: 7000 },
  { value: 'hung', label: 'never', ms: Infinity },
];

/** Feedback is a function of elapsed time, not of the request's outcome. */
const LADDER = [
  { at: 0, note: 'Too quick for a loading state. It would only flash.' },
  { at: 400, note: 'Let people know it’s working.' },
  { at: 1500, note: 'Show what it’s doing and how long it’s taking.' },
  { at: 5000, note: 'Admit it’s slow, and keep working.' },
  { at: 10000, note: 'Offer a way out, and let them decide.' },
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

      <Stage class="flex min-h-80 flex-col gap-3">
        <UserBubble>How did renewals do this quarter?</UserBubble>

        {running && step === 1 ? (
          <Planning />
        ) : null}

        {running && step >= 2 ? (
          step === 4 && !keepWaiting ? (
            <Notice
              title="Still nothing after 10 seconds."
              actions={
                <>
                  <AppButton primary onClick={() => setKeepWaiting(true)}>
                    Keep waiting
                  </AppButton>
                  <AppButton onClick={stop}>Stop</AppButton>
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
          <p role="status" className="m-0 text-product-chip text-app-muted motion-safe:animate-chip-in">
            Stopped before replying.
          </p>
        ) : null}

        {running && step >= 1 && !(step === 4 && !keepWaiting) ? (
          <div className="flex">
            <AppButton onClick={stop}>Stop</AppButton>
          </div>
        ) : null}
      </Stage>

      <Caption>
        {run.status === 'done' ? `Answered in ${(run.tookMs / 1000).toFixed(1)}s. ` : ''}
        {LADDER[step].note}
      </Caption>
    </div>
  );
}
