import Image from "next/image";
import type { ReactNode } from "react";

import { SectionLink } from "@/components/site/SectionLink";
import { JOBS } from "@/content/jobs";
import { PROJECTS, SMALL } from "@/content/projects";
import { CERTIFICATE, PERSON } from "@/content/site";
import { STORY } from "@/content/story";
import { TOLD } from "@/content/told";
import { TOURS, TOUR_BUTTON, type TourId } from "@/content/tour";
import robot from "@/images/robot.webp";
import { Page } from "./Page";

const now = JOBS[JOBS.length - 1];
const openProject = (name: string) => {
  const project = PROJECTS.find((p) => p.name === name);
  return (
    <>
      {project?.app ? (
        <a href={project.app} target="_blank" rel="noopener">
          Try the app<span className="sr">, {name} (opens in a new tab)</span>
        </a>
      ) : null}
      <a href={project?.open} target="_blank" rel="noopener">
        Open {name}
        <span className="sr"> (opens in a new tab)</span>
      </a>
      <SectionLink id="projects">All my projects</SectionLink>
    </>
  );
};
/** Where each stop of a tour leads. */
const LINKS: Record<string, ReactNode> = {
  job: <SectionLink id="jobs">All my jobs</SectionLink>,
  frond: <SectionLink id="jobs">All my jobs</SectionLink>,
  catalog: <SectionLink id="skills">All my skills</SectionLink>,
  people: <SectionLink id="about">More about me</SectionLink>,
  skills: <SectionLink id="skills">All my skills</SectionLink>,
  project: openProject("Sponsor Radar"),
  ordering: <SectionLink id="jobs">All my jobs</SectionLink>,
  speed: <SectionLink id="skills">All my skills</SectionLink>,
  tests: <SectionLink id="skills">All my skills</SectionLink>,
  muse: openProject("AbhiYourPal Originals"),
  native: <SectionLink id="skills">All my skills</SectionLink>,
  sumday: openProject("Sumday"),
  finish: (
    <>
      <a href={PERSON.resume} target="_blank" rel="noopener">
        Resume<span className="sr"> (PDF, opens in a new tab)</span>
      </a>
      <SectionLink id="contact">Write to me</SectionLink>
    </>
  ),
};

export function HomeWords({ tour = "main" }: { tour?: TourId }) {
  const [start, ...stops] = TOURS[tour].stops;
  return (
    <Page id="home" title={`${PERSON.name}, ${PERSON.role}`} lead={STORY[0].lines[1]}>
      <div className="intro">
        <div>
          <p>{STORY[0].lines[2]}</p>
          <details className="tour-words" data-tour={tour}>
            <summary className="button">{TOUR_BUTTON}</summary>
            <p className="tour-lead">{start.lines[0]}</p>
            <ol>
              {stops.map(({ key, title, lines, plain }) => (
                <li key={key}>
                  <h2>{title}</h2>
                  {(plain ?? lines).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  <p className="tour-links">{LINKS[key]}</p>
                </li>
              ))}
            </ol>
          </details>
          <dl className="facts">
            <div>
              <dt>Now</dt>
              <dd>
                {now.role}, {now.place}
              </dd>
            </div>
            <div>
              <dt>Works with</dt>
              <dd>React, Next.js, React Native, TypeScript and Node.js</dd>
            </div>
            <div>
              <dt>Certified</dt>
              <dd>
                {CERTIFICATE.name} ({CERTIFICATE.code}), {CERTIFICATE.by}, {CERTIFICATE.year}
              </dd>
            </div>
            <div>
              <dt>Lives near</dt>
              <dd>{PERSON.place}</dd>
            </div>
          </dl>
        </div>
        <Image src={robot} alt="A white, black and gold robot with a friendly lit face, waving" sizes="(min-width: 800px) 300px, 60vw" placeholder="blur" />
      </div>
      <h2>Outside work</h2>
      <ul className="lines">
        <li>{TOLD.chest.line}</li>
        <li>{TOLD.whole.line}</li>
        <li>{TOLD.hand.line}</li>
        <li>{TOLD.legs.line}</li>
      </ul>
      <h2>Where to go</h2>
      <ul className="doors">
        <li>
          <SectionLink id="jobs">Jobs</SectionLink>
          <p>{JOBS.length - 1} jobs since 2017, from Walmart to Tropical Smoothie Cafe.</p>
        </li>
        <li>
          <SectionLink id="skills">Skills</SectionLink>
          <p>My skills, and the jobs where I used the main ones.</p>
        </li>
        <li>
          <SectionLink id="projects">Projects</SectionLink>
          <p>{PROJECTS.length + SMALL.length} finished projects, all live.</p>
        </li>
        <li>
          <SectionLink id="about">About</SectionLink>
          <p>How I got here, and what I want next.</p>
        </li>
        <li>
          <SectionLink id="contact">Contact</SectionLink>
          <p>Email, LinkedIn, GitHub and my resume.</p>
        </li>
      </ul>
    </Page>
  );
}
