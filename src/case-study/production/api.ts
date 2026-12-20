import { EXCHANGES } from '../../components/assistant/conversations';
import type { ChatMessage } from '../../components/assistant/types';

/**
 * A simulated API, in the browser.
 *
 * Only the server is fake. Responses take real time and honour a real
 * AbortSignal, and the client helpers (`withRetry`, `withTimeout`) are what a
 * production fetch layer would use. Failures are requested by the caller so a
 * reader can trigger them on demand.
 */

export type ApiErrorKind =
  | 'server'
  | 'rate_limit'
  | 'timeout'
  | 'offline'
  | 'dropped'
  | 'validation';

const newRequestId = () => `req_${Math.random().toString(36).slice(2, 8)}`;

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly requestId = newRequestId();
  /** Set when the server or the connection says exactly when to try again. */
  readonly retryAfterMs?: number;

  constructor(kind: ApiErrorKind, message: string, retryAfterMs?: number) {
    super(message);
    this.kind = kind;
    this.retryAfterMs = retryAfterMs;
  }

  /**
   * Only failures that a second identical request can fix. A dropped stream is
   * left to the reader, who has already seen part of the answer.
   */
  get retryable() {
    return (
      this.kind === 'server' ||
      this.kind === 'rate_limit' ||
      this.kind === 'offline'
    );
  }
}

export const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

export function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** Rejects with a timeout ApiError, keeping a caller's abort distinguishable. */
export async function withTimeout<T>(
  ms: number,
  signal: AbortSignal,
  run: (signal: AbortSignal) => Promise<T>,
) {
  try {
    return await run(AbortSignal.any([signal, AbortSignal.timeout(ms)]));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('timeout', 'No response in time');
    }
    throw error;
  }
}

/** Exponential, with jitter so a fleet of clients does not retry in step. */
const backoffMs = (attempt: number) =>
  800 * 2 ** (attempt - 1) + Math.random() * 200;

export async function withRetry<T>(
  run: (attempt: number) => Promise<T>,
  {
    retries,
    signal,
    onWait,
  }: {
    retries: number;
    signal: AbortSignal;
    onWait: (wait: { error: ApiError; attempt: number; delayMs: number }) => void;
  },
) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run(attempt);
    } catch (error) {
      if (!(error instanceof ApiError) || !error.retryable || attempt > retries) {
        throw error;
      }
      const delayMs = error.retryAfterMs ?? backoffMs(attempt);
      onWait({ error, attempt, delayMs });
      await sleep(delayMs, signal);
    }
  }
}

/* ------------------------------------------------------------- the replies */

export type Scenario =
  | 'ok'
  | 'server'
  | 'rate_limit'
  | 'timeout'
  | 'offline'
  | 'dropped';

const REPLY =
  'One tour needs marking: Annabel Donovan’s self-guided tour on July 1. I checked the calendar against the tour log and everything else from today is already marked, so this is the only follow-up left. Want me to mark it as shown?';

/** Streams the reply word by word, failing the way `scenario` asks. */
export async function streamReply({
  scenario,
  signal,
  onToken,
}: {
  scenario: Scenario;
  signal: AbortSignal;
  onToken: (token: string) => void;
}) {
  if (scenario === 'offline') {
    await sleep(120, signal);
    throw new ApiError('offline', 'No connection', 4000);
  }
  if (scenario === 'timeout') {
    await sleep(60 * 60 * 1000, signal);
  }

  /* Long enough to see both thinking states. */
  await sleep(2000, signal);
  if (scenario === 'server') throw new ApiError('server', 'HTTP 500');
  if (scenario === 'rate_limit') {
    throw new ApiError('rate_limit', 'HTTP 429', 5000);
  }

  const tokens = REPLY.split(/(?<=\s)/);
  const dropAt = scenario === 'dropped' ? Math.floor(tokens.length * 0.45) : -1;
  for (const [index, token] of tokens.entries()) {
    if (index === dropAt) throw new ApiError('dropped', 'Stream closed early');
    onToken(token);
    await sleep(28, signal);
  }
}

const RENEWALS_REPLY =
  'Renewals are up this quarter: 64 of 81 residents renewed, or 79%. Caladan Lofts did best at 86%. Nine offers are still waiting on an answer.';

