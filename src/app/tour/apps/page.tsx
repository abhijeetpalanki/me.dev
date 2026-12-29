import { HomeWords } from "@/components/words/HomeWords";
import { tourMetadata } from "@/lib/metadata";

export const metadata = tourMetadata("apps");

/** Home, with another tour behind its button. */
export default function AppsTourPage() {
  return <HomeWords tour="apps" />;
}
