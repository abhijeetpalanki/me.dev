import { PROJECTS, SMALL } from "@/content/projects";
import { Page } from "./Page";
import { ProjectItem } from "./ProjectList";

export function ProjectsWords() {
  return (
    <Page id="projects" title="Projects" lead={`${PROJECTS.length + SMALL.length} finished projects. Every one is live, and you can open it.`}>
      <h2>The eight I would show first</h2>
      <ul className="works">
        {PROJECTS.map((p) => (
          <ProjectItem key={p.name} project={p} level="h3" how />
        ))}
      </ul>
      <h2>{SMALL.length} more</h2>
      <ul className="works small">
        {SMALL.map((p) => (
          <ProjectItem key={p.name} project={p} level="h3" />
        ))}
      </ul>
    </Page>
  );
}
