import type { ReactNode } from "react";
import type { Project } from "../../constants";
import type { SceneState } from "../../hooks/useSceneState";
import { haptic } from "../../lib/haptic";
import type { CoreScene } from "../../scene/CoreScene";
import type { Direction } from "../../scene/screens/program";
import { SHIRT_COLORS } from "../../scene/palette";
import ExternalLink from "../ExternalLink";
import Segments from "../Segments";
import Step from "./Step";
import Still from "./Still";

interface ProjectStepProps {
  project: Project;
  stepRef: (element: HTMLElement | null) => void;
  scene: CoreScene | null;
  state: SceneState;
}

const RADAR_PAGES = [
  { value: 0, text: "Sponsors" },
  { value: 1, text: "Search" },
  { value: 2, text: "Roles" },
] as const;

const ARROWS: readonly { direction: Direction; turn: string }[] = [
  { direction: "left", turn: "rotate-180" },
  { direction: "up", turn: "-rotate-90" },
  { direction: "down", turn: "rotate-90" },
  { direction: "right", turn: "" },
];

const pill = "key min-h-11 px-4";

const Hint = ({ children, live = false }: { children: ReactNode; live?: boolean }) => (
  <p aria-live={live ? "polite" : undefined} className="mb-2 text-sm text-stone-300">
    {children}
  </p>
);

const Controls = ({
  project,
  scene,
  state,
}: Pick<ProjectStepProps, "project" | "scene" | "state">) => {
  switch (project.play) {
    case "pages":
      return (
        <>
          <Hint>Tap the laptop to scroll the site.</Hint>
          <Segments
            label="Part of Sponsor Radar to show"
            options={RADAR_PAGES}
            value={state.page}
            onChange={(page) => scene?.goToPage(page)}
          />
        </>
      );
    case "puzzle":
      return (
        <>
          <Hint live>
            <span key={state.puzzle} className="swap inline-block">
              {state.puzzle || "Tap the tiles on the phone."}
            </span>
          </Hint>
          <p className="flex gap-2">
            <button
              type="button"
              className={pill}
              onClick={() => {
                haptic();
                scene?.nextPuzzle();
              }}
            >
              New puzzle
            </button>
            <button
              type="button"
              className={pill}
              onClick={() => {
                haptic();
                scene?.showPuzzle();
              }}
            >
              Show me how
            </button>
          </p>
        </>
      );
    case "2048":
      return (
        <>
          <Hint live={state.over}>
            {state.over
              ? "No moves left. Final score "
              : "Swipe the kiosk or use the arrows. Score "}
            <span
              key={state.score}
              className="bump inline-block font-medium text-amber tabular-nums"
            >
              {state.score}
            </span>
          </Hint>
          <div role="group" aria-label="Move the tiles" className="flex gap-2">
            {ARROWS.map(({ direction, turn }) => (
              <button
                key={direction}
                type="button"
                aria-label={direction}
                onClick={() => {
                  haptic(8);
                  scene?.slide(direction);
                }}
                className={`${pill} w-11 px-0`}
              >
                <svg
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                  className={`size-3.5 fill-none stroke-current stroke-[1.7] ${turn}`}
                >
                  <path
                    d="M2 6h8M6.500 2.500 10 6 6.500 9.500"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ))}
            <button
              type="button"
              className={pill}
              onClick={() => {
                haptic();
                scene?.newGame();
              }}
            >
              New game
            </button>
          </div>
        </>
      );
    case "shirt":
      return (
        <>
          <Hint live>
            Shirt color: <span className="text-white">{SHIRT_COLORS[state.shirt].name}</span>
          </Hint>
          <div role="group" aria-label="Shirt color" className="flex gap-1">
            {SHIRT_COLORS.map((color, i) => (
              <button
                key={color.name}
                type="button"
                aria-label={color.name}
                aria-pressed={i === state.shirt}
                onClick={() => {
                  haptic();
                  scene?.chooseColor(i);
                }}
                className="group/dot grid size-11 place-items-center rounded-full"
              >
                <span
                  className="size-7 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-ground transition-[scale,box-shadow] duration-300 ease-spring group-hover/dot:scale-110 group-active/dot:scale-90 group-aria-pressed/dot:ring-white"
                  style={{ backgroundColor: color.hex }}
                />
              </button>
            ))}
          </div>
        </>
      );
  }
};

const ProjectStep = ({ project, stepRef, scene, state }: ProjectStepProps) => (
  <Step
    id={project.id}
    length="short"
    land={0.24}
    labelledBy={`${project.id}-name`}
    stepRef={stepRef}
    controls={<Controls project={project} scene={scene} state={state} />}
  >
    <Still src={project.still} alt={project.stillAlt} />
    <h3
      id={`${project.id}-name`}
      className="font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
    >
      {project.name}
    </h3>
    <p className="mt-1 text-amber">{project.tagline}</p>
    <p className="mt-2 text-[15px] leading-normal text-pretty text-stone-300 lg:mt-3 lg:text-base lg:leading-relaxed">
      {project.description}
    </p>
    <p className="mt-2 text-sm text-stone-400 lg:mt-3">{project.technologies.join(", ")}</p>
    <p className="flex gap-6 text-sm lg:mt-1">
      {project.live && (
        <ExternalLink href={project.live} label={`${project.name} live site`}>
          Live site
        </ExternalLink>
      )}
      <ExternalLink href={project.repo} label={`${project.name} code on GitHub`}>
        Code on GitHub
      </ExternalLink>
    </p>
  </Step>
);

export default ProjectStep;
