import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { openRouterChat } from "@/lib/openrouter";

export async function POST(req: Request) {
  const { query } = await req.json();
  const q = String(query ?? "").trim().slice(0, 300);
  if (!q) return NextResponse.json({ error: "پرسش خالی است" }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({ error: "Supabase تنظیم نشده است" }, { status: 500 });
  const sb = createClient(url, anon);
  const { data: products, error } = await sb
    .from("products")
    .select("slug,name,description,price,tags,rating,categories:category_id(name_fa,name)")
    .eq("is_active", true)
    .limit(150);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!products?.length) return NextResponse.json({ reply: "فعلاً محصولی در منو ثبت نشده است.", slugs: [] });

  const catalog = products.map((p: any) => ({
    slug: p.slug, name: p.name, description: p.description, price: p.price, tags: p.tags, rating: p.rating,
    category: p.categories?.name_fa ?? p.categories?.name,
  }));

  try {
    const text = await openRouterChat([
      {
        role: "system",
        content:
          "تو دستیار هوشمند یک کافه و رستوران هستی. فقط از میان محصولات فهرست داده‌شده انتخاب کن و هرگز محصول جدید نساز. " +
          "حداکثر ۴ محصول مناسب را پیشنهاد بده. پاسخ را فقط و فقط به صورت JSON معتبر و بدون هیچ متن اضافه بده: " +
          '{"reply":"یک یا دو جمله کوتاه و صمیمی به فارسی","slugs":["slug1","slug2"]}\n\nمنو:\n' + JSON.stringify(catalog),
      },
      { role: "user", content: q },
    ]);
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : { reply: text, slugs: [] };
    const valid = new Set(catalog.map((c) => c.slug));
    const slugs = (Array.isArray(parsed.slugs) ? parsed.slugs : []).filter((s: string) => valid.has(s)).slice(0, 4);
    return NextResponse.json({ reply: String(parsed.reply ?? ""), slugs });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "خطا در دستیار هوشمند" }, { status: 502 });
  }
}
