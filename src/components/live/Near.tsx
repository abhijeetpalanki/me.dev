import { type Told, TOLD } from "@/content/told";
import type { Director } from "@/lib/director";
import type { BodyPart } from "@/world/scene.js";

const PLACES: readonly { part: BodyPart | null; label: string; tells: Told }[] = [
  { part: "face", label: "Face", tells: "face" },
  { part: "chest", label: "Chest", tells: "chest" },
  { part: null, label: "Hand", tells: "hand" },
  { part: null, label: "Legs", tells: "legs" },
  { part: null, label: "Whole", tells: "whole" },
];

/** Chooses one part of the robot, and sees what it does. */
export function Near({ director, told }: { director: Director; told: Told | null }) {
  return (
    <div className="near" role="group" aria-label="Look closer">
      {PLACES.map(({ part, label, tells }) => (
        <button key={label} type="button" aria-pressed={told === tells} onClick={() => director.closer(part, tells)}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** The line itself. It stays until something else is touched, so nobody has to hurry. */
export function Line({ told }: { told: Told }) {
  const { line } = TOLD[told];
  return line ? <p className="card slim line">{line}</p> : null;
}
