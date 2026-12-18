import { useEffect, useRef } from 'react';

/**
 * Counts updates after the first render and flashes the counter on each one.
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const style = getComputedStyle(node);
    node.animate(
      [
        {
          backgroundColor: style.getPropertyValue('--color-accent').trim(),
          color: style.getPropertyValue('--color-bg').trim(),
        },
        { backgroundColor: 'transparent', color: style.color },
      ],
      { duration: 800, easing: 'ease-out' },
    );
  });

  return ref;
}
