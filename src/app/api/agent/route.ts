import { runAgent } from "@/lib/agent";
import { CRITICAL, parseFacts } from "@/lib/facts";
import { bad, checkLimit, handle } from "@/lib/http";
import { chat, isMock, translate } from "@/lib/sarvam";
import { isLanguage, safeTranslate } from "@/lib/translate";

export const maxDuration = 120;

export const POST = (request: Request) =>
  handle(async () => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const facts = parseFacts(body?.facts);
    const wish = typeof body?.request === "string" ? body.request.trim() : "";
    const language = body?.language;
    if (!facts || !isLanguage(language) || wish.length > 1000) throw bad("Something in that request wasn't valid.");
    if (CRITICAL.some((key) => facts[key].status === "check")) throw bad("Please check the marked details first.");
    if (!wish && !Object.values(facts).some((f) => f.value)) throw bad("Add a photo or tell me what you need.");
    checkLimit(request, "agent", 40);

    // The date in India, whatever the server's own time zone is.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    const result = await runAgent({ chat, facts, request: wish, today });
    const explanation = await safeTranslate(result.explanation, language, translate);
    const actions = await Promise.all(
      result.actions.map(async (action) =>
        action.type === "question"
          ? { ...action, question: (await safeTranslate(action.question, language, translate)).text }
          : action,
      ),
    );
    return { explanation, actions, rejected: result.rejected, mock: isMock };
  });
