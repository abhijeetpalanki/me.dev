import { useId, useState } from "react";
import { EXPERIENCES, type Job, type Reduction } from "../../constants";
import { haptic } from "../../lib/haptic";

/** Drawn at its old size, then shrinks to its new one as it scrolls into view. */
const ReductionBar = ({ what, percent }: Reduction) => (
  <div>
    <dt className="text-sm text-stone-400">{what}</dt>
    <dd className="mt-1.5 flex items-center gap-3">
      <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-stone-800">
        <span
          className="shrink-bar absolute inset-0 origin-left rounded-full bg-amber"
          style={{ scale: `${1 - percent / 100} 1` }}
        />
      </span>
      <span className="w-[5.5rem] text-sm font-medium text-white tabular-nums">
        {percent}% less
      </span>
    </dd>
  </div>
);

const Team = ({ onshore, offshore }: NonNullable<Job["team"]>) => (
  <div>
    <dt className="text-sm text-stone-400">
      Team of {onshore + offshore}: {onshore} onshore, {offshore} offshore
    </dt>
    <dd aria-hidden="true" className="mt-2 flex flex-wrap gap-1.5">
      {Array.from({ length: onshore + offshore }, (_, i) => (
        <span
          key={i}
          className={`team-dot size-3 rounded-full ${i < onshore ? "bg-amber" : "bg-stone-500"}`}
          style={{ animationRange: `entry ${10 + i * 3}% entry ${45 + i * 3}%` }}
        />
      ))}
    </dd>
  </div>
);

const Row = ({ job, open, onToggle }: { job: Job; open: boolean; onToggle: () => void }) => {
  const id = useId();
  return (
    <li className="rise group/job relative pl-7 lg:pl-10" data-open={open || undefined}>
      {/* The stop on the line. It fills when the job is open. */}
      <span
        aria-hidden="true"
        className="absolute top-8 left-0 size-3 -translate-x-[5.5px] rounded-full border-2 border-stone-500 bg-ground transition-[background-color,border-color,scale] duration-300 ease-spring group-hover/job:scale-125 group-hover/job:border-amber group-data-open/job:scale-125 group-data-open/job:border-amber group-data-open/job:bg-amber lg:top-10"
      />
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            haptic();
            onToggle();
          }}
          className="grid w-full grid-cols-[1fr_auto] items-start gap-x-4 pt-6 text-left transition-[scale] duration-150 active:scale-[0.99] lg:grid-cols-[1fr_2.2fr_auto] lg:gap-x-10 lg:pt-8"
        >
          <span className="col-span-2 text-stone-400 lg:col-span-1">{job.years} </span>
          <span className="text-lg leading-snug font-medium text-white transition-colors duration-200 group-hover/job:text-amber">
            {job.role}, {job.company}
          </span>
          <span
            aria-hidden="true"
            className="relative mt-0.5 size-6 rounded-full border border-stone-600 transition-[rotate,border-color] duration-300 ease-spring group-hover/job:border-amber group-data-open/job:rotate-90"
          >
            <span className="absolute top-1/2 left-1/2 h-0.5 w-2.5 -translate-1/2 rounded bg-stone-200" />
            <span className="absolute top-1/2 left-1/2 h-2.5 w-0.5 -translate-1/2 rounded bg-stone-200 transition-[scale] duration-300 group-data-open/job:scale-y-0" />
          </span>
        </button>
      </h3>
      <div className="pb-6 lg:grid lg:grid-cols-[1fr_2.2fr_1.5rem] lg:gap-x-10 lg:pb-8">
        <div className="lg:col-start-2">
          <p className="mt-2 max-w-[62ch] leading-relaxed text-pretty text-stone-300">
            {job.summary}
          </p>
          {(job.reductions || job.team) && (
            <dl className="mt-4 grid max-w-[62ch] gap-x-8 gap-y-3 sm:grid-cols-2">
              {job.team && <Team {...job.team} />}
              {job.reductions?.map((item) => (
                <ReductionBar key={item.what} {...item} />
              ))}
            </dl>
          )}
          <div id={id} className="drawer" data-open={open || undefined} inert={!open}>
            <div className="overflow-hidden">
              <ul className="drawer-list max-w-[62ch] space-y-2 pt-4 leading-relaxed text-stone-300">
                {job.details.map((detail, i) => (
                  <li
                    key={detail}
                    className="relative pl-5"
                    style={{ transitionDelay: open ? `${80 + i * 55}ms` : "0ms" }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-[0.8em] left-0 h-px w-2.5 bg-amber"
                    />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};

/** Each job opens to show what the work was. The line beside them draws itself as you scroll. */
const Experience = () => {
  const [open, setOpen] = useState<Job["id"] | null>(null);
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="scroll-mt-4 pt-20 lg:pt-32"
    >
      <h2
        id="experience-title"
        className="rise font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
      >
        Experience
      </h2>
      <p className="rise mt-2 text-stone-400">Open a job to see what the work was.</p>
      <div className="relative mt-4 ml-1.5 lg:mt-8">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-stone-800" />
        <span
          aria-hidden="true"
          className="draw-line absolute inset-y-0 left-0 w-px origin-top bg-amber"
        />
        <ol>
          {EXPERIENCES.map((job) => (
            <Row
              key={job.id}
              job={job}
              open={open === job.id}
              onToggle={() => setOpen((current) => (current === job.id ? null : job.id))}
            />
          ))}
        </ol>
      </div>
    </section>
  );
};

export default Experience;
