"use client";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Coffee, Phone } from "lucide-react";
import { normalizeIranPhone, isValidIranPhone } from "@/lib/format";
import OtpInput from "@/components/OtpInput";

export default function LoginPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submitPhone() {
    setError("");
    if (!isValidIranPhone(phone)) { setError(tr("شماره موبایل معتبر نیست؛ مثل ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید.")); return; }
    setLoading(true);
    const r = await sendOtp(normalizeIranPhone(phone)!);
    setLoading(false);
    if (r.error) setError(r.error); else setStep("otp");
  }

  async function submitOtp(code?: string) {
    setError("");
    setLoading(true);
    const r = await verifyOtp(normalizeIranPhone(phone)!, code ?? token);
    setLoading(false);
    if (r.error) setError(r.error); else router.push("/profile");
  }

  return (
    <div className="min-h-[calc(100dvh-64px)] flex flex-col justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-sm space-y-6"
      >
        <motion.div
          initial={{ scale: 0.7, rotate: -8, borderRadius: "50%" }}
          animate={{ scale: 1, rotate: 0, borderRadius: "32%" }}
          transition={{ type: "spring", stiffness: 220, damping: 18 }}
          className="h-16 w-16 mx-auto flex items-center justify-center shadow-lg"
          style={{ background: "var(--brand)" }}
        >
          <Coffee size={28} color="#fff" />
        </motion.div>

        <div className="text-center space-y-1">
          <h1 className="text-xl font-extrabold">
            {step === "phone" ? tr("به بروو خوش آمدید") : tr("کد تایید را وارد کنید")}
          </h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {step === "phone" ? tr("برای ادامه، شماره موبایل خود را وارد کنید") : <>{tr("کد ارسال شد به")}{" "}<span className="num" dir="ltr">{phone}</span></>}
          </p>
          {step === "otp" && process.env.NEXT_PUBLIC_DEV_OTP_HINT && (
            <p className="text-center text-xs font-bold num" style={{ color: "var(--accent)" }}>{tr("کد آزمایشی:")}{" "}{process.env.NEXT_PUBLIC_DEV_OTP_HINT}
            </p>
          )}
        </div>

        <div className="card p-5 space-y-4">
          <AnimatePresence mode="wait">
            {step === "phone" ? (
              <motion.div key="phone" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-3">
                <div className="flex items-center gap-2 card-flat px-4 py-3">
                  <Phone size={16} style={{ color: "var(--muted)" }} />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={tr("۰۹۱۲ ۳۴۵ ۶۷۸۹")}
                    inputMode="numeric"
                    dir="ltr"
                    className="flex-1 bg-transparent outline-none text-left num"
                  />
                </div>
                <motion.button whileTap={{ scale: 0.97 }} onClick={submitPhone} disabled={loading}
                  className="w-full py-3.5 rounded-full font-bold text-white morph"
                  style={{ background: "var(--brand)" }}>
                  {loading ? tr("در حال ارسال…") : tr("دریافت کد تایید")}
                </motion.button>
              </motion.div>
            ) : (
              <motion.div key="otp" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-3">
                <OtpInput length={5} value={token} onChange={setToken} onComplete={(v) => submitOtp(v)} />
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => submitOtp()} disabled={loading}
                  className="w-full py-3.5 rounded-full font-bold text-white morph"
                  style={{ background: "var(--brand)" }}>
                  {loading ? tr("در حال بررسی…") : tr("تایید و ورود")}
                </motion.button>
                <button onClick={() => setStep("phone")} className="w-full text-xs font-semibold" style={{ color: "var(--muted)" }}>{tr("ویرایش شماره موبایل")}{" "}</button>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {error && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="text-xs text-red-500">
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
