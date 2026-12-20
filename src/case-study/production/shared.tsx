import type { ReactNode } from 'react';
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
        'min-w-0 rounded-field border border-app-line bg-product-bg p-3.5',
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
      <p className="m-0 max-w-[86%] rounded-lg bg-product-soft px-3.5 py-2.5 text-sm leading-product tracking-product wrap-anywhere whitespace-pre-wrap text-product">
        {children}
      </p>
    </div>
  );
}

/** The assistant's avatar: a four-point spark. */
export function Spark() {
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center rounded-full bg-app-purple-0 text-product-accent"
    >
      <svg viewBox="0 0 12 12" className="size-3" fill="currentColor">
        <path d="M6 .8C6.500 3.700 7.800 5.200 11 6 7.800 6.800 6.500 8.300 6 11.200 5.500 8.300 4.200 6.800 1 6 4.200 5.200 5.500 3.700 6 .8Z" />
      </svg>
    </span>
  );
}

/** An answer from the assistant, with its avatar. */
export function AiRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Spark />
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </div>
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
