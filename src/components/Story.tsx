import { useCallback, useRef, useState } from "react";
import { PROJECTS, SCENE_CONTENT } from "../constants";
import { useSceneMode } from "../hooks/useSceneMode";
import { useSceneState } from "../hooks/useSceneState";
import { toggle, type Choice } from "../lib/skills";
import type { CoreScene } from "../scene/CoreScene";
import { jobPosition, STEP } from "../scene/timeline";
import type { SceneEvent } from "../scene/types";
import awakeLandscape from "../assets/stills/awake-landscape.webp";
import awakePortrait from "../assets/stills/awake-portrait.webp";
import openLandscape from "../assets/stills/open-landscape.webp";
import openPortrait from "../assets/stills/open-portrait.webp";
import Closing from "./Closing";
import Stage, { type Jump } from "./Stage";
import Apart from "./story/Apart";
import Hero from "./story/Hero";
import Jobs from "./story/Jobs";
import Keys from "./story/Keys";
import Merge from "./story/Merge";
import ProjectStep from "./story/ProjectStep";
import Reach from "./story/Reach";

const Story = () => {
  const { mode, fallBack } = useSceneMode();
  const [scene, setScene] = useState<CoreScene | null>(null);
  const [state, dispatch] = useSceneState();
  const steps = useRef<(HTMLElement | null)[]>([]);
  const jump = useRef<Jump | null>(null);
  const [choice, setChoice] = useState<Choice>(null);
  const openJob = useCallback((index: number) => {
    const position = jobPosition(index, SCENE_CONTENT.jobs.length);
    jump.current?.(STEP.experience + position, false);
  }, []);
  const onEvent = useCallback(
    (event: SceneEvent) => {
      // Pressing an object in the scene does what its button or link on the page does.
      if (event.type === "skill") {
        setChoice((current) => toggle(current, { type: "skill", name: event.name }));
      } else if (event.type === "contact") {
        document.querySelector<HTMLElement>(`[data-contact="${event.id}"]`)?.click();
      } else if (event.type === "job") {
        openJob(event.index);
      } else {
        dispatch(event);
      }
    },
    [dispatch, openJob],
  );
  const onJob = useCallback((index: number) => dispatch({ type: "job", index }), [dispatch]);
  const wake = useCallback(() => dispatch({ type: "awake" }), [dispatch]);

  const stepRef = (index: number) => (element: HTMLElement | null) => {
    steps.current[index] = element;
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
          awake={state.awake}
          layer={state.layer}
          jumpRef={jump}
          onJob={onJob}
          onEvent={onEvent}
          onScene={setScene}
          onFail={fallBack}
        />
      )}

      {/* Empty space over the scene lets touches through to it. Text and buttons take them back. */}
      <div className="relative live:pointer-events-none">
        <Hero stepRef={stepRef(0)} loading={scene === null} awake={state.awake} onWake={wake} />
        <Apart stepRef={stepRef(1)} mode={mode} scene={scene} state={state} />
        <Merge stepRef={stepRef(2)} scene={scene} state={state} />
        <h2 id="projects" className="sr-only">
          Projects
        </h2>
        {PROJECTS.map((project, i) => (
          <ProjectStep
            key={project.id}
            project={project}
            stepRef={stepRef(3 + i)}
            scene={scene}
            state={state}
          />
        ))}
        {mode === "live" && (
          <>
            <Jobs stepRef={stepRef(STEP.experience)} scene={scene} state={state} onPick={openJob} />
            <Keys
              stepRef={stepRef(STEP.skills)}
              scene={scene}
              choice={choice}
              onChoice={setChoice}
            />
            <Reach stepRef={stepRef(STEP.contact)} scene={scene} />
          </>
        )}
      </div>
      {mode !== "live" && <Closing />}
    </div>
  );
};

export default Story;
