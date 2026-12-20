import { createContext, useContext, useState } from 'react';
import { cx } from '../../ds';
import { Readout, Segmented } from '../production/shared';
import { useFlash } from './flash';
import { Avatar, Bone, CARD, DoneMark, HookPill, LilacStage } from './parts';
import { QueryClient, useQuery } from './query';
import { createTourServer, type Tour } from './server';

type Source = 'sample' | 'api';
type Design = 'list' | 'cards';

const ROWS = 3;

const SAMPLE: Tour[] = [
  { id: 11, name: 'Annabel Donovan', time: '9:30', shown: false },
  { id: 12, name: 'Marcus Reyes', time: '10:15', shown: true },
  { id: 13, name: 'Priya Okafor', time: '11:00', shown: false },
];

type Data = {
  client: QueryClient;
  source: Source;
  load: (signal: AbortSignal) => Promise<Tour[]>;
};
const DataContext = createContext<Data | null>(null);

/** The only code here that knows where tours come from. */
function useTours() {
  const value = useContext(DataContext);
  if (!value) throw new Error('useTours needs a DataContext');
  const { data } = useQuery(value.client, `tours/${value.source}`, value.load);
  return data;
}

const TODO = <span className="shrink-0 font-mono text-xs text-muted">to do</span>;

function ListDesign() {
  const tours = useTours();
  return (
    <ul className={cx(CARD, 'm-0 flex list-none flex-col px-3 py-1')}>
      {Array.from({ length: ROWS }, (_, row) => {
        const tour = tours?.[row];
        return (
          <li
            key={row}
            className="flex h-14 items-center gap-3 border-t border-line first:border-t-0"
          >
            {tour ? (
              <>
                <Avatar name={tour.name} />
                <span className="min-w-0 flex-1 truncate text-sm text-product">{tour.name}</span>
                <span className="font-mono text-xs text-muted tabular-nums">{tour.time}</span>
                {tour.shown ? <DoneMark /> : TODO}
              </>
            ) : (
              <Bone class="h-5 w-full" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CardsDesign() {
  const tours = useTours();
  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
      {Array.from({ length: ROWS }, (_, row) => {
        const tour = tours?.[row];
        return (
          <li
            key={row}
            className={cx(CARD, 'flex h-44 flex-col p-3')}
          >
            {tour ? (
              <>
                <span className="font-mono text-xs text-product-accent tabular-nums">{tour.time}</span>
                <span className="mt-1 text-sm leading-snug text-product">{tour.name}</span>
                <span className="mt-auto flex h-5 items-center">{tour.shown ? <DoneMark /> : TODO}</span>
              </>
            ) : (
              <Bone class="size-full" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Wire() {
  return <span aria-hidden className="mx-auto block h-4 w-px bg-product-accent" />;
}

export function SwapTile() {
  const [design, setDesign] = useState<Design>('list');
  const [status, setStatus] = useState('Change either side and see what stays the same.');
  const [server] = useState(createTourServer);

  const connect = (source: Source): Data => ({
    client: new QueryClient(),
    source,
    load: async (signal) =>
      source === 'sample' ? SAMPLE : (await server.list(signal)).slice(0, ROWS),
  });
  const [data, setData] = useState<Data>(() => connect('sample'));

  const hook = useFlash<HTMLDivElement>(data.source);
  const screen = useFlash<HTMLDivElement>(design);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <LilacStage class="flex flex-1 flex-col justify-center">
        <div className={cx(CARD, 'flex flex-wrap items-center justify-between gap-2 px-3 py-2.5')}>
          <Readout>engineering</Readout>
          <Segmented
            label="Data source"
            options={[
              { value: 'sample', label: 'sample data' },
              { value: 'api', label: 'real API' },
            ]}
            value={data.source}
            onChange={(next) => {
              setData(connect(next));
              setStatus(
                next === 'api'
                  ? 'Now it loads from the API. The design didn’t change.'
                  : 'Back to sample data. The design didn’t change.',
              );
            }}
          />
        </div>

        <Wire />
        <div ref={hook} className="mx-auto flex rounded-control">
          <HookPill />
        </div>
        <Wire />

        <div className={cx(CARD, 'flex flex-wrap items-center justify-between gap-2 px-3 py-2.5')}>
          <Readout>design</Readout>
          <Segmented
            label="Design"
            options={[
              { value: 'list', label: 'list' },
              { value: 'cards', label: 'cards' },
            ]}
            value={design}
            onChange={(next) => {
              setDesign(next);
              setStatus('New design, same data. Engineering changed nothing.');
            }}
          />
        </div>
        <div ref={screen} className="mt-2 flex min-h-44 flex-col justify-center rounded-field">
          <DataContext.Provider value={data}>
            {design === 'list' ? <ListDesign /> : <CardsDesign />}
          </DataContext.Provider>
        </div>
      </LilacStage>

      <p role="status" className="m-0 min-h-10 text-sm leading-relaxed text-muted">
        {status}
      </p>
    </div>
  );
}
