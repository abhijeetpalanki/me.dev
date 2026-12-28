import type { Project } from "@/content/projects";

/** One project with its links. Used by the simple view and by the list in 3D. */
export function ProjectItem({ project, level }: { project: Project; level: "h2" | "h3" }) {
  const Name = level;
  return (
    <li className="work">
      <Name>{project.name}</Name>
      <p>
        {project.line}
        {project.tech ? ` ${project.tech}.` : ""}
      </p>
      <p className="acts">
        <a className="button" href={project.open} target="_blank" rel="noopener">
          Open<span className="sr"> {project.name} (opens in a new tab)</span>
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
