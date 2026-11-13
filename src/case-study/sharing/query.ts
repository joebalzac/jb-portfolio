import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { isAbort } from '../production/api';

/**
 * A server cache, small enough to read.
 *
 * A production app would usually reach for a library such as TanStack Query.
 * This is the same model in about 225 lines of code, so the moving parts are visible:
 *
 * - One entry per key. Every view that asks for a key shares its data, and
 *   concurrent asks share one request.
 * - Fresh data is served from the cache; stale data stays on screen while it
 *   is refetched in the background.
 * - Optimistic writes are layers over the server's data, never edits to it. A
 *   failed write removes its own layer, so nothing has to be "reverted", and
 *   two writes in flight cannot overwrite each other.
 */

export type QuerySnapshot<T> = {
  status: 'pending' | 'success' | 'error';
  data: T | undefined;
  error: unknown;
  /** True during any request, including a background refetch. */
  fetching: boolean;
  updatedAt: number;
};

export type QueryEvent = { key: string; message: string; tone?: 'ok' | 'alert' };

type Fetcher<T> = (signal: AbortSignal) => Promise<T>;
type Layer = (data: unknown) => unknown;

type Entry = {
  snapshot: QuerySnapshot<unknown>;
  /** The server's last answer, before any optimistic layer is applied. */
  server: unknown;
  hasServer: boolean;
  stale: boolean;
  layers: Map<number, Layer>;
  listeners: Set<() => void>;
  inflight: Promise<void> | null;
  controller: AbortController | null;
  fetcher: Fetcher<unknown> | null;
};

const EMPTY: QuerySnapshot<never> = {
  status: 'pending',
  data: undefined,
  error: null,
  fetching: false,
  updatedAt: 0,
};

export class QueryClient {
  private entries = new Map<string, Entry>();
  private nextLayer = 0;
  private onEvent: (event: QueryEvent) => void;

  constructor(onEvent: (event: QueryEvent) => void = () => {}) {
    this.onEvent = onEvent;
  }

  emit(key: string, message: string, tone?: QueryEvent['tone']) {
    this.onEvent({ key, message, tone });
  }

  private entry(key: string) {
    let entry = this.entries.get(key);
    if (!entry) {
      entry = {
        snapshot: EMPTY,
        server: undefined,
        hasServer: false,
        stale: false,
        layers: new Map(),
        listeners: new Set(),
        inflight: null,
        controller: null,
        fetcher: null,
      };
      this.entries.set(key, entry);
    }
    return entry;
  }

  private patch(key: string, patch: Partial<QuerySnapshot<unknown>>) {
    const entry = this.entry(key);
    entry.snapshot = { ...entry.snapshot, ...patch };
    entry.listeners.forEach((listener) => listener());
  }

  /** What views see: the server's data with every pending write on top. */
  private recompute(key: string, extra: Partial<QuerySnapshot<unknown>> = {}) {
    const entry = this.entry(key);
    if (!entry.hasServer) return;
    const data = [...entry.layers.values()].reduce(
      (current, layer) => layer(current),
      entry.server,
    );
    this.patch(key, { ...extra, data });
  }

  subscribe = (key: string, listener: () => void) => {
    const entry = this.entry(key);
    entry.listeners.add(listener);
    return () => {
      entry.listeners.delete(listener);
    };
  };

  getSnapshot<T>(key: string) {
    return this.entry(key).snapshot as QuerySnapshot<T>;
  }

