"use client";

import { useSyncExternalStore } from "react";

/** Whether everything that moves by itself in 3D is on hold. */
let paused = false;
const listeners = new Set<() => void>();

export const isPaused = (): boolean => paused;
export const setPaused = (on: boolean): void => {
  paused = on;
  listeners.forEach((tell) => tell());
};
export const onPaused = (tell: () => void): (() => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
export const usePaused = (): boolean => useSyncExternalStore(onPaused, isPaused, () => false);
