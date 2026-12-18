import { useEffect, useRef, useState } from 'react';
import { Button, cx } from '../../ds';
import { mutate, QueryClient, useQuery } from './query';
import { createTourServer, type Tour } from './server';

const KEY = 'tours/today';
const STALE_MS = 30_000;

type Server = ReturnType<typeof createTourServer>;
type Shared = { client: QueryClient; server: Server };

/** Every view calls the same hook with the same key. That is the whole contract. */
function useTours({ client, server }: Shared) {
  return useQuery<Tour[]>(client, KEY, (signal) => server.list(signal), {
    staleTime: STALE_MS,
  });
}

function Refreshing({ on }: { on: boolean }) {
  return on ? (
    <span className="flex items-center gap-1.5 font-mono text-xs text-muted">
      <span className="size-1.5 rounded-full bg-accent motion-safe:animate-working-pulse" />
      refreshing
    </span>
  ) : null;
}

function TourList({
  shared,
  takeFailure,
  onStatus,
}: {
  shared: Shared;
  takeFailure: () => boolean;
  onStatus: (status: Status) => void;
}) {
  const { data, fetching } = useTours(shared);
  const [saving, setSaving] = useState<number[]>([]);
  const [failed, setFailed] = useState<number | null>(null);

  const markShown = async (tour: Tour) => {
    const fail = takeFailure();
    setFailed(null);
    setSaving((ids) => [...ids, tour.id]);
    onStatus({ text: `${tour.name} is marked done in all three places. Saving…` });
    try {
      await mutate<Tour[]>(shared.client, {
        key: KEY,
        label: `PATCH /tours/${tour.id}`,
        apply: (tours) =>
          tours.map((item) => (item.id === tour.id ? { ...item, shown: true } : item)),
        request: () => shared.server.markShown(tour.id, fail),
      });
      onStatus({ text: `Saved. ${tour.name} is done everywhere.` });
    } catch {
      onStatus({ text: 'The save failed, so all three places changed back.', alert: true });
      setFailed(tour.id);
    } finally {
      setSaving((ids) => ids.filter((id) => id !== tour.id));
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-field border border-app-line bg-product-bg p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-product">Today’s tours</span>
        <Refreshing on={fetching && data !== undefined} />
      </div>
      {data === undefined ? (
        <div aria-hidden className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <span key={row} className="h-8 rounded-sm bg-product-soft motion-safe:animate-working-pulse" />
          ))}
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {data.map((tour) => {
            const isSaving = saving.includes(tour.id);
            return (
              <li
                key={tour.id}
                className="flex min-h-10 items-center gap-3 border-t border-product-line py-1.5 first:border-t-0"
              >
                <span className="w-11 shrink-0 font-mono text-xs text-muted tabular-nums">{tour.time}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-product">{tour.name}</span>
                  {failed === tour.id ? (
                    <span role="alert" className="block text-xs text-product-alert">
                      Didn’t save. Try again.
                    </span>
                  ) : null}
                </span>
                {tour.shown ? (
                  <span className={cx('shrink-0 font-mono text-xs', isSaving ? 'text-muted' : 'text-product-label')}>
                    {isSaving ? 'saving…' : 'done ✓'}
                  </span>
                ) : (
                  <Button size="sm" onClick={() => void markShown(tour)}>
                    {failed === tour.id ? 'try again' : 'mark done'}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Ago({ at }: { at: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!at) return null;
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  return <>updated {seconds < 2 ? 'just now' : `${seconds}s ago`}</>;
}

function SummaryCard({ shared, title }: { shared: Shared; title: string }) {
  const { data, fetching, updatedAt } = useTours(shared);
  const open = data?.filter((tour) => !tour.shown).length;

  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-field border border-app-line bg-product-bg p-3 motion-safe:animate-chip-in">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted">{title}</span>
        <Refreshing on={fetching && data !== undefined} />
      </div>
      {data === undefined ? (
        <span className="h-5 w-3/4 rounded-sm bg-product-soft motion-safe:animate-working-pulse" />
      ) : (
        <span className="text-sm tracking-product text-product">
          {open === 0 ? 'Every tour is done.' : `${open} of ${data.length} tours still to do.`}
        </span>
      )}
      <span className="font-mono text-xs text-faint">
        <Ago at={updatedAt} />
      </span>
    </div>
  );
}

function NavBadge({ shared }: { shared: Shared }) {
  const { data } = useTours(shared);
  const open = data?.filter((tour) => !tour.shown).length;

  return (
    <div className="flex items-center justify-between gap-2 rounded-field border border-app-line bg-product-bg px-3 py-2.5">
      <span className="font-mono text-xs text-muted">Menu</span>
      <span className="flex items-center gap-2 text-sm text-product">
        Tours
        <span className="grid min-w-6 place-items-center rounded-control bg-product px-1.5 font-mono text-xs text-product-bg tabular-nums">
          {open ?? '·'}
        </span>
      </span>
    </div>
  );
}

type Status = { text: string; alert?: boolean };

export function ServerTile() {
  const [status, setStatus] = useState<Status>({
    text: 'Mark a tour as done and watch all three places.',
  });
  const [shared] = useState<Shared>(() => ({
    client: new QueryClient(),
    server: createTourServer(),
  }));
  const [failNext, setFailNext] = useState(false);
  const failNextRef = useRef(false);

  const takeFailure = () => {
    const fail = failNextRef.current;
    failNextRef.current = false;
    setFailNext(false);
    return fail;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TourList shared={shared} takeFailure={takeFailure} onStatus={setStatus} />
        <div className="flex min-w-0 flex-col gap-3">
          <SummaryCard shared={shared} title="Dashboard" />
          <NavBadge shared={shared} />
        </div>
      </div>

      <div role="group" aria-label="Server controls" className="flex flex-wrap gap-1.5">
        <Button
          size="sm"
          tone={failNext ? 'active' : 'ghost'}
          aria-pressed={failNext}
          onClick={() => {
            failNextRef.current = !failNext;
            setFailNext(!failNext);
          }}
        >
          make the next save fail
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const name = shared.server.changeElsewhere();
            if (!name) {
              setStatus({ text: 'Every tour is already done.' });
              return;
            }
            void shared.client.invalidate(KEY).then(() =>
              setStatus({
                text: `A teammate finished ${name}’s tour. All three places caught up.`,
              }),
            );
          }}
        >
          teammate finishes a tour
        </Button>
      </div>

      <p
        role="status"
        className={cx(
          'm-0 min-h-10 text-sm leading-relaxed',
          status.alert ? 'text-product-alert' : 'text-muted',
        )}
      >
        {status.text}
      </p>
    </div>
  );
}
