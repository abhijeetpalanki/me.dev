import { add, allDays, dateOf, emptyDay, type Day } from "../counts.mts";

const NAMES: Record<string, string> = { main: "One-minute tour", build: "Build tour", web: "Web tour", apps: "Apps tour" };
const DAY = 86_400_000;
const pretty = (date: string, year = false): string => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", ...(year && { year: "numeric" }) }).format(new Date(`${date}T00:00:00Z`));
const sum = (days: [string, Day][]): Day => days.reduce((all, [, day]) => add(all, day), emptyDay());
const lines = ({ visits, resume, tours }: Day): string[] => [
  `Visits: ${visits}`,
  ...Object.entries(NAMES).map(([key, name]) => {
    const t = tours[key] ?? { started: 0, finished: 0, read: 0 };
    return `${name}: ${t.started} started, ${t.finished} finished, ${t.read} read in Simple view`;
  }),
  `Resume opened: ${resume}`,
];

/** The seven days before today, the seven before those, and everything so far. */
export const report = (days: [string, Day][], now: Date): { subject: string; note: string } => {
  const noon = Date.parse(`${dateOf(now)}T12:00:00Z`);
  const back = (n: number) => new Date(noon - n * DAY).toISOString().slice(0, 10);
  const between = (from: string, to: string) => sum(days.filter(([date]) => date >= from && date <= to));
  const week = between(back(7), back(1));
  const before = between(back(14), back(8));
  const span = `${pretty(back(7))} to ${pretty(back(1))}`;
  return {
    subject: `Your site this week: ${week.visits} ${week.visits === 1 ? "visit" : "visits"}`,
    note: [span, ...lines(week), "", "The week before", ...lines(before), "", days.length ? `Since ${pretty(days[0][0], true)}` : "Nothing counted yet", ...(days.length ? lines(sum(days)) : []), "", "To leave a phone or laptop of yours out of the counts, open your site on it once with /?not-me at the end."].join("\n"),
  };
};

/** Every Monday morning the totals go to the owner the way a visitor's note does: through the form on this site, which Netlify mails on. */
const weekly = async (): Promise<Response> => {
  const { subject, note } = report(await allDays(), new Date());
  const answer = await fetch(`${process.env.URL}/__forms.html`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "form-name": "note", subject, email: "", note, website: "" }).toString(),
  });
  if (!answer.ok) throw new Error(`The weekly counts were not taken in: ${answer.status}`);
  return new Response(null, { status: 204 });
};
export default weekly;

// Mondays at 13:00 UTC: 8 in the morning in Atlanta, 9 in summer.
export const config = { schedule: "0 13 * * 1" };
