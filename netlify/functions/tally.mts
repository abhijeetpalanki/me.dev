import { keep, readNews } from "../counts.mts";

interface Context {
  deploy?: { context?: string };
}
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/** A page says what was used on it, once, when its visitor leaves. The answer is always the same and empty, so it tells nobody anything. */
const tally = async (request: Request, context: Context): Promise<Response> => {
  // only the live site counts, and only what its own pages send
  if (context.deploy?.context && context.deploy.context !== "production") return done();
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return done();
  try {
    const text = await request.text();
    const news = text.length < 600 ? readNews(text) : null;
    if (news) await keep(news);
  } catch {
    // A count that is lost is better than an error for a visitor.
  }
  return done();
};
export default tally;

export const config = {
  path: "/tally",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
