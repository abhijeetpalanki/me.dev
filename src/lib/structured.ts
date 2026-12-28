import { SCHOOL } from "@/content/jobs";
import { CERTIFICATE, PERSON, SITE_URL, section, type SectionId } from "@/content/site";
import { SKILLS } from "@/content/skills";

const personId = `${SITE_URL}/#person`;
const siteId = `${SITE_URL}/#website`;

/** What search engines read about the person and the site. Every fact in it is also on a page. */
export const siteData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": personId,
      name: PERSON.name,
      url: SITE_URL,
      image: `${SITE_URL}/opengraph-image.jpg`,
      jobTitle: PERSON.role,
      worksFor: { "@type": "Organization", name: PERSON.employer },
      alumniOf: SCHOOL.map((s) => ({ "@type": "CollegeOrUniversity", name: s.place })),
      hasCredential: {
        "@type": "EducationalOccupationalCredential",
        name: `${CERTIFICATE.name} (${CERTIFICATE.code})`,
        credentialCategory: "certification",
        recognizedBy: { "@type": "Organization", name: CERTIFICATE.by },
      },
      knowsAbout: SKILLS.map((s) => s.name),
      sameAs: [PERSON.github, PERSON.linkedin],
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      name: PERSON.name,
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": personId },
    },
  ],
};

/** One page of the site, tied to the site and the person. */
export const pageData = (id: SectionId) => {
  const { path, title, description } = section(id);
  const url = `${SITE_URL}${path === "/" ? "/" : path}`;
  return {
    "@context": "https://schema.org",
    "@type": id === "home" || id === "about" ? "ProfilePage" : id === "contact" ? "ContactPage" : "WebPage",
    "@id": `${url}#page`,
    url,
    name: title,
    description,
    isPartOf: { "@id": siteId },
    ...(id === "home" || id === "about" ? { mainEntity: { "@type": "Person", "@id": personId, name: PERSON.name, url: SITE_URL } } : { about: { "@id": personId } }),
  };
};
