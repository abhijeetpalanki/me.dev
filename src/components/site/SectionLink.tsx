"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { section, type SectionId } from "@/content/site";
import { PREVIEW } from "@/lib/preview";
import { askFor } from "@/lib/section";

interface Props {
  id: SectionId;
  children: ReactNode;
  className?: string;
  current?: boolean;
}

/** A link to a section. In 3D the page stays and only the scene changes, so the page must not jump to its top. */
export function SectionLink({ id, children, className, current }: Props) {
  const shared = { className, "data-section-link": id, "aria-current": current ? ("page" as const) : undefined };
  if (PREVIEW) {
    return (
      <a href={`#${id}`} {...shared}>
        {children}
      </a>
    );
  }
  return (
    <Link href={section(id).path} onNavigate={() => askFor(id)} {...shared}>
      {children}
    </Link>
  );
}
