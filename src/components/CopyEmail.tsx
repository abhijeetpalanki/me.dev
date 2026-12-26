import { useEffect, useRef, useState } from "react";
import { CONTACT } from "../constants";
import { haptic } from "../lib/haptic";

type CopyState = "idle" | "copied" | "failed";

const COPY_TEXT: Record<CopyState, string> = {
  idle: "Copy email",
  copied: "Copied",
  failed: "Couldn't copy",
};

const CopyEmail = () => {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (): Promise<void> => {
    haptic();
    let next: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(CONTACT.email);
    } catch {
      // Blocked, for instance inside another page's frame. The address is right above to select by hand.
      next = "failed";
    }
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2200);
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      data-state={state}
      className="button group/copy gap-2.5 border border-stone-600 text-stone-100 hover:border-amber data-[state=copied]:border-amber data-[state=copied]:text-amber"
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className="size-4 fill-none stroke-current stroke-[1.5]"
      >
        <g className="origin-center transition-[opacity,scale] duration-200 group-data-[state=copied]/copy:scale-50 group-data-[state=copied]/copy:opacity-0">
          <rect x="5.500" y="5.500" width="8" height="8" rx="2" />
          <path d="M3.500 10.500h-.250A1.750 1.750 0 0 1 1.500 8.750v-5.500C1.500 2.280 2.280 1.500 3.250 1.500h5.500c.970 0 1.750.780 1.750 1.750v.250" />
        </g>
        <path
          d="m3 8.500 3.500 3.500L13 4.500"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 group-data-[state=copied]/copy:[stroke-dashoffset:0]"
        />
      </svg>
      <span aria-live="polite">
        <span key={state} className="swap inline-block">
          {COPY_TEXT[state]}
        </span>
      </span>
    </button>
  );
};

export default CopyEmail;
