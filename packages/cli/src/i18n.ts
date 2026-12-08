/** Language of the CLI messages: ZEROEMIT_LANG, else LANG; French or English. */
export type Lang = "fr" | "en";

export interface Text {
  fr: string;
  en: string;
}

export function detectLang(env: Record<string, string | undefined>): Lang {
  const value = env["ZEROEMIT_LANG"] ?? env["LC_ALL"] ?? env["LANG"] ?? "";
  return value.toLowerCase().startsWith("fr") ? "fr" : "en";
}
