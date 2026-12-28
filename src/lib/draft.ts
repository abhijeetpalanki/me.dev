"use client";

import { useSyncExternalStore } from "react";

/** What the visitor typed for a note, in either view. It outlives the form, so nobody loses a note by looking at another section. It's never stored. */
export interface Draft {
  note: string;
  email: string;
}
const EMPTY: Draft = { note: "", email: "" };
let draft = EMPTY;
const readers = new Set<() => void>();

const subscribe = (tell: () => void) => {
  readers.add(tell);
  return () => void readers.delete(tell);
};
export const writeDraft = (change: Partial<Draft>): void => {
  draft = { ...draft, ...change };
  readers.forEach((tell) => tell());
};
export const useDraft = (): Draft => useSyncExternalStore(subscribe, () => draft, () => EMPTY);
