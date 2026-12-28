"use client";

import { useEffect, useRef, useState } from "react";

import { CERTIFICATE } from "@/content/site";
import { CREW, MEDAL, SKILLS, skillsAt, whereUsed, WORKPLACES } from "@/content/skills";
import type { Director } from "@/lib/director";
import type { LiveState } from "@/lib/live-state";
import { Dialog } from "./Dialog";

export function CrewCard({ director, crew }: { director: Director; crew: LiveState["crew"] }) {
  const { robot, skill, place } = crew;
  const [by, setBy] = useState<"skill" | "job">("skill");
  const [all, setAll] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const member = CREW[robot];
  const text = place
    ? { small: "Hands up: main skills there", name: place.place, line: `${skillsAt(place.year)}.` }
    : skill
      ? { small: skill.when, name: skill.name, line: skill.text || `${member?.name} looks after it.` }
      : member
        ? { small: member.kind, name: member.name, line: `${member.trait}.` }
        : { small: "Six kinds of work", name: "The crew of six", line: "Each robot looks after part of the work. Tap a skill to see which." };

  // the button of what was picked on a robot comes into view
  useEffect(() => {
    const box = row.current;
    const button = box?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? box?.querySelector<HTMLElement>(".mine");
    if (box && button) box.scrollLeft = button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
  }, [robot, skill, place, by]);

  const turn = () => {
    director.choose(-1);
    setBy(by === "skill" ? "job" : "skill");
    if (row.current) row.current.scrollLeft = 0;
  };
  return (
    <section className="card crew" aria-label="Skills">
      <div className="card-text">
        <p className="gold">{text.small}</p>
        <h2>{text.name}</h2>
        <p>{director.words(text.line)}</p>
      </div>
      <div ref={row} className="chips" role="group" aria-label={by === "skill" ? "Pick a skill" : "Pick a workplace"}>
        <button type="button" className="other" onClick={turn}>
          {by === "skill" ? "By job" : "By skill"}
        </button>
        <button type="button" className="other" onClick={() => setAll(true)}>
          All skills
        </button>
        {by === "skill"
          ? SKILLS.map((s) => (
              <button key={s.name} type="button" className={s.robot === robot ? "mine" : undefined} aria-pressed={s === skill} onClick={() => (s === skill ? director.choose(-1) : director.choose(s.robot, s))}>
                {s.name}
              </button>
            ))
          : WORKPLACES.map((w) => (
              <button key={w.year} type="button" aria-pressed={w === place} onClick={() => director.gather(w === place ? null : w)}>
                {w.short}
              </button>
            ))}
        {by === "skill" ? (
          <button type="button" className={robot === MEDAL.robot ? "mine" : undefined} aria-pressed={skill === MEDAL} onClick={() => (skill === MEDAL ? director.choose(-1) : director.showMedal())}>
            Certification
          </button>
        ) : null}
      </div>
      <Dialog title="All skills" open={all} onClose={() => setAll(false)}>
        {CREW.map((r) => (
          <section key={r.name}>
            <h3>{r.kind}</h3>
            <ul className="skills">
              {r.big.map((s) => (
                <li key={s.name}>
                  <strong>{s.name}</strong>
                  <span>{whereUsed(s)}.</span>
                </li>
              ))}
            </ul>
            <p>Also: {r.also.join(", ")}.</p>
          </section>
        ))}
        <h3>Certification</h3>
        <p>
          {CERTIFICATE.name} ({CERTIFICATE.code}), {CERTIFICATE.by}, {CERTIFICATE.year}
        </p>
      </Dialog>
    </section>
  );
}
