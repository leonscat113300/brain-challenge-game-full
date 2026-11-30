"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 308 — The Oxygen Leak. DOCX: اکسیژن ایستگاه فضایی کم شده است / */
/* لوله نشتی را پیدا کن و شیر آن را ببند. (Hidden Object) Station wall  */
/* with four pipes; one (pink, third row) leaks: falling drops + hiss   */
/* arcs. Step 1: tap the leaking pipe → found (ring + chime). Step 2:   */
/* tap its valve wheel → it spins shut, drops stop, O₂ meter refills    */
/* → win. Tapping healthy pipes = mistake; tapping the valve before     */
/* finding the leak = teaching mistake.                                 */
/* Differs from L232/L266/L289 hidden-object levels: find-then-operate  */
/* two-step with a working valve and a restoring gauge.                 */
/* ------------------------------------------------------------------ */

const PIPES = [
  { top: "26%", color: "#4DB6AC", dark: "#2E8B84" },
  { top: "42%", color: "#FFB74D", dark: "#B26A12" },
  { top: "58%", color: "#F48FB1", dark: "#C25E8C" },
  { top: "74%", color: "#A5D6A7", dark: "#558B2F" },
];
const LEAK = 2;

export default function Level308({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState(false);
  const [closed, setClosed] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeValve, setShakeValve] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapPipe = (i: number) => {
    if (doneRef.current || solved || closed) return;
    if (i === LEAK && !found) {
      setFound(true);
      sfx.chime();
      onProgress(0.45);
    } else {
      sfx.fail();
      onMistake({
        fa: "این لوله سالم است؛ دنبال قطره‌های آبی بگرد!",
        en: "That pipe is healthy; look for the water drops!",
      });
    }
  };

  const tapValve = () => {
    if (doneRef.current || solved || closed) return;
    if (!found) {
      setShakeValve(true);
      sfx.fail();
      timers.current.push(setTimeout(() => setShakeValve(false), 600));
      onMistake({
        fa: "اول لولهٔ نشتی را پیدا کن!",
        en: "First find the leaking pipe!",
      });
      return;
    }
    setClosed(true);
    sfx.unlock();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.chime(), 700));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1800));
    timers.current.push(setTimeout(() => {
      onProgress(1);
      setDone(true);
      onSolved();
    }, 2400));
  };

  const hlLeakPipe = hintPulse > 0 && !solved && !found && !closed;
  const hlValve = hintPulse > 0 && found && !closed && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#2B3440 0%,#3A4656 55%,#2B3440 100%)">
      {/* wall panel grid */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 40px, transparent 40px 80px)" }} aria-hidden />

      {/* O2 meter */}
      <div className="absolute" style={{ left: "5%", top: "6%", width: "38%" }} aria-hidden>
        <div style={{ background: "#1C262B", borderRadius: 12, border: "3px solid #78909C", padding: "6% 8%" }}>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black" style={{ color: "#B3E5FC" }}>O₂</span>
            <div style={{ flex: 1, height: 12, background: "#0E1417", borderRadius: 6, overflow: "hidden", border: "2px solid #455A64" }}>
              <div
                style={{
                  height: "100%",
                  width: closed || done ? "92%" : found ? "38%" : "26%",
                  background: closed || done ? "#66BB6A" : "#EF5350",
                  transition: "width 1.2s ease, background .5s ease",
                  animation: !closed && !done ? "breathe 1.4s ease-in-out infinite" : undefined,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* alarm light */}
      <div className="absolute" style={{ right: "6%", top: "7%", width: "9%" }} aria-hidden>
        <svg viewBox="0 0 40 40" className="block w-full">
          <circle cx="20" cy="20" r="14" fill={done ? "#66BB6A" : "#EF5350"} style={{ animation: done ? undefined : "breathe .8s ease-in-out infinite" }} />
          <rect x="8" y="32" width="24" height="5" rx="2" fill="#455A64" />
        </svg>
      </div>

      {/* pipes */}
      {PIPES.map((p, i) => (
        <div key={i} className="absolute" style={{ left: "4%", right: "4%", top: p.top, height: "9%" }}>
          <button
            onClick={() => tapPipe(i)}
            disabled={solved || closed || done}
            aria-label={fa ? `لولهٔ ${i + 1}` : `pipe ${i + 1}`}
            className="relative block w-full cursor-pointer border-none bg-transparent p-0"
            style={{ filter: i === LEAK && hlLeakPipe ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="block h-full w-full">
              <rect x="0" y="3" width="200" height="14" rx="6" fill={p.dark} />
              <rect x="0" y="3" width="200" height="8" rx="5" fill={p.color} />
              {[18, 62, 106, 150].map((x) => (
                <rect key={x} x={x} y="1" width="10" height="18" rx="3" fill="#78909C" stroke="#455A64" strokeWidth="1.5" />
              ))}
              {/* crack on the leaking pipe */}
              {i === LEAK && <path d="M118 3 L122 8 L117 12 L121 17" fill="none" stroke="#FFF" strokeWidth="2" opacity="0.85" />}
            </svg>
            {/* found ring */}
            {i === LEAK && found && !closed && (
              <div className="pointer-events-none absolute" style={{ left: "56%", top: "-40%", width: "10%" }} aria-hidden>
                <svg viewBox="0 0 30 30" className="block w-full" style={{ animation: "breathe 1s ease-in-out infinite" }}>
                  <circle cx="15" cy="15" r="12" fill="none" stroke="#FFD154" strokeWidth="3" strokeDasharray="6 5" />
                </svg>
              </div>
            )}
          </button>

          {/* leaking drops + hiss (stop when closed) */}
          {i === LEAK && !closed && (
            <div className="pointer-events-none absolute" style={{ left: "58%", top: "100%", width: "8%" }} aria-hidden>
              {[0, 1, 2].map((k) => (
                <svg key={k} viewBox="0 0 12 16" className="absolute" style={{ left: `${k * 26}%`, top: 0, width: "44%", animation: `drop-fall ${0.9 + k * 0.25}s ${k * 0.22}s ease-in infinite` }}>
                  <path d="M6 1 C8 5 10 8 10 10 A4 4 0 1 1 2 10 C2 8 4 5 6 1 Z" fill="#4FC3F7" stroke="#0288D1" strokeWidth="1.5" />
                </svg>
              ))}
              <svg viewBox="0 0 24 20" className="absolute" style={{ left: "70%", top: "-45%", width: "70%" }}>
                <path d="M3 16 Q8 8 3 2 M10 17 Q16 8 10 1" fill="none" stroke="#B3E5FC" strokeWidth="2" strokeLinecap="round" opacity="0.75" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />
              </svg>
            </div>
          )}

          {/* valve wheel on the leaking pipe */}
          {i === LEAK && (
            <button
              onClick={tapValve}
              disabled={solved || closed || done}
              aria-label={fa ? "شیر لوله" : "pipe valve"}
              className="absolute cursor-pointer border-none bg-transparent p-0"
              style={{ right: "10%", top: "-38%", width: "13%", opacity: found ? 1 : 0.45, animation: shakeValve ? "shake-hard .5s ease" : undefined, filter: hlValve ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
            >
              <svg viewBox="0 0 40 40" className="block w-full" style={{ transform: closed ? "rotate(90deg)" : "rotate(0deg)", transition: "transform .8s cubic-bezier(.34,1.3,.64,1)" }}>
                <circle cx="20" cy="20" r="14" fill="none" stroke={closed ? "#66BB6A" : "#EF5350"} strokeWidth="5" />
                <line x1="20" y1="6" x2="20" y2="34" stroke={closed ? "#66BB6A" : "#EF5350"} strokeWidth="4" />
                <line x1="6" y1="20" x2="34" y2="20" stroke={closed ? "#66BB6A" : "#EF5350"} strokeWidth="4" />
                <circle cx="20" cy="20" r="4" fill="#455A64" />
              </svg>
            </button>
          )}
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "نشتی بسته شد؛ اکسیژن نجات پیدا کرد!" : "Leak sealed; the oxygen is saved!"
            : closed
              ? ""
              : found
                ? fa ? "حالا شیر لوله را ببند!" : "Now close the pipe's valve!"
                : fa ? "لولهٔ نشتی را بین لوله‌ها پیدا کن." : "Find the leaking pipe among the pipes."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E8B84", color: "#fff", border: "3px solid #1E6B66", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "نشتی بسته شد!" : "Leak sealed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4FC3F7", "#A5D6A7", "#FFE28A", "#F48FB1"][i]} stroke="#1E6B66" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
