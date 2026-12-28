import { PERSON } from "@/content/site";
import { PREVIEW } from "./preview";

/** The longest note the paper has room for. */
export const NOTE_LIMIT = 600;

/**
 * Does the page itself send the note? Only once Netlify takes in forms for this site (see README). Until then a note opens in the
 * visitor's own email, and the words around it say so. A preview never sends anything.
 */
export const SENDS = process.env.NEXT_PUBLIC_NOTES === "on" && !PREVIEW;

const SUBJECT = "A note from your website";
const PATIENCE = 12_000;

/** An email with the note already in it, for the visitor to send from their own address. */
export const mailWith = (note: string): string => `mailto:${PERSON.email}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(note)}`;

export interface Note {
  note: string;
  /** Where to answer. Empty when the visitor left it out. */
  email: string;
  /** A field that people don't see. Only a program fills it in. */
  website: string;
}

/** Is this an address someone could answer to? Empty is fine too: nobody has to leave one. */
export const canAnswer = (email: string): boolean => email === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** Hands the note to Netlify, which mails it on. True only when it was taken in. The names of the fields stand in public/__forms.html too. */
export const sendNote = async ({ note, email, website }: Note): Promise<boolean> => {
  try {
    const answer = await fetch("/__forms.html", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ "form-name": "note", subject: SUBJECT, email, note, website }).toString(),
      signal: AbortSignal.timeout(PATIENCE),
    });
    return answer.ok;
  } catch {
    return false;
  }
};

/** Copies text. Returns false when the browser doesn't allow it. */
export const copy = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
