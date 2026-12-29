"use client";

import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";

import { PERSON } from "@/content/site";
import { STOPS, TOUR, TOUR_NAME } from "@/content/tour";
import type { Director } from "@/lib/director";
import type { LiveState } from "@/lib/live-state";
import { usePaused } from "@/lib/motion";

const LAST = TOUR.length - 1;

/** The words and buttons of the one-minute tour, in place of the card of the section. */
export function Tour({ director, tour }: { director: Director; tour: NonNullable<LiveState["tour"]> }) {
  const { stop, line, paused } = tour;
  const { calm, tour: guide } = director;
  const held = usePaused();
  const card = useRef<HTMLElement>(null);
  const inside = useRef(false);
  const plays = !paused && !held;
  // one line at a time, but all of a stop where nothing moves on by itself, and at the finish
  const together = (n: number) => calm || n === LAST;

  // the first button takes the keyboard over from the one that started the tour, and again when the buttons change at the finish
  useEffect(() => {
    if (stop === 0 || (stop === LAST && inside.current)) card.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }, [stop]);
  const leave = (then: () => void) => (e: MouseEvent) => {
    then();
    // the pressed button is gone, so the keyboard goes on at the picture
    if (e.detail === 0) document.getElementById("stage")?.focus({ preventScroll: true });
  };
  const write = () => {
    guide.write();
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#paper-note")?.focus());
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    guide.end();
    document.getElementById("stage")?.focus({ preventScroll: true });
  };

  return (
    <section
      ref={card}
      className="card tour"
      aria-label={TOUR_NAME}
      onKeyDown={keys}
      onFocus={() => (inside.current = true)}
      onBlur={(e) => {
        if (e.relatedTarget && !card.current?.contains(e.relatedTarget)) inside.current = false;
      }}
    >
      <p className="gold">{stop ? `${stop} of ${STOPS}, ${TOUR[stop].title}` : TOUR_NAME}</p>
      <div className="tour-way" aria-hidden="true">
        {TOUR.slice(1).map((s, i) => (
          <i key={s.key} style={{ "--done": i + 1 < stop ? 1 : i + 1 > stop ? 0 : together(stop) ? 1 : (line + 1) / s.lines.length } as React.CSSProperties} />
        ))}
      </div>
      {/* all of them lie on each other, so the card never changes its size and the picture never jumps */}
      <div className="tour-lines">
        {TOUR.map((s, i) =>
          together(i) ? (
            <div key={s.key} className={i === stop ? "now" : undefined}>
              {s.lines.map((text) => (
                <p key={text}>{director.words(text)}</p>
              ))}
            </div>
          ) : (
            s.lines.map((text, j) => (
              <div key={text} className={i === stop && j === line ? "now" : undefined}>
                <p>{text}</p>
              </div>
            ))
          ),
        )}
      </div>
      <div className="acts">
        {stop === LAST ? (
          <>
            <a className="button" href={PERSON.resume} target="_blank" rel="noopener">
              Resume<span className="sr"> (PDF, opens in a new tab)</span>
            </a>
            <button type="button" className="button quiet" onClick={write}>
              Write to me
            </button>
            <button type="button" className="button quiet" onClick={leave(() => guide.around())}>
              Look around
            </button>
          </>
        ) : (
          <>
            {calm ? null : (
              <button type="button" className="button quiet" onClick={() => guide.toggle()}>
                {plays ? "Pause" : "Play"}
              </button>
            )}
            <button type="button" className="button" onClick={() => guide.nextStop()}>
              Next stop
            </button>
            <button type="button" className="button quiet" onClick={leave(() => guide.end())}>
              End tour
            </button>
          </>
        )}
      </div>
    </section>
  );
}
