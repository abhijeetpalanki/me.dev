import { useEffect } from "react";
import { PLACES, SKILLS } from "../../constants";
import { haptic } from "../../lib/haptic";
import { describe, litPlaces, litSkills, toggle, type Choice } from "../../lib/skills";
import type { CoreScene } from "../../scene/CoreScene";
import Step from "./Step";

interface KeysProps {
  stepRef: (element: HTMLElement | null) => void;
  scene: CoreScene | null;
  choice: Choice;
  onChoice: (choice: Choice) => void;
}

/** Skills as a keyboard. The keys in the scene and the buttons here do exactly the same thing. */
const Keys = ({ stepRef, scene, choice, onChoice }: KeysProps) => {
  useEffect(() => {
    scene?.showSkills(
      choice?.type === "skill" ? choice.name : null,
      litSkills(choice),
      litPlaces(choice),
    );
  }, [scene, choice]);

  const places = litPlaces(choice);
  return (
    <Step
      id="skills"
      length="short"
      land={0.45}
      labelledBy="skills-title"
      stepRef={stepRef}
      controls={
        <div
          role="group"
          aria-label="Places"
          className="chips -mx-3 flex gap-2 overflow-x-auto px-3 pt-1 pb-2 roomier:mx-0 roomier:flex-wrap roomier:px-0"
        >
          {PLACES.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={choice?.type === "place" && choice.id === id}
              data-lit={places.has(id) || undefined}
              onClick={() => {
                haptic();
                onChoice(toggle(choice, { type: "place", id }));
              }}
              className="key min-h-11 shrink-0 px-3.5"
            >
              {name}
            </button>
          ))}
        </div>
      }
    >
      <h2
        id="skills-title"
        className="font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
      >
        Skills
      </h2>
      <p
        aria-live="polite"
        className="mt-2 min-h-[4.5rem] text-pretty text-stone-300 lg:mt-4 lg:min-h-[6rem] lg:text-lg"
      >
        <span key={describe(choice)} className="swap inline-block">
          {describe(choice)}
        </span>
      </p>
      {/* The keys themselves, for keyboards and screen readers. The one in focus lifts in the scene. */}
      <div role="group" aria-label="Skills" className="sr-only">
        {SKILLS.flatMap(({ skills }) => skills).map(({ name }) => (
          <button
            key={name}
            type="button"
            aria-pressed={choice?.type === "skill" && choice.name === name}
            onFocus={() => scene?.pointSkill(name)}
            onBlur={() => scene?.pointSkill(null)}
            onClick={() => onChoice(toggle(choice, { type: "skill", name }))}
          >
            {name}
          </button>
        ))}
      </div>
    </Step>
  );
};

export default Keys;
