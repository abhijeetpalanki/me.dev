"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { PERSON } from "@/content/site";
import { useDraft, writeDraft } from "@/lib/draft";
import { canAnswer, mailWith, NOTE_LIMIT, SENDS, sendNote } from "@/lib/note";

type Step = "write" | "sending" | "sent" | "failed";

/** A note to Abhijeet. Where the site can't send it itself, it opens in the visitor's own email, and the form says so. */
export function NoteForm() {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const { note, email } = useDraft();
  const field = useRef<HTMLTextAreaElement>(null);
  const [wrong, setWrong] = useState<{ field: "note" | "email"; text: string } | null>(null);
  const [step, setStep] = useState<Step>("write");
  const left = NOTE_LIMIT - note.length;

  useEffect(() => {
    if (step === "sent") done.current?.focus();
  }, [step]);
  const again = () => {
    writeDraft({ note: "" });
    setStep("write");
    requestAnimationFrame(() => field.current?.focus());
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === "sending") return;
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    const mistake = note.trim().length < 2 ? ({ field: "note", text: "Write a few words first." } as const) : canAnswer(email.trim()) ? null : ({ field: "email", text: "That email looks incomplete. Fix it, or leave it out." } as const);
    setWrong(mistake);
    if (mistake) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${mistake.field}"]`)?.focus();
      return;
    }
    if (!SENDS) {
      location.href = mailWith(note.trim());
      return;
    }
    setStep("sending");
    setStep((await sendNote({ note: note.trim(), email: email.trim(), website })) ? "sent" : "failed");
  };

  if (step === "sent")
    return (
      <div className="note-form">
        <h3 ref={done} tabIndex={-1}>
          Thank you. Your note is on its way to my inbox.
        </h3>
        <p>{email.trim() ? `I'll answer at ${email.trim()}.` : `You didn't leave an address, so write to ${PERSON.email} if you want an answer.`}</p>
        <button className="button" type="button" onClick={again}>
          Write another
        </button>
      </div>
    );
  return (
    <form ref={form} className="note-form" onSubmit={(e) => void submit(e)} noValidate>
      <label htmlFor={`${id}-note`}>Your note</label>
      <textarea
        ref={field}
        id={`${id}-note`}
        name="note"
        value={note}
        maxLength={NOTE_LIMIT}
        rows={6}
        required
        aria-invalid={wrong?.field === "note" ? true : undefined}
        aria-describedby={`${id}-count ${id}-wrong`}
        onChange={(e) => {
          writeDraft({ note: e.target.value });
          setWrong(null);
        }}
      />
      <p id={`${id}-count`} className="count">
        {left} of {NOTE_LIMIT} characters left
      </p>
      {SENDS ? (
        <>
          <label htmlFor={`${id}-email`}>Your email, if you want an answer</label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            aria-invalid={wrong?.field === "email" ? true : undefined}
            aria-describedby={`${id}-wrong`}
            onChange={(e) => {
              writeDraft({ email: e.target.value });
              setWrong(null);
            }}
          />
          <Trap />
        </>
      ) : null}
      <p id={`${id}-wrong`} className="wrong" role="alert">
        {wrong?.text ?? (step === "failed" ? "Your note didn't get through. It's still here, so try again, or send it by email." : "")}
      </p>
      <button className="button" type="submit" aria-disabled={step === "sending"}>
        {!SENDS ? "Open it in my email app" : step === "sending" ? "Sending" : step === "failed" ? "Try again" : "Send it"}
      </button>
      {step === "failed" ? (
        <a className="button second" href={mailWith(note.trim())}>
          Send it by email
        </a>
      ) : null}
      <p className="fine">
        {SENDS ? "I use your address only to answer you. Netlify, which hosts this site, passes the note on." : `You send it from your own email, to ${PERSON.email}. This site keeps nothing you write.`}
      </p>
    </form>
  );
}

/** Programs that fill in every field give themselves away here. People and screen readers never meet it. */
export function Trap() {
  return (
    <div className="trap" aria-hidden="true">
      <input name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
