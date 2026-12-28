import { SectionLink } from "@/components/site/SectionLink";
import { STORY } from "@/content/story";
import { Page } from "./Page";

/** "Here is one light for each cafe" only makes sense next to the lights, so the page says the same thing without them. */
const asText = (line: string): string => line.replace("Here is one light for each cafe. A menu change", "A menu change");

export function AboutWords() {
  return (
    <Page id="about" title="About">
      {STORY.map((part) => (
        <section key={part.key} aria-labelledby={`about-${part.key}`}>
          <h2 id={`about-${part.key}`}>{part.title}</h2>
          {part.lines.map((line) => (
            <p key={line}>{asText(line)}</p>
          ))}
        </section>
      ))}
      <p>
        <SectionLink id="contact" className="button">
          Contact me
        </SectionLink>
      </p>
    </Page>
  );
}
