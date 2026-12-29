import { getStore, type Store } from "@netlify/blobs";

/**
 * How often the site was used, as totals for a day. Nothing about a visitor is kept: no address, no cookie, no browser, no time.
 * A month is one small file in this site's own storage at Netlify, which only the two functions beside this file and the owner can open.
 */
export interface Tour {
  started: number;
  finished: number;
  /** Opened as a list in the simple view. */
  read: number;
}
export interface Day {
  visits: number;
  resume: number;
  tours: Record<string, Tour>;
}
type Month = Record<string, Day>;

/** The tours there are. A name that isn't here is left out, so nobody can fill the file with their own words. */
export const TOURS = ["main", "build", "web", "apps"];
const ZONE = "America/New_York";
const TRIES = 12;

export const emptyDay = (): Day => ({ visits: 0, resume: 0, tours: {} });
export const emptyTour = (): Tour => ({ started: 0, finished: 0, read: 0 });
/** The date where the owner lives, as 2026-12-31. */
export const dateOf = (when: Date): string => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(when);
const openStore = (): Store => getStore({ name: "counts", consistency: "strong" });

export const add = (to: Day, more: Day): Day => {
  const tours = { ...to.tours };
  for (const [name, t] of Object.entries(more.tours)) {
    const was = tours[name] ?? emptyTour();
    tours[name] = { started: was.started + t.started, finished: was.finished + t.finished, read: was.read + t.read };
  }
  return { visits: to.visits + more.visits, resume: to.resume + more.resume, tours };
};

const whole = (value: unknown, most: number): number => (typeof value === "number" && Number.isInteger(value) && value > 0 ? Math.min(value, most) : 0);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** What a page says, checked: only known names, only small whole numbers. Null when there is nothing in it to count. */
export const readNews = (text: string): Day | null => {
  let said: unknown;
  try {
    said = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(said)) return null;
  const day: Day = { visits: whole(said.visits, 1), resume: whole(said.resume, 3), tours: {} };
  const tours = isRecord(said.tours) ? said.tours : {};
  for (const name of TOURS) {
    const t = Object.hasOwn(tours, name) ? tours[name] : null;
    if (!isRecord(t)) continue;
    const tour: Tour = { started: whole(t.started, 3), finished: whole(t.finished, 3), read: whole(t.read, 1) };
    if (tour.started + tour.finished + tour.read > 0) day.tours[name] = tour;
  }
  return day.visits + day.resume + Object.keys(day.tours).length > 0 ? day : null;
};

/** Adds to today's totals. Two visitors at the same moment both count: a write only goes through when nobody else wrote in between. */
export const keep = async (news: Day, now = new Date()): Promise<boolean> => {
  const store = openStore();
  const date = dateOf(now);
  const key = date.slice(0, 7);
  for (let i = 0; i < TRIES; i++) {
    const found = await store.getWithMetadata(key, { type: "json" });
    const month: Month = found ? { ...(found.data as Month) } : {};
    month[date] = add(month[date] ?? emptyDay(), news);
    const { modified } = await store.setJSON(key, month, found?.etag ? { onlyIfMatch: found.etag } : { onlyIfNew: true });
    if (modified) return true;
    await new Promise((wait) => setTimeout(wait, 20 + Math.random() * 60 * (i + 1)));
  }
  return false;
};

/** Every day there is, oldest first. */
export const allDays = async (): Promise<[date: string, day: Day][]> => {
  const store = openStore();
  const { blobs } = await store.list();
  const months = await Promise.all(blobs.map(({ key }) => store.get(key, { type: "json" }) as Promise<Month | null>));
  return months.flatMap((month) => Object.entries(month ?? {})).sort(([a], [b]) => (a < b ? -1 : 1));
};
