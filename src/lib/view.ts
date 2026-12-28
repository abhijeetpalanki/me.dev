"use client";

import { useSyncExternalStore } from "react";

/** "live" is the 3D view. "words" is the simple view: the same story as a page to read. */
export type View = "live" | "words";

const KEY = "view";
const listeners = new Set<() => void>();
const root = () => document.documentElement;
const changed = () => listeners.forEach((tell) => tell());

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
const readView = (): View => (root().dataset.view === "live" ? "live" : "words");
const serverView = (): View => "words";

/** Which view is on. The page starts in the simple one, and a few lines in the head switch it before anything is painted. */
export const useView = (): View => useSyncExternalStore(subscribe, readView, serverView);

/** A part of the 3D code didn't arrive. Only a fresh page asks for it again. */
let stale = false;

/** Switches the view and remembers it on this device. */
export const chooseView = (view: View): void => {
  try {
    localStorage.setItem(KEY, view === "live" ? "3d" : "simple");
  } catch {
    // A browser that keeps nothing still switches, it only won't remember.
  }
  if (view === "live" && stale && navigator.onLine) return location.reload();
  root().dataset.view = view;
  delete root().dataset.ready;
  changed();
};

/** The 3D can't run here. The simple view opens and the button that offers 3D goes away. */
export const giveUp3D = (): void => {
  root().dataset.view = "words";
  root().dataset.gl = "no";
  delete root().dataset.ready;
  changed();
};

/** The 3D takes too long this time. The simple view opens, and nothing is remembered, so the next visit tries again. */
export const leaveLive = (): void => {
  root().dataset.view = "words";
  delete root().dataset.ready;
  changed();
};

/** The 3D code didn't arrive: no network, or a newer version of the site is out. */
export const miss3D = (): void => {
  stale = true;
  leaveLive();
};

/**
 * Runs in the head, before the first paint. 3D needs WebGL 2. Someone whose device asks for less motion starts in the simple view,
 * and so does a very low window, like a laptop zoomed in to 400%, unless they chose 3D here before.
 */
export const VIEW_SCRIPT = `(function(d){var c=null,q=location.hash.slice(1);try{c=localStorage.getItem("${KEY}")}catch(e){}var g=!!window.WebGL2RenderingContext,m=matchMedia("(prefers-reduced-motion: reduce)").matches,l=top===self&&innerHeight>0&&innerHeight<300;d.dataset.gl=g?"yes":"no";d.dataset.view=g&&(c==="3d"||(c!=="simple"&&!m&&!l))?"live":"words";if(d.dataset.single)d.dataset.section=/^(jobs|skills|projects|about|contact)$/.test(q)?q:"home"})(document.documentElement)`;
