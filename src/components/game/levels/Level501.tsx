"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 501 — The Doubling Trail («دنبالهٔ دوبرابر»). World 52: a      */
/* bright light meadow shows five stone pads along a gentle arc with   */
/* ۲، ۴، ۸، ۱۶ and one dashed empty pad with a glowing «؟». Tapping    */
/* the big ×2 pill advances the doubling step by step: each tap pops   */
/* an arc onto the backdrop (draw-in via strokeDashoffset) hopping to  */
/* the next pad, sfx.pop, and the status chip updates («حالا: ۴»…).    */
/* On the 4th tap pad 5 fills with a bouncing «۳۲», every pad glows,   */
/* and winSequence fires 800ms later. Tapping pads only shakes them    */
/* with a mistake. Mechanic: Multiplier-Tap Sequence Grow (easy).      */
/* SCENE: bg #E7F0E6 (light scene, dark text); pads (150,250)          */
/* (300,205)(450,250)(600,205)(750,250) w13%; ×2 button (450,385) w17%; */
/* chip (450,322); sun with 8 rays (820,85), two soft hills, 3 flowers, */
/* 2 clouds.                                                           */
/* hintPulse: 1→glow ×2 button; 2→glow button + pad5; 3→strong glow    */
/* pad5 + button.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const PADS: { x: number; y: number }[] = [
  { x: 150, y: 250 },
  { x: 300, y: 205 },
  { x: 450, y: 250 },
  { x: 600, y: 205 },
  { x: 750, y: 250 },
];
const PAD_NUMS = [2, 4, 8, 16, 32];
const ARCS = [
  "M 150 195 Q 225 95 300 150",
  "M 300 150 Q 375 95 450 195",
  "M 450 195 Q 525 95 600 150",
  "M 600 150 Q 675 95 750 195",
];
const FLOWERS: [number, number][] = [
  [95, 398],
  [335, 424],
  [852, 390],
];

/* dark-green rounded stone pad */
function StoneArt() {
  return (
    <svg viewBox="0 0 130 130" className="block h-full w-full" aria-hidden>
      <rect x="12" y="18" width="106" height="94" rx="28" fill="#35604B" stroke="#22453A" strokeWidth="6" />
      <path d="M 26 44 Q 42 30 62 34" stroke="#4E8A6C" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
      <circle cx="96" cy="92" r="6" fill="#4E8A6C" opacity="0.6" />
    </svg>
  );
}

