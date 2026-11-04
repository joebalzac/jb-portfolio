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
        'rounded-lg border px-3.5 py-3 text-sm leading-product tracking-product motion-safe:animate-message-enter',
        tone === 'alert'
          ? 'border-product-alert/25 bg-product-alert/5'
          : 'border-product-line bg-product-soft',
      )}
    >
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
