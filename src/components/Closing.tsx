import {
  CERTIFICATION,
  CONTACT,
  EDUCATION,
  EXPERIENCES,
  GITHUB_URL,
  LINKEDIN_URL,
  RESUME,
  SKILLS,
} from "../constants";

const headingClass =
  "font-display text-3xl font-semibold tracking-tight text-white lg:text-5xl";

const Closing = () => (
  <div className="relative mx-auto max-w-6xl px-6 sm:px-10 lg:px-16">
    <section id="experience" aria-labelledby="experience-title" className="scroll-mt-8 pt-20 lg:pt-32">
      <h2 id="experience-title" className={headingClass}>
        Experience
      </h2>
      <ol className="mt-8 lg:mt-12">
        {EXPERIENCES.map((job) => (
          <li
            key={job.years}
            className="rise grid gap-1 border-t border-stone-800 py-6 lg:grid-cols-[1fr_2.4fr] lg:gap-10 lg:py-8"
          >
            <p className="text-stone-400">{job.years}</p>
            <div>
              <h3 className="text-lg font-medium text-white">
                {job.role}, {job.company}
              </h3>
              <p className="mt-2 max-w-[62ch] leading-relaxed text-pretty text-stone-300">
                {job.summary}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>

    <section id="skills" aria-labelledby="skills-title" className="scroll-mt-8 pt-16 lg:pt-24">
      <h2 id="skills-title" className={headingClass}>
        Skills
      </h2>
      <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {SKILLS.map((skill) => (
          <div key={skill.area} className="rise">
            <dt className="font-medium text-white">{skill.area}</dt>
            <dd className="mt-1 leading-relaxed text-stone-300">{skill.items}</dd>
          </div>
        ))}
        <div className="rise">
          <dt className="font-medium text-white">Education</dt>
          {EDUCATION.map((item) => (
            <dd key={item.degree} className="mt-1 leading-relaxed text-stone-300">
              {item.degree}, {item.school}, {item.year}
            </dd>
          ))}
        </div>
      </dl>
      <p className="rise mt-8 border-t border-stone-800 pt-6 text-stone-300">
        {CERTIFICATION.name}, {CERTIFICATION.issuer}, {CERTIFICATION.date}.{" "}
        <a
          href={CERTIFICATION.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link min-h-0"
        >
          Verify on Credly<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </section>

    <footer id="contact" aria-labelledby="contact-title" className="scroll-mt-8 py-20 lg:py-32">
      <h2 id="contact-title" className={headingClass}>
        Get in touch
      </h2>
      <address className="mt-6 not-italic">
        <a
          href={`mailto:${CONTACT.email}`}
          className="text-link font-display text-xl break-all lg:text-3xl"
        >
          {CONTACT.email}
        </a>
        <ul className="mt-2 flex flex-wrap items-center gap-x-8">
          <li>
            <a href={`tel:${CONTACT.phoneNo.replace(/[^+\d]/g, "")}`} className="text-link">
              {CONTACT.phoneNo}
            </a>
          </li>
          <li>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="text-link">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="text-link">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li className="text-stone-400">{CONTACT.address}</li>
        </ul>
      </address>
      <a
        href={RESUME.href}
        download={RESUME.filename}
        className="button mt-8 bg-white text-stone-900 hover:bg-stone-200"
      >
        Download resume (PDF)
      </a>
    </footer>
  </div>
);

export default Closing;
