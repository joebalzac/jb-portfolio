import { useState, type ReactNode } from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { StarsIcon } from '../../components/assistant/AppIcon';
import { SuggestionCard } from '../../components/assistant/SuggestionCard';
import { cx } from '../../ds';
import { Caption, Readout, Segmented, UserBubble } from './shared';

const LONG_TITLE =
  'Reconcile every outstanding renewal offer across all properties in the portfolio against the current concession schedule';
const LONG_DESCRIPTION =
  'Compares each open renewal offer with the concession schedule that was active when it was sent, flags the ones that no longer match, drafts a corrected offer for each, and groups the results by property manager so that nobody has to go through the full list to find the handful of residents that are theirs. '.repeat(
    2,
  );
const LONG_URL =
  'https://portal.example.com/properties/caladan-lofts/leases/renewals/export?session=8f3c2a91d7e64b0fa1c5e2d9b7a4f6c38e1d0b2a7c9f4e6d3b8a1c5f2e7d9b4a&format=csv&columns=unit,resident,rent,status,concession';
const LONG_NOTE =
  'Resident asked to hold the renewal until the HVAC work order is closed, and would like the concession from the original offer honoured even though the schedule changed in the meantime.';

type CaseId = 'card' | 'link' | 'table' | 'chips';

const CASES: readonly { value: CaseId; label: string; fix: string }[] = [
  { value: 'card', label: 'long card', fix: 'The text stops after a few lines. Hover to read all of it.' },
  { value: 'link', label: 'long link', fix: 'The link wraps, so it never runs off the edge.' },
  { value: 'table', label: 'wide table', fix: 'Long cells are cut short, and the table scrolls inside its own box.' },
  { value: 'chips', label: 'long buttons', fix: 'Long buttons are cut short and move to a new line.' },
];

const TABLE = {
  type: 'table' as const,
  columns: ['Unit', 'Resident', 'Note', 'Source'],
  rows: [
    ['4B', 'Jane Stewart', LONG_NOTE, LONG_URL],
    ['7A', 'Marcus Reyes', 'Renewed', 'Portal'],
  ],
};

const CHIPS = [
  'Send the corrected renewal offer to every resident on this list and copy their property manager on each message',
  'Export',
  'Escalate_to_regional_manager_for_concession_exception_review_and_hold_all_pending_renewals',
];

/**
 * The pre-hardening markup, frozen. Real components only exist in their fixed
 * form now, so this is the one place the original behaviour is kept, to compare.
 */
function Prototype({ id }: { id: CaseId }) {
  const paragraph = 'm-0 text-sm leading-product tracking-product text-product';

  if (id === 'card') {
    return (
      <div className="flex w-full items-center gap-3.5 rounded-xl border border-app-line bg-product-bg px-4 py-3.5">
        <span className="grid size-9.5 shrink-0 place-items-center self-start rounded-field bg-app-purple-0 text-app-purple-5">
          <StarsIcon className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-app-ink">{LONG_TITLE}</span>
          <span className="mt-1.5 block text-sm text-app-muted">{LONG_DESCRIPTION}</span>
        </span>
      </div>
    );
  }
  if (id === 'link') {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <p className="m-0 max-w-[86%] rounded-lg bg-product-soft px-3.5 py-2.5 text-sm text-product">
            Check this export: {LONG_URL}
          </p>
        </div>
        <p className={paragraph}>Here’s where I found it: {LONG_URL}</p>
      </div>
    );
  }
  if (id === 'table') {
    return (
      <table className="border-collapse text-xs">
        <thead>
          <tr>
            {TABLE.columns.map((column) => (
              <th key={column} className="bg-product-soft px-2 py-1.75 text-left font-medium whitespace-nowrap text-product-label">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TABLE.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell) => (
                <td key={cell} className="border-t border-product-line px-2 py-1.75 whitespace-nowrap text-product">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {CHIPS.map((chip) => (
        <span key={chip} className="rounded-full border border-product-line bg-product-bg px-3 py-1.5 text-product-chip whitespace-nowrap text-product">
          {chip}
        </span>
      ))}
    </div>
  );
}

function Production({ id }: { id: CaseId }) {
  if (id === 'card') {
    return (
      <SuggestionCard
        title={LONG_TITLE}
        description={LONG_DESCRIPTION}
        onClick={() => undefined}
      />
    );
  }
  if (id === 'link') {
    return (
      <div className="flex flex-col gap-3">
        <UserBubble>Check this export: {LONG_URL}</UserBubble>
        <AssistantBlocks
          blocks={[{ type: 'text', text: `Here’s where I found it: ${LONG_URL}` }]}
        />
      </div>
    );
  }
  if (id === 'table') return <AssistantBlocks blocks={[TABLE]} />;
  return <AssistantBlocks blocks={[{ type: 'actions', items: CHIPS }]} />;
}

function Frame({
  label,
  broken = false,
  children,
}: {
  label: string;
  broken?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-center gap-1.5">
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cx('size-3', broken ? 'text-product-alert' : 'text-product-accent')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={broken ? 'm3 3 6 6M9 3l-6 6' : 'm2.500 6.300 2.300 2.300 4.700-5'} />
        </svg>
        <Readout>{label}</Readout>
      </figcaption>
      {/* A fixed height for both, so a card that grows forever reads as broken
          instead of pushing the page down. */}
      <div
        className={cx(
          'h-64 min-w-0 overflow-hidden rounded-field border bg-product-bg p-3',
          broken ? 'border-product-alert/40 border-dashed' : 'border-app-line',
        )}
      >
        {children}
      </div>
    </figure>
  );
}

export function OverflowTile() {
  const [id, setId] = useState<CaseId>('card');
  const fix = CASES.find((entry) => entry.value === id)?.fix;

  return (
    <div className="flex flex-col gap-3">
      <Segmented label="Content" options={CASES} value={id} onChange={setId} />
      <div className="grid gap-3 md:grid-cols-2">
        <Frame label="before" broken>
          <Prototype id={id} />
        </Frame>
        <Frame label="after">
          <Production id={id} />
        </Frame>
      </div>
      <Caption>{fix}</Caption>
    </div>
  );
}
