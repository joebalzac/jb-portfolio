import { useRef, useState } from 'react';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { Button, cx } from '../../ds';
import { AppButton, Planning, UserBubble } from '../production/shared';
import { useFlash } from './flash';
import { Avatar, Bone, CARD, DoneMark, HookPill, DemoStage } from './parts';
import { mutate, QueryClient, useQuery } from './query';
import { createTourServer, openTours, type Tour } from './server';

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

const fingerprint = (tours: Tour[]) => tours.map((tour) => Number(tour.shown)).join('');

function Refreshing({ on }: { on: boolean }) {
  return on ? (
    <span className="flex items-center gap-1.5 font-mono text-xs text-muted">
      <span className="size-1.5 rounded-full bg-product-accent motion-safe:animate-working-pulse" />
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

  const ref = useFlash<HTMLDivElement>(data && fingerprint(data));

  return (
    <div ref={ref} className={cx(CARD, 'p-4')}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-product">Today’s tours</span>
        <Refreshing on={fetching && data !== undefined} />
      </div>
      <ul className="m-0 mt-2 flex list-none flex-col p-0">
        {data === undefined
          ? [0, 1, 2, 3, 4].map((row) => (
              <li key={row} className="flex h-12 items-center border-t border-line first:border-t-0">
                <Bone class="h-6 w-full" />
              </li>
            ))
          : data.map((tour) => (
              <li
                key={tour.id}
                className="flex min-h-12 items-center gap-3 border-t border-line first:border-t-0"
              >
                <Avatar name={tour.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-product">{tour.name}</span>
                  {failed === tour.id && !tour.shown ? (
                    <span role="alert" className="block text-xs text-product-alert">
                      Didn’t save. Try again.
                    </span>
                  ) : (
                    <span className="block font-mono text-xs text-muted tabular-nums">{tour.time}</span>
                  )}
                </span>
                {tour.shown ? (
                  <DoneMark pending={saving.includes(tour.id)} />
                ) : (
                  <AppButton onClick={() => void markShown(tour)}>
                    {failed === tour.id ? 'Try again' : 'Mark done'}
                  </AppButton>
                )}
              </li>
            ))}
      </ul>
    </div>
  );
}

function Dashboard({ shared }: { shared: Shared }) {
  const { data } = useTours(shared);
  const ref = useFlash<HTMLDivElement>(data && fingerprint(data));
  const total = data?.length ?? 0;
  const done = data ? total - openTours(data).length : 0;

  return (
    <div ref={ref} className={cx(CARD, 'flex items-center gap-4 p-4')}>
      <svg aria-hidden viewBox="0 0 48 48" className="size-16 shrink-0 -rotate-90" fill="none" strokeWidth="5">
        <circle cx="24" cy="24" r="20" className="stroke-app-purple-0" />
        <circle
          cx="24"
          cy="24"
          r="20"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={total ? 100 - (done / total) * 100 : 100}
          className="stroke-product-accent transition-[stroke-dashoffset] duration-700 ease-product motion-reduce:transition-none"
        />
      </svg>
      <div className="min-w-0">
        <span className="font-mono text-xs text-muted">dashboard</span>
        {data ? (
          <p className="m-0 mt-1 text-xl font-medium tracking-tight text-product tabular-nums">
            {done} of {total} done
          </p>
        ) : (
          <Bone class="mt-2 h-5 w-28" />
        )}
      </div>
    </div>
  );
}

function answer(tours: Tour[]) {
  const open = openTours(tours);
  if (open.length === 0) return 'Nothing. Every tour is done.';
  const next = `${open[0].name} at ${open[0].time}`;
  return open.length === 1
    ? `One tour left: ${next}.`
    : `${open.length} tours. Next is ${next}.`;
}

function AiAnswer({ shared }: { shared: Shared }) {
  const { data } = useTours(shared);
  const ref = useFlash<HTMLDivElement>(data && fingerprint(data));

  return (
    <div ref={ref} className={cx(CARD, 'flex flex-1 flex-col gap-3 p-4')}>
      <span className="font-mono text-xs text-muted">AI chat</span>
      <UserBubble>What’s left today?</UserBubble>
      <div className="min-h-12">
        {data ? (
          <AssistantBlocks blocks={[{ type: 'text', text: answer(data) }]} />
        ) : (
          <Planning />
        )}
      </div>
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
      <DemoStage>
        <p className="m-0 mb-3 flex flex-wrap items-center justify-center gap-2 text-sm text-product">
          <HookPill /> feeds all three
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <TourList shared={shared} takeFailure={takeFailure} onStatus={setStatus} />
          <div className="flex min-w-0 flex-col gap-3">
            <Dashboard shared={shared} />
            <AiAnswer shared={shared} />
          </div>
        </div>
      </DemoStage>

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
