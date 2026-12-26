import type { SceneState } from "../../hooks/useSceneState";
import { haptic } from "../../lib/haptic";
import { UPDATE_COLORS } from "../../scene/palette";
import type { CoreScene } from "../../scene/CoreScene";
import stillMerged from "../../assets/stills/merged.webp";
import Step from "./Step";
import Still from "./Still";

interface MergeProps {
  stepRef: (element: HTMLElement | null) => void;
  scene: CoreScene | null;
  state: SceneState;
}

const title =
  "font-display text-3xl leading-tight font-semibold tracking-tight text-balance text-white lg:text-4xl xl:text-5xl";

/** The point of the whole story, and the visitor makes it: one change in the core reaches every screen. */
const Merge = ({ stepRef, scene, state }: MergeProps) => {
  const last = UPDATE_COLORS.find(({ hex }) => hex === state.color);
  return (
    <Step
      length="long"
      land={0.75}
      labelledBy="merge-title"
      stepRef={stepRef}
      controls={
        <div className="when-linked">
          <button
            type="button"
            onClick={() => {
              haptic(14);
              scene?.sendUpdate();
            }}
            className="button gap-3 bg-amber text-stone-950 hover:bg-[#ffd27a]"
          >
            <span
              aria-hidden="true"
              className="size-3 rounded-full border-2 border-stone-950/80 bg-stone-950/20 transition-colors duration-300"
              style={state.color ? { backgroundColor: state.color } : undefined}
            />
            Change the core
          </button>
          <p aria-live="polite" className="mt-2 min-h-5 text-sm text-stone-300">
            {last ? (
              <span key={last.name} className="swap inline-block">
                One change, and all three buttons are {last.name}.
              </span>
            ) : (
              "Press it and watch the three screens. Or pull the logo apart."
            )}
          </p>
        </div>
      }
    >
      <Still
        src={stillMerged}
        alt="The three cores joined into the AP logo, wired up to the screens of all three devices"
      />
      <div className="relative">
        <p
          aria-hidden="true"
          className={`absolute hidden transition-[opacity,translate] duration-300 live:block live:opacity-0 live:not-group-data-parted:translate-y-3 live:group-data-parted:opacity-100 ${title}`}
        >
          Take out the cores.
        </p>
        <div className="when-linked">
          <h2 id="merge-title" className={title}>
            One core. Three screens.
          </h2>
          <p className="mt-4 max-w-[38ch] leading-relaxed text-pretty text-stone-300 lg:text-lg">
            At Tropical Smoothie Cafe the web, the app and the kiosk share one TypeScript core. I
            co-lead 17 engineers on the ordering platform built around it.
          </p>
        </div>
      </div>
    </Step>
  );
};

export default Merge;
