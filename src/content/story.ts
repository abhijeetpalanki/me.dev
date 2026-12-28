/** The story in About, in the words it is told in. The robot acts out each line, and the simple view shows them as text. */
export interface StoryPart {
  key: string;
  title: string;
  lines: readonly string[];
}
export const STORY: readonly StoryPart[] = [
  {
    key: "who",
    title: "Who I am",
    lines: [
      "I’m Abhijeet Palanki, a frontend tech lead near Atlanta.",
      "I work at Tropical Smoothie Cafe, where my team builds the ordering for nearly 1,800 cafes.",
      "I lead teams, I still write code, and I build AI tools that help us review it.",
    ],
  },
  {
    key: "path",
    title: "How I got here",
    lines: [
      "I studied electronics, then took a master’s in computer science in Bridgeport, Connecticut.",
      "My first jobs were in Arkansas, at Walmart and the Department of Education. Tyler Technologies came next, from Albany, New York.",
      "At Sam’s Club, over a million people a day used what I worked on. Now I’m in Atlanta.",
    ],
  },
  {
    key: "now",
    title: "What I do now",
    lines: [
      "As Tech Lead, Web, App and Kiosk, I’m the only tech lead onshore, leading 12 offshore engineers.",
      "Here is one light for each cafe. A menu change ships once and lands everywhere.",
      "Most of my work is making sure an order goes through on the first tap. The rest is finding out why it didn’t.",
    ],
  },
  {
    key: "make",
    title: "Outside work",
    lines: [
      "I write fantasy and science fiction novels under the name AbhiYourPal.",
      "I model in Blender too, and bringing 3D to the web is one of my favorite challenges.",
    ],
  },
  {
    key: "next",
    title: "What I want next",
    lines: [
      "Next, I want to grow into a Senior Solutions Architect and Forward Deployed Engineer.",
      "I like designing the answer and building it myself.",
      "And I like doing it right beside the people who have the problem.",
    ],
  },
];
