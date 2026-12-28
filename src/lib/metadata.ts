import type { Metadata } from "next";

import { PERSON, section, type SectionId } from "@/content/site";

/** A page that sets its own share text would lose the picture, so each one names it. */
const card = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: `A white, black and gold robot waving, next to the words ${PERSON.name}, ${PERSON.role}`,
};

/** The title, description and address of one section, for search engines and shared links. */
export const metadataFor = (id: SectionId): Metadata => {
  const { path, title, description } = section(id);
  const full = id === "home" ? title : `${title} | ${PERSON.name}`;
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: path },
    openGraph: { type: id === "home" || id === "about" ? "profile" : "website", siteName: PERSON.name, locale: "en_US", url: path, title: full, description, images: [card] },
    twitter: { card: "summary_large_image", title: full, description, images: [card] },
  };
};
