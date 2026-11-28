"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 170 — Which Answer Is Right? 10 − 4 ÷ 2. DOCX: کدام پاسخ     */
/* درست است؟ ۱۰ - ۴ ÷ ۲ / عدد ۸ را انتخاب کن؛ ابتدا تقسیم انجام        */
/* می‌شود. A chalk blackboard shows ۱۰ − ۴ ÷ ۲ = ؟ with four chalk    */
/* answer bubbles (۶، ۳، ۸، ۴). Tap ۸: the board works out ۴÷۲=۲      */
/* then ۱۰−۲=۸ line by line and the level solves. Any wrong bubble     */
/* is a mistake.                                                       */
/* ------------------------------------------------------------------ */

const CHOICES = [6, 3, 4, 8] as const;

export default function Level170({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeOf, setShakeOf] = useState<number | null>(null);
  const [step, setStep] = useState(0); // 1: division solved, 2: final subtraction
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = (n: number | string) => lang === "fa" ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]) : String(n);

  const tap = (v: number) => {
    if (solved || doneRef.current) return;
    if (v === 8) {
      doneRef.current = true;
      setStep(1);
      sfx.unlock();
      onProgress(0.5);
      timers.current.push(
        setTimeout(() => {
          setStep(2);
          sfx.chime();
        }, 1100)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 1900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2100));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onProgress(1);
          onSolved();
        }, 2800)
      );
    } else {
      setShakeOf(v);
      timers.current.push(setTimeout(() => setShakeOf(null), 450));
      sfx.pop();
      onMistake(lang === "fa" ? { fa: "اول ترتیب عمل‌ها را درست رعایت کن!", en: "Watch the order of operations first!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#2E5E4E 0%,#24503F 100%)">
      {/* board frame */}
      <div className="absolute rounded-[1.4rem] border-[8px] border-[#8C5A2B]" style={{ inset: "4% 5% 5% 5%", background: "#2E5E4E" }} />

      {/* equation */}
      <div className="absolute inset-x-0 flex items-center justify-center" style={{ top: "10%" }}>
        <div className="rounded-2xl border-4 border-[#FAFAFA]/25 px-4 py-2" style={{ background: "rgba(255,255,255,0.06)" }}>
          <span className="text-3xl font-black tracking-wider text-[#FAFAFA]" dir="ltr" style={{ textShadow: "0 2px 0 rgba(0,0,0,0.25)" }}>
            {fa(10)} − {fa(4)}{" "}
            <span style={{ filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>÷ {fa(2)}</span> = ؟
          </span>
        </div>
      </div>

      {/* worked steps revealed on correct pick */}
      <div className="absolute inset-x-0 flex flex-col items-center gap-1.5" style={{ top: "30%" }}>
        {step >= 1 && (
          <div className="rounded-full border-[3px] border-[#FAFAFA]/40 bg-[#FFD154] px-4 py-1 text-lg font-black text-[#3B2E5A]" dir="ltr" style={{ animation: "pop-in .4s ease both" }}>
            {fa(4)} ÷ {fa(2)} = {fa(2)}
          </div>
        )}
        {step >= 2 && (
          <div className="rounded-full border-[3px] border-[#FAFAFA]/40 bg-[#8BC34A] px-4 py-1 text-lg font-black text-[#3B2E5A]" dir="ltr" style={{ animation: "pop-in .4s ease both" }}>
            {fa(10)} − {fa(2)} = {fa(8)}
          </div>
        )}
      </div>

      {/* chalk answer bubbles */}
      <div className="absolute grid grid-cols-4 gap-2.5" style={{ inset: "auto 7% 12% 7%", top: "56%" }}>
        {CHOICES.map((v) => {
          const isPicked = done && v === 8;
          const isDim = done && v !== 8;
          return (
            <button
              key={v}
              aria-label={fa(v)}
              onClick={() => tap(v)}
              disabled={solved}
              className="btn-chunky grid aspect-square place-items-center border-[3px] border-[#FAFAFA]/60"
              style={{
                borderRadius: "50%",
                background: isPicked ? "#FFD154" : "rgba(250,250,250,0.12)",
                color: isPicked ? "#3B2E5A" : "#FAFAFA",
                fontSize: "1.5rem",
                opacity: isDim ? 0.25 : 1,
                transform: isPicked ? "scale(1.12)" : undefined,
                animation: shakeOf === v ? "shake-hard .4s ease-in-out" : undefined,
                boxShadow: "none",
                cursor: "pointer",
                transition: "transform .25s ease, opacity .3s ease",
              }}
            >
              {fa(v)}
            </button>
          );
        })}
      </div>

      {/* chalk ledge */}
      <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="absolute inset-x-0" style={{ bottom: "2%", height: "7%" }} aria-hidden>
        <rect x="0" y="4" width="400" height="18" rx="8" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
        <rect x="60" y="8" width="40" height="9" rx="4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" />
        <rect x="290" y="8" width="36" height="9" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "پاسخ ۸ است! تقسیم اول!" : "The answer is 8! Division first!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "26%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
