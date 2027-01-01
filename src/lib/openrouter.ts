import { t as tr } from "@/lib/i18n";
// Minimal OpenRouter chat-completions client (server-side only).
export async function openRouterChat(messages: { role: "system" | "user" | "assistant"; content: string }[]) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error(tr("OPENROUTER_API_KEY تنظیم نشده است"));
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
      "X-Title": "Brew Cafe",
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
      messages,
      temperature: 0.4,
      max_tokens: 500,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `OpenRouter error ${res.status}`);
  return (json.choices?.[0]?.message?.content as string) ?? "";
}
