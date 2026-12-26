import type { CoreScene } from "../../scene/CoreScene";
import ContactDetails from "../ContactDetails";
import Step from "./Step";

interface ReachProps {
  stepRef: (element: HTMLElement | null) => void;
  scene: CoreScene | null;
}

/** Contact. The scene has a big button for each of these links, and pressing one presses the link. */
const Reach = ({ stepRef, scene }: ReachProps) => (
  <Step id="contact" length="last" land={0.7} wide labelledBy="contact-title" stepRef={stepRef}>
    <h2
      id="contact-title"
      className="font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
    >
      Get in touch
    </h2>
    <ContactDetails scene={scene} />
  </Step>
);

export default Reach;
