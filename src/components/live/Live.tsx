"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { section as about, type SectionId } from "@/content/site";
import { Director, type Trouble } from "@/lib/director";
import { TOURS, TOUR_BUTTON } from "@/content/tour";
import { PREVIEW } from "@/lib/preview";
import { useGoTo, useTour } from "@/lib/section";
import { giveUp3D, leaveLive, miss3D } from "@/lib/view";
import { CrewCard } from "./CrewCard";
import { HouseCard } from "./HouseCard";
import { JobCard } from "./JobCard";
import { Line, Near } from "./Near";
import { PaperForm } from "./PaperForm";
import { Story } from "./Story";
import { Tour } from "./Tour";

interface Props {
  section: SectionId;
  typeface: string;
}
const sectionTitle = (id: SectionId): string => (id === "home" ? about(id).title : about(id).label);
const nothing = () => () => undefined;

const LESS = "(prefers-reduced-motion: reduce)";

/**
 * The 3D view. A phone can take the 3D away from a page that was out of sight for a while. Then it's built again, and only when that
 * keeps happening the simple view opens. It's also built again when someone asks their device for less motion.
 */
export function Live(props: Props) {
  const [round, setRound] = useState(0);
  const losses = useRef<number[]>([]);
  useEffect(() => {
    const wish = matchMedia(LESS);
    const changed = () => setRound((n) => n + 1);
    wish.addEventListener("change", changed);
    return () => wish.removeEventListener("change", changed);
  }, []);
  const trouble = useCallback((why: Trouble) => {
    if (why === "broken") return giveUp3D();
    if (why === "missing") return miss3D();
    const now = performance.now();
    losses.current = [...losses.current.filter((t) => now - t < 60_000), now];
    if (why === "slow" || losses.current.length > 2) return leaveLive();
    const again = () => {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener("visibilitychange", again);
      setRound((n) => n + 1);
    };
    document.addEventListener("visibilitychange", again);
    again();
  }, []);
  return <Show key={round} {...props} onTrouble={trouble} />;
}

/** The picture, and the words and buttons that belong to it. */
function Show({ section, typeface, onTrouble }: Props & { onTrouble: (why: Trouble) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const [director, setDirector] = useState<Director | null>(null);
  const goTo = useGoTo();
  const first = useRef({ section, goTo, typeface });
  useEffect(() => {
    first.current = { section, goTo, typeface };
  });

  useEffect(() => {
    const root = document.documentElement;
    if (!host.current) return;
    const made = new Director({
      host: host.current,
      section: first.current.section,
      typeface: first.current.typeface,
      calm: matchMedia(LESS).matches,
      goTo: (id) => first.current.goTo(id),
      onReady: () => (root.dataset.ready = "yes"),
      onFail: onTrouble,
    });
    setDirector(made);
    return () => {
      made.stop();
      setDirector(null);
      delete root.dataset.ready;
      delete root.dataset.at;
      delete root.dataset.close;
      delete root.dataset.writing;
    };
  }, [onTrouble]);

  // gold points start at the button that was pressed, and the robot looks at the one that is pointed at
  useEffect(() => {
    if (!director) return;
    const middle = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const link = (e: Event) => (e.target instanceof Element ? e.target.closest("[data-section-link]") : null);
    const press = (e: MouseEvent) => {
      const el = link(e);
      if (el) pressed.current = middle(el);
    };
    const look = (e: Event) => {
      const el = link(e);
      if (el) {
        const { x, y } = middle(el);
        director.glance(x, y);
      }
    };
    const away = (e: Event) => link(e) && director.glance(null);
    const over = (e: PointerEvent) => e.pointerType === "mouse" && look(e);
    document.addEventListener("click", press, true);
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", away);
    document.addEventListener("focusin", look);
    document.addEventListener("focusout", away);
    return () => {
      document.removeEventListener("click", press, true);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", away);
      document.removeEventListener("focusin", look);
      document.removeEventListener("focusout", away);
    };
  }, [director]);

  useEffect(() => {
    director?.go(section, pressed.current);
    pressed.current = null;
  }, [director, section]);

  return (
    <div className="live">
      <div ref={host} className="picture" data-pictures={PREVIEW ? "./rooms/" : "/rooms/"} />
      {director ? <Words director={director} /> : null}
    </div>
  );
}

function Words({ director }: { director: Director }) {
  const state = useSyncExternalStore(director.subscribe, director.snapshot, director.snapshot);
  const ui = useRef<HTMLDivElement>(null);
  const { section, crew, house, zoom, tour } = state;
  const near = section === "contact" && state.note.near && !tour;
  const here = useTour();
  const said = tour ? TOURS[tour.id].stops[tour.stop].lines : [];
  const close = !!zoom || (section === "skills" && crew.robot >= 0) || (section === "projects" && house.view >= 0);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.at = section;
    if (close) root.dataset.close = "yes";
    else delete root.dataset.close;
    if (near) root.dataset.writing = "yes";
    else delete root.dataset.writing;
    director.fit();
  }, [director, section, close, near, tour]);
  // whenever a card or the hint takes more or less room, the 3D takes the rest
  useEffect(() => {
    if (!ui.current) return nothing()();
    director.fit();
    const seen = new ResizeObserver(() => director.fit());
    ui.current.querySelectorAll(".card, .hint-row").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [director, section, state.awake, state.told, tour]);

  return (
    <div ref={ui} className={tour ? "live-ui touring" : "live-ui"}>
      <h1 className="sr">{sectionTitle(section)}</h1>
      {section === "home" && state.awake && !tour ? <Near director={director} told={state.told} /> : null}
      {section === "home" && state.told && !tour ? <Line told={state.told} /> : null}
      <div className="hint-row">
        <p className="hint">{state.hint || (section === "about" && !tour ? director.words(state.story.tip) : "")}</p>
      </div>
      {section === "home" && !tour ? (
        <div className="home-acts">
          <button type="button" className="button" onClick={() => director.tour.start(here)}>
            {TOUR_BUTTON}
          </button>
          {state.awake ? (
            <button type="button" className="chest" onClick={() => director.toggleChest()}>
              {state.chestOpen ? "Close chest" : "Open chest"}
            </button>
          ) : null}
        </div>
      ) : null}
      {tour ? <Tour director={director} tour={tour} /> : null}
      {section === "jobs" && !tour ? <JobCard director={director} job={state.job} /> : null}
      {section === "skills" && !tour ? <CrewCard director={director} crew={crew} /> : null}
      {section === "projects" && !tour ? <HouseCard director={director} house={house} /> : null}
      {section === "about" && !tour ? <Story director={director} story={state.story} /> : null}
      {section === "contact" && !tour ? <PaperForm director={director} note={state.note} /> : null}
      <p className="sr" role="status">
        {tour ? director.words(director.calm || tour.stop === director.tour.last ? said.join(" ") : said[tour.line]) : state.say}
      </p>
    </div>
  );
}
