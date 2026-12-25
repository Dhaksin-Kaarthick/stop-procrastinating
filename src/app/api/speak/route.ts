import { bad, checkLimit, handle } from "@/lib/http";
import { speak } from "@/lib/sarvam";
import { isLanguage } from "@/lib/translate";

export const POST = (request: Request) =>
  handle(async () => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 1500 || !isLanguage(body?.language)) throw bad("There is nothing to read aloud.");
    checkLimit(request, "speak", 40);
    return { audio: await speak(text, body.language) };
  });
