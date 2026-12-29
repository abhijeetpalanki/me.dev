import { JsonLd } from "@/components/site/JsonLd";
import { AboutWords } from "@/components/words/AboutWords";
import { ContactWords } from "@/components/words/ContactWords";
import { HomeWords } from "@/components/words/HomeWords";
import { JobsWords } from "@/components/words/JobsWords";
import { ProjectsWords } from "@/components/words/ProjectsWords";
import { SkillsWords } from "@/components/words/SkillsWords";
import { metadataFor } from "@/lib/metadata";
import { PREVIEW, PREVIEW_TOUR } from "@/lib/preview";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("home");

export default function HomePage() {
  return (
    <>
      <JsonLd data={pageData("home")} />
      <HomeWords tour={PREVIEW_TOUR ?? "main"} />
      {PREVIEW ? (
        <>
          <JobsWords />
          <SkillsWords />
          <ProjectsWords />
          <AboutWords />
          <ContactWords />
        </>
      ) : null}
    </>
  );
}
