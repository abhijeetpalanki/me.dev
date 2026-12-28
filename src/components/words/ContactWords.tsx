import { PERSON } from "@/content/site";
import { CopyEmail } from "./CopyEmail";
import { NoteForm } from "./NoteForm";
import { Page } from "./Page";

export function ContactWords() {
  return (
    <Page id="contact" title="Contact" lead="Email is the best way to reach me.">
      <ul className="ways">
        <li>
          <span>Email</span>
          <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
          <CopyEmail />
        </li>
        <li>
          <span>LinkedIn</span>
          <a href={PERSON.linkedin} target="_blank" rel="me noopener">
            in/abhijeetpalanki<span className="sr"> (opens in a new tab)</span>
          </a>
        </li>
        <li>
          <span>GitHub</span>
          <a href={PERSON.github} target="_blank" rel="me noopener">
            abhijeetpalanki<span className="sr"> (opens in a new tab)</span>
          </a>
        </li>
        <li>
          <span>Resume</span>
          <a href={PERSON.resume} target="_blank" rel="noopener">
            PDF, one page<span className="sr"> (opens in a new tab)</span>
          </a>
        </li>
      </ul>
      <h2>Write a note</h2>
      <NoteForm />
    </Page>
  );
}
