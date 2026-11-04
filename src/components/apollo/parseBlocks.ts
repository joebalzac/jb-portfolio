import type { MessageBlock } from './types';

/**
 * The runtime half of the `MessageBlock` contract.
 *
 * TypeScript checks the code that handles a response, never the response. This
 * runs where untrusted JSON enters the app, so everything past it can rely on
 * the type: a block it can repair is repaired, a block it cannot is dropped and
 * reported, and the rest of the answer still renders.
 */
export type ParseResult =
  | { ok: true; blocks: MessageBlock[]; issues: string[] }
  | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Numbers and booleans display fine as text. Null and objects do not. */
function toText(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

function toTextList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.map(toText).filter((item): item is string => item !== null);
}

function parseBlock(
  raw: unknown,
  index: number,
  issues: string[],
): MessageBlock | null {
  const at = `block ${index}`;
  if (!isRecord(raw)) {
    issues.push(`${at}: not an object, dropped`);
    return null;
  }

  switch (raw.type) {
    case 'text':
    case 'draft': {
      if (typeof raw.text !== 'string') {
        issues.push(`${at}: ${raw.type} has no text, dropped`);
        return null;
      }
      return { type: raw.type, text: raw.text };
    }
    case 'list': {
      const items = toTextList(raw.items);
      if (!items?.length) {
        issues.push(`${at}: list has no items, dropped`);
        return null;
      }
      return { type: 'list', ordered: raw.ordered === true, items };
    }
    case 'actions': {
      const items = toTextList(raw.items);
      if (!items?.length) {
        issues.push(`${at}: actions has no items, dropped`);
        return null;
      }
      return { type: 'actions', items };
    }
    case 'table': {
      const columns = toTextList(raw.columns);
      if (!columns?.length || !Array.isArray(raw.rows)) {
        issues.push(`${at}: table has no columns or rows, dropped`);
        return null;
      }
      let repaired = 0;
      const rows = raw.rows.filter(Array.isArray).map((row: unknown[]) => {
        const cells = columns.map((_, i) => toText(row[i]));
        if (row.length !== columns.length || cells.includes(null)) repaired += 1;
        return cells.map((cell) => cell ?? '—');
      });
      if (repaired) {
        issues.push(`${at}: repaired ${repaired} uneven or empty row(s)`);
      }
      return { type: 'table', columns, rows };
    }
    default:
      /* A newer server can ship a block this client has never heard of. */
      issues.push(`${at}: unknown type "${String(raw.type)}", dropped`);
      return null;
  }
}

/** Takes the raw response body, because a gateway error is not even JSON. */
export function parseBlocks(body: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { ok: false, reason: 'response body is not JSON' };
  }
  if (!Array.isArray(json)) {
    return { ok: false, reason: 'response body is not a list of blocks' };
  }

  const issues: string[] = [];
  const blocks = json
    .map((raw, index) => parseBlock(raw, index, issues))
    .filter((block): block is MessageBlock => block !== null);

  if (blocks.length === 0) {
    return { ok: false, reason: 'no block in the response could be displayed' };
  }
  return { ok: true, blocks, issues };
}
