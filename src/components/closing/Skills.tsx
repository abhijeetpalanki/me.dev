import { useState } from "react";
import { CERTIFICATION, EDUCATION, PLACES, SKILLS } from "../../constants";
import { haptic } from "../../lib/haptic";
import { describe, litPlaces, litSkills, toggle, type Choice } from "../../lib/skills";
import ExternalLink from "../ExternalLink";

/** Skills and the places they were used point at each other: press either side and the other lights up. */
const Skills = () => {
  const [choice, setChoice] = useState<Choice>(null);
  const skillsLit = litSkills(choice);
  const placesLit = litPlaces(choice);

  return (
    <section id="skills" aria-labelledby="skills-title" className="scroll-mt-4 pt-16 lg:pt-24">
      <h2
        id="skills-title"
        className="rise font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
      >
        Skills
      </h2>
      <p aria-live="polite" className="rise mt-2 min-h-12 text-pretty text-stone-400 lg:min-h-6">
        <span key={describe(choice)} className="swap inline-block">
          {describe(choice)}
        </span>
      </p>

      <h3 className="rise mt-4 text-sm font-medium text-white">Where</h3>
      <div role="group" aria-label="Places" className="rise mt-2 flex flex-wrap gap-2.5">
        {PLACES.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={choice?.type === "place" && choice.id === id}
            data-lit={placesLit.has(id) || undefined}
            onClick={() => {
              haptic();
              setChoice(toggle(choice, { type: "place", id }));
            }}
            className="key min-h-11 px-3.5"
          >
            {name}
          </button>
        ))}
      </div>

      <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {SKILLS.map(({ area, skills }) => (
          <div key={area}>
            <dt className="rise text-sm font-medium text-white">{area}</dt>
            <dd className="mt-2">
              <ul className="flex flex-wrap gap-2.5">
                {skills.map(({ name }) => (
                  <li key={name} className="chip">
                    <button
                      type="button"
                      aria-pressed={choice?.type === "skill" && choice.name === name}
                      data-lit={skillsLit.has(name) || undefined}
                      onClick={() => {
                        haptic();
                        setChoice(toggle(choice, { type: "skill", name }));
                      }}
                      className="key hit relative min-h-10 px-3.5"
                    >
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
        <div className="rise">
          <dt className="text-sm font-medium text-white">Education</dt>
          {EDUCATION.map((item) => (
            <dd key={item.degree} className="mt-2 leading-relaxed text-stone-300">
              {item.degree}, {item.school}, {item.year}
            </dd>
          ))}
        </div>
      </dl>
      <p className="rise mt-8 border-t border-stone-800 pt-4 text-stone-300">
        {CERTIFICATION.name}, {CERTIFICATION.issuer}, {CERTIFICATION.date}.{" "}
        <ExternalLink href={CERTIFICATION.url}>Verify on Credly</ExternalLink>
      </p>
    </section>
  );
};

export default Skills;