export default function Level501({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [step, setStep] = useState(() => (solved ? 4 : 0));
  const [padShake, setPadShake] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tap ×2 → grow the trail one doubling step */
  function tapDouble() {
    if (winRef.current || solved || celebrate) return;
    if (step >= 4) return;
    const ns = step + 1;
    setStep(ns);
    sfx.pop();
    if (ns === 1) onProgress(0.25);
    if (ns === 2) onProgress(0.5);
    if (ns === 3) onProgress(0.75);
    if (ns === 4) {
      timers.current.push(window.setTimeout(() => winSequence(), 800));
    }
  }

  /* pads are display-only: tapping one shakes it with a mistake */
  function tapPad(i: number) {
    if (winRef.current || solved || celebrate) return;
    setPadShake(i);
    timers.current.push(window.setTimeout(() => setPadShake(null), 500));
    wrong({ fa: "عددها را با دکمهٔ ×۲ جلو ببر!", en: "Use the ×2 button to grow the trail!" });
  }

  const glowAll = step >= 4;
  const hlBtn = (hintPulse === 1 || hintPulse === 2) && !frozen;
  const hlBtnStrong = hintPulse >= 3 && !frozen;
  const hlPad5 = hintPulse === 2 && !frozen;

  return (
    <Scene bg="#E7F0E6">
      <style>{`
        @keyframes l501-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(53,96,75,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l501-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(53,96,75,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l501-draw { 0% { stroke-dashoffset: 100; } 100% { stroke-dashoffset: 0; } }
        @keyframes l501-pop { 0% { transform: scale(.4); } 70% { transform: scale(1.15); } 100% { transform: scale(1); } }
        @keyframes l501-pulse { 0%,100% { opacity: .45; filter: drop-shadow(0 0 2px rgba(53,96,75,.3)); } 50% { opacity: 1; filter: drop-shadow(0 0 9px rgba(53,96,75,.8)); } }
        @keyframes l501-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px) rotate(-3deg); } 75% { transform: translateX(6px) rotate(3deg); } }
      `}</style>

      {/* scenery: bright meadow with sun, hills, clouds, flowers and the arcs */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E7F0E6" stroke="#35604B" strokeWidth="7" />
          {/* soft hills */}
          <ellipse cx="210" cy="475" rx="330" ry="95" fill="#7CB56B" opacity="0.3" />
          <ellipse cx="730" cy="480" rx="310" ry="85" fill="#7CB56B" opacity="0.25" />
          {/* sun with 8 rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const rad = (a * Math.PI) / 180;
            return (
              <line
                key={`sr${a}`}
                x1={820 + Math.cos(rad) * 38}
                y1={85 + Math.sin(rad) * 38}
                x2={820 + Math.cos(rad) * 54}
                y2={85 + Math.sin(rad) * 54}
                stroke="#F4B942"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="820" cy="85" r="28" fill="#FFD154" stroke="#F4B942" strokeWidth="5" />
          {/* clouds */}
          <g opacity="0.9">
            <ellipse cx="150" cy="84" rx="42" ry="18" fill="#FFFFFF" />
            <ellipse cx="185" cy="76" rx="30" ry="15" fill="#FFFFFF" />
            <ellipse cx="118" cy="78" rx="26" ry="13" fill="#FFFFFF" />
          </g>
          <g opacity="0.85">
            <ellipse cx="520" cy="66" rx="36" ry="15" fill="#FFFFFF" />
            <ellipse cx="550" cy="58" rx="24" ry="12" fill="#FFFFFF" />
          </g>
          {/* doubling arcs, drawn in one per ×2 tap */}
          {ARCS.map((d, i) => (
            <path
              key={`arc${i}`}
              d={d}
              fill="none"
              stroke="#4E8A6C"
              strokeWidth="5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={step > i ? 0 : 100}
              style={{ opacity: step > i ? 1 : 0, animation: step > i ? "l501-draw .55s ease forwards" : undefined }}
            />
          ))}
          {/* flowers */}
          {FLOWERS.map(([fx, fy], fi) => (
            <g key={`fl${fi}`}>
              <path d={`M ${fx} ${fy} L ${fx} ${fy + 22}`} stroke="#4E8A6C" strokeWidth="3.5" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => {
                const rad = (a * Math.PI) / 180;
                return <circle key={`pt${fi}-${a}`} cx={fx + Math.cos(rad) * 8} cy={fy + Math.sin(rad) * 8} r="5" fill="#F48FB1" />;
              })}
              <circle cx={fx} cy={fy} r="4.5" fill="#FFD154" />
            </g>
          ))}
        </svg>
      </div>

      {/* five stone pads along the arc */}
      {PADS.map((p, i) => {
        const isFilled = i < 4 ? true : step >= 4;
        return (
          <div
            key={`pad${i}`}
            role="button"
            aria-label={isFilled ? (fa ? `سنگ عدد ${num(PAD_NUMS[i])}` : `number pad ${PAD_NUMS[i]}`) : fa ? "سنگ خالی" : "empty stone pad"}
            onClick={() => tapPad(i)}
            style={{
              position: "absolute",
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: "13%",
              minWidth: 100,
              aspectRatio: "130 / 130",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              cursor: frozen ? "default" : "pointer",
              animation: glowAll
                ? "l501-hint 1.4s ease-in-out infinite"
                : i === 4 && hintPulse >= 3
                  ? "l501-hintstrong 1.1s ease-in-out infinite"
                  : i === 4 && hlPad5
                    ? `l501-hint 1.1s ease-in-out ${hintPulse}`
                    : undefined,
            }}
          >
            <div style={{ width: "100%", height: "100%", position: "relative", animation: padShake === i ? "l501-shake .45s ease" : undefined }}>
              {isFilled ? (
                <>
                  <StoneArt />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-black text-[#FFF7DF]" style={{ fontSize: i === 4 ? "1.5rem" : "1.35rem", animation: i === 4 ? "l501-pop .55s ease both" : undefined }}>
                      {num(PAD_NUMS[i])}
                    </span>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center" style={{ border: "3px dashed #35604B", borderRadius: 28, background: "rgba(53,96,75,.08)" }}>
                  <span className="font-black text-[#35604B]" style={{ fontSize: "1.6rem", animation: "l501-pulse 1.6s ease-in-out infinite" }}>
                    {fa ? "؟" : "?"}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* status chip: current doubling result */}
      <div
        className="absolute"
        role="status"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(322)}%`,
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          background: "#FFFDF4",
          border: "2px solid #35604B",
          borderRadius: 999,
          padding: "3px 14px",
          boxShadow: "0 3px 8px rgba(53,96,75,.25)",
          whiteSpace: "nowrap",
        }}
      >
        <span className="text-xs font-black text-[#22453A]" dir={fa ? "rtl" : "ltr"}>
          {fa ? `حالا: ${num(PAD_NUMS[step])}` : `Now: ${PAD_NUMS[step]}`}
        </span>
      </div>

      {/* big ×2 pill button */}
      <div
        role="button"
        aria-label={fa ? "دکمهٔ دوبرابر کردن" : "double it button"}
        onClick={tapDouble}
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(385)}%`,
          width: "17%",
          minWidth: 150,
          aspectRatio: "200 / 90",
          transform: "translate(-50%, -50%)",
          zIndex: 18,
          cursor: frozen ? "default" : "pointer",
          background: "#35604B",
          border: "4px solid #22453A",
          borderRadius: 999,
          boxShadow: "0 6px 0 #22453A, 0 10px 16px rgba(34,69,58,.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          animation: hlBtnStrong ? "l501-hintstrong 1.1s ease-in-out infinite" : hlBtn ? `l501-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 20 20" style={{ width: "14%" }} aria-hidden>
          <path d="M 4 14 L 10 6 L 16 14" fill="none" stroke="#FFF7DF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-black text-[#FFF7DF]" dir={fa ? "rtl" : "ltr"} style={{ fontSize: "1rem" }}>
          {fa ? "×۲ دوبرابر کن" : "×2 Double it"}
        </span>
        <svg viewBox="0 0 20 20" style={{ width: "14%" }} aria-hidden>
          <path d="M 4 14 L 10 6 L 16 14" fill="none" stroke="#FFF7DF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#35604B]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "الگو را پیدا کردم: هر عدد دو برابر قبلی است؛ ۳۲!"
              : "I found the pattern: every number doubles the last — 32!"
            : fa
              ? "عدد بعدی این دنباله چیست؟ ۲، ۴، ۸، ۱۶، ؟"
              : "What comes next? 2, 4, 8, 16, ?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#22453A", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "۳۲! دنباله کامل شد!" : "32! The trail is complete!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#35604B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
