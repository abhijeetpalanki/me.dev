import { NOVELS } from "./projects.ts";

/** The parts of the robot someone can choose on Home. Each does something, and most tell a line about Abhijeet. In Simple view the same lines stand on the page. */
export type Told = "whole" | "hand" | "legs" | "face" | "chest";

export const TOLD: Record<Told, { readonly line: string; readonly seen: string }> = {
  whole: { line: "Away from the keyboard, I play cricket.", seen: "The robot stands with a bat in its left hand and tosses a ball with the other. Stumps stand behind it." },
  hand: { line: "I'm left-handed.", seen: "The robot bounces a gold ball on the floor with its left hand." },
  legs: { line: "Leg day counts too.", seen: "The robot does slow squats." },
  face: { line: "", seen: "The robot goes through its faces, one after the other." },
  chest: { line: `I've written ${NOVELS.length} novels, and each one is its own world.`, seen: "The chest opens, and the small golden planet inside beats like a heart." },
};
