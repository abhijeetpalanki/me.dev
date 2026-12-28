import { JsonLd } from "@/components/site/JsonLd";
import { SkillsWords } from "@/components/words/SkillsWords";
import { metadataFor } from "@/lib/metadata";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("skills");

export default function SkillsPage() {
  return (
    <>
      <JsonLd data={pageData("skills")} />
      <SkillsWords />
    </>
  );
}
