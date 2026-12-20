import { useEffect, useRef } from 'react';
import { flash } from './flash';

/**
 * Counts updates after the first render and flashes the part on each one.
 *
 * Writes straight to the DOM node instead of to state: storing the count in
 * state would cause the very re-render it is trying to measure.
 */
export function useRenderFlash<T extends HTMLElement>(onCommit?: () => void) {
  const ref = useRef<T>(null);
  const count = useRef(0);
  const latest = useRef(onCommit);

  useEffect(() => {
    latest.current = onCommit;
  });

  useEffect(() => {
    count.current += 1;
    latest.current?.();
    const node = ref.current;
    if (!node) return;
    node.textContent = String(count.current - 1);
    if (count.current === 1) return;
    flash(node.closest('[data-part]'));
  });

  return ref;
}
