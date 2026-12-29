import { tourAt } from "@/content/tour";

/** A preview is a single page that works from any folder, so its sections are "#jobs" and not "/jobs". */
export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";
/** A preview has no addresses of its own, so the tour to try is chosen when it is built. */
export const PREVIEW_TOUR = PREVIEW ? tourAt(`/tour/${process.env.NEXT_PUBLIC_PREVIEW_TOUR ?? ""}`) : null;
