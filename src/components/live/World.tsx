"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { useLost, useSection } from "@/lib/section";
import { keepView, miss3D, useView } from "@/lib/view";

const Nothing = () => null;
/** The 3D is a separate download, asked for only when it is going to be shown. */
const Live = dynamic(
  () =>
    import("./Live")
      .then((m) => m.Live)
      .catch(() => {
        miss3D();
        return Nothing;
      }),
  { ssr: false },
);

// The rest of the 3D code would only be found once the first part runs. Asking for it here saves those round trips.
if (typeof document !== "undefined" && document.documentElement.dataset.view === "live") {
  import("./Live").catch(() => undefined);
  import("@/world/scene.js").catch(() => undefined);
}

/** Sits in the layout, so it stays while the address changes. In the simple view there is nothing of it on the page. */
export function World({ grotesk }: { grotesk: string }) {
  const view = useView();
  const section = useSection();
  const lost = useLost();
  const path = usePathname();
  const from = useRef(path);
  useLayoutEffect(keepView, []);
  // the link that was pressed may be gone with its page. The keyboard then goes on from the top of the new one
  useEffect(() => {
    if (from.current === path) return;
    from.current = path;
    if (document.activeElement === document.body) document.getElementById("content")?.focus({ preventScroll: true });
  }, [path]);
  return view === "live" && !lost ? <Live section={section} typeface={grotesk} /> : null;
}
