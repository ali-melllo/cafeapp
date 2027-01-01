"use client";
import { lang } from "@/lib/i18n";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit() {
    const res = await fetch("/api/auth/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    if (!res.ok) { setError("Invalid credentials"); return; }
    router.push("/owner");
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-6" style={{ background: "var(--bg)" }}>
      <div className="card p-6 w-full max-w-sm space-y-3">
        <h1 className="text-xl font-bold">{lang === "en" ? "Owner panel" : "پنل مدیریت"}</h1>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={(lang === "en" ? "Email" : "ایمیل")} className="w-full card px-4 py-3 outline-none" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder={(lang === "en" ? "Password" : "رمز عبور")} className="w-full card px-4 py-3 outline-none" />
        <button onClick={submit} className="w-full py-3 rounded-full font-semibold text-white" style={{ background: "var(--brand)" }}>{lang === "en" ? "Sign in" : "ورود"}</button>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    </div>
  );
}
