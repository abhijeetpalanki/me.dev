"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { CopyEmail } from "@/components/words/CopyEmail";
import { Trap } from "@/components/words/NoteForm";
import { PERSON } from "@/content/site";
import type { Director } from "@/lib/director";
import type { LiveState } from "@/lib/live-state";
import { useDraft, writeDraft } from "@/lib/draft";
import { canAnswer, mailWith, NOTE_LIMIT, SENDS, sendNote } from "@/lib/note";

const THANKS = {
  no: "That throw was for show. The paper can’t reach me from here yet, but your email can.",
  sending: "One moment, please.",
  yes: "Your note is on its way to my inbox.",
  failed: "The robot threw it, but the internet dropped it. Your words are still here.",
} as const;

/** A real form that lies on the robot's sheet of paper. The robot folds the note and throws it, and meanwhile the page sends it. Where the page can't send, the visitor's own email does, and the paper says so. */
export function PaperForm({ director, note }: { director: Director; note: LiveState["note"] }) {
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const wrote = useRef(false);
  const { note: text, email } = useDraft();
  const [wrong, setWrong] = useState<{ field: "note" | "email"; text: string } | null>(null);
  const [sent, setSent] = useState<"no" | "sending" | "yes" | "failed">("no");
  const { shown, mode, card, small } = note;
  const alone = small && mode === "thanks";

  useEffect(() => {
    director.attachForm(form.current);
    return () => director.attachForm(null);
  }, [director]);
  useEffect(() => {
    if (shown && mode === "thanks" && wrote.current) thanks.current?.focus({ preventScroll: true });
  }, [shown, mode]);
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const lean = () => {
      clearTimeout(timer);
      timer = setTimeout(() => director.note?.focus(!!document.activeElement?.matches(".paper textarea, .paper input")), 60);
    };
    el.addEventListener("focusin", lean);
    el.addEventListener("focusout", lean);
    window.visualViewport?.addEventListener("resize", lean);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("focusin", lean);
      el.removeEventListener("focusout", lean);
      window.visualViewport?.removeEventListener("resize", lean);
    };
  }, [director]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode !== "write") return;
    if (text.trim().length < 2) {
      setWrong({ field: "note", text: "Write a few words first." });
      field.current?.focus();
      return;
    }
    if (!canAnswer(email.trim())) {
      setWrong({ field: "email", text: "That email looks incomplete. Fix it, or leave it out." });
      form.current?.querySelector<HTMLElement>('[name="email"]')?.focus();
      return;
    }
    wrote.current = true;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (SENDS) void send(String(new FormData(form.current ?? undefined).get("website") ?? ""));
    director.note?.throwIt(text.trim());
  };
  const send = async (website: string) => {
    setSent("sending");
    const taken = await sendNote({ note: text.trim(), email: email.trim(), website });
    setSent(taken ? "yes" : "failed");
    director.set({ say: taken ? "Your note is on its way to Abhijeet's inbox" : "Your note didn't get through. You can try again, or send it by email" });
  };
  const retry = () => {
    void send("");
    thanks.current?.focus({ preventScroll: true });
  };
  const start = () => {
    director.note?.open();
    requestAnimationFrame(() => field.current?.focus());
  };
  const again = () => {
    writeDraft({ note: "" });
    setSent("no");
    director.note?.again();
    requestAnimationFrame(() => field.current?.focus());
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    document.getElementById("stage")?.focus();
  };

  return (
    <form ref={form} className={`paper is-${mode}${card ? " beside" : ""}`} aria-labelledby="paper-title" noValidate hidden={!shown} onSubmit={submit} onKeyDown={keys}>
      <h2 id="paper-title" className={alone ? "sr" : undefined}>
        Contact me
      </h2>
      <p className="address" hidden={alone}>
        <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
        <CopyEmail onCopied={() => director.note?.contact?.nod()} />
      </p>
      <ul className="links" hidden={alone}>
        <li>
          <a href={PERSON.linkedin} target="_blank" rel="me noopener">
            LinkedIn<span className="sr"> (opens in a new tab)</span>
          </a>
        </li>
        <li>
          <a href={PERSON.github} target="_blank" rel="me noopener">
            GitHub<span className="sr"> (opens in a new tab)</span>
          </a>
        </li>
        <li>
          <a href={PERSON.resume} target="_blank" rel="noopener">
            Resume<span className="sr"> (PDF, opens in a new tab)</span>
          </a>
        </li>
      </ul>
      {mode === "compact" ? (
        <button type="button" className="write-here" onClick={start}>
          Write on this paper
        </button>
      ) : null}
      {mode === "write" ? (
        <div className="write">
          <div className="label-row">
            <label htmlFor="paper-note">Or write on this paper</label>
            <span id="paper-count" className={text.length > NOTE_LIMIT - 60 ? "count near-end" : "count"}>
              {text.length} of {NOTE_LIMIT}
            </span>
          </div>
          <textarea
            ref={field}
            id="paper-note"
            value={text}
            maxLength={NOTE_LIMIT}
            name="note"
            required
            aria-invalid={wrong?.field === "note" ? true : undefined}
            aria-describedby="paper-count paper-wrong"
            onChange={(e) => {
              writeDraft({ note: e.target.value });
              setWrong(null);
              director.note?.contact?.typed((e.target.selectionStart % 26) / 13 - 1);
            }}
          />
          {SENDS ? (
            <>
              <div className="label-row">
                <label htmlFor="paper-email">Your email, if you want an answer</label>
              </div>
              <input
                id="paper-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                aria-invalid={wrong?.field === "email" ? true : undefined}
                aria-describedby="paper-wrong"
                onChange={(e) => {
                  writeDraft({ email: e.target.value });
                  setWrong(null);
                }}
              />
              <Trap />
            </>
          ) : null}
          <p id="paper-wrong" className="wrong" role="alert">
            {wrong?.text}
          </p>
          <button className="fold">Fold and throw it</button>
          {SENDS ? null : <p className="fine">Then you can send it from your own email.</p>}
        </div>
      ) : null}
      {mode === "thanks" ? (
        <div className={alone ? "thanks alone" : "thanks"}>
          <h3 ref={thanks} tabIndex={-1}>
            {sent === "failed" ? "It didn’t get through" : sent === "sending" ? "Sending your note" : "Thank you"}
          </h3>
          <p>{THANKS[sent]}</p>
          {sent === "failed" ? (
            <button type="button" className="fold" onClick={retry}>
              Try again
            </button>
          ) : null}
          {sent === "no" || sent === "failed" ? (
            <a className={sent === "no" ? "fold" : "again"} href={mailWith(text.trim())}>
              Send it by email
            </a>
          ) : null}
          {sent === "no" || sent === "yes" ? (
            <button type="button" className="again" onClick={again}>
              Write another
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
