import { LAYERS } from "../../constants";
import type { SceneMode } from "../../hooks/useSceneMode";
import type { SceneState } from "../../hooks/useSceneState";
import { haptic } from "../../lib/haptic";
import type { CoreScene } from "../../scene/CoreScene";
import type { BlockKind } from "../../scene/types";
import stillApart from "../../assets/stills/apart.webp";
import Segments from "../Segments";
import Step from "./Step";
import Still from "./Still";

const KINDS: readonly { value: BlockKind; text: string }[] = [
  { value: "bar", text: "Header" },
  { value: "media", text: "Banner" },
  { value: "card", text: "Card" },
  { value: "button", text: "Button" },
];

interface ApartProps {
  stepRef: (element: HTMLElement | null) => void;
  mode: SceneMode;
  scene: CoreScene | null;
  state: SceneState;
}

/** Picking a layer here, or on any of the devices, lights that layer in all three at once. */
const Apart = ({ stepRef, mode, scene, state }: ApartProps) => (
  <Step
    length="medium"
    land={0.55}
    labelledBy="apart-title"
    stepRef={stepRef}
    controls={
      <>
        <p className="mb-2 text-sm text-stone-400">Same part, every device:</p>
        <Segments
          label="Find a component on all three devices"
          options={KINDS}
          value={state.kind}
          onChange={(kind) => scene?.focusKind(kind === state.kind ? null : kind)}
        />
      </>
    }
  >
    <Still
      src={stillApart}
      alt="A kiosk, a laptop and a phone, each separated into a screen, a layer of components and a core"
    />
    <h2
      id="apart-title"
      className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance text-white lg:text-4xl xl:text-5xl"
    >
      Every screen comes apart the same way.
    </h2>
    <ul className="mt-2 lg:mt-4">
      {LAYERS.map((layer) => {
        const text = (
          <>
            <span className="font-medium text-white">{layer.name}: </span>
            <span className="text-stone-300 lg:block">{layer.text}</span>
          </>
        );
        if (mode !== "live") {
          return (
            <li key={layer.id} className="py-2 pl-4">
              {text}
            </li>
          );
        }
        const chosen = state.layer === layer.id;
        return (
          <li key={layer.id}>
            <button
              type="button"
              aria-pressed={chosen}
              onClick={() => {
                haptic();
                scene?.focusLayer(chosen ? null : layer.id);
              }}
              className="layer-row group/row relative block min-h-11 w-full py-2 pl-4 text-left leading-snug lg:py-2.5 lg:leading-normal"
            >
              {text}
            </button>
          </li>
        );
      })}
    </ul>
  </Step>
);

export default Apart;
