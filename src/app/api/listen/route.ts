import { bad, checkLimit, handle } from "@/lib/http";
import { listen } from "@/lib/sarvam";

export const POST = (request: Request) =>
  handle(async () => {
    const form = await request.formData().catch(() => null);
    const audio = form?.get("audio");
    if (!(audio instanceof File) || audio.size === 0 || audio.size > 4 * 1024 * 1024) throw bad("I couldn't hear anything. Please try again.");
    checkLimit(request, "listen", 40);
    const text = await listen(audio);
    if (!text) throw bad("I couldn't hear any words. Please try again.");
    return { text };
  });
