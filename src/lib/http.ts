import "server-only";
import { createLimiter } from "./limit";
import { SarvamError } from "./sarvam";

const allow = createLimiter();

/** Protects the Sarvam credits on the public link. */
export function checkLimit(request: Request, kind: string, limit: number): void {
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!allow(visitor, kind, limit, new Date().toISOString().slice(0, 10))) {
    throw new SarvamError("Today's limit for this demo has been reached. Please come back tomorrow.", 429);
  }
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