  fetch<T>(key: string, fetcher: Fetcher<T>, staleTime = 0): Promise<void> {
    const entry = this.entry(key);
    entry.fetcher = fetcher as Fetcher<unknown>;

    if (entry.inflight) {
      this.emit(key, 'joined the request already in flight');
      return entry.inflight;
    }
    const fresh =
      entry.hasServer &&
      !entry.stale &&
      Date.now() - entry.snapshot.updatedAt < staleTime;
    if (fresh) {
      this.emit(key, 'cache hit, no request');
      return Promise.resolve();
    }

    const controller = new AbortController();
    entry.controller = controller;
    entry.stale = false;
    this.emit(key, `GET /${key}`);
    this.patch(key, { fetching: true });

    const request: Promise<void> = fetcher(controller.signal)
      .then(
        (data) => {
          entry.server = data;
          entry.hasServer = true;
          this.recompute(key, {
            status: 'success',
            error: null,
            fetching: false,
            updatedAt: Date.now(),
          });
          const views = entry.listeners.size;
          this.emit(
            key,
            `200 · ${views} ${views === 1 ? 'view' : 'views'} updated from one response`,
            'ok',
          );
        },
        (error: unknown) => {
          if (isAbort(error)) return;
          /* Data already on screen stays there; the error sits beside it. */
          this.patch(key, {
            status: entry.hasServer ? 'success' : 'error',
            error,
            fetching: false,
          });
          this.emit(key, 'request failed', 'alert');
        },
      )
      .finally(() => {
        if (entry.inflight === request) {
          entry.inflight = null;
          entry.controller = null;
        }
      });

    entry.inflight = request;
    return request;
  }

  cancel(key: string) {
    const entry = this.entry(key);
    if (!entry.controller) return;
    entry.controller.abort();
    entry.controller = null;
    entry.inflight = null;
    this.patch(key, { fetching: false });
  }

  /** Marks the data stale and, if anything is watching, refetches it now. */
  invalidate(key: string) {
    const entry = this.entry(key);
    this.cancel(key);
    entry.stale = true;
    if (entry.fetcher && entry.listeners.size > 0) {
      return this.fetch(key, entry.fetcher);
    }
    return Promise.resolve();
  }

  addLayer<T>(key: string, apply: (data: T) => T) {
    const id = (this.nextLayer += 1);
    this.entry(key).layers.set(id, apply as Layer);
    this.recompute(key);
    return id;
  }

  dropLayer(key: string, id: number) {
    this.entry(key).layers.delete(id);
    this.recompute(key);
  }

  /** The server accepted the write, so it moves from a layer into the data. */
  commitLayer(key: string, id: number) {
    const entry = this.entry(key);
    const apply = entry.layers.get(id);
    entry.layers.delete(id);
    /* A read that started before this write landed can't be trusted. */
    this.cancel(key);
    if (apply && entry.hasServer) entry.server = apply(entry.server);
    this.recompute(key);
    /* Reconcile once nothing else is pending, so a refetch can't land
       between two writes and flicker the second one back. */
    if (entry.layers.size === 0) void this.invalidate(key);
  }
}

export function useQuery<T>(
  client: QueryClient,
  key: string,
  fetcher: Fetcher<T>,
  { staleTime = 0 }: { staleTime?: number } = {},
) {
  const latest = useRef(fetcher);
  useEffect(() => {
    latest.current = fetcher;
  });

  const subscribe = useCallback(
    (listener: () => void) => client.subscribe(key, listener),
    [client, key],
  );
  const snapshot = useSyncExternalStore(subscribe, () =>
    client.getSnapshot<T>(key),
  );

  useEffect(() => {
    void client.fetch(key, (signal) => latest.current(signal), staleTime);
  }, [client, key, staleTime]);

  return snapshot;
}

/** Shows the change everywhere at once, then confirms or removes it. */
export async function mutate<T>(
  client: QueryClient,
  {
    key,
    label,
    apply,
    request,
  }: {
    key: string;
    label: string;
    apply: (data: T) => T;
    request: () => Promise<void>;
  },
) {
  const id = client.addLayer(key, apply);
  client.emit(key, `${label} · shown everywhere before the server answers`);
  try {
    await request();
    client.emit(key, `${label} → 200`, 'ok');
    client.commitLayer(key, id);
  } catch (error) {
    client.dropLayer(key, id);
    client.emit(key, `${label} → 500 · rolled back everywhere`, 'alert');
    throw error;
  }
}
