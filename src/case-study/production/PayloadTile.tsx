import { Component, useMemo, useState, type ReactNode } from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { parseBlocks } from '../../components/assistant/parseBlocks';
import type { MessageBlock } from '../../components/assistant/types';
import { AiRow, Notice, Readout, Segmented, Stage } from './shared';

/** One part of the answer per line, so the broken one is easy to spot. */
const stringify = (parts: unknown[]) =>
  `[\n${parts.map((part) => `  ${JSON.stringify(part)}`).join(',\n')}\n]`;

type PayloadId = 'valid' | 'unknown' | 'missing' | 'uneven' | 'gateway';

const PAYLOADS: readonly { value: PayloadId; label: string; body: string }[] = [
  {
    value: 'unknown',
    label: 'unknown part',
    body: stringify([
      { type: 'text', text: 'Occupancy is up 2% this quarter.' },
      { type: 'chart', series: [91, 92, 93] },
      { type: 'actions', items: ['Export', 'Share'] },
    ]),
  },
  {
    value: 'missing',
    label: 'missing list',
    body: stringify([
      { type: 'text', text: 'These renewals are due this week.' },
      { type: 'list', ordered: true },
    ]),
  },
  {
    value: 'uneven',
    label: 'uneven table',
    body: stringify([
      {
        type: 'table',
        columns: ['Unit', 'Rent', 'Status'],
        rows: [
          ['4B', 1850, 'Leased'],
          ['7A', null, 'Vacant'],
          ['2C'],
        ],
      },
    ]),
  },
  {
    value: 'gateway',
    label: 'error page',
    body: '<html><body><h1>502 Bad Gateway</h1></body></html>',
  },
  {
    value: 'valid',
    label: 'works',
    body: stringify([
      { type: 'text', text: 'Two renewals are due this week.' },
      { type: 'list', items: ['Unit 4B', 'Unit 7A'] },
    ]),
  },
];

/** The renderer on its own terms: it trusts whatever it is handed. */
function Unguarded({ body }: { body: string }) {
  return <AssistantBlocks blocks={JSON.parse(body) as MessageBlock[]} />;
}

class Boundary extends Component<
  { fallback: (error: Error) => ReactNode; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    return this.state.error
      ? this.props.fallback(this.state.error)
      : this.props.children;
  }
}

function Guarded({ body }: { body: string }) {
  const result = useMemo(() => parseBlocks(body), [body]);

  if (!result.ok) {
    return (
      <Notice tone="alert" title="The AI couldn’t read that response.">
        Nothing broken was shown. Try asking again.
        <span className="mt-1 block font-mono text-xs">{result.reason}</span>
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <AiRow>
        <AssistantBlocks blocks={result.blocks} />
      </AiRow>
      {result.issues.length > 0 ? (
        <Notice title="Part of this answer may be missing.">
          <ul className="m-0 list-none p-0 font-mono text-xs">
            {result.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </Notice>
      ) : null}
    </div>
  );
}

export function PayloadTile() {
  const [payload, setPayload] = useState<PayloadId>('unknown');
  const [guard, setGuard] = useState<'on' | 'off'>('on');
  const body = PAYLOADS.find((entry) => entry.value === payload)?.body ?? '';

  return (
    <div className="flex flex-1 flex-col gap-3">
      <Segmented
        label="Response payload"
        options={PAYLOADS}
        value={payload}
        onChange={setPayload}
      />

      <Readout>what the server sent</Readout>
      <pre className="-mt-1 mb-0 h-36 overflow-auto rounded-field border border-line bg-card p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted">
        {body}
      </pre>

      <div className="flex items-center justify-between gap-3">
        <Readout>what people see</Readout>
        <Segmented
          label="Response checks"
          options={[
            { value: 'on', label: 'with checks' },
            { value: 'off', label: 'without' },
          ]}
          value={guard}
          onChange={setGuard}
        />
      </div>

      <Stage class="min-h-40 flex-1">
        {guard === 'on' ? (
          <Guarded body={body} />
        ) : (
          /* Remounted per payload, or one crash would stick for all of them. */
          <Boundary
            key={payload}
            fallback={(error) => (
              <Notice tone="alert" title="This just crashed.">
                <span className="font-mono text-xs">{error.message}</span>
                <span className="mt-1 block">
                  It’s caught here for the demo. In a real app, this could leave
                  people with a blank page.
                </span>
              </Notice>
            )}
          >
            <Unguarded body={body} />
          </Boundary>
        )}
      </Stage>
    </div>
  );
}
