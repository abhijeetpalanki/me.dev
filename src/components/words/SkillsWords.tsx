import { CERTIFICATE } from "@/content/site";
import { CREW, whereUsed } from "@/content/skills";
import { Page } from "./Page";

export function SkillsWords() {
  return (
    <Page id="skills" title="Skills" lead="My skills in six kinds of work, and the jobs where I used the main ones.">
      {CREW.map((robot) => (
        <section key={robot.name} aria-labelledby={`kind-${robot.name}`}>
          <h2 id={`kind-${robot.name}`}>{robot.kind}</h2>
          <ul className="skills">
            {robot.big.map((skill) => (
              <li key={skill.name}>
                <strong>{skill.name}</strong>
                <span>
                  {whereUsed(skill)}.{skill.text ? ` ${skill.text}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p>Also: {robot.also.join(", ")}.</p>
        </section>
      ))}
      <h2>Certification</h2>
      <p>
        {CERTIFICATE.name} ({CERTIFICATE.code}), {CERTIFICATE.by}, {CERTIFICATE.year}
      </p>
    </Page>
  );
}
