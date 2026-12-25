import { numbersIn } from "./guard";

export const LANGUAGES = { "en-IN": "English", "ta-IN": "தமிழ்", "hi-IN": "हिन्दी" } as const;
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (value: unknown): value is Language => typeof value === "string" && Object.hasOwn(LANGUAGES, value);

export interface Translated {
  text: string;
  language: Language;
}

/** Translates a request that isn't in English. Returns "" if there is nothing to translate or it fails. */
export async function requestToEnglish(request: string, toEnglish: (text: string) => Promise<string>): Promise<string> {
  if (!/[\u0900-\u0DFF]/.test(request)) return "";
  try {
    const english = await toEnglish(request);
    const allowed = new Set(numbersIn(request));
    return numbersIn(english).every((n) => allowed.has(n)) ? english : "";
  } catch {
    return "";
  }
}

/** Translates, but keeps the English if the call fails or any number changed on the way. */
export async function safeTranslate(
  text: string,
  language: Language,
  translate: (text: string, language: Language) => Promise<string>,
): Promise<Translated> {
  const english: Translated = { text, language: "en-IN" };
  if (language === "en-IN" || !text) return english;
  try {
    const translated = await translate(text, language);
    const same = numbersIn(translated).sort().join("|") === numbersIn(text).sort().join("|");
    return translated && same ? { text: translated, language } : english;
  } catch {
    return english;
  }
}
