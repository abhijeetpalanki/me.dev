import { useEffect, useRef, useState, type RefObject } from "react";
import { SCENE_CONTENT, SCENE_IMAGES } from "../constants";
import { haptic } from "../lib/haptic";
import type { CoreScene } from "../scene/CoreScene";
import { captionOpacity, progressAt, type StepBox } from "../scene/progress";
import { jobAt, LOCK, MERGE_WORDS, pace, STEP } from "../scene/timeline";
import type { Layer, LayerLabels, MenuItem, Room, SceneEvent } from "../scene/types";

/** Goes to a point in the story, in steps. `fly` moves the view there in one arc instead of cutting. */
export type Jump = (t: number, fly: boolean) => void;

interface StageProps {
  /** The steps of the story, in order. Their positions on the page drive the scene. */
  stepsRef: RefObject<(HTMLElement | null)[]>;
  jumpRef: RefObject<Jump | null>;
  /** True once the visitor has asked for the devices to wake. */
  awake: boolean;
  /** The layer someone picked, to light its label too. */
  layer: Layer | null;
  /** Which drawer the scroll has reached. */
  onJob: (index: number) => void;
  onEvent: (event: SceneEvent) => void;
  /** Hands the running scene to the captions, so their buttons can reach it. */
  onScene: (scene: CoreScene | null) => void;
  onFail: () => void;
}

const LABELS = ["screen", "components", "core"] as const;
const LABEL_TEXT: Record<(typeof LABELS)[number], string> = {
  screen: "Screen",
  components: "Components",
  core: "Core",
};

/** Captions stay out of the way until the view has nearly arrived. */
const FLIGHT_CAPTION_MS = 760;
/** Free space kept around the text. */
const MARGIN = 14;

const isHandheld = (): boolean =>
  window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

/** The part of the window that a step's text and buttons leave free. */
const measureRoom = (step: HTMLElement | null, width: number, height: number): Room | null => {
  const frame = step?.querySelector("[data-frame]")?.getBoundingClientRect();
  const text = step?.querySelector("[data-text]")?.getBoundingClientRect();
  if (!frame || !text || text.height === 0) return null;
  const controls = step?.querySelector("[data-controls]")?.getBoundingClientRect();
  if (width >= height) {
    const right = Math.max(text.right, controls?.right ?? 0) - frame.left;
    return {
      left: right + MARGIN * 2,
      top: 64,
      right: width - MARGIN,
      bottom: frame.height - MARGIN,
    };
  }
  const top = text.bottom - frame.top + MARGIN;
  const bottom = (controls ? controls.top - frame.top : frame.height) - MARGIN;
  // On a very short window keep a strip for the scene even if it has to share it.
  return { left: 0, top: Math.min(top, bottom - height * 0.22), right: width, bottom };
};

