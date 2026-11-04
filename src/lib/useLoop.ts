import { useEffect, useRef } from 'react';

/**
 * Chained-timeout driver shared by the self-playing tiles.
 *
 * Each demo describes its sequence with awaited waits; the hook runs it only
 * while the tile is visible and motion is allowed, and tears the whole chain
 * down on exit so scrolling away never leaves a half-finished frame.
 */
export function useLoop(
  run: (wait: (ms: number) => Promise<void>) => Promise<void>,
  active: boolean,
) {
  const latest = useRef(run);
  latest.current = run;

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    void (async () => {
      while (!cancelled) await latest.current(wait);
    })();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [active]);
}
