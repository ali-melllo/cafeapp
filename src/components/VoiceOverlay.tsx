"use client";
import { t as tr, locale } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Mic, X, Send } from "lucide-react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

const BARS = 33;

/**
 * Full-screen voice capture for AI mode. Speech → text is done by the
 * `react-speech-recognition` library (Web Speech API, language fa-IR). The "candle"
 * bars are driven by the real microphone level through a Web Audio analyser, and
 * the whole page behind is blurred.
 */
export default function VoiceOverlay({ open, onClose, onResult }: { open: boolean; onClose: () => void; onResult: (text: string) => void }) {
  const { transcript, finalTranscript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
  const [supported, setSupported] = useState(true);
  const [denied, setDenied] = useState(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const raf = useRef(0);
  const silence = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const transcriptRef = useRef("");
  transcriptRef.current = transcript;

  useEffect(() => { setSupported(browserSupportsSpeechRecognition); }, [browserSupportsSpeechRecognition]);

  function finish(send: boolean) {
    clearTimeout(silence.current);
    SpeechRecognition.stopListening();
    const text = transcriptRef.current.trim();
    resetTranscript();
    onClose();
    if (send && text) onResult(text);
  }

  // start / stop recognition + microphone meter together with the overlay
  useEffect(() => {
    if (!open) return;
    resetTranscript();
    setDenied(false);
    if (browserSupportsSpeechRecognition) SpeechRecognition.startListening({ language: locale, continuous: true, interimResults: true } as any);

    let stream: MediaStream | undefined, ctx: AudioContext | undefined;
    const levels = new Array(BARS).fill(0);
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const half = Math.ceil(BARS / 2);
        const tick = (t: number) => {
          analyser.getByteFrequencyData(data);
          for (let i = 0; i < BARS; i++) {
            const d = Math.abs(i - (BARS - 1) / 2);               // distance from the centre
            const bin = Math.min(data.length - 1, Math.floor((d / half) * 36) + 1); // voice range, lowest in the middle
            const target = (data[bin] / 255) ** 1.2;
            const idle = 0.07 + 0.05 * Math.sin(t / 380 + i * 0.6);
            levels[i] += (Math.max(target, idle) - levels[i]) * 0.22;  // smooth easing → no jitter
            const el = bars.current[i];
            if (el) el.style.transform = `scaleY(${0.08 + levels[i] * 0.92})`;
          }
          raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
      } catch { setDenied(true); }
    })();

    return () => {
      cancelAnimationFrame(raf.current);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close();
      SpeechRecognition.abortListening();
      clearTimeout(silence.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // auto-send after ~2.2s of silence once something has been said
  useEffect(() => {
    if (!open || !finalTranscript) return;
    clearTimeout(silence.current);
    silence.current = setTimeout(() => finish(true), 2200);
    return () => clearTimeout(silence.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalTranscript, open]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && finish(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[300] flex flex-col items-center justify-center px-6 gap-8"
          style={{ background: "color-mix(in srgb, var(--dark) 55%, transparent)", WebkitBackdropFilter: "blur(28px) saturate(140%)", backdropFilter: "blur(28px) saturate(140%)" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
        >
          <button onClick={() => finish(false)} aria-label={tr("بستن")} className="absolute top-5 right-5 h-10 w-10 rounded-full bg-white/10 text-white flex items-center justify-center"><X size={18} /></button>

          <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="text-white/80 text-sm font-semibold">
            {!supported ? tr("مرورگر شما از تشخیص گفتار پشتیبانی نمی‌کند") : denied ? tr("اجازه دسترسی به میکروفن داده نشد") : listening ? tr("در حال گوش دادن…") : tr("در حال آماده‌سازی میکروفن…")}
          </motion.p>

          {/* candle bars */}
          <div className="flex items-center justify-center gap-[5px] h-40" dir="ltr" aria-hidden>
            {Array.from({ length: BARS }).map((_, i) => (
              <motion.span
                key={i}
                ref={(el) => { bars.current[i] = el; }}
                initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + Math.abs(i - BARS / 2) * 0.015 }}
                className="block w-[5px] h-full rounded-full will-change-transform"
                style={{
                  transform: "scaleY(.08)",
                  background: "linear-gradient(to top, var(--brand), #fff 55%, var(--accent))",
                  boxShadow: "0 0 14px color-mix(in srgb, var(--brand) 70%, transparent)",
                  transformOrigin: "center",
                }}
              />
            ))}
          </div>

          <div className="min-h-[5rem] max-w-sm text-center">
            <AnimatePresence mode="wait">
              <motion.p key={transcript ? "t" : "h"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={transcript ? "text-white text-xl font-bold leading-9" : "text-white/55 text-base"}>
                {transcript || (supported ? tr("مثلاً بگویید: یه نوشیدنی خنک و شیرین می‌خوام") : tr("از Chrome یا Safari استفاده کنید"))}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-4">
            <motion.div animate={listening ? { scale: [1, 1.12, 1] } : {}} transition={{ repeat: Infinity, duration: 1.6 }}
              className="h-14 w-14 rounded-full flex items-center justify-center text-white" style={{ background: "var(--brand)", boxShadow: "0 0 0 10px color-mix(in srgb, var(--brand) 25%, transparent)" }}>
              <Mic size={24} />
            </motion.div>
            <motion.button whileTap={{ scale: 0.94 }} onClick={() => finish(true)} disabled={!transcript.trim()}
              className="flex items-center gap-2 rounded-full px-6 py-3.5 font-bold disabled:opacity-40 bg-white text-black">
              <Send size={16} />{" "}{tr("ارسال")}{" "}</motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
