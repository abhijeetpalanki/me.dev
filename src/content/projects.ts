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
  /** It can be played in its room. */
  play?: boolean;
  /** How it was built, in three steps. */
  built?: Built;
}
export interface Built {
  problem: string;
  choice: string;
  why: string;
}
/** The three steps of how something was built, in order. */
export const STEPS_BUILT = [["The problem", "problem"], ["My choice", "choice"], ["Why", "why"]] as const;
const LIVE = (n: string) => `https://abhijeetpalanki-${n}.netlify.app`, CODE = (n: string) => `https://github.com/abhijeetpalanki/${n}`;
export const PROJECTS: readonly Project[] = [
  { name: "Sumday", line: "A daily number puzzle.", tech: "Expo, React Native, TypeScript", open: "https://sumday-abhiyourpal.netlify.app", code: CODE("Sumday"), play: true, built: { problem: "Everyone should get the same five puzzles each day, and every one has to be solvable.", choice: "The date itself makes the puzzles, and a solver checks each target first.", why: "There's no server to run, no accounts, and nothing collected about the player." } },
  { name: "Sponsor Radar", line: "Tracks jobs at companies that sponsor visas.", read: "Numbers read Dec 27, 2026.", tech: "Next.js, TypeScript, GraphQL", open: LIVE("sponsor-radar"), code: CODE("sponsor-radar"), play: true, built: { problem: "Which companies hiring frontend engineers really sponsor visas?", choice: "I join public visa filings with 56 job boards every night, and save the result as one file.", why: "A visitor never waits on 56 job boards, and one that fails can't break a page." } },
  { name: "2048", line: "The sliding number game.", tech: "React, Sass", open: LIVE("2048"), code: CODE("2048"), play: true },
  { name: "Muse", line: "14 novels, with story maps and a reader that keeps bookmarks.", tech: "Next.js", open: LIVE("muse-novels"), play: true, built: { problem: "I wanted my novels to feel more real to the reader.", choice: "A 3D scene beside the text changes with the paragraph you're reading.", why: "The scene follows the story, so you never have to stop reading to look for it." } },
  { name: "Shirty", line: "Color a T-shirt in 3D and put a logo on it.", tech: "React Three Fiber, Framer Motion", open: LIVE("shirty"), code: CODE("Shirty"), play: true },
  { name: "Beat Maker", line: "Six pads, six sounds.", tech: "JavaScript", open: LIVE("beatmaker"), code: CODE("Beat-Maker"), play: true },
  { name: "Mapped", line: "Events from history on a world map, with filters and favorites.", tech: "Next.js, TypeScript, Leaflet", open: LIVE("mapped"), code: CODE("Mapped"), play: true },
  { name: "3D Effects", line: "A gallery of 50 small web effects.", tech: "React, Framer Motion, CSS", open: LIVE("3d-effects"), code: CODE("Effects"), play: true },
];
const DRAWERS: readonly (readonly [name: string, line: string, open: string, repo: string | null])[] = [
  ["Entertainment Hub", "Movies and TV.", LIVE("entertainment-hub"), "Entertainment-Hub"], ["Notable", "Notes.", LIVE("notable"), "Notable"], ["Code-Pic", "Pictures of code.", LIVE("codepic"), "Code-Pic"], ["InQUIZitive", "A quiz.", LIVE("inquizitive"), "INQUIZITIVE"], ["Flash-R", "Flash cards.", LIVE("flashr"), "FlashR"],
  ["React Foodie", "Recipes.", "https://abhijeet-palanki-reactfoodie.netlify.app", "React-Foodie"], ["Deliciious", "Recipes.", LIVE("deliciious"), "Deliciious"], ["CodePen", "A code playground.", LIVE("codepen"), "CodePen"], ["Budgetary", "Budgets.", LIVE("budgetary"), "Budgetary"], ["Budget Calculator", "Budgets, built with Angular.", LIVE("ngbudget"), "Budget-Calc"],
  ["CrypTracker", "Coin prices.", LIVE("cryptracker"), null], ["GIF Finder", "Search for GIFs.", LIVE("gif-finder"), "GIF-Finder"], ["WorDictionary", "A dictionary.", LIVE("wordictionary"), "Wordictionary"], ["Quotr", "Quotes.", LIVE("quotr"), "Quotr"], ["Hangman", "The word game.", LIVE("hangman"), "Hangman"],
  ["XOXO", "Tic tac toe.", LIVE("xoxo"), "xoxo"], ["Calendar", "A calendar.", LIVE("calendar"), "Calendar"], ["Tipped", "A tip calculator.", LIVE("tipped"), "Tipped"], ["Hooks", "React hooks shown working.", LIVE("hooks"), "Hooks"], ["JS4Fun", "108 mini projects.", LIVE("js4fun"), "JS4Fun"],
];
/** The smaller ones, a drawer each. */
export const SMALL: readonly Project[] = DRAWERS.map(([name, line, open, repo]) => ({ name, line, open, ...(repo ? { code: CODE(repo) } : {}) }));
/** Sponsor Radar's own numbers: open frontend and full stack roles. Saved here, never fetched. */
export interface Radar { read: string; updated: string; all: number; jobs: readonly (readonly [company: string, roles: number, filings: number])[] }
export const RADAR: Radar = { read: "Dec 27, 2026", updated: "Dec 24, 2026", all: 214, jobs: [["OpenAI", 36, 141], ["Databricks", 12, 429], ["Palantir", 8, 75], ["Robinhood", 6, 149], ["Coinbase", 3, 110], ["Cloudflare", 3, 100]] };
/** The novels in Muse, as its own page lists them. page is how a title is broken up in the big book. Read on December 27, 2026. */
export interface Novel { name: string; kind: string; chapters: number; page: string; soon: boolean }
const SHELF: readonly (readonly [name: string, kind: string, chapters: number, page: string, soon?: boolean])[] = [["Ascension Code", "Fantasy, system", 45, "Ascension\nCode"], ["The Skyball Chronicles", "Sports, system", 50, "The\nSkyball\nChronicles", true], ["Beyond the Boundary", "Sports, system", 30, "Beyond\nthe\nBoundary"], ["Echoes of Eternity", "Fantasy, action", 25, "Echoes\nof\nEternity"], ["Digital Echoes", "Sci-fi, fantasy", 15, "Digital\nEchoes"], ["Algorithm of Destruction", "Sci-fi, AI", 25, "Algorithm\nof\nDestruction"], ["Fame Through Reflection", "Isekai, system", 70, "Fame\nThrough\nReflection", true], ["The Hellbound Exception", "Dark fantasy, supernatural", 15, "The\nHellbound\nException"], ["Beastsworn: The Awakening Pact", "Fantasy, beast taming", 50, "Beast-\nsworn", true], ["Arcane Junction", "Fantasy, action", 24, "Arcane\nJunction"], ["Scripted to Love", "Fantasy, romance", 30, "Scripted\nto Love"], ["Howling Rebirth: Rise", "Fantasy, action", 31, "Howling\nRebirth\nRise"], ["Undying Evolution", "Dark fantasy, dungeon", 40, "Undying\nEvolution"], ["System Reboot", "Fantasy, action", 32, "System\nReboot"]];
export const NOVELS: readonly Novel[] = SHELF.map(([name, kind, chapters, page, soon = false]) => ({ name, kind, chapters, page, soon }));
/** Seven of the events in Mapped's own list. at: column and row on the map of blocks. */
export interface HistoryEvent { year: string; place: string; text: string; at: readonly [column: number, row: number]; under: boolean }
const PINNED: readonly (readonly [year: string, place: string, text: string, at: readonly [number, number], under?: boolean])[] = [["1921", "Toronto", "Insulin was discovered.", [5.2, 1.7]], ["1930", "Uruguay", "The first football World Cup. The hosts won it.", [5.4, 5.9]], ["1967", "Cape Town", "The first human heart transplant.", [10.2, 6.8]], ["1896", "Athens", "The first modern Olympic Games.", [9.6, 2.7]], ["1957", "Baikonur", "Sputnik 1, the first satellite, took off.", [12.2, 1.1], true], ["1947", "Delhi", "India became independent.", [13.2, 3.4]], ["1973", "Sydney", "The Opera House opened.", [15.2, 5.8]]];
export const EVENTS: readonly HistoryEvent[] = PINNED.map(([year, place, text, at, under = false]) => ({ year, place, text, at, under }));
