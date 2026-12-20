import type { ReactNode } from 'react';
import { cx } from '../../ds';

/** The lilac surface every sharing demo plays out on. */
export function LilacStage({ class: className, children }: { class?: string; children: ReactNode }) {
  return (
    <div className={cx('min-w-0 rounded-surface bg-app-purple-0 p-3 sm:p-4', className)}>
      {children}
    </div>
  );
}

export const CARD = 'min-w-0 rounded-field bg-bg shadow-raised';

export function HookPill({ children = 'useTours()' }: { children?: ReactNode }) {
  return (
    <code className="inline-block rounded-control bg-product-accent px-3 py-1 font-mono text-xs text-bg">
      {children}
    </code>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-full bg-app-purple-0 font-mono text-xs text-product-accent"
    >
      {name
        .split(' ')
        .map((part) => part[0])
        .join('')}
    </span>
  );
}

export function DoneMark({ pending = false }: { pending?: boolean }) {
  return (
    <span
      className={cx(
        'grid size-5 shrink-0 place-items-center rounded-full bg-product-accent text-bg motion-safe:animate-chip-in',
        pending && 'opacity-50',
      )}
    >
      <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="m2.5 6.3 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">{pending ? 'saving' : 'done'}</span>
    </span>
  );
}

export function Bone({ class: className }: { class?: string }) {
  return (
    <span
      aria-hidden
      className={cx('block rounded-sm bg-app-purple-0 motion-safe:animate-working-pulse', className)}
    />
  );
}

/** The assistant's avatar: a four-point spark. */
export function Spark() {
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center rounded-full bg-product-accent text-bg"
    >
      <svg viewBox="0 0 12 12" className="size-3" fill="currentColor">
        <path d="M6 .8C6.500 3.700 7.800 5.200 11 6 7.800 6.800 6.500 8.300 6 11.200 5.500 8.300 4.200 6.800 1 6 4.200 5.200 5.500 3.700 6 .8Z" />
      </svg>
    </span>
  );
}
