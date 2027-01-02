// Every finished project. The best eight have a room each, the smaller ones a drawer. Checked on December 27, 2026.
export interface Project {
  name: string;
  line: string;
  /** When the numbers in its room were read. Only said next to them. */
  read?: string;
  /** What it is built with. The smaller ones don't say. */
  tech?: string;
  open: string;
  code?: string;
  /** The same as an app, in a web version to try. */
  app?: string;
  /** It can be played in its room. */
  play?: boolean;
  /** How it was built, in three steps. One with an app and a website tells both, the app first. */
  built?: readonly Built[];
}
export interface Built {
  /** Which part this is about. Only said where there are two. */
  of?: string;
  problem: string;
  choice: string;
  why: string;
}
/** The three steps of how something was built, in order. */
export const STEPS_BUILT = [["The problem", "problem"], ["My choice", "choice"], ["Why", "why"]] as const;
/** Every step of how a project was built, in the order it is told. */
export interface Step { of: string; title: string; text: string; at: number }
export const stepsOf = ({ name, built = [] }: Project): readonly Step[] => built.flatMap((b) => STEPS_BUILT.map(([title, key], at) => ({ of: b.of ?? name, title, text: b[key], at })));
const LIVE = (n: string) => `https://abhijeetpalanki-${n}.netlify.app`, CODE = (n: string) => `https://github.com/abhijeetpalanki/${n}`;
export const PROJECTS: readonly Project[] = [
  { name: "Sumday", line: "A daily number puzzle.", tech: "Expo, React Native, TypeScript", open: "https://sumday-abhiyourpal.netlify.app", code: CODE("Sumday"), play: true, built: [{ problem: "Everyone should get the same five puzzles each day, and every one has to be solvable.", choice: "The date itself makes the puzzles, and a solver checks each target first.", why: "There's no server to run, no accounts, and nothing collected about the player." }] },
  { name: "Sponsor Radar", line: "Tracks jobs at companies that sponsor visas.", read: "Numbers read Dec 27, 2026.", tech: "Next.js, TypeScript, GraphQL", open: LIVE("sponsor-radar"), code: CODE("sponsor-radar"), play: true, built: [{ problem: "Which companies hiring frontend engineers really sponsor visas?", choice: "I join public visa filings with 56 job boards every night, and save the result as one file.", why: "A visitor never waits on 56 job boards, and one that fails can't break a page." }] },
  { name: "2048", line: "The sliding number game.", tech: "React, Sass", open: LIVE("2048"), code: CODE("2048"), play: true },
  { name: "AbhiYourPal Originals", line: "14 novels, with story maps and a reader that keeps bookmarks.", tech: "Expo, React Native, Next.js", open: "https://abhiyourpal-originals.netlify.app", app: "https://abhiyourpal-originals-app.netlify.app", play: true, built: [{ of: "the app", problem: "A novel should open with no signal, and still get corrected chapters.", choice: "All 14 books are inside the app, and it swaps in a newer one only when nobody has it open.", why: "Reading never waits for the internet, and your place follows the new text." }, { of: "the website", problem: "I wanted my novels to feel more real to the reader.", choice: "A 3D scene beside the text changes with the paragraph you're reading.", why: "The scene follows the story, so you never have to stop reading to look for it." }] },
  { name: "Shirty", line: "Color a T-shirt in 3D and put a logo on it.", tech: "React Three Fiber, Framer Motion", open: LIVE("shirty"), code: CODE("Shirty"), play: true },
  { name: "Beat Maker", line: "Six pads, six sounds.", tech: "JavaScript", open: LIVE("beatmaker"), code: CODE("Beat-Maker"), play: true },
  { name: "Mapped", line: "Events from history on a world map, with filters and favorites.", tech: "Next.js, TypeScript, Leaflet", open: LIVE("mapped"), code: CODE("Mapped"), play: true },
  { name: "3D Effects", line: "A gallery of 50 small web effects.", tech: "React, Framer Motion, CSS", open: LIVE("3d-effects"), code: CODE("Effects"), play: true },
];
const DRAWERS: readonly (readonly [name: string, line: string, open: string, repo: string | null])[] = [
  ["Notable", "Notes.", LIVE("notable"), "Notable"], ["Code-Pic", "Pictures of code.", LIVE("codepic"), "Code-Pic"], ["InQUIZitive", "A quiz.", LIVE("inquizitive"), "INQUIZITIVE"], ["Flash-R", "Flash cards.", LIVE("flashr"), "FlashR"],
  ["CodePen", "A code playground.", LIVE("codepen"), "CodePen"], ["Budgetary", "Budgets.", LIVE("budgetary"), "Budgetary"], ["Budget Calculator", "Budgets, built with Angular.", LIVE("ngbudget"), "Budget-Calc"],
  ["WorDictionary", "A dictionary.", LIVE("wordictionary"), "Wordictionary"], ["Quotr", "Quotes.", LIVE("quotr"), "Quotr"], ["Hangman", "The word game.", LIVE("hangman"), "Hangman"],
  ["XOXO", "Tic tac toe.", LIVE("xoxo"), "xoxo"], ["Calendar", "A calendar.", LIVE("calendar"), "Calendar"], ["Tipped", "A tip calculator.", LIVE("tipped"), "Tipped"], ["Hooks", "React hooks shown working.", LIVE("hooks"), "Hooks"], ["JS4Fun", "108 mini projects.", LIVE("js4fun"), "JS4Fun"],
];
/** The smaller ones, a drawer each. */
export const SMALL: readonly Project[] = DRAWERS.map(([name, line, open, repo]) => ({ name, line, open, ...(repo ? { code: CODE(repo) } : {}) }));
/** Sponsor Radar's own numbers: open frontend and full stack roles. Saved here, never fetched. */
export interface Radar { read: string; updated: string; all: number; jobs: readonly (readonly [company: string, roles: number, filings: number])[] }
export const RADAR: Radar = { read: "Dec 27, 2026", updated: "Dec 24, 2026", all: 214, jobs: [["OpenAI", 36, 141], ["Databricks", 12, 429], ["Palantir", 8, 75], ["Robinhood", 6, 149], ["Coinbase", 3, 110], ["Cloudflare", 3, 100]] };
/** The novels in AbhiYourPal Originals, as its own page lists them. page is how a title is broken up in the big book. Read on January 2, 2027. */
export interface Novel { name: string; kind: string; chapters: number; page: string }
const SHELF: readonly (readonly [name: string, kind: string, chapters: number, page: string])[] = [["Ascension Code", "Fantasy, system", 45, "Ascension\nCode"], ["The Skyball Chronicles", "Sports, system", 39, "The\nSkyball\nChronicles"], ["Beyond the Boundary", "Sports, system", 34, "Beyond\nthe\nBoundary"], ["Echoes of Eternity", "Fantasy, action", 22, "Echoes\nof\nEternity"], ["Digital Echoes", "Sci-fi, fantasy", 18, "Digital\nEchoes"], ["Algorithm of Destruction", "Sci-fi, AI", 24, "Algorithm\nof\nDestruction"], ["Fame Through Reflection", "Isekai, system", 36, "Fame\nThrough\nReflection"], ["The Hellbound Exception", "Dark fantasy, supernatural", 17, "The\nHellbound\nException"], ["Beastsworn: The Awakening Pact", "Fantasy, beast taming", 42, "Beast-\nsworn"], ["Arcane Junction", "Fantasy, action", 24, "Arcane\nJunction"], ["Scripted to Love", "Fantasy, romance", 33, "Scripted\nto Love"], ["Howling Rebirth: Rise", "Fantasy, action", 31, "Howling\nRebirth\nRise"], ["Undying Evolution", "Dark fantasy, dungeon", 35, "Undying\nEvolution"], ["System Reboot", "Fantasy, action", 24, "System\nReboot"]];
export const NOVELS: readonly Novel[] = SHELF.map(([name, kind, chapters, page]) => ({ name, kind, chapters, page }));
/** Seven of the events in Mapped's own list. at: column and row on the map of blocks. */
export interface HistoryEvent { year: string; place: string; text: string; at: readonly [column: number, row: number]; under: boolean }
const PINNED: readonly (readonly [year: string, place: string, text: string, at: readonly [number, number], under?: boolean])[] = [["1921", "Toronto", "Insulin was discovered.", [5.2, 1.7]], ["1930", "Uruguay", "The first football World Cup. The hosts won it.", [5.4, 5.9]], ["1967", "Cape Town", "The first human heart transplant.", [10.2, 6.8]], ["1896", "Athens", "The first modern Olympic Games.", [9.6, 2.7]], ["1957", "Baikonur", "Sputnik 1, the first satellite, took off.", [12.2, 1.1], true], ["1947", "Delhi", "India became independent.", [13.2, 3.4]], ["1973", "Sydney", "The Opera House opened.", [15.2, 5.8]]];
export const EVENTS: readonly HistoryEvent[] = PINNED.map(([year, place, text, at, under = false]) => ({ year, place, text, at, under }));
