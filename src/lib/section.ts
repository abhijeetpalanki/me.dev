"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useSyncExternalStore } from "react";

import { isSection, SECTIONS, section, sectionOf, type SectionId } from "@/content/site";
import { tourAt, type TourId } from "@/content/tour";
import { PREVIEW, PREVIEW_TOUR } from "./preview";

const fromHash = (): SectionId => SECTIONS.find((s) => s.id === location.hash.slice(1))?.id ?? "home";
const onHash = (tell: () => void) => {
  addEventListener("hashchange", tell);
  return () => removeEventListener("hashchange", tell);
};
const atHome = (): SectionId => "home";

/** A section that was just asked for, while its page is still on the way. The menu and the 3D don't wait for the network. */
let wanted: SectionId | null = null;
const asking = new Set<() => void>();
const want = (id: SectionId | null) => {
  if (wanted === id) return;
  wanted = id;
  asking.forEach((tell) => tell());
};
const onWanted = (tell: () => void) => {
  asking.add(tell);
  return () => void asking.delete(tell);
};
const nobody = (): SectionId | null => null;
/** Someone follows a link to a section. */
export const askFor = (id: SectionId): void => {
  if (!PREVIEW) want(id);
};

/** The section in the address, or the one on its way there. Nothing else decides where the visitor is, so Back and Forward always work. */
export function useSection(): SectionId {
  const path = usePathname();
  const hash = useSyncExternalStore(onHash, fromHash, atHome);
  const asked = useSyncExternalStore(onWanted, () => wanted, nobody);
  const there = PREVIEW ? hash : sectionOf(path).id;
  const now = asked ?? there;
  useEffect(() => {
    if (asked === there) want(null);
  }, [asked, there]);
  useEffect(() => {
    const back = () => want(null);
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (PREVIEW) document.documentElement.dataset.section = now;
  }, [now]);
  return now;
}

/** There is nothing at this address, and nobody is on the way to a section. */
export function useLost(): boolean {
  const path = usePathname();
  const asked = useSyncExternalStore(onWanted, () => wanted, nobody);
  return !PREVIEW && !asked && !isSection(path) && !tourAt(path);
}

/** The tour that the button on Home starts: the one in the address, or else the main one. */
export function useTour(): TourId {
  const path = usePathname();
  return (PREVIEW ? PREVIEW_TOUR : tourAt(path)) ?? "main";
}

/** Goes to a section, as a new step for the Back button. */
export function useGoTo(): (id: SectionId) => void {
  const router = useRouter();
  return useCallback(
    (id) => {
      if (PREVIEW) location.hash = id;
      else {
        askFor(id);
        router.push(section(id).path, { scroll: false });
      }
    },
    [router],
  );
}
