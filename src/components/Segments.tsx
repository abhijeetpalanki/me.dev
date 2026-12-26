import { useLayoutEffect, useRef } from "react";
import { haptic } from "../lib/haptic";

interface SegmentsProps<T extends string | number> {
  label: string;
  /** `label` is the full name, for when `text` is only a short form of it. */
  options: readonly { value: T; text: string; label?: string }[];
  value: T | null;
  onChange: (value: T) => void;
  /** The option under the mouse or the keyboard focus. */
  onPoint?: (value: T | null) => void;
  compact?: boolean;
}

/** A row of choices with one highlight that slides from the old choice to the new one. */
const Segments = <T extends string | number>({
  label,
  options,
  value,
  onChange,
  onPoint,
  compact = false,
}: SegmentsProps<T>) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const thumb = thumbRef.current;
    if (!row || !thumb) return;
    const place = (): void => {
      const chosen = row.querySelector<HTMLElement>('[aria-pressed="true"]');
      thumb.style.opacity = chosen ? "1" : "0";
      if (!chosen) return;
      thumb.style.width = `${chosen.offsetWidth}px`;
      thumb.style.translate = `${chosen.offsetLeft}px 0`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(row);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={label}
      className="relative inline-flex max-w-full rounded-full border border-stone-700 bg-ground/90 shadow-[0_4px_0_#2a2826]"
    >
      <span
        ref={thumbRef}
        aria-hidden="true"
        className="absolute inset-y-0 left-0 rounded-full bg-amber opacity-0 transition-[translate,width,opacity] duration-300 ease-spring"
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          aria-label={option.label}
          onPointerEnter={() => onPoint?.(option.value)}
          onPointerLeave={() => onPoint?.(null)}
          onFocus={() => onPoint?.(option.value)}
          onBlur={() => onPoint?.(null)}
          onClick={() => {
            haptic();
            onChange(option.value);
          }}
          className={`relative min-h-11 rounded-full text-sm font-medium whitespace-nowrap text-stone-200 transition-[color,translate] duration-200 hover:text-white active:translate-y-0.5 aria-pressed:text-stone-950 ${compact ? "px-2.5 sm:px-3.5" : "px-3.5 sm:px-4"}`}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
};

export default Segments;