/** Loads Three.js after the page is up, then hands it the scroll position. */
const Stage = ({
  stepsRef,
  jumpRef,
  awake,
  layer,
  onJob,
  onEvent,
  onScene,
  onFail,
}: StageProps) => {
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

    const root = document.documentElement;
    let scene: CoreScene | null = null;
    let cancelled = false;
    let boxes: StepBox[] = [];
    let queued = 0;
    let captionTimer = 0;
    const cleanups: (() => void)[] = [];
    const menuLinks = [...document.querySelectorAll<HTMLElement>("[data-menu]")];

    const applyScroll = (immediate = false): void => {
      queued = 0;
      const t = pace(progressAt(window.scrollY, boxes));
      const steps = stepsRef.current;
      steps.forEach((step, i) => {
        if (!step) return;
        const shown = captionOpacity(t, i, steps.length - 1);
        step.style.setProperty("--shown", shown.toFixed(3));
        step.toggleAttribute("data-gone", shown <= 0.4);
      });
      const merge = steps[STEP.merge];
      if (merge) {
        const locked = t >= LOCK;
        // The instant the pieces click together, the phone does too.
        if (locked && !immediate && t < 3 && !merge.hasAttribute("data-locked")) haptic(18);
        merge.toggleAttribute("data-locked", locked);
        merge.toggleAttribute("data-parted", t >= MERGE_WORDS.first && t < MERGE_WORDS.firstEnd);
        merge.toggleAttribute("data-linked", t >= MERGE_WORDS.rest);
      }
      const job = jobAt(t, SCENE_CONTENT.jobs.length);
      if (job >= 0) onJob(job);
      scene?.setMenuActive(
        t < STEP.projects - 0.1
          ? null
          : (menuLinks[
              t < STEP.experience - 0.1
                ? 1
                : t < STEP.skills - 0.1
                  ? 2
                  : t < STEP.contact - 0.1
                    ? 3
                    : 4
            ]?.dataset.menu ?? null),
      );
      scene?.scrollTo(t, immediate);
    };

    const onScroll = (): void => {
      if (queued === 0) queued = requestAnimationFrame(() => applyScroll());
    };

    const placeMenu = (): void => {
      const at = (element: Element, id: string, inset: number): MenuItem => {
        const box = element.getBoundingClientRect();
        return {
          id,
          x: box.left,
          y: box.top + inset,
          width: box.width,
          height: box.height - inset * 2,
        };
      };
      const logo = document.querySelector('[data-menu="top"] img');
      scene?.placeMenu(
        menuLinks
          .filter((link) => link.dataset.menu !== "top")
          .map((link) => at(link, link.dataset.menu ?? "", 6)),
        logo ? at(logo, "top", 0) : null,
      );
    };

    const measureRooms = (): void => {
      const { clientWidth, clientHeight } = frame;
      scene?.setRooms(stepsRef.current.map((step) => measureRoom(step, clientWidth, clientHeight)));
    };

    const measure = (): void => {
      const steps = stepsRef.current;
      const tops = steps.map((step) =>
        step ? step.getBoundingClientRect().top + window.scrollY : 0,
      );
      boxes = steps.map((step, i) => {
        const bottom =
          i + 1 < tops.length
            ? tops[i + 1]
            : tops[i] + (step?.offsetHeight ?? 0) - window.innerHeight;
        return { top: tops[i], height: bottom - tops[i] };
      });
      scene?.resize(frame.clientWidth, frame.clientHeight, window.devicePixelRatio);
      measureRooms();
      placeMenu();
      applyScroll(true);
    };

    jumpRef.current = (t, fly) => {
      const step = Math.min(Math.floor(t), boxes.length - 1);
      const box = boxes[step] as StepBox | undefined;
      if (!box) return;
      if (fly && scene) {
        scene.flyTo(pace(t));
        root.dataset.flying = "";
        window.clearTimeout(captionTimer);
        captionTimer = window.setTimeout(() => delete root.dataset.flying, FLIGHT_CAPTION_MS);
      }
      window.scrollTo({ top: box.top + (t - step) * box.height, behavior: "instant" });
    };

    /** Links within the page fly there instead of scrolling past everything in between. */
    const onLink = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
          : null;
      if (!link || !scene) return;
      const id = link.hash.slice(1);
      const target = id === "top" ? 0 : stepsRef.current.findIndex((step) => step?.id === id);
      const step = stepsRef.current[target];
      if (!step) return;
      event.preventDefault();
      haptic();
      if (link.dataset.menu) scene.pressMenu(link.dataset.menu);
      history.pushState(null, "", link.hash);
      jumpRef.current?.(target + Number(step.dataset.land ?? 0), true);
      step.focus({ preventScroll: true });
    };

    /** Keyboard focus can land in a caption that has faded out. Go to its step. */
    const onFocus = (event: FocusEvent): void => {
      const { target } = event;
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      const index = stepsRef.current.findIndex((step) => step !== target && step?.contains(target));
      const step = stepsRef.current[index];
      if (!step) return;
      const waiting = target.closest(".when-linked") !== null && !step.hasAttribute("data-linked");
      if (step.hasAttribute("data-gone") || waiting) {
        jumpRef.current?.(index + Number(step.dataset.land ?? 0), true);
      }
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

    /** The later sections wait for a quiet moment, so building them never holds up the opening. */
    const buildSets = async (): Promise<void> => {
      await Promise.allSettled([
        document.fonts.load('600 40px "Space Grotesk"'),
        document.fonts.load('500 40px "Inter"'),
      ]);
      const build = (): void => {
        if (cancelled || !scene) return;
        scene.buildSets();
        placeMenu();
        root.dataset.menu = "solid";
        applyScroll();
      };
      if ("requestIdleCallback" in window) window.requestIdleCallback(build, { timeout: 1500 });
      else setTimeout(build, 300);
    };

    const start = async (): Promise<void> => {
      try {
        const { CoreScene: Scene } = await import("../scene/CoreScene");
        if (cancelled) return;
        scene = new Scene({
          canvas,
          quality: isHandheld() ? "lite" : "full",
          content: SCENE_CONTENT,
          onLabels: placeLabels,
          onEvent,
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
        onScene(scene);
        void scene.loadImages(SCENE_IMAGES);
        void buildSets();
      } catch (error) {
        console.error("The 3D story could not start, showing pictures instead.", error);
        if (!cancelled) onFail();
      }
    };

    const at = (event: PointerEvent): [number, number] => {
      const box = canvas.getBoundingClientRect();
      return [event.clientX - box.left, event.clientY - box.top];
    };
    const onDown = (event: PointerEvent): void => {
      if (!event.isPrimary || event.button !== 0) return;
      if (event.pointerType === "mouse") canvas.setPointerCapture(event.pointerId);
      scene?.pointerDown(...at(event));
    };
    const onMove = (event: PointerEvent): void => {
      if (!event.isPrimary) return;
      scene?.pointerMove(...at(event));
      if (event.pointerType !== "mouse") return;
      if (event.buttons !== 0) canvas.style.cursor = "grabbing";
      else canvas.style.cursor = scene?.hover(...at(event)) ? "pointer" : "grab";
    };
    const onUp = (event: PointerEvent): void => {
      if (event.isPrimary && scene?.pointerUp()) haptic();
    };
    const onCancel = (): void => scene?.releaseGesture();
    const onLeave = (): void => scene?.hoverEnd();
    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      scene?.lookAt(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };
    const onMenuEnter = (event: Event): void =>
      scene?.pointMenu(
        event.currentTarget instanceof HTMLElement
          ? (event.currentTarget.dataset.menu ?? null)
          : null,
      );
    const onMenuLeave = (): void => scene?.pointMenu(null);

    measure();
    // An address that ends in #skills opens there.
    const linked = stepsRef.current.findIndex((step) => step?.id === location.hash.slice(1));
    if (linked > 0) {
      jumpRef.current(linked + Number(stepsRef.current[linked]?.dataset.land ?? 0), false);
    }
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("click", onLink);
    document.addEventListener("focusin", onFocus);
    for (const link of menuLinks) {
      link.addEventListener("pointerenter", onMenuEnter);
      link.addEventListener("pointerleave", onMenuLeave);
      link.addEventListener("focus", onMenuEnter);
      link.addEventListener("blur", onMenuLeave);
    }
    const resizer = new ResizeObserver(measure);
    resizer.observe(frame);
    // Text that wraps differently, or changes, moves the scene along with it.
    const textResizer = new ResizeObserver(measureRooms);
    for (const step of stepsRef.current) {
      step
        ?.querySelectorAll("[data-text], [data-controls]")
        .forEach((element) => textResizer.observe(element));
    }
    // Give the text, the fonts and the first picture a clear run before the 3D code arrives.
    const timer = window.setTimeout(() => void start(), 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(captionTimer);
      cancelAnimationFrame(queued);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("click", onLink);
      document.removeEventListener("focusin", onFocus);
      for (const link of menuLinks) {
        link.removeEventListener("pointerenter", onMenuEnter);
        link.removeEventListener("pointerleave", onMenuLeave);
        link.removeEventListener("focus", onMenuEnter);
        link.removeEventListener("blur", onMenuLeave);
      }
      resizer.disconnect();
      textResizer.disconnect();
      cleanups.forEach((cleanup) => cleanup());
      delete root.dataset.menu;
      delete root.dataset.flying;
      jumpRef.current = null;
      scene?.dispose();
      sceneRef.current = null;
      onScene(null);
    };
  }, [stepsRef, jumpRef, onJob, onEvent, onScene, onFail]);

  return (
    // The wrapper is exactly as tall as the story, so the stage can never sit behind anything outside it.
    <div className="absolute inset-0" aria-hidden="true" data-testid="stage">
      <div ref={frameRef} className="sticky top-0 h-lvh overflow-hidden select-none">
        <canvas
          ref={canvasRef}
          className={`block size-full touch-pan-y transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        {LABELS.map((name, i) => (
          <span
            key={name}
            ref={(element) => {
              labelRefs.current[i] = element;
            }}
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-300"
          >
            <span
              data-on={layer === name || undefined}
              className="absolute bottom-2 left-0 font-display text-sm whitespace-nowrap text-stone-200 transition-colors duration-300 data-on:text-amber landscape:bottom-auto landscape:-translate-y-1/2 landscape:text-base"
            >
              {LABEL_TEXT[name]}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

export default Stage;
