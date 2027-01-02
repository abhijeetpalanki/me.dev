"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

import { ProjectItem } from "@/components/words/ProjectList";
import { PROJECTS, SMALL, stepsOf } from "@/content/projects";
import type { Director } from "@/lib/director";
import type { LiveState } from "@/lib/live-state";
import { PREVIEW } from "@/lib/preview";
import { Arrow } from "./Arrow";
import { Dialog } from "./Dialog";

const TOTAL = PROJECTS.length + SMALL.length;

export function HouseCard({ director, house }: { director: Director; house: LiveState["house"] }) {
  const { view, drawer, told, built } = house;
  const [all, setAll] = useState(false);
  const shown = useRef("");
  const opens = useRef<ReturnType<typeof setTimeout>>(undefined);
  const card = useRef<HTMLElement>(null);
  const byKey = useRef(false);
  const project = view === 8 ? SMALL[drawer] : PROJECTS[view];

  useEffect(() => {
    // the button that was pressed with the keyboard went away with its card, so the keyboard goes on at the first one of the new card
    if (byKey.current) card.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
    byKey.current = false;
    // whoever is already at the next project doesn't want the last one to open
    return () => {
      clearTimeout(opens.current);
      shown.current = "";
    };
  }, [view, drawer]);
  const steps = project ? stepsOf(project) : [];
  const how = steps[built];
  const next = steps[built + 1];
  const wasBuilt = useRef(-1);
  useEffect(() => {
    // the buttons change with every step, so the keyboard goes on at the first one, or where it came from
    const from = wasBuilt.current;
    wasBuilt.current = built;
    if (byKey.current && from !== built) card.current?.querySelector<HTMLElement>(built < 0 ? ".how" : ".acts button")?.focus({ preventScroll: true });
    if (from !== built) byKey.current = false;
  }, [built]);
  const tell = (e: MouseEvent, step: number) => {
    byKey.current = e.detail === 0;
    director.tellBuilt(step);
  };
  const visit = (e: MouseEvent, to: number, at = -1) => {
    byKey.current = e.detail === 0;
    director.visit(to, at);
  };

  /** The first press rolls down a picture of the live project, and a moment later the project opens. A second press doesn't wait. */
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    const link = e.currentTarget;
    if (shown.current === link.href || e.ctrlKey || e.metaKey || e.shiftKey || !director.picture()) return;
    // inside another page a link only opens straight from the press
    if (PREVIEW) return;
    e.preventDefault();
    shown.current = link.href;
    opens.current = setTimeout(() => {
      if (link.isConnected) link.click();
      opens.current = setTimeout(() => (shown.current = ""), 400);
    }, 750);
  };

  return (
    <section ref={card} className={project ? `card house with-arrows${project.built && !how ? " tells-how" : ""}` : "card house slim"} aria-label="Projects">
      {project ? (
        <>
          <Arrow way="back" label="Previous project" onPress={() => director.along(-1)} />
          {how ? (
            <div className="card-text" key="how">
              <p className="gold">
                How I built {how.of}, {how.at + 1} of {steps.filter((s) => s.of === how.of).length}
              </p>
              <h2>{how.title}</h2>
              <p>{how.text}</p>
              <div className="acts">
                <button type="button" className="button" onClick={(e) => tell(e, built + 1)}>
                  {next ? "Next" : "Back to the room"}
                </button>
                {built > 0 ? (
                  <button type="button" className="button quiet" onClick={(e) => tell(e, built - 1)}>
                    Back
                  </button>
                ) : null}
                {next ? (
                  <button type="button" className="button quiet" onClick={(e) => tell(e, -1)}>
                    Close
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="card-text" key="room">
                <p className="gold">{project.tech ?? `Drawer ${drawer + 1} of ${SMALL.length}`}</p>
                <h2>{project.name}</h2>
                <p>{project.read ? `${project.line} ${project.read}` : project.line}</p>
                {told ? <p className="told">{told}</p> : null}
                <div className="acts">
                  {project.app ? (
                    <a className="button" href={project.app} target="_blank" rel="noopener">
                      Try the app<span className="sr">, {project.name} (opens in a new tab)</span>
                    </a>
                  ) : null}
                  <a className={project.app ? "button quiet" : "button"} href={project.open} target="_blank" rel="noopener" onClick={open}>
                    {project.app ? "Website" : "Open"}
                    <span className="sr">
                      {project.app ? " of" : ""} {project.name} (opens in a new tab)
                    </span>
                  </a>
                  {project.code ? (
                    <a className="button quiet" href={project.code} target="_blank" rel="noopener">
                      Code<span className="sr"> of {project.name} (opens in a new tab)</span>
                    </a>
                  ) : null}
                    <button type="button" className="button quiet" onClick={(e) => visit(e, -1)}>
                    All rooms
                  </button>
                {project.built ? (
                    <button type="button" className="button quiet how" onClick={(e) => tell(e, 0)}>
                      How I built it
                    </button>
                  ) : null}
                </div>
            </div>
          )}
          <Arrow way="on" label="Next project" onPress={() => director.along(1)} />
        </>
      ) : (
        <div className="acts">
          <button type="button" className="button quiet" onClick={() => setAll(true)}>
            All {TOTAL} projects
          </button>
          <button type="button" className="button quiet" onClick={(e) => visit(e, 8, 0)}>
            {SMALL.length} more in drawers
          </button>
        </div>
      )}
      <Dialog title={`All ${TOTAL} projects`} open={all} onClose={() => setAll(false)}>
        <ul className="works">
          {[...PROJECTS, ...SMALL].map((p) => (
            <ProjectItem key={p.name} project={p} level="h3" />
          ))}
        </ul>
      </Dialog>
    </section>
  );
}
