import "server-only";
import { SarvamError } from "./sarvam";

const used = new Map<string, number>();

/**
 * Daily limit per visitor. Counts live in memory, so on a host with several
 * servers this slows abuse down but is not an exact cap.
 */
export function checkLimit(request: Request, kind: string, limit: number): void {
  const day = new Date().toISOString().slice(0, 10);
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${day}|${kind}|${visitor}`;
  if (used.size > 10_000) used.clear();
  const count = (used.get(key) ?? 0) + 1;
  if (count > limit) throw new SarvamError("You've reached today's limit for this demo. Please come back tomorrow.", 429);
  used.set(key, count);
}

export const bad = (message: string) => new SarvamError(message, 400);

/** Runs a route and turns errors into a message the user can act on. */
export async function handle(run: () => Promise<object>): Promise<Response> {
  try {
    return Response.json(await run());
  } catch (error) {
    if (error instanceof SarvamError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
