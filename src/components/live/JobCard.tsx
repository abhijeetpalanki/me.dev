import { JOBS } from "@/content/jobs";
import type { Director } from "@/lib/director";
import { Arrow } from "./Arrow";

export function JobCard({ director, job }: { director: Director; job: number }) {
  const { dates, role, place, text } = JOBS[job];
  return (
    <section className="card with-arrows" aria-label="Job">
      <Arrow way="back" label="Earlier job" end={job === 0} onPress={() => director.climb(job - 1)} />
      <div className="card-text">
        <p className="gold">{dates}</p>
        <h2>{role}</h2>
        <p className="strong">{place}</p>
        <p>{text}</p>
      </div>
      <Arrow way="on" label="Later job" end={job === JOBS.length - 1} onPress={() => director.climb(job + 1)} />
    </section>
  );
}
