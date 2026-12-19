'use client';

import { useCallback, useState } from 'react';

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function useSaveTheDateHistory<T>(initialState: T, maxDepth = 30) {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initialState,
    future: [],
  });

  const set = useCallback(
    (next: T | ((prev: T) => T), recordHistory = true) => {
      setHistory((curr) => {
        const resolved =
          typeof next === 'function' ? (next as (prev: T) => T)(curr.present) : next;
        if (!recordHistory) {
          return { ...curr, present: resolved };
        }
        const nextPast = [...curr.past, curr.present].slice(-maxDepth);
        return {
          past: nextPast,
          present: resolved,
          future: [],
        };
      });
    },
    [maxDepth],
  );

  const undo = useCallback(() => {
    setHistory((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      return {
        past: curr.past.slice(0, -1),
        present: previous,
        future: [curr.present, ...curr.future].slice(0, maxDepth),
      };
    });
  }, [maxDepth]);

  const redo = useCallback(() => {
    setHistory((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      return {
        past: [...curr.past, curr.present].slice(-maxDepth),
        present: next,
        future: curr.future.slice(1),
      };
    });
  }, [maxDepth]);

  const reset = useCallback((freshState: T) => {
    setHistory({
      past: [],
      present: freshState,
      future: [],
    });
  }, []);

  return {
    state: history.present,
    set,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    historyDepth: history.past.length,
  };
}
