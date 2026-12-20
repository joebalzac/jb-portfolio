import { useEffect, useState, type ReactNode } from 'react';
import { ThinkingStatus } from '../../components/assistant/ThinkingStatus';
import { Button, cx } from '../../ds';

/** Button group where choosing an option is the action. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          tone={option.value === value ? 'active' : 'ghost'}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

/** The product-skinned surface a demo plays out on. */
export function Stage({
  class: className,
  children,
}: {
  class?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(
        'min-w-0 rounded-field border border-app-line bg-app-bg p-3.5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function UserBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full justify-end">
      <p className="m-0 max-w-[88%] rounded-xl bg-app-selected px-4 py-3 text-sm wrap-anywhere whitespace-pre-wrap text-app-ink">
        {children}
      </p>
    </div>
  );
}

/** First acknowledgement. Same shimmer as the product experience in section 01. */
export function Planning() {
  return (
    <p className="m-0 py-1 motion-safe:animate-message-enter">
      <span className="bg-planning bg-clip-text text-sm leading-product tracking-product text-transparent motion-safe:animate-planning-shimmer motion-reduce:bg-none motion-reduce:text-app-muted">
        Planning next moves
      </span>
    </p>
  );
}

/** When planning hands over to working. */
const WORKING_AFTER_MS = 900;

/** The product's two thinking states: planning, then working with a live clock. */
export function Thinking({ workingAfterMs = WORKING_AFTER_MS }: { workingAfterMs?: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - startedAt), 100);
    return () => window.clearInterval(timer);
  }, []);
  return elapsed < workingAfterMs ? (
    <Planning />
  ) : (
    <ThinkingStatus elapsedSeconds={elapsed / 1000} />
  );
}

/** A button inside the product, as opposed to the controls around a demo. */
export function AppButton({
  primary = false,
  onClick,
  children,
}: {
  primary?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'shrink-0 cursor-pointer rounded-control border px-3 py-1 text-product-chip transition-colors focus-visible:ring-2 focus-visible:ring-app-purple-5 focus-visible:outline-none',
        primary
          ? 'border-app-ink bg-app-ink text-app-bg hover:bg-app-ink/85'
          : 'border-app-line bg-app-bg text-app-ink hover:border-app-purple-5/50',
      )}
    >
      {children}
    </button>
  );
}

/** One plain sentence under a demo: what just happened, and why. */
export function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 text-sm leading-relaxed wrap-anywhere text-muted tabular-nums">{children}</p>
  );
}

function NoticeIcon({ tone }: { tone: 'info' | 'alert' }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={cx('mt-0.5 size-4 shrink-0', tone === 'alert' ? 'text-product-alert' : 'text-product-accent')}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <circle cx="8" cy="8" r="6.3" />
      <path d={tone === 'alert' ? 'M8 4.8v3.800M8 11v.01' : 'M8 7.500v3.600M8 5v.01'} />
    </svg>
  );
}

/** Inline message for a state the reader may need to act on. */
export function Notice({
  tone = 'info',
  title,
  actions,
  children,
}: {
  tone?: 'info' | 'alert';
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      role={tone === 'alert' ? 'alert' : 'status'}
      className={cx(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-product tracking-product motion-safe:animate-message-enter',
        tone === 'alert'
          ? 'border-product-alert/25 bg-product-alert/5'
          : 'border-product-line bg-product-soft',
      )}
    >
      <NoticeIcon tone={tone} />
      <div className="min-w-0 flex-1">
      <p
        className={cx(
          'm-0 font-medium',
          tone === 'alert' ? 'text-product-alert' : 'text-product',
        )}
      >
        {title}
      </p>
      {children ? (
        <div className="mt-1 wrap-anywhere text-product-muted">{children}</div>
      ) : null}
      {actions ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">{actions}</div>
      ) : null}
      </div>
    </div>
  );
}

/** Mono readout of what the client just did. */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 font-mono text-xs leading-relaxed wrap-anywhere text-muted">
      {children}
    </p>
  );
}
