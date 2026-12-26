import { useCallback, useRef, useState, type FocusEvent, type ReactNode } from "react";
import {
  HEADLINE_TITLE,
  HERO_CONTENT,
  LAYERS,
  NAME,
  PROJECTS,
  RESUME,
  type Project,
} from "../constants";
import { useSceneMode } from "../hooks/useSceneMode";
import awakeLandscape from "../assets/stills/awake-landscape.webp";
import awakePortrait from "../assets/stills/awake-portrait.webp";
import openLandscape from "../assets/stills/open-landscape.webp";
import openPortrait from "../assets/stills/open-portrait.webp";
import stillApart from "../assets/stills/apart.webp";
import stillMerged from "../assets/stills/merged.webp";
import Stage, { type StageStatus } from "./Stage";

interface StepProps {
  id?: string;
  /** How much scrolling the step gets while the story runs. */
  length: "short" | "medium" | "long";
  last?: boolean;
  labelledBy: string;
  stepRef: (element: HTMLElement | null) => void;
  children: ReactNode;
}

// Each step is one screen taller than its share of the scroll and overlaps the next by that much, so its
// caption stays pinned for the whole step. Full class names, because Tailwind reads them from the source.
const LENGTH: Record<StepProps["length"], string> = {
  short: "live:h-[250lvh]",
  medium: "live:h-[280lvh]",
  long: "live:h-[400lvh]",
};

/** Keyboard focus can land in a caption that has faded out. Bring its step into view. */
const revealOnFocus = (event: FocusEvent<HTMLElement>): void => {
  const step = event.currentTarget;
  if (document.documentElement.dataset.scene !== "live") return;
  if (step.hasAttribute("data-shown") || !event.target.matches(":focus-visible")) return;
  const top = step.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top + window.innerHeight * 0.4 });
};

const Step = ({ id, length, last = false, labelledBy, stepRef, children }: StepProps) => (
  <article
    ref={stepRef}
    aria-labelledby={labelledBy}
    onFocusCapture={revealOnFocus}
    className={`group relative live:pointer-events-none ${LENGTH[length]} ${last ? "" : "live:-mb-[100lvh]"}`}
  >
    {/* Links to a step land a little way in, once the devices have settled. */}
    {id && <span id={id} className="absolute top-0 live:top-[34lvh]" />}
    <div className="px-6 py-12 sm:px-10 live:sticky live:top-0 live:flex live:h-svh live:items-start live:py-0 live:pt-14 live:landscape:items-center live:landscape:pt-0 lg:px-16">
      <div className="caption mx-auto w-full max-w-2xl live:mx-0 live:landscape:w-[29%] live:landscape:max-w-md live:group-data-shown:pointer-events-auto">
        {children}
      </div>
    </div>
  </article>
);

const Still = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => (
  <img
    src={src}
    alt={alt}
    width={1200}
    height={750}
    loading="lazy"
    decoding="async"
    className={`mb-6 h-auto w-full rounded-2xl live:hidden ${className}`}
  />
);

const ProjectCaption = ({ project }: { project: Project }) => (
  <>
    <Still src={project.still} alt={project.stillAlt} />
    <h3
      id={`${project.id}-name`}
      className="font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
    >
      {project.name}
    </h3>
    <p className="mt-1 text-amber">{project.tagline}</p>
    <p className="mt-3 text-[15px] leading-normal text-pretty text-stone-300 lg:text-base lg:leading-relaxed">
      {project.description}
    </p>
    <p className="mt-3 text-sm text-stone-400">{project.technologies.join(", ")}</p>
    <p className="mt-2 flex gap-6 text-sm">
      {project.live && (
        <a
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.name} live site (opens in a new tab)`}
          className="text-link"
        >
          Live site
        </a>
      )}
      <a
        href={project.repo}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.name} code on GitHub (opens in a new tab)`}
        className="text-link"
      >
        Code on GitHub
      </a>
    </p>
  </>
);

