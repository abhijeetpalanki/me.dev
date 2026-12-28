import { JOBS, SCHOOL } from "@/content/jobs";
import { PERSON } from "@/content/site";
import { skillsAt } from "@/content/skills";
import { Page } from "./Page";

/** The newest first, like a resume. The first step of the climb is the university, which has a list of its own. */
const jobs = JOBS.slice(1).reverse();

export function JobsWords() {
  return (
    <Page id="jobs" title="Jobs" lead="Where I have worked, the newest first.">
      <ol className="timeline">
        {jobs.map((job) => (
          <li key={job.year}>
            <p className="when">{job.dates}</p>
            <h2>{job.role}</h2>
            <p className="where">{job.place}</p>
            <ul>
              <li>{job.text}</li>
              {job.more.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="used">Main skills there: {skillsAt(job.year)}.</p>
          </li>
        ))}
      </ol>
      <h2>Education</h2>
      <ul className="plain">
        {SCHOOL.map((s) => (
          <li key={s.degree}>
            <strong>{s.degree}</strong>, {s.place}, {s.year}
          </li>
        ))}
      </ul>
      <p>
        <a className="button" href={PERSON.resume} target="_blank" rel="noopener">
          Read my resume (PDF)<span className="sr"> (opens in a new tab)</span>
        </a>
      </p>
    </Page>
  );
}
