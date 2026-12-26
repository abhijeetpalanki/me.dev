import ContactDetails from "../ContactDetails";
import Mark from "./Mark";

const Contact = () => (
  <footer
    id="contact"
    aria-labelledby="contact-title"
    className="scroll-mt-4 py-20 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16 lg:py-32"
  >
    <div className="mb-8 -ml-3 lg:order-2 lg:mb-0">
      <Mark />
    </div>
    <div>
      <h2
        id="contact-title"
        className="rise font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl"
      >
        Get in touch
      </h2>
      <div className="rise">
        <ContactDetails />
      </div>
    </div>
  </footer>
);

export default Contact;
