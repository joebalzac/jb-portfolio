import { ApiError, sleep } from '../production/api';

export type Tour = { id: number; name: string; time: string; shown: boolean };

const SEED: Tour[] = [
  { id: 11, name: 'Annabel Donovan', time: '9:30', shown: false },
  { id: 12, name: 'Marcus Reyes', time: '10:15', shown: true },
  { id: 13, name: 'Priya Okafor', time: '11:00', shown: false },
  { id: 14, name: 'Tomás Lindqvist', time: '1:45', shown: false },
  { id: 15, name: 'Nadia Haddad', time: '3:30', shown: true },
];

export const openTours = (tours: Tour[]) => tours.filter((tour) => !tour.shown);

/** A fake backend with real latency. One per demo, so a reset starts clean. */
export function createTourServer() {
  let tours = SEED.map((tour) => ({ ...tour }));

  return {
    async list(signal: AbortSignal) {
      await sleep(650, signal);
      return tours.map((tour) => ({ ...tour }));
    },

    async markShown(id: number, fail: boolean) {
      await sleep(900);
      if (fail) throw new ApiError('server', 'HTTP 500');
      tours = tours.map((tour) => (tour.id === id ? { ...tour, shown: true } : tour));
    },

    /** Someone else changes the data, so this client's copy is now out of date. */
    changeElsewhere() {
      const target = tours.find((tour) => !tour.shown);
      if (!target) return null;
      tours = tours.map((tour) =>
        tour.id === target.id ? { ...tour, shown: true } : tour,
      );
      return target.name;
    },
  };
}
