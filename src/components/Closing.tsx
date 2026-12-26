import Contact from "./closing/Contact";
import Experience from "./closing/Experience";
import Skills from "./closing/Skills";

/**
 * Experience, skills and contact as an ordinary page. It is what the HTML ships with, and what stays when
 * the 3D version can't or shouldn't run. Otherwise the story carries on with these sections in 3D.
 */
const Closing = () => (
  <div className="relative z-10 bg-ground">
    <div className="mx-auto max-w-6xl px-6 sm:px-10 lg:px-16">
      <Experience />
      <Skills />
      <Contact />
    </div>
  </div>
);

export default Closing;
