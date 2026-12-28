import { JsonLd } from "@/components/site/JsonLd";
import { JobsWords } from "@/components/words/JobsWords";
import { metadataFor } from "@/lib/metadata";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("jobs");

export default function JobsPage() {
  return (
    <>
      <JsonLd data={pageData("jobs")} />
      <JobsWords />
    </>
  );
}
