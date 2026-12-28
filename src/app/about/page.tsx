import { JsonLd } from "@/components/site/JsonLd";
import { AboutWords } from "@/components/words/AboutWords";
import { metadataFor } from "@/lib/metadata";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("about");

export default function AboutPage() {
  return (
    <>
      <JsonLd data={pageData("about")} />
      <AboutWords />
    </>
  );
}
