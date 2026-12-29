import { HomeWords } from "@/components/words/HomeWords";
import { tourMetadata } from "@/lib/metadata";

export const metadata = tourMetadata("build");

/** Home, with another tour behind its button. */
export default function BuildTourPage() {
  return <HomeWords tour="build" />;
}
