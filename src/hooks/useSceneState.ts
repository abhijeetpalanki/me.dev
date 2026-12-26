import { useReducer, type Dispatch } from "react";
import type { BlockKind, Layer, SceneEvent } from "../scene/types";

/** What the scene is showing right now, for the captions to put into words and buttons. */
export interface SceneState {
  awake: boolean;
  kind: BlockKind | null;
  layer: Layer | null;
  /** The color the last update changed every button to. */
  color: string | null;
  page: number;
  puzzle: string;
  score: number;
  over: boolean;
  shirt: number;
  job: number;
}

const INITIAL: SceneState = {
  awake: false,
  kind: null,
  layer: null,
  color: null,
  page: 0,
  puzzle: "",
  score: 0,
  over: false,
  shirt: 0,
  job: 0,
};

const reduce = (state: SceneState, event: SceneEvent): SceneState => {
  switch (event.type) {
    case "awake":
      return state.awake ? state : { ...state, awake: true };
    case "kind":
      return { ...state, kind: event.kind };
    case "layer":
      return { ...state, layer: event.layer };
    case "updated":
      return { ...state, color: event.color };
    case "page":
      return { ...state, page: event.page };
    case "puzzle":
      return { ...state, puzzle: event.message };
    case "score":
      return { ...state, score: event.score, over: event.over };
    case "shirt":
      return { ...state, shirt: event.index };
    case "job":
      return state.job === event.index ? state : { ...state, job: event.index };
    // The page acts on these two itself.
    case "skill":
    case "contact":
      return state;
  }
};

export const useSceneState = (): [SceneState, Dispatch<SceneEvent>] => useReducer(reduce, INITIAL);
