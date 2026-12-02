"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 534 — The Misleading Day («روزِ گمراه‌کن»). DOCX:              */
/* «اگر دیروز فردا بود، امروز جمعه می‌شد؛ امروز چه روزی است؟»          */
/* Solution: چهارشنبه / Wednesday (its tomorrow, Thursday, becomes     */
/* the imagined Friday's yesterday).                                   */
/* Mechanic: Real-vs-Imagined Week Tap (medium). Trap Hall.            */
/* SCENE: two week strips on a classroom board: the REAL week (tappable)*/
/* and the IMAGINED week where "tomorrow" plays the role of "yesterday"*/
/* — Thursday and Friday are tagged there with a dashed arrow.         */
/* INTERACTION: tap the correct day on the real strip.                 */
/* WIN: correct chip glows, banner «امروز چهارشنبه است!», confetti.    */
/* hintPulse: the real week strip.                                     */
/* DIFFERS from all pick/tap levels: a two-row calendar cross-check —  */
/* new mechanism.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const FA_DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const EN_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FA_X = Array.from({ length: 7 }, (_, i) => 90 + i * 120);
const ROW_A_Y = 168;
const ROW_B_Y = 312;

export default function Level534({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const days = fa ? FA_DAYS : EN_DAYS;
  const correctIdx = fa ? 4 : 2; /* چهارشنبه / Wednesday */
  const imagYest = fa ? 5 : 3; /* پنجشنبه / Thursday */
  const imagToday = fa ? 6 : 4; /* جمعه / Friday */

  const [picked, setPicked] = useState<number | null>(() => (solved ? correctIdx : null));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function tapDay(i: number) {
    if (solved || celebrate) return;
    setPicked(i);
    if (i === correctIdx) {
      sfx.pop();
      timers.current.push(window.setTimeout(() => win(), 450));
    } else {
      wrong({
        fa: "نه! در هفتهٔ خیالی، دیروزِ جمعه کدام روز است؟",
        en: "No! In the imagined week, which day is Friday's yesterday?",
      });
    }
  }

  const frozen = solved || celebrate;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l534-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l534-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
        @keyframes l534-dash { to { stroke-dashoffset: -24; } }
      `}</style>

      {/* backdrop: classroom board */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* chalkboard panel */}
          <rect x="70" y="58" width="760" height="360" rx="24" fill="#F9FCF7" stroke="#1B5E20" strokeWidth="5" />
          {/* little calendar doodle */}
          <rect x="806" y="70" width="0" height="0" />
          <path d="M 118 62 v -14" stroke="#1B5E20" strokeWidth="4" />
        </svg>
      </div>

      {/* row labels */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(116)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#1B5E20", color: "#FFFDF5" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "هفتهٔ واقعی — امروز کدام است؟" : "Real week — which is today?"}
        </span>
      </div>
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(218)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#8a6d1a" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "هفتهٔ خیالی — «اگر دیروز، فردا بود…»" : "Imagined week — \"if yesterday were tomorrow…\""}
        </span>
      </div>

      {/* row B connector: imagined yesterday -> imagined today */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 14 }} aria-hidden>
        <path
          d={`M ${FA_X[imagYest]} ${ROW_B_Y + 30} C ${FA_X[imagYest]} ${ROW_B_Y + 58}, ${FA_X[imagToday]} ${ROW_B_Y + 58}, ${FA_X[imagToday]} ${ROW_B_Y + 30}`}
          fill="none"
          stroke="#C9A227"
          strokeWidth="5"
          strokeDasharray="10 8"
          style={{ animation: "l534-dash 1s linear infinite" }}
        />
        <path d={`M ${FA_X[imagToday] - 8} ${ROW_B_Y + 34} l 8 -12 l 8 12`} fill="none" stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
      </svg>

      {/* real week chips (tappable) */}
      {days.map((d, i) => {
        const isCorrect = i === correctIdx;
        const isPicked = picked === i;
        const hl = hintPulse > 0 && !frozen && isCorrect && picked === null;
        return (
          <button
            key={`ra${i}`}
            type="button"
            onClick={() => tapDay(i)}
            disabled={frozen}
            aria-label={fa ? `روز ${d}` : `Day ${d}`}
            className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-95"
            style={{
              left: `${pctX(FA_X[i])}%`,
              top: `${pctY(ROW_A_Y)}%`,
              width: 48,
              height: 28,
              transform: "translate(-50%, -50%)",
              background: isPicked && isCorrect ? "#7CB56B" : "#FFFDF5",
              border: `3px solid ${isCorrect && picked !== null ? "#1B5E20" : "#1B5E20"}`,
              boxShadow: isPicked ? "0 3px 0 #1B5E20" : "0 2px 0 #B5CFB8",
              zIndex: 18,
              cursor: frozen ? "default" : "pointer",
              animation: hl ? `l534-hint 1.1s ease-in-out infinite` : isPicked && isCorrect ? `l534-glow 1.2s ease-in-out infinite` : undefined,
            }}
          >
            <span className="block whitespace-nowrap text-center text-[9px] font-black leading-[21px]" style={{ color: isPicked && isCorrect ? "#FFFDF5" : "#1B5E20" }}>
              {d}
            </span>
          </button>
        );
      })}

      {/* imagined week chips (static) */}
      {days.map((d, i) => {
        const isYest = i === imagYest;
        const isToday = i === imagToday;
        return (
          <div
            key={`rb${i}`}
            className="absolute rounded-2xl"
            style={{
              left: `${pctX(FA_X[i])}%`,
              top: `${pctY(ROW_B_Y)}%`,
              width: 48,
              height: 28,
              transform: "translate(-50%, -50%)",
              background: isYest ? "#FFF3CD" : isToday ? "#FFD154" : "#EFEFE6",
              border: `3px ${isYest || isToday ? "solid #C9A227" : "dashed #B5CFB8"}`,
              opacity: isYest || isToday ? 1 : 0.55,
              zIndex: 16,
            }}
            aria-hidden
          >
            <span className="block whitespace-nowrap text-center text-[9px] font-black leading-[21px]" style={{ color: isYest || isToday ? "#7a5c00" : "#9AA89B" }}>
              {d}
            </span>
          </div>
        );
      })}

      {/* tags on imagined row */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(FA_X[imagYest])}%`, top: `${pctY(ROW_B_Y - 46)}%`, transform: "translate(-50%, -50%)", zIndex: 17, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2.5 py-0.5 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#7a5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "فردا، مثل دیروز" : "tomorrow, as yesterday"}
        </span>
      </div>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(FA_X[imagToday])}%`, top: `${pctY(ROW_B_Y + 70)}%`, transform: "translate(-50%, -50%)", zIndex: 17, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2.5 py-0.5 text-[10px] font-black" style={{ background: "#FFD154", border: "2.5px solid #C9A227", color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "امروزِ خیالی" : "imagined today"}
        </span>
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "اگر دیروز فردا بود، امروز جمعه می‌شد؛ امروز چه روزی است؟" : "If yesterday were tomorrow, today would be Friday — what day is it?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "88%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "امروزِ واقعی، چهارشنبه است!"
              : "The real today is Wednesday!"
            : fa
              ? "در نوار «هفتهٔ واقعی» روی روز درست بزن."
              : "Tap the right day on the real-week strip."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `امروز ${FA_DAYS[correctIdx]} است!` : `Today is ${EN_DAYS[correctIdx]}!`}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
