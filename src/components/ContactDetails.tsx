import { CONTACT, GITHUB_URL, LINKEDIN_URL, RESUME } from "../constants";
import type { CoreScene } from "../scene/CoreScene";
import CopyEmail from "./CopyEmail";
import ExternalLink from "./ExternalLink";

interface ContactDetailsProps {
  /** With a scene, each link lifts and presses the matching button in it. */
  scene?: CoreScene | null;
}

/** Every way to get in touch, as plain links. `data-contact` lets the buttons in the scene press them. */
const ContactDetails = ({ scene = null }: ContactDetailsProps) => {
  const track = (id: string) => ({
    "data-contact": id,
    onPointerEnter: () => scene?.pointContact(id),
    onPointerLeave: () => scene?.pointContact(null),
    onPointerDown: () => scene?.pressContact(id),
    onFocus: () => scene?.pointContact(id),
    onBlur: () => scene?.pointContact(null),
  });

  return (
    <address className="mt-3 not-italic lg:mt-4">
      <a
        href={`mailto:${CONTACT.email}`}
        className="text-link font-display text-xl break-all lg:text-3xl"
        {...track("email")}
      >
        <span className="underline-draw">{CONTACT.email}</span>
      </a>
      <div className="mt-2 flex flex-wrap gap-3 lg:mt-3">
        <CopyEmail />
        <a
          href={RESUME.href}
          download={RESUME.filename}
          className="button bg-white text-stone-900 hover:bg-stone-200"
          {...track("resume")}
        >
          Download resume (PDF)
        </a>
      </div>
      <ul className="mt-3 flex flex-wrap items-center gap-x-6 lg:gap-x-8">
        <li>
          <a
            href={`tel:${CONTACT.phoneNo.replace(/[^+\d]/g, "")}`}
            className="text-link"
            {...track("phone")}
          >
            <span className="underline-draw">{CONTACT.phoneNo}</span>
          </a>
        </li>
        <li>
          <ExternalLink href={LINKEDIN_URL} {...track("linkedin")}>
            LinkedIn
          </ExternalLink>
        </li>
        <li>
          <ExternalLink href={GITHUB_URL} {...track("github")}>
            GitHub
          </ExternalLink>
        </li>
        <li className="text-stone-400">{CONTACT.address}</li>
      </ul>
    </address>
  );
};

export default ContactDetails;
