"use client";
import { lang } from "@/lib/i18n";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { useSendBroadcastMutation } from "@/store/api/adminApi";

export default function OwnerNotifications() {
  const [sendBroadcast] = useSendBroadcastMutation();
  const [form, setForm] = useState({ title: "", body: "", url: "" });
  const [sent, setSent] = useState(false);

  async function send() {
    await sendBroadcast(form);
    await fetch("/api/push/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-push-secret": process.env.NEXT_PUBLIC_PUSH_SECRET_HINT || "" },
      body: JSON.stringify(form),
    }).catch(() => {});
    setSent(true); setForm({ title: "", body: "", url: "" });
  }

  return (
    <div className="space-y-4 max-w-md">
      <h1 className="text-2xl font-bold">{tr("ارسال اعلان")}</h1>
      <div className="card p-4 space-y-2">
        <input placeholder={tr("عنوان")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <textarea placeholder={(lang === "en" ? "Body" : "متن پیام")} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <input placeholder={(lang === "en" ? "Link (optional)" : "لینک (اختیاری)")} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <button onClick={send} className="px-4 py-2 rounded-full text-white text-sm font-semibold" style={{ background: "var(--brand)" }}>{tr("ارسال به همه کاربران")}</button>
        {sent && <p className="text-xs" style={{ color: "var(--brand)" }}>{(lang === "en" ? "Sent." : "ارسال شد.")}</p>}
      </div>
      <p className="text-xs" style={{ color: "var(--muted)" }}>
        {lang === "en" ? "Push delivery requires the PUSH_SECRET server env var — call /api/push/notify from a trusted server context in production rather than the browser." : "برای ارسال پوش باید متغیر PUSH_SECRET روی سرور تنظیم شود و /api/push/notify از سرور امن فراخوانی شود، نه از مرورگر."}
      </p>
    </div>
  );
}
