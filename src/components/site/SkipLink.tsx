"use client";

/** The first stop of the keyboard. It moves the focus and leaves the address alone. */
export function SkipLink() {
  return (
    <a
      className="skip"
      href="#content"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById("content")?.focus();
      }}
    >
      Skip to the content
    </a>
  );
}
