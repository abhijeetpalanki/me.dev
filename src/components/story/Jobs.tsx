import { useRef } from "react";
import { CERTIFICATION, EDUCATION, EXPERIENCES, type Job } from "../../constants";
import type { SceneState } from "../../hooks/useSceneState";
import { haptic } from "../../lib/haptic";
import type { CoreScene } from "../../scene/CoreScene";
import ExternalLink from "../ExternalLink";
import Segments from "../Segments";
import Step from "./Step";

interface JobsProps {
  stepRef: (element: HTMLElement | null) => void;
  scene: CoreScene | null;
  state: SceneState;
  /** Scrolls to the part of the step where this drawer is the open one. */
  onPick: (index: number) => void;
}

const DRAWERS = [
  ...EXPERIENCES.map((job, value) => ({
    value,
    text: job.drawer.year,
    label: `${job.company}, ${job.years}`,
  })),
  { value: EXPERIENCES.length, text: "Study", label: "Education and certification" },
];

const Heading = ({ children }: { children: string }) => (
  <h3 className="mt-0.5 text-lg leading-snug font-medium text-white lg:text-xl">{children}</h3>
);

const Details = ({ job }: { job: Job }) => (
  <ul className="space-y-1.5 text-[15px] leading-normal text-stone-300">
    {job.details.map((detail) => (
      <li key={detail} className="relative pl-5">
        <span aria-hidden="true" className="absolute top-[0.7em] left-0 h-px w-2.5 bg-amber" />
        {detail}
      </li>
    ))}
  </ul>
);

const Study = () => (
  <>
    <p className="text-stone-400">2015 to now</p>
    <Heading>Education and certification</Heading>
    <ul className="mt-2 space-y-1.5 text-[15px] leading-normal text-stone-300">
      {EDUCATION.map((item) => (
        <li key={item.degree}>
          {item.degree}, {item.school}, {item.year}
        </li>
      ))}
      <li>
        {CERTIFICATION.name}, {CERTIFICATION.issuer}, {CERTIFICATION.date}
      </li>
    </ul>
    <ExternalLink href={CERTIFICATION.url}>Verify on Credly</ExternalLink>
  </>
);

/**
 * Experience, told by a chest of drawers. Scrolling, tapping a drawer or picking a year opens it. The text
 * beside it is ordinary text that stays put. Where the window has no room for the finer points
 * next to the drawers, they open in a sheet of their own.
 */
const Jobs = ({ stepRef, scene, state, onPick }: JobsProps) => {
  const sheet = useRef<HTMLDialogElement>(null);
  const open = EXPERIENCES[state.job] as Job | undefined;

  return (
    <Step
      id="experience"
      length="jobs"
      land={0.18}
      wide
      labelledBy="experience-title"
      stepRef={stepRef}
      controls={
        <Segments
          label="Open a drawer"
          compact
          options={DRAWERS}
          value={state.job}
          onChange={onPick}
          onPoint={(index) => scene?.pointJob(index ?? -1)}
        />
      }
    >
      <h2
        id="experience-title"
        className="font-display text-xl font-semibold tracking-tight text-white lg:text-3xl"
      >
        Experience
      </h2>
      {/* Every job sits in the same cell, so the tallest one sets the height and the scene never shifts. */}
      <div className="mt-1 grid lg:mt-3">
        {EXPERIENCES.map((job, i) => (
          <article key={job.id} className="job-text" data-open={state.job === i || undefined}>
            <p className="text-stone-400">{job.years}</p>
            <Heading>{`${job.role}, ${job.company}`}</Heading>
            <p className="mt-1.5 text-[15px] leading-normal text-pretty text-stone-300">
              {job.summary}
            </p>
            <div className="mt-3 hidden roomy:block">
              <Details job={job} />
            </div>
          </article>
        ))}
        <article
          className="job-text"
          data-open={state.job === EXPERIENCES.length || undefined}
          inert={state.job !== EXPERIENCES.length}
        >
          <Study />
        </article>
      </div>
      <div className="h-11 roomy:hidden">
        {open && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              haptic();
              sheet.current?.showModal();
            }}
            className="text-link gap-2 text-sm"
          >
            <span className="underline-draw">More about this job</span>
          </button>
        )}
      </div>

      <dialog
        ref={sheet}
        aria-label={open ? `${open.role}, ${open.company}` : undefined}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="sheet"
      >
        {open && (
          <div className="p-6">
            <p className="text-stone-400">{open.years}</p>
            <Heading>{`${open.role}, ${open.company}`}</Heading>
            <p className="mt-2 leading-relaxed text-pretty text-stone-300">{open.summary}</p>
            <div className="mt-4">
              <Details job={open} />
            </div>
            <button
              type="button"
              onClick={() => sheet.current?.close()}
              className="button mt-5 w-full bg-white text-stone-900"
            >
              Close
            </button>
          </div>
        )}
      </dialog>
    </Step>
  );
};

export default Jobs;
