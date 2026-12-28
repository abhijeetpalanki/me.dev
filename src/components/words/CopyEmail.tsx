"use client";

import { useEffect, useState } from "react";

import { PERSON } from "@/content/site";
import { copy } from "@/lib/note";

type Told = "" | "Copied" | "Select it to copy";

/** Copies the address in one tap. onCopied lets the robot nod. */
export function CopyEmail({ onCopied }: { onCopied?: () => void }) {
  const [told, setTold] = useState<Told>("");
  useEffect(() => {
    if (!told) return;
    const timer = setTimeout(() => setTold(""), 2200);
    return () => clearTimeout(timer);
  }, [told]);
  const press = async () => {
    const worked = await copy(PERSON.email);
    setTold(worked ? "Copied" : "Select it to copy");
    if (worked) onCopied?.();
  };
  return (
    <>
      <button type="button" className="copy" onClick={press}>
        {told || "Copy"}
        <span className="sr"> email address</span>
      </button>
      <span className="sr" role="status">
        {told === "Copied" ? "Email address copied" : told}
      </span>
    </>
  );
}
