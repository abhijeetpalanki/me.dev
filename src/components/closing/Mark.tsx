import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/haptic";

// The logo's three pieces, from the same tracing as src/scene/mark.ts, and where each one drifts to.
const PIECES = [
  {
    device: "laptop",
    path: "M418 576H150L452 26q14-25 39-25 26 0 40 25L976 838c14 30-4 61-38 61H498V656h10a160 160 0 0 0 0-320H418Z",
    away: "translate(70px, -80px) rotate(7deg)",
    delay: 0,
  },
  {
    device: "kiosk",
    path: "M105 658H418V899H42C8 899-9 868 7 834Z",
    away: "translate(-110px, 70px) rotate(-14deg)",
    delay: 90,
  },
  {
    device: "phone",
    path: "M498 576h10a80 80 0 0 0 0-160h-10Z",
    away: "translate(40px, -330px) rotate(38deg)",
    delay: 200,
  },
] as const;

const LOCK_MS = 620;

/** The story once more, small: the three pieces find each other when this comes into view, or on a press. */
const Mark = () => {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const [whole, setWhole] = useState(true);

  const join = (): void => {
    setWhole(true);
    timer.current = window.setTimeout(() => haptic(16), LOCK_MS);
  };

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.7 && !seen) {
          seen = true;
          observer.disconnect();
          setWhole(true);
        } else if (!entry.isIntersecting) {
          // Comes apart out of sight, so it is ready to join up when it scrolls in.
          setWhole(false);
        }
      },
      { threshold: [0, 0.75] },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);

  const onPress = (): void => {
    window.clearTimeout(timer.current);
    haptic();
    if (!whole) {
      join();
      return;
    }
    setWhole(false);
    timer.current = window.setTimeout(join, 480);
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onPress}
      aria-label="AP logo. Press to take it apart and put it back together."
      data-whole={whole || undefined}
      className="mark group/mark block w-28 rounded-2xl p-3 transition-[scale] duration-200 ease-spring hover:scale-105 active:scale-95 lg:w-64"
    >
      <svg viewBox="0 0 982 900" aria-hidden="true" className="overflow-visible">
        {/* The A and the P light up between the pieces once they meet. */}
        <path
          d="M491 24 952 886H30Z"
          className="fill-amber opacity-0 transition-opacity duration-300 group-data-whole/mark:opacity-100 group-data-whole/mark:delay-500"
        />
        {PIECES.map(({ device, path, away, delay }) => (
          <path
            key={device}
            d={path}
            className="mark-piece fill-[#fbf9f4]"
            style={{
              transform: whole ? "none" : away,
              transitionDelay: whole ? `${delay}ms` : "0ms",
            }}
          />
        ))}
      </svg>
    </button>
  );
};

export default Mark;
