import { useEffect, useRef } from 'react';

/** Purple means shared data, so anything that receives some glows purple. */
export function flash(node: Element | null) {
  if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const purple = getComputedStyle(node).getPropertyValue('--color-product-accent').trim();
  node.getAnimations().forEach((animation) => {
    if (animation.id === 'flash') animation.cancel();
  });
  node.animate(
    [
      { boxShadow: `0 0 0 2px ${purple}, 0 4px 24px ${purple}40` },
      { boxShadow: `0 0 0 2px ${purple}00, 0 4px 24px ${purple}00` },
    ],
    { duration: 1100, easing: 'ease-out', id: 'flash' },
  );
}

/** Flashes the element when `value` changes, but not when it first arrives. */
export function useFlash<T extends HTMLElement>(value: string | undefined) {
  const ref = useRef<T>(null);
  const previous = useRef(value);
  useEffect(() => {
    if (previous.current !== undefined && previous.current !== value) flash(ref.current);
    previous.current = value;
  }, [value]);
  return ref;
}
