"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 219 — The Safe Experiment. DOCX: کدام آزمایش ایمن‌تر است؟ /    */
/* آزمایشی را انتخاب کن که ظرف دربسته و عینک محافظ دارد. (مشاهده)       */
/* Two benches: the left one has an open fuming beaker, no goggles,     */
/* splashes. The right one has a closed flask, safety goggles and       */
/* gloves. Tapping the unsafe bench = mistake + fume puff. Tapping the  */
/* safe bench = a big green check and the level is solved.              */
/* ------------------------------------------------------------------ */

function UnsafeBench({ marked }: { marked: boolean }) {
  return (
    <svg viewBox="0 0 200 170" className="block w-full">
      {/* open beaker with fumes */}
      <path d="M62 48 v40 q0 22 22 22 q22 0 22 -22 v-40" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M66 78 h36 q-1 18 -18 18 q-17 0 -18 -18 Z" fill="#66BB6A" opacity="0.9" />
      <rect x="58" y="42" width="52" height="9" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.8" />
      {/* fumes */}
      <path d="M74 30 q-5 -8 2 -14 M92 32 q-5 -8 2 -14" stroke="#9CCC65" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.85" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
      {/* splash drops on the table */}
      <circle cx="44" cy="102" r="4" fill="#66BB6A" />
      <circle cx="118" cy="100" r="5" fill="#66BB6A" />
      <circle cx="102" cy="106" r="3" fill="#66BB6A" />
      {/* table */}
      <rect x="20" y="106" width="160" height="14" rx="7" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="34" y="120" width="12" height="36" rx="5" fill="#A9825F" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="154" y="120" width="12" height="36" rx="5" fill="#A9825F" stroke="#3B2E5A" strokeWidth="3" />
      {/* warning mark when tapped */}
      {marked && <text x="100" y="22" textAnchor="middle" fontSize="26" fontWeight="900" fill="#E53935" style={{ animation: "star-pop .4s ease both" }}>✗</text>}
    </svg>
  );
}

function SafeBench({ marked, glow }: { marked: boolean; glow: boolean }) {
  return (
    <svg viewBox="0 0 200 170" className="block w-full">
      {glow && <rect x="8" y="6" width="184" height="150" rx="16" fill="#8BC34A" opacity="0.18" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />}
      {/* closed flask with lid */}
      <circle cx="84" cy="80" r="26" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="80" y="42" width="8" height="14" rx="3" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="2.8" />
      <ellipse cx="84" cy="42" rx="12" ry="6" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M62 88 a22 22 0 0 0 44 0 Z" fill="#4DD0E1" opacity="0.85" />
      {/* safety goggles */}
      <g>
        <circle cx="140" cy="60" r="12" fill="#FFF8F0" stroke="#EF6C00" strokeWidth="4" />
        <circle cx="166" cy="60" r="12" fill="#FFF8F0" stroke="#EF6C00" strokeWidth="4" />
        <line x1="152" y1="60" x2="154" y2="60" stroke="#EF6C00" strokeWidth="4" />
        <path d="M128 60 q-8 4 -8 10 M178 60 q8 4 8 10" stroke="#EF6C00" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </g>
      {/* gloves */}
      <path d="M136 104 q10 -10 20 0 q-10 8 -20 0 Z" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="2.8" />
      {/* table */}
      <rect x="20" y="106" width="160" height="14" rx="7" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="34" y="120" width="12" height="36" rx="5" fill="#A9825F" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="154" y="120" width="12" height="36" rx="5" fill="#A9825F" stroke="#3B2E5A" strokeWidth="3" />
      {/* check when picked */}
      {marked && <text x="100" y="22" textAnchor="middle" fontSize="26" fontWeight="900" fill="#2E7D32" style={{ animation: "star-pop .4s ease both" }}>✓</text>}
    </svg>
  );
}

export default function Level219({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [wrongMark, setWrongMark] = useState(false);
  const [rightMark, setRightMark] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const pick = (which: "unsafe" | "safe") => {
    if (solved || doneRef.current) return;
    if (which === "safe") {
      doneRef.current = true;
      setRightMark(true);
      sfx.unlock();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1900)
      );
    } else {
      sfx.fail();
      setWrongMark(true);
      timers.current.push(setTimeout(() => setWrongMark(false), 900));
      onMistake({
        fa: "این میز ظرف باز و بدون عینک دارد؛ ایمن نیست!",
        en: "This bench has an open container and no goggles — not safe!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3E0 0%,#FDE7CF 100%)">
      {/* banner question mark */}
      <div className="absolute" style={{ left: "50%", top: "4%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 60 40" className="block w-[46px]">
          <path d="M20 12 q10 -12 20 0 q0 8 -10 12 v4" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
          <circle cx="30" cy="34" r="3" fill="#3B2E5A" />
        </svg>
      </div>

      {/* unsafe bench (left) */}
      <div className="absolute" style={{ left: "6%", top: "18%", width: "40%" }}>
        <UnsafeBench marked={wrongMark} />
        <button
          onClick={() => pick("unsafe")}
          disabled={solved}
          aria-label={fa ? "آزمایش سمت چپ" : "left experiment"}
          className="absolute inset-0 h-full w-full cursor-pointer"
        />
      </div>

      {/* safe bench (right) */}
      <div className="absolute" style={{ right: "6%", top: "18%", width: "40%" }}>
        <SafeBench marked={rightMark} glow={done} />
        <button
          onClick={() => pick("safe")}
          disabled={solved}
          aria-label={fa ? "آزمایش سمت راست" : "right experiment"}
          className="absolute inset-0 h-full w-full cursor-pointer"
          style={{ filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* bench floor line */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* fume puff on wrong pick */}
      {wrongMark && (
        <div className="pointer-events-none absolute z-30 w-fit px-3 py-1" style={{ left: "18%", top: "12%", background: "#E53935", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .3s ease both" }} role="status">
          <span className="text-xs font-black">{fa ? "پوف! خطرناک!" : "Puff! Dangerous!"}</span>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "انتخاب ایمن! دستت درد نکند" : "Safe choice! Well done"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8BC34A", "#FFD154", "#4DD0E1", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
