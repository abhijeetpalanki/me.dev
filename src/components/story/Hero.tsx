import { HEADLINE_TITLE, HERO_CONTENT, NAME, PROJECTS, RESUME } from "../../constants";
import { haptic } from "../../lib/haptic";

interface HeroProps {
  stepRef: (element: HTMLElement | null) => void;
  loading: boolean;
  awake: boolean;
  onWake: () => void;
}

/** The name arrives letter by letter, and each letter hops under a mouse or a finger. */
const Name = () => {
  let index = 0;
  return (
    <h1
      id="name"
      className="font-display text-[min(11vw,2.75rem)] leading-none font-semibold tracking-tight text-white lg:text-7xl"
    >
      <span className="sr-only">{NAME}</span>
      <span aria-hidden="true">
        {NAME.split(" ").map((word, i) => (
          <span key={word}>
            {i > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, j) => {
                index += 1;
                return (
                  <span
                    key={`${letter}${j}`}
                    className="letter inline-block"
                    style={{ animationDelay: `${index * 22}ms` }}
                  >
                    <span className="inline-block transition-[translate,color] duration-500 ease-spring hover:-translate-y-[0.12em] hover:text-amber hover:duration-75 active:-translate-y-[0.12em] active:text-amber active:duration-75">
                      {letter}
                    </span>
                  </span>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </h1>
  );
};

const Hero = ({ stepRef, loading, awake, onWake }: HeroProps) => (
  <section
    ref={stepRef}
    aria-labelledby="name"
    className="group relative h-svh min-h-[560px] live:-mb-[100lvh] live:h-[230lvh]"
    data-land={0}
  >
    <div
      data-frame=""
      className="flex h-svh min-h-[560px] flex-col px-6 pt-20 pb-8 sm:px-10 live:sticky live:top-0 lg:px-16 landscape:justify-center landscape:pt-20"
    >
      <div className="caption w-full max-w-md landscape:w-[36%] landscape:max-w-xl">
        <div
          data-text=""
          className="live:pointer-events-auto live:group-data-gone:pointer-events-none"
        >
          <Name />
          <div className="enter">
            <p className="mt-3 text-xl text-amber lg:text-2xl">{HEADLINE_TITLE}</p>
            <p className="mt-3 max-w-[34ch] leading-relaxed text-pretty text-stone-300 lg:text-lg">
              {HERO_CONTENT}
            </p>
            <a
              href={RESUME.href}
              download={RESUME.filename}
              className="button group/resume mt-5 gap-2.5 bg-white text-stone-900 hover:bg-stone-200"
            >
              Download resume (PDF)
              <svg
                viewBox="0 0 12 12"
                aria-hidden="true"
                className="size-3 fill-none stroke-current stroke-[1.6]"
              >
                <path
                  d="M6 1.500v6M3.500 5.200 6 7.700l2.500-2.500"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-200 ease-spring group-hover/resume:translate-y-px group-active/resume:translate-y-0.5"
                />
                <path d="M2 10.500h8" strokeLinecap="round" />
              </svg>
            </a>
            <nav aria-label="Projects" className="mt-3">
              <ul className="flex flex-wrap gap-x-5 text-sm">
                {PROJECTS.map((project) => (
                  <li key={project.id}>
                    <a href={`#${project.id}`} className="text-link">
                      <span className="underline-draw">{project.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>

      <div className="caption mt-auto hidden justify-center live:flex landscape:absolute landscape:right-[14%] landscape:bottom-8 landscape:left-[42%]">
        <div className="live:pointer-events-auto live:group-data-gone:pointer-events-none">
          {awake ? (
            <p
              key="awake"
              className="swap flex min-h-12 items-center gap-3 rounded-full bg-ground/85 px-5 text-sm text-stone-200"
            >
              Drag to turn them, scroll to open them
              <svg
                viewBox="0 0 12 12"
                aria-hidden="true"
                className="nudge size-3 fill-none stroke-amber stroke-[1.8]"
              >
                <path d="m2 4 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                haptic(12);
                onWake();
              }}
              className={`button gap-3 border border-stone-600 bg-ground/85 text-stone-100 hover:border-amber ${loading ? "shimmer" : ""}`}
            >
              <span aria-hidden="true" className="size-2 rounded-full bg-amber" />
              Wake the screens
            </button>
          )}
        </div>
      </div>
    </div>
  </section>
);

export default Hero;
