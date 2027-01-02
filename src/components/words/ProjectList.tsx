import { STEPS_BUILT, type Project } from "@/content/projects";

/** One project with its links. Used by the simple view and by the list in 3D. */
export function ProjectItem({ project, level, how = false }: { project: Project; level: "h2" | "h3"; how?: boolean }) {
  const Name = level;
  const { built } = project;
  return (
    <li className="work">
      <Name>{project.name}</Name>
      <p>
        {project.line}
        {project.tech ? ` ${project.tech}.` : ""}
      </p>
      {(how ? (built ?? []) : []).map((b) => (
        <dl key={b.of ?? project.name} className="built" aria-label={b.of ? `How I built ${b.of}` : undefined}>
          {STEPS_BUILT.map(([name, key]) => (
            <div key={key}>
              <dt>{b.of ? `${name}, ${b.of}` : name}</dt>
              <dd>{b[key]}</dd>
            </div>
          ))}
        </dl>
      ))}
      <p className="acts">
        {project.app ? (
          <a className="button" href={project.app} target="_blank" rel="noopener">
            Try the app<span className="sr">, {project.name} (opens in a new tab)</span>
          </a>
        ) : null}
        <a className={project.app ? "button quiet" : "button"} href={project.open} target="_blank" rel="noopener">
          {project.app ? "Website" : "Open"}
          <span className="sr">
            {project.app ? " of" : ""} {project.name} (opens in a new tab)
          </span>
        </a>
        {project.code ? (
          <a className="button quiet" href={project.code} target="_blank" rel="noopener">
            Code<span className="sr"> of {project.name} (opens in a new tab)</span>
          </a>
        ) : null}
      </p>
    </li>
  );
}
