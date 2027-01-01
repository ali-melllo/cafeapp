import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { openRouterChat } from "@/lib/openrouter";

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const history = (Array.isArray(messages) ? messages : []).slice(-10)
      .map((m: any) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: String(m.content).slice(0, 500) }));
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data, error } = await sb.from("products").select("slug,name,description,price,tags,rating").eq("is_active", true).limit(150);
    if (error) throw error;
    const last = history.at(-1)?.content ?? "";
    const language = /[\u0600-\u06FF]/.test(last) ? "Persian (Farsi)" : "English";
    const text = await openRouterChat([
      { role: "system", content: "You are a cafe ordering assistant. Use only the menu below. Answer with JSON only: " +
        '{"reply":"short answer","show":["slug"],"add":[{"slug":"slug","qty":1}]}. ' +
        "Fill add only when the latest message explicitly asks to order or add something. The customer places and pays the order from the basket. " +
        `Write "reply" in ${language} only, even if menu data or earlier messages use another language; translate dish names if needed.\nMenu: ` + JSON.stringify(data) },
      ...history,
    ]);
    const j = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? JSON.stringify({ reply: text }));
    const ok = new Set(data!.map((p) => p.slug));
    return NextResponse.json({
      reply: String(j.reply ?? ""),
      show: (j.show ?? []).filter((s: string) => ok.has(s)).slice(0, 4),
      add: (j.add ?? []).filter((a: any) => ok.has(a.slug)).slice(0, 6).map((a: any) => ({ slug: a.slug, qty: Math.min(10, Math.max(1, Math.floor(Number(a.qty)) || 1)) })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "خطا در دستیار" }, { status: 502 });
  }
}
