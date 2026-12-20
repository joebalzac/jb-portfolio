import { useEffect, useRef, useState } from 'react';
import { Button, cx } from '../../ds';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { isAbort, listProspects, type ProspectPage } from './api';
import { AiRow, Caption, Notice } from './shared';

const PAGE_SIZE = 8;
const DEBOUNCE_MS = 250;
const COLUMNS = ['Prospect', 'Property', 'Last touch', 'Status'];
const format = (value: number) => value.toLocaleString('en-US');

function SkeletonRows() {
  return (
    <div aria-hidden className="flex flex-col gap-2 rounded-lg border border-product-line p-2">
      {Array.from({ length: PAGE_SIZE + 1 }, (_, index) => (
        <span
          key={index}
          className="h-5.5 rounded-sm bg-product-soft motion-safe:animate-working-pulse"
        />
      ))}
    </div>
  );
}

export function PaginationTile() {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<ProspectPage | null>(null);
  const [pending, setPending] = useState(true);
  const [failed, setFailed] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const [tookMs, setTookMs] = useState<number | null>(null);
  const failNextRef = useRef(false);

  /* Debounced so typing a name is one request, not one per keystroke. */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(input);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    const controller = new AbortController();
    const startedAt = performance.now();
    const fail = failNextRef.current;
    failNextRef.current = false;
    setFailNext(false);
    setPending(true);
    setFailed(false);

    listProspects({
      page,
      limit: PAGE_SIZE,
      query,
      fail,
      signal: controller.signal,
    })
      .then((result) => {
        setData(result);
        setPending(false);
        setTookMs(performance.now() - startedAt);
      })
      .catch((error: unknown) => {
        /* Superseded by a newer request, whose result is the one that counts.
           Without the abort, a slow page 2 could overwrite a fast page 3. */
        if (isAbort(error)) {
          setSkipped((count) => count + 1);
          return;
        }
        setPending(false);
        setFailed(true);
      });

    return () => controller.abort();
  }, [page, query, attempt]);

  const pageCount = data?.pageCount ?? 1;
  const go = (next: number) => setPage(Math.max(1, Math.min(pageCount, next)));
  const empty = data !== null && data.total === 0;
  const firstRow = data ? (data.page - 1) * PAGE_SIZE + 1 : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Search name or property"
          aria-label="Search prospects"
          className="min-w-0 flex-1 basis-56 rounded-field border border-line bg-bg px-3 py-1.5 text-sm text-ink placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        />
        <Button
          size="sm"
          aria-pressed={failNext}
          tone={failNext ? 'active' : 'ghost'}
          onClick={() => {
            failNextRef.current = !failNext;
            setFailNext(!failNext);
          }}
        >
          make the next one fail
        </Button>
      </div>

      <div className="min-h-80" aria-busy={pending}>
        {data === null && !failed ? <SkeletonRows /> : null}

        {data === null && failed ? (
          <Notice
            tone="alert"
            title="Couldn’t load the prospects."
            actions={
              <Button size="sm" tone="solid" onClick={() => setAttempt((n) => n + 1)}>
                try again
              </Button>
            }
          />
        ) : null}

        {data !== null ? (
          <div className="flex flex-col gap-2.5">
            <AiRow>
              <p className="m-0 text-sm tracking-product text-product">
              {empty
                ? `No prospects match “${query}”.`
                : `${format(data.total)} prospects haven’t heard back in 30 days.`}
              </p>
            </AiRow>

            {failed ? (
              <Notice
                tone="alert"
                title={
                  page === data.page
                    ? 'Couldn’t update these results. Showing the last ones that loaded.'
                    : `Couldn’t load page ${page}. Still showing page ${data.page}.`
                }
                actions={
                  <>
                    <Button
                      size="sm"
                      tone="solid"
                      onClick={() => setAttempt((n) => n + 1)}
                    >
                      try again
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setPage(data.page);
                        setFailed(false);
                      }}
                    >
                      stay here
                    </Button>
                  </>
                }
              />
            ) : null}

            {empty ? (
              <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-product-line">
                <Caption>Try a different name or property.</Caption>
                <Button size="sm" onClick={() => setInput('')}>
                  clear search
                </Button>
              </div>
            ) : (
              /* The old rows stay put while the next page loads, so the table
                 never collapses and the controls never move under the cursor. */
              <div
                className={cx(
                  'transition-opacity duration-150',
                  pending && 'opacity-50',
                )}
              >
                <AssistantBlocks
                  blocks={[
                    {
                      type: 'table',
                      columns: COLUMNS,
                      rows: data.rows.map((row) => [
                        row.name,
                        row.property,
                        row.lastTouch,
                        row.status,
                      ]),
                    },
                  ]}
                />
              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="m-0 font-mono text-xs text-muted tabular-nums">
          {data && !empty
            ? `${format(firstRow)}–${format(firstRow + data.rows.length - 1)} of ${format(data.total)}`
            : ' '}
        </p>
        <div role="group" aria-label="Pages" className="flex items-center gap-1.5">
          <Button size="sm" aria-label="First page" disabled={page <= 1} onClick={() => go(1)}>
            «
          </Button>
          <Button size="sm" aria-label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)}>
            ‹
          </Button>
          <span className="px-1.5 font-mono text-xs text-muted tabular-nums">
            {format(page)} / {format(pageCount)}
          </span>
          <Button size="sm" aria-label="Next page" disabled={page >= pageCount} onClick={() => go(page + 1)}>
            ›
          </Button>
          <Button size="sm" aria-label="Last page" disabled={page >= pageCount} onClick={() => go(pageCount)}>
            »
          </Button>
        </div>
      </div>

      <div className="border-t border-line pt-3">
        <Caption>
          {pending || tookMs === null
            ? 'Loading…'
            : failed
              ? 'That page didn’t load.'
              : `Page ${format(page)} loaded in ${(tookMs / 1000).toFixed(1)}s.`}{' '}
          {skipped > 0
            ? `${skipped} ${skipped === 1 ? 'request' : 'requests'} cancelled because you moved on.`
            : 'Click › quickly to see skipped pages get cancelled.'}
        </Caption>
      </div>
    </div>
  );
}
