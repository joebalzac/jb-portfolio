import type { ReactNode } from 'react';
import { Text } from '../ds';

export function Section({
  id,
  number,
  title,
  lede,
  children,
}: {
  id: string;
  number: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 px-6 py-group sm:px-8 sm:py-section">
      <div className="shell">
        <div className="mb-10 flex items-baseline gap-4 border-t border-line pt-5">
          <span className="font-mono text-xs text-faint tabular-nums">{number}</span>
          <h2 className="font-mono text-xs tracking-wide text-muted">{title.toLowerCase()}</h2>
        </div>
        {lede ? (
          <Text variant="lede" class="mb-10 max-w-2xl">
            {lede}
          </Text>
        ) : null}
        {children}
      </div>
    </section>
  );
}

/** A labelled specimen row, so every example reads the same way. */
export function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-line py-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <Text variant="mono" class="pt-1">
        {label}
      </Text>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
