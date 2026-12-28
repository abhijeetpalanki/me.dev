import type { Metadata } from "next";

import { SectionLink } from "@/components/site/SectionLink";

export const metadata: Metadata = { title: "Page not found | Abhijeet Palanki", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <article className="page lost">
      <h1>Page not found</h1>
      <p className="lead">There is nothing at this address. The menu has every section.</p>
      <p>
        <SectionLink id="home" className="button">
          Go to Home
        </SectionLink>
      </p>
    </article>
  );
}
