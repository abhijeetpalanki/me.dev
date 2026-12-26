import type { ReactNode } from "react";

interface StepProps {
  id?: string;
  /** How much scrolling the step gets while the story runs. */
  length: "short" | "medium" | "long" | "jobs" | "last";
  /** How far into the step a link to it lands, 0 to 1. */
  land?: number;
  /** More room for the text on wide windows. */
  wide?: boolean;
  labelledBy: string;
  stepRef: (element: HTMLElement | null) => void;
  /** Buttons that act on the scene. Under the text on wide windows, at the bottom edge on tall ones. */
  controls?: ReactNode;
  children: ReactNode;
}

// Each step is one screen taller than its share of the scroll and overlaps the next by that much, so its
// caption stays pinned for the whole step. Full class names, because Tailwind reads them from the source.
const LENGTH: Record<StepProps["length"], string> = {
  short: "live:h-[260lvh]",
  medium: "live:h-[290lvh]",
  long: "live:h-[400lvh]",
  jobs: "live:h-[430lvh]",
  last: "live:h-[200lvh]",
};

const Step = ({
  id,
  length,
  land = 0.4,
  wide = false,
  labelledBy,
  stepRef,
  controls,
  children,
}: StepProps) => (
  <article
    ref={stepRef}
    id={id}
    aria-labelledby={labelledBy}
    data-land={land}
    tabIndex={-1}
    className={`group relative scroll-mt-14 outline-none ${LENGTH[length]} ${length === "last" ? "" : "live:-mb-[100lvh]"}`}
  >
    <div
      data-frame=""
      className="px-6 py-12 sm:px-10 live:sticky live:top-0 live:h-svh live:py-0 lg:px-16"
    >
      <div
        className={`caption mx-auto flex w-full max-w-2xl flex-col live:mx-0 live:h-full live:pt-[60px] live:pb-5 live:landscape:justify-center live:landscape:pt-14 live:landscape:pb-2 live:short:justify-start live:short:overflow-y-auto live:short:w-[42%] ${wide ? "live:landscape:w-[40%] live:landscape:max-w-xl" : "live:landscape:w-[30%] live:landscape:max-w-md"}`}
      >
        {/* The scene measures these two boxes and stays out of them. */}
        <div
          data-text=""
          className="stagger live:pointer-events-auto live:group-data-gone:pointer-events-none"
        >
          {children}
        </div>
        {controls && (
          <div
            data-controls=""
            className="stagger mt-auto hidden rounded-3xl live:block live:portrait:-mx-3 live:portrait:bg-ground live:portrait:p-3 live:pointer-events-auto live:group-data-gone:pointer-events-none live:landscape:mt-5 live:short:mt-2"
          >
            {controls}
          </div>
        )}
      </div>
    </div>
  </article>
);

export default Step;
