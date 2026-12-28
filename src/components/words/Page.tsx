import type { ReactNode } from "react";

import type { SectionId } from "@/content/site";

interface Props {
  id: SectionId;
  title: string;
  /** One or two sentences under the title. */
  lead?: ReactNode;
  children: ReactNode;
}

/** One section of the simple view. The heading of a page is always its only h1. */
export function Page({ id, title, lead, children }: Props) {
  return (
    <article className={`page page-${id}`} data-words={id}>
      <h1>{title}</h1>
      {lead ? <p className="lead">{lead}</p> : null}
      {children}
    </article>
  );
}