const Story = () => {
  const { mode, fallBack } = useSceneMode();
  const [awake, setAwake] = useState(false);
  const [status, setStatus] = useState<StageStatus>("loading");
  const steps = useRef<(HTMLElement | null)[]>([]);
  const wake = useCallback(() => setAwake(true), []);

  const stepRef = (index: number) => (element: HTMLElement | null) => {
    steps.current[index] = element;
  };

  const onWakePress = (): void => {
    navigator.vibrate?.(12);
    wake();
  };

  return (
    <div className="relative">
      {/* The opening picture is in the HTML, so the first screen is complete before any 3D loads. */}
      <picture className="absolute inset-x-0 top-0 block h-svh live:h-lvh" aria-hidden="true">
        <source
          media="(prefers-reduced-motion: reduce) and (orientation: portrait)"
          srcSet={awakePortrait}
        />
        <source media="(prefers-reduced-motion: reduce)" srcSet={awakeLandscape} />
        <source
          media="(orientation: portrait)"
          srcSet={mode === "still" ? awakePortrait : openPortrait}
        />
        <img
          src={mode === "still" ? awakeLandscape : openLandscape}
          alt=""
          width={1600}
          height={1000}
          fetchPriority="high"
          className="size-full object-cover object-[70%_50%] portrait:object-bottom"
        />
      </picture>

      {mode === "live" && (
        <Stage
          stepsRef={steps}
          awake={awake}
          onAwake={wake}
          onStatus={setStatus}
          onFail={fallBack}
        />
      )}

      <div className="relative">
        <section
          ref={stepRef(0)}
          aria-labelledby="name"
          className="group relative h-svh min-h-[560px] live:-mb-[100lvh] live:h-[230lvh]"
        >
          <div className="flex h-svh min-h-[560px] flex-col px-6 pt-24 pb-8 sm:px-10 live:sticky live:top-0 lg:px-16 landscape:justify-center landscape:pt-20">
            <div className="caption w-full max-w-md landscape:w-[36%] landscape:max-w-xl">
              <h1
                id="name"
                className="font-display text-[min(11vw,2.75rem)] leading-none font-semibold tracking-tight text-white lg:text-7xl"
              >
                {NAME}
              </h1>
              <p className="mt-3 text-xl text-amber lg:text-2xl">{HEADLINE_TITLE}</p>
              <p className="mt-3 max-w-[34ch] leading-relaxed text-pretty text-stone-300 lg:text-lg">
                {HERO_CONTENT}
              </p>
              <a
                href={RESUME.href}
                download={RESUME.filename}
                className="button mt-5 bg-white text-stone-900 hover:bg-stone-200"
              >
                Download resume (PDF)
              </a>
              <nav aria-label="Projects" className="mt-3">
                <ul className="flex flex-wrap gap-x-5 text-sm">
                  {PROJECTS.map((project) => (
                    <li key={project.id}>
                      <a href={`#${project.id}`} className="text-link">
                        {project.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="caption mt-auto hidden justify-center live:flex landscape:absolute landscape:right-[14%] landscape:bottom-10 landscape:left-[42%]">
              {awake ? (
                <p className="flex min-h-12 items-center rounded-full bg-ground/80 px-6 text-sm text-stone-200">
                  Scroll to open them up
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onWakePress}
                  className="button gap-3 border border-stone-600 bg-ground/80 text-stone-100 hover:border-amber"
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full bg-amber ${status === "loading" ? "animate-pulse" : ""}`}
                  />
                  Wake the screens
                </button>
              )}
            </div>
          </div>
        </section>

        <Step length="medium" labelledBy="apart-title" stepRef={stepRef(1)}>
          <Still
            src={stillApart}
            alt="A kiosk, a laptop and a phone, each separated into a screen, a layer of components and a core"
          />
          <h2
            id="apart-title"
            className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance text-white lg:text-4xl xl:text-5xl"
          >
            Every screen comes apart the same way.
          </h2>
          <dl className="mt-4 space-y-2 lg:mt-6 lg:space-y-4">
            {LAYERS.map((layer) => (
              <div key={layer.name}>
                <dt className="inline font-medium text-white lg:block">{layer.name}: </dt>
                <dd className="inline text-stone-300 lg:block">{layer.text}</dd>
              </div>
            ))}
          </dl>
        </Step>

        <Step length="long" labelledBy="merge-title" stepRef={stepRef(2)}>
          <Still
            src={stillMerged}
            alt="The three cores joined into the AP logo, wired up to the screens of all three devices"
          />
          <p
            aria-hidden="true"
            className="absolute hidden font-display text-3xl leading-tight font-semibold tracking-tight text-white transition-opacity duration-300 live:block live:group-data-locked:opacity-0 lg:text-4xl xl:text-5xl"
          >
            Take out the cores.
          </p>
          <div className="transition-[opacity,translate] duration-500 live:translate-y-3 live:opacity-0 live:group-data-locked:translate-y-0 live:group-data-locked:opacity-100">
            <h2
              id="merge-title"
              className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance text-white lg:text-4xl xl:text-5xl"
            >
              One core. Three screens.
            </h2>
            <p className="mt-4 max-w-[38ch] leading-relaxed text-pretty text-stone-300 lg:text-lg">
              At Tropical Smoothie Cafe the web, the app and the kiosk share one TypeScript core. I
              co-lead 17 engineers on the ordering platform built around it.
            </p>
          </div>
        </Step>

        <h2 id="projects" className="sr-only">
          Projects
        </h2>
        {PROJECTS.map((project, i) => (
          <Step
            key={project.id}
            id={project.id}
            length="short"
            last={i === PROJECTS.length - 1}
            labelledBy={`${project.id}-name`}
            stepRef={stepRef(3 + i)}
          >
            <ProjectCaption project={project} />
          </Step>
        ))}
      </div>
    </div>
  );
};

export default Story;
