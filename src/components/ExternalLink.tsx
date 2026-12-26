import type { ComponentProps } from "react";

interface ExternalLinkProps extends Omit<ComponentProps<"a">, "target" | "rel" | "aria-label"> {
  href: string;
  /** Full name for screen readers, when the visible words need their context. */
  label?: string;
}

/** Opens in a new tab. The arrow steps up and out on hover, press and keyboard focus. */
const ExternalLink = ({ href, label, className = "", children, ...rest }: ExternalLinkProps) => (
  <a
    {...rest}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label ? `${label} (opens in a new tab)` : undefined}
    className={`text-link group/link gap-1.5 ${className}`}
  >
    <span className="underline-draw">{children}</span>
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className="size-2.5 fill-none stroke-current stroke-[1.6] transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-focus-visible/link:translate-x-0.5 group-focus-visible/link:-translate-y-0.5 group-active/link:translate-x-1 group-active/link:-translate-y-1"
    >
      <path d="M2.5 9.5 9.5 2.5M4 2.5h5.500v5.500" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {!label && <span className="sr-only"> (opens in a new tab)</span>}
  </a>
);

export default ExternalLink;
