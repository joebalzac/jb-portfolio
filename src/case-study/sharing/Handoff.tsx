import type { ReactNode } from 'react';
import { Surface, Text } from '../../ds';

const COLUMNS: readonly { owner: string; title: ReactNode; detail: string }[] = [
  {
    owner: 'engineering',
    title: 'Keeps it in sync',
    detail: 'Loads the tours, saves changes and picks up what teammates change.',
  },
  {
    owner: 'what we share',
    title: <code className="font-mono text-product-accent">useTours()</code>,
    detail: 'One hook gives every screen the same tours. A new screen just uses it too.',
  },
  {
    owner: 'design',
    title: 'Shows it clearly',
    detail: 'Designs what people see while it’s loading, saving, saved or failed.',
  },
];

/** Who owns what, and the one hook in between. */
export function Handoff() {
  return (
    <Surface pad="none" class="overflow-hidden">
      <ol className="m-0 grid list-none divide-y divide-line p-0 md:grid-cols-3 md:divide-x md:divide-y-0">
        {COLUMNS.map((column, index) => (
          <li key={column.owner} className={index === 1 ? 'bg-app-purple-0 p-5' : 'p-5'}>
            <span className="font-mono text-xs text-muted">{column.owner}</span>
            <Text variant="title" as="h4" class="mt-3">
              {column.title}
            </Text>
            <Text class="mt-1.5">{column.detail}</Text>
          </li>
        ))}
      </ol>
    </Surface>
  );
}
