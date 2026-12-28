import { PERSON } from "@/content/site";
import { Controls } from "./Controls";
import { SectionLink } from "./SectionLink";

/** Their name, their links and the view switch, on every page and in both views. */
export function Header() {
  return (
    <header className="head">
      <div className="who">
        <p className="name">
          <SectionLink id="home">{PERSON.name}</SectionLink>
        </p>
        <p className="role">{PERSON.role}</p>
        <nav aria-label="Links">
          <ul className="links">
            <li>
              <a href={PERSON.resume} target="_blank" rel="noopener">
                Resume<span className="sr"> (PDF, opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={PERSON.github} target="_blank" rel="me noopener">
                GitHub<span className="sr"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={PERSON.linkedin} target="_blank" rel="me noopener">
                LinkedIn<span className="sr"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <Controls />
    </header>
  );
}