/** Resolves after `ms`, or never, the way a slow or hung backend behaves. */
export async function waitForReply(ms: number, signal: AbortSignal) {
  await sleep(Number.isFinite(ms) ? ms : 60 * 60 * 1000, signal);
  return RENEWALS_REPLY;
}

/* -------------------------------------------------------------- the prompt */

const KNOWN_MENTIONS = new Set(['caladan']);

/** Rules only the server can check, such as whether an entity exists. */
export async function submitPrompt(text: string, signal: AbortSignal) {
  await sleep(650, signal);
  for (const [, mention] of text.matchAll(/@([\w-]+)/g)) {
    if (!KNOWN_MENTIONS.has(mention.toLowerCase())) {
      throw new ApiError(
        'validation',
        `No property called “@${mention}” here. Check the name and try again.`,
      );
    }
  }
  return { id: newRequestId() };
}

/* ------------------------------------------------------ too much data */

export type Prospect = {
  name: string;
  property: string;
  lastTouch: string;
  status: string;
};

const TOTAL_PROSPECTS = 12480;
const FIRST = ['Annabel', 'Marcus', 'Priya', 'Tomás', 'Jane', 'Wei', 'Nadia', 'Owen', 'Lucia', 'Dev'];
const LAST = ['Donovan', 'Reyes', 'Stewart', 'Okafor', 'Lindqvist', 'Tran', 'Haddad', 'Moss', 'Ferrer', 'Kaur', 'Abbott'];
const PROPERTIES = ['Caladan Lofts', 'Harbor Flats', 'Linden Row', 'The Meridian', 'Foundry Square'];
const STATUSES = ['Toured', 'Applied', 'Inquired', 'Stalled'];

let prospects: Prospect[] | null = null;

/** Generated once and deterministic, so a page always holds the same rows. */
function allProspects() {
  prospects ??= Array.from({ length: TOTAL_PROSPECTS }, (_, i) => ({
    name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
    property: PROPERTIES[(i * 3) % PROPERTIES.length],
    lastTouch: `${30 + (i % 61)} days ago`,
    status: STATUSES[(i * 5) % STATUSES.length],
  }));
  return prospects;
}

export type ProspectPage = {
  rows: Prospect[];
  total: number;
  page: number;
  pageCount: number;
};

export async function listProspects({
  page,
  limit,
  query,
  fail,
  signal,
}: {
  page: number;
  limit: number;
  query: string;
  fail: boolean;
  signal: AbortSignal;
}): Promise<ProspectPage> {
  /* Jittered, so requests fired close together can finish out of order. */
  await sleep(250 + Math.random() * 550, signal);
  if (fail) throw new ApiError('server', 'HTTP 500');

  const needle = query.trim().toLowerCase();
  const matches = needle
    ? allProspects().filter((row) =>
        `${row.name} ${row.property}`.toLowerCase().includes(needle),
      )
    : allProspects();
  const pageCount = Math.max(1, Math.ceil(matches.length / limit));
  const clamped = Math.min(page, pageCount);

  return {
    rows: matches.slice((clamped - 1) * limit, clamped * limit),
    total: matches.length,
    page: clamped,
    pageCount,
  };
}

/* ------------------------------------------------------ the long thread */

export type HistoryMessage = ChatMessage & { id: number };

export const HISTORY_TOTAL = 240;
const FIXTURE_MESSAGES = EXCHANGES.flat();

/** Real fixtures on a cycle, so message heights vary the way real ones do. */
export const historyMessage = (id: number): HistoryMessage => ({
  ...FIXTURE_MESSAGES[id % FIXTURE_MESSAGES.length],
  id,
});

/** Newest first from the server's side: the `limit` messages before `before`. */
export async function fetchHistory({
  before,
  limit,
  fail,
  signal,
}: {
  before: number;
  limit: number;
  fail: boolean;
  signal: AbortSignal;
}) {
  await sleep(700, signal);
  if (fail) throw new ApiError('server', 'HTTP 500');
  const start = Math.max(0, before - limit);
  const messages: HistoryMessage[] = [];
  for (let id = start; id < before; id += 1) messages.push(historyMessage(id));
  return { messages, hasMore: start > 0 };
}
