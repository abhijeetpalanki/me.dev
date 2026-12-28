import { JsonLd } from "@/components/site/JsonLd";
import { ContactWords } from "@/components/words/ContactWords";
import { metadataFor } from "@/lib/metadata";
import { pageData } from "@/lib/structured";

export const metadata = metadataFor("contact");

export default function ContactPage() {
  return (
    <>
      <JsonLd data={pageData("contact")} />
      <ContactWords />
    </>
  );
}
