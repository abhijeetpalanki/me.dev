import { JsonLd } from "@/components/site/JsonLd";
import { ProjectsWords } from "@/components/words/ProjectsWords";
import { metadataFor } from "@/lib/metadata";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("projects");

export default function ProjectsPage() {
  return (
    <>
      <JsonLd data={pageData("projects")} />
      <ProjectsWords />
    </>
  );
}
