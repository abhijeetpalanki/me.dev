"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A list over the whole screen. The browser's own dialog keeps the keyboard inside, closes with Escape, and gives the focus back. */
export function Dialog({ title, open, onClose, children }: Props) {
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={box} className="list" aria-labelledby={id} onClose={onClose}>
      {open ? (
        <div>
          <div className="list-top">
            <h2 id={id}>{title}</h2>
            <button type="button" className="button quiet" onClick={onClose}>
              Close
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
