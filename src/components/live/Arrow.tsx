interface Props {
  way: "back" | "on";
  label: string;
  /** Nothing further this way. The button stays where it is, so a keyboard doesn't lose its place. */
  end?: boolean;
  onPress: () => void;
}

export function Arrow({ way, label, end = false, onPress }: Props) {
  return (
    <button type="button" className="arrow" aria-label={label} aria-disabled={end || undefined} onClick={() => !end && onPress()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={way === "back" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
}
