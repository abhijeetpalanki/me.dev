import { HomeWords } from "@/components/words/HomeWords";
import { tourMetadata } from "@/lib/metadata";

export const metadata = tourMetadata("web");

/** Home, with another tour behind its button. */
export default function WebTourPage() {
  return <HomeWords tour="web" />;
}
