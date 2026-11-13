import { useSyncExternalStore } from 'react';

/**
 * App-wide state in about thirty lines.
 *
 * The store lives outside React, so any component can read it without a
 * provider being threaded down to it. `useStore` subscribes to one slice and
 * re-renders only when that slice changes, which is what keeps a widely read
 * store cheap as the number of readers grows.
 */
export type Store<S> = {
  get: () => S;
  set: (update: Partial<S> | ((state: S) => Partial<S>)) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createStore<S extends object>(initial: S): Store<S> {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    get: () => state,
    set: (update) => {
      const patch = typeof update === 'function' ? update(state) : update;
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Selected values are compared with Object.is, so select primitives or
 * references the store already holds. A selector that builds a new object
 * on every call would re-render on every change.
 */
export function useStore<S, T>(store: Store<S>, selector: (state: S) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}
