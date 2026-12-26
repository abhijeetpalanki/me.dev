import { PLACES, SKILLS, type PlaceId, type Skill } from "../constants";

/** What is picked in the skills section: a place, a skill, or nothing yet. */
export type Choice = { type: "place"; id: PlaceId } | { type: "skill"; name: string } | null;

const ALL: readonly Skill[] = SKILLS.flatMap(({ skills }) => skills);

const list = (names: readonly string[]): string =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

const findSkill = (name: string): Skill | undefined => ALL.find((skill) => skill.name === name);
const areaOf = (name: string): (typeof SKILLS)[number] | undefined =>
  SKILLS.find(({ skills }) => skills.some((skill) => skill.name === name));

/** The skills that light up for a choice. A skill with no place of its own lights the group it belongs to. */
export const litSkills = (choice: Choice): ReadonlySet<string> => {
  if (choice === null) return new Set();
  if (choice.type === "place") {
    return new Set(ALL.filter(({ places }) => places?.includes(choice.id)).map(({ name }) => name));
  }
  if (findSkill(choice.name)?.places) return new Set([choice.name]);
  return new Set(areaOf(choice.name)?.skills.map(({ name }) => name));
};

export const litPlaces = (choice: Choice): ReadonlySet<PlaceId> => {
  if (choice === null) return new Set();
  if (choice.type === "place") return new Set([choice.id]);
  return new Set(findSkill(choice.name)?.places);
};

export const describe = (choice: Choice): string => {
  if (choice === null) return "Press a skill to see where I used it, or a place to see its skills.";
  if (choice.type === "place") {
    const place = PLACES.find(({ id }) => id === choice.id);
    return `${place?.name}: ${list([...litSkills(choice)])}.`;
  }
  const places = litPlaces(choice);
  if (places.size > 0) {
    return `${choice.name}: ${list(PLACES.filter(({ id }) => places.has(id)).map(({ name }) => name))}.`;
  }
  const area = areaOf(choice.name);
  const others =
    area?.skills.filter(({ name }) => name !== choice.name).map(({ name }) => name) ?? [];
  return `${choice.name}: part of my ${area?.toolkit} toolkit, with ${list(others)}.`;
};

export const toggle = (current: Choice, next: Exclude<Choice, null>): Choice => {
  const same =
    current?.type === "place" && next.type === "place"
      ? current.id === next.id
      : current?.type === "skill" && next.type === "skill" && current.name === next.name;
  return same ? null : next;
};
