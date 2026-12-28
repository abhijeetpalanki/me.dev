"use client";

import { SECTIONS } from "@/content/site";
import { useLost, useSection } from "@/lib/section";
import { SectionLink } from "./SectionLink";

/** The six sections. It is the same menu in both views. */
export function Menu() {
  const now = useSection();
  const lost = useLost();
  return (
    <nav className="menu" aria-label="Sections">
      <ul>
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <SectionLink id={s.id} current={!lost && s.id === now}>
              {s.label}
            </SectionLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
