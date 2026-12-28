"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { STORY } from "@/content/story";
import type { Director } from "@/lib/director";
import { foldOf, type LiveState } from "@/lib/live-state";

/** The names on the map, in the order of the way across it. Atlanta comes last. */
const STOPS = ["Bridgeport", "Bentonville", "Little Rock", "Albany", "Atlanta"] as const;

/** The words of the story, over the gold. All parts lie on each other, so the room they take never changes. */
export function Story({ director, story }: { director: Director; story: LiveState["story"] }) {
  const parts = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<number | null>(null);
  useLayoutEffect(() => {
    const box = parts.current;
    if (!box) return;
    const tell = () => {
      // in a very low window, or with very large letters, the words don't fit over the menu. Then they scroll in the room there is
      const { top, left, right } = box.getBoundingClientRect();
      const menu = document.querySelector(".menu ul")?.getBoundingClientRect();
      const fold = foldOf();
      const end = Math.min(menu && menu.height > 0 && menu.left < right ? menu.top - 4 : innerHeight - 6, fold?.across ? fold.from - 4 : innerHeight);
      const needs = Math.max(...[...box.children].map((part) => part.getBoundingClientRect().height));
      const room = Math.max(end - top, 60);
      setRoom(needs > room ? Math.round(room) : null);
      director.setWords(left, top + Math.min(needs, room));
    };
    tell();
    const seen = new ResizeObserver(tell);
    for (const part of box.children) seen.observe(part);
    addEventListener("resize", tell);
    return () => {
      seen.disconnect();
      removeEventListener("resize", tell);
    };
  }, [director]);
  useEffect(() => {
    director.attachNames([...(names.current?.querySelectorAll<HTMLElement>("button") ?? [])]);
    return () => director.attachNames([]);
  }, [director]);
  // the line that is told comes into view
  useEffect(() => {
    const box = parts.current;
    if (!box || room === null) return;
    const line = box.querySelector<HTMLElement>(".part.now p.on");
    box.scrollTop = line ? line.offsetTop - box.offsetTop - (room - line.offsetHeight) / 2 : 0;
  }, [room, story.part, story.line]);
  return (
    <>
      <section className="story" aria-label="About">
        <ul className="marks" aria-label="Parts of the story">
          {STORY.map((p, i) => (
            <li key={p.key}>
              <button type="button" aria-label={p.title} aria-current={i === story.part ? "step" : undefined} onClick={() => director.story?.jump(i)}>
                <i />
              </button>
            </li>
          ))}
        </ul>
        <div ref={parts} className={room === null ? "parts" : "parts tight"} style={room === null ? undefined : { maxHeight: room }} tabIndex={room === null ? undefined : 0}>
          {STORY.map((p, i) => (
            <div key={p.key} className={i === story.part ? "part now" : "part"}>
              <h2>{p.title}</h2>
              {p.lines.map((line, j) => (
                <p key={line} className={i === story.part && j === story.line ? "on" : undefined}>
                  {line}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>
      <div ref={names} className="names" role="group" aria-label="Stops on the map">
        {STOPS.map((name) => (
          <button key={name} type="button" hidden aria-pressed={false} data-stop={name}>
            {name}
          </button>
        ))}
      </div>
    </>
  );
}
