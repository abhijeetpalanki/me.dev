import { useCallback, useEffect, useState } from "react";

/**
 * "live" runs the 3D story. "still" shows pictures of it in the normal page flow.
 * "pending" is the pre-rendered HTML, before the browser has said which one it can do.
 */
export type SceneMode = "pending" | "live" | "still";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * The script in index.html decides the mode before the first paint and writes it on <html>, so the
 * layout never jumps. This hook reads that decision, and moves to stills if anything changes later.
 */
export const useSceneMode = (): { mode: SceneMode; fallBack: () => void } => {
  const [mode, setMode] = useState<SceneMode>("pending");

  const fallBack = useCallback(() => {
    document.documentElement.dataset.scene = "still";
    setMode("still");
  }, []);

  useEffect(() => {
    // The first client render has to match the pre-rendered HTML, so the real mode comes one step later.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(document.documentElement.dataset.scene === "live" ? "live" : "still");

    const query = window.matchMedia(REDUCED_MOTION);
    const onChange = (event: MediaQueryListEvent): void => {
      if (event.matches) fallBack();
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [fallBack]);

  return { mode, fallBack };
};
