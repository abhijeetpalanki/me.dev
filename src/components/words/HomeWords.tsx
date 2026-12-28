import Image from "next/image";

import { SectionLink } from "@/components/site/SectionLink";
import { JOBS } from "@/content/jobs";
import { PROJECTS, SMALL } from "@/content/projects";
import { CERTIFICATE, PERSON } from "@/content/site";
import { STORY } from "@/content/story";
import { TOLD } from "@/content/told";
import robot from "@/images/robot.webp";
import { Page } from "./Page";

const now = JOBS[JOBS.length - 1];

export function HomeWords() {
  return (
    <Page id="home" title={`${PERSON.name}, ${PERSON.role}`} lead={STORY[0].lines[1]}>
      <div className="intro">
        <div>
          <p>{STORY[0].lines[2]}</p>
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
