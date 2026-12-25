import { bad, checkLimit, handle } from "@/lib/http";
import { startExtract } from "@/lib/sarvam";

const MAX_BYTES = 4 * 1024 * 1024;
const PAGE_LANGUAGES = ["en-IN", "ta-IN", "hi-IN", "indic"];

export const POST = (request: Request) =>
  handle(async () => {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const language = String(form?.get("language") ?? "");
    if (!(file instanceof File) || !["image/jpeg", "image/png"].includes(file.type)) throw bad("Please choose a JPG or PNG photo.");
    if (file.size === 0 || file.size > MAX_BYTES) throw bad("That photo is empty or too large.");
    if (!PAGE_LANGUAGES.includes(language)) throw bad("Please choose the document's language.");
    checkLimit(request, "document", Number(process.env.UPLOADS_PER_DAY) || 10);
    return { jobId: await startExtract(file, language) };
  });
