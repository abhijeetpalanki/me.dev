import { useEffect, useRef, useState, type RefObject } from "react";
import { PROJECTS } from "../constants";
import type { CoreScene } from "../scene/CoreScene";
import { captionOpacity, progressAt, type StepBox } from "../scene/progress";
import { LOCK } from "../scene/timeline";
import type { LayerLabels } from "../scene/types";

export type StageStatus = "loading" | "ready";

interface StageProps {
  /** The steps of the story, in order. Their positions on the page drive the scene. */
  stepsRef: RefObject<(HTMLElement | null)[]>;
  /** True once the visitor has asked for the devices to wake. */
  awake: boolean;
  onAwake: () => void;
  onStatus: (status: StageStatus) => void;
  onFail: () => void;
}

const LABELS = ["screen", "components", "core"] as const;
const LABEL_TEXT: Record<(typeof LABELS)[number], string> = {
  screen: "Screen",
  components: "Components",
  core: "Core",
};

const isHandheld = (): boolean =>
  window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

/** Loads Three.js after the page is up, then hands it the scroll position. */
const Stage = ({ stepsRef, awake, onAwake, onStatus, onFail }: StageProps) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sceneRef = useRef<CoreScene | null>(null);
  const awakeRef = useRef(awake);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    awakeRef.current = awake;
    if (awake) sceneRef.current?.wake();
  }, [awake]);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;

    let scene: CoreScene | null = null;
    let cancelled = false;
    let boxes: StepBox[] = [];
    let queued = 0;
    const cleanups: (() => void)[] = [];

    const applyScroll = (immediate = false): void => {
      queued = 0;
      const t = progressAt(window.scrollY, boxes);
      const steps = stepsRef.current;
      steps.forEach((step, i) => {
        if (!step) return;
        const shown = captionOpacity(t, i, steps.length - 1);
        step.style.setProperty("--shown", shown.toFixed(3));
        step.toggleAttribute("data-shown", shown > 0.4);
      });
      steps[2]?.toggleAttribute("data-locked", t >= LOCK);
      if (t > 0.12) onAwake();
      scene?.scrollTo(t, immediate);
    };

    const onScroll = (): void => {
      if (queued === 0) queued = requestAnimationFrame(() => applyScroll());
    };

    const measure = (): void => {
      boxes = stepsRef.current.map((step) => {
        if (!step) return { top: 0, height: 0 };
        const next = step.nextElementSibling;
        const top = step.getBoundingClientRect().top + window.scrollY;
        const bottom = next
          ? next.getBoundingClientRect().top + window.scrollY
          : top + step.offsetHeight - window.innerHeight;
        return { top, height: bottom - top };
      });
      scene?.resize(frame.clientWidth, frame.clientHeight, window.devicePixelRatio);
      applyScroll(true);
    };

    const placeLabels = (labels: LayerLabels): void => {
      LABELS.forEach((name, i) => {
        const element = labelRefs.current[i];
        if (!element) return;
        const { x, y, visible } = labels[name];
        element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        element.style.opacity = visible ? "1" : "0";
      });
    };

    const start = async (): Promise<void> => {
      try {
        const { CoreScene: Scene } = await import("../scene/CoreScene");
        if (cancelled) return;
        scene = new Scene({
          canvas,
          quality: isHandheld() ? "lite" : "full",
          onLabels: placeLabels,
          onLost: onFail,
        });
        sceneRef.current = scene;
        measure();
        await scene.prepare();
        if (cancelled) return;

        const visibility = { onScreen: true, tab: !document.hidden };
        const update = (): void => scene?.setRunning(visibility.onScreen && visibility.tab);
        const observer = new IntersectionObserver(([entry]) => {
          visibility.onScreen = entry.isIntersecting;
          update();
        });
        observer.observe(frame);
        const onVisibility = (): void => {
          visibility.tab = !document.hidden;
          update();
        };
        document.addEventListener("visibilitychange", onVisibility);
        cleanups.push(() => {
          observer.disconnect();
          document.removeEventListener("visibilitychange", onVisibility);
        });

        if (awakeRef.current) scene.wake();
        update();
        applyScroll(true);
        setReady(true);
        onStatus("ready");
        void scene.loadReels(PROJECTS.map((project) => project.reel));
      } catch (error) {
        console.error("The 3D story could not start, showing pictures instead.", error);
        if (!cancelled) onFail();
      }
    };

    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      scene?.lookAt(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };

    onStatus("loading");
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const resizer = new ResizeObserver(measure);
    resizer.observe(frame);
    // Give the text, the fonts and the first picture a clear run before the 3D code arrives.
    const timer = window.setTimeout(() => void start(), 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      resizer.disconnect();
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [stepsRef, onAwake, onFail, onStatus]);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className="sticky top-0 -mb-[100lvh] h-lvh overflow-hidden"
      data-testid="stage"
    >
      <canvas
        ref={canvasRef}
        className={`block size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
      {LABELS.map((name, i) => (
        <span
          key={name}
          ref={(element) => {
            labelRefs.current[i] = element;
          }}
          className="absolute top-0 left-0 opacity-0 transition-opacity duration-300"
        >
          <span className="absolute bottom-2 left-0 font-display text-sm whitespace-nowrap text-stone-200 landscape:right-0 landscape:bottom-auto landscape:left-auto landscape:-translate-y-1/2 landscape:text-base">
            {LABEL_TEXT[name]}
          </span>
        </span>
      ))}
      {/* The floor fades into the page where the story ends. */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ground to-transparent" />
    </div>
  );
};

export default Stage;
