export interface Job {
  /** The year on the step, and the key a skill uses to say where it was used. */
  year: string;
  /** How long it lasted, which sets how long its step is. The ground has none. */
  months?: number;
  role: string;
  place: string;
  /** The same place in a word or two, for a button or a sign. */
  short: string;
  dates: string;
  text: string;
  /** What else was done there, from the resume. Only the written version shows these. */
  more: readonly string[];
  /** The armor the robot picks up on this step. */
  part?: string;
}

/** Titles, employers and dates follow LinkedIn. */
export const JOBS: readonly Job[] = [
  { year: "2016", role: "M.S., Computer Science", place: "University of Bridgeport", short: "Bridgeport", dates: "2016", text: "Where the climb starts, with a bare frame and no armor yet.", more: [] },
  { year: "2017", months: 18, role: "Programmer Analyst", place: "Walmart Global Tech", short: "Walmart", dates: "Jan 2017 to Jun 2018", text: "Built Angular and TypeScript apps that had to pass coverage gates.", more: ["Used lazy loading and ahead-of-time compilation in single-page apps.", "Worked in Agile teams with business users and vendors, through acceptance testing."], part: "boots and shins" },
  { year: "2018", months: 29, role: "Software Engineer", place: "Arkansas Department of Education", short: "State of Arkansas", dates: "Aug 2018 to Dec 2020", text: "Set up one sign-on that opens two apps, MySped and MyAdmin.", more: ["Made pages ready to use 30% sooner.", "Cut manual testing cycles by 25%."], part: "thighs and hips" },
  { year: "2020", months: 41, role: "Software Engineer", place: "Tyler Technologies", short: "Tyler", dates: "Dec 2020 to Apr 2024", text: "Cut deployment time by 30% with Docker and Kubernetes.", more: ["Moved public portals to Next.js, so pages showed their first content 25% faster.", "Helped build C# web APIs, led code reviews and mentored junior engineers."], part: "chest" },
  { year: "2024", months: 21, role: "Senior Software Engineer", place: "Sam's Club (Walmart)", short: "Sam's Club", dates: "May 2024 to Jan 2026", text: "Cut regression run time by 40% by running tests in parallel.", more: ["Made screens render faster for more than a million people a day.", "Built a product catalog tool with OpenAI and Pinecone, and native modules for React Native."], part: "shoulders, arms and hands" },
  { year: "2026", months: 11, role: "Tech Lead, Web, App and Kiosk", place: "Tropical Smoothie Cafe", short: "Tropical Smoothie", dates: "Feb 2026 to now", text: "The only onshore tech lead, leading 12 offshore engineers across web, app and kiosk.", more: ["Leads the ordering experience, from menu and cart to checkout, rewards and group ordering.", "Set the quality standard: full test coverage on changed code, and daily code review.", "Built Frond, a Claude Code plugin the team uses from code to deployment, for stories, bugs, escaped defects and accessibility."], part: "helmet" },
];

export const SCHOOL = [
  { degree: "M.S., Computer Science", place: "University of Bridgeport", year: "2016" },
  { degree: "B.Tech., Electronics and Communication", place: "SRM University", year: "2015" },
] as const;
