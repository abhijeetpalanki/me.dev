"use client";

import { useEffect, useRef, useState } from "react";

import { setPaused, usePaused } from "@/lib/motion";
import { chooseView, useView } from "@/lib/view";

/** Turns the 3D off and on, and holds everything that moves by itself. */
export function Controls() {
  const view = useView();
  const paused = usePaused();
  const [told, setTold] = useState("");
  const other = view === "live" ? "words" : "live";
  const before = useRef(view);
  const chosen = useRef(false);
  useEffect(() => {
    if (before.current === "live" && view === "words" && !chosen.current) setTold("3D can't run right now, so Simple view is on");
    before.current = view;
    chosen.current = false;
  }, [view]);
  const change = () => {
    chosen.current = true;
    chooseView(other);
    if (other === "words") window.scrollTo(0, 0);
    setTold(other === "words" ? "Simple view is on" : "3D view is on");
  };
  return (
    <div className="controls">
      <button type="button" className="view-switch" onClick={change}>
        <span className="if-live">Simple view</span>
        <span className="if-words">3D view</span>
      </button>
      <button type="button" className="pause if-live" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {paused ? <path d="M8 5l11 7-11 7z" /> : <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />}
        </svg>
        <span className="sr">Pause movement</span>
      </button>
      <span className="sr" role="status">
        {told}
      </span>
    </div>
  );
}
