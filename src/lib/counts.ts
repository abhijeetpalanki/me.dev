import { PREVIEW } from "./preview";

/**
 * Private counts: how many visits, tours and resume taps a day has. Nothing about the visitor is sent or kept, and no cookie is set.
 * What happened waits here and goes out once, when the page is left or put away, so it never slows anything down. netlify/counts.mts adds it up.
 */
const COUNTS = process.env.NEXT_PUBLIC_COUNTS === "on" && !PREVIEW;
const NOT_ME = "not-me";

type Step = "started" | "finished" | "read";
interface News {
  visits: number;
  resume: number;
  tours: Record<string, Partial<Record<Step, number>>>;
}
const nothing = (): News => ({ visits: 0, resume: 0, tours: {} });
let news = nothing();
let left = false;

export const countTour = (step: Step, tour = "main"): void => {
  const t = (news.tours[tour] ??= {});
  t[step] = (t[step] ?? 0) + 1;
};
const countVisit = (): void => {
  if (left || document.visibilityState !== "visible") return;
  left = true;
  const [arrival] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (arrival?.type !== "reload") news.visits = 1; // the same visitor again
};
const send = (): void => {
  if ((!news.visits && !news.resume && !Object.keys(news.tours).length) || !navigator.sendBeacon) return;
  try {
    if (navigator.sendBeacon("/tally", JSON.stringify(news))) news = nothing();
  } catch {
    // Someone blocks it. The site works the same.
  }
};
/** The owner opens the site once with /?not-me, and that browser is left out from then on. */
const isOwner = (): boolean => {
  try {
    if (new URLSearchParams(location.search).has(NOT_ME)) localStorage.setItem(NOT_ME, "yes");
    return localStorage.getItem(NOT_ME) === "yes";
  } catch {
    return false;
  }
};

/** Starts counting. Returns how to stop. */
export const startCounting = (): (() => void) | undefined => {
  if (!COUNTS || navigator.webdriver || isOwner()) return;
  const seen = () => (document.visibilityState === "hidden" ? send() : countVisit());
  const tapped = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('a[href$="resume.pdf"]')) news.resume++;
  };
  const opened = (e: Event) => {
    if (e.target instanceof HTMLDetailsElement && e.target.open && e.target.matches(".tour-words")) (news.tours[e.target.dataset.tour ?? "main"] ??= {}).read = 1;
  };
  countVisit();
  document.addEventListener("visibilitychange", seen);
  addEventListener("pagehide", send);
  document.addEventListener("click", tapped, true);
  document.addEventListener("auxclick", tapped, true);
  document.addEventListener("toggle", opened, true);
  return () => {
    document.removeEventListener("visibilitychange", seen);
    removeEventListener("pagehide", send);
    document.removeEventListener("click", tapped, true);
    document.removeEventListener("auxclick", tapped, true);
    document.removeEventListener("toggle", opened, true);
  };
};
