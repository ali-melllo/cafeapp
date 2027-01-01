"use client";
import { lang, switchLang } from "@/lib/i18n";

export default function LangSwitch() {
  return <button onClick={switchLang} className="rounded-full border border-current px-2.5 py-1 text-xs font-bold opacity-70">{lang === "en" ? "فا" : "EN"}</button>;
}
