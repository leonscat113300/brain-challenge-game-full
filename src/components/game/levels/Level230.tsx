"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 230 — The Robot's Shadow. DOCX: کدام سایه متعلق به ربات است؟    */
/* / سایه‌ای را انتخاب کن که با شکل آنتن و بازوهای ربات هماهنگ است.      */
/* (تطبیق)                                                             */
/* A colored robot on the left; three dark silhouettes on the wall.     */
/* Only the middle one keeps the round antenna AND both arms. Tap it    */
/* for the win; the others = mistake.                                   */
/* ------------------------------------------------------------------ */

function RobotColored() {
  return (
    <svg viewBox="0 0 160 190" className="block w-full">
      <line x1="80" y1="12" x2="80" y2="30" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="80" cy="8" r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="26" y="30" width="108" height="70" rx="18" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="56" cy="62" r="6" fill="#3B2E5A" />
      <circle cx="104" cy="62" r="6" fill="#3B2E5A" />
      <rect x="70" y="80" width="20" height="4" rx="2" fill="#3B2E5A" />
      <rect x="44" y="104" width="72" height="50" rx="14" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M40 116 q-14 6 -14 20" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M120 116 q14 6 14 20" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="52" y="158" width="24" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="86" y="158" width="24" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

/** silhouette variants: antenna + both arms (true), variants missing parts */
function ShadowShape({ variant, picked, ok }: { variant: "no-antenna" | "full" | "one-arm"; picked: boolean; ok: boolean }) {
  const fill = "#4A4458";
  return (
    <svg viewBox="0 0 160 190" className="block w-full">
      {variant !== "no-antenna" && (
        <>
          <line x1="80" y1="12" x2="80" y2="30" stroke={fill} strokeWidth="5" strokeLinecap="round" />
          <circle cx="80" cy="8" r="8" fill={fill} />
        </>
      )}
      <rect x="26" y="30" width="108" height="70" rx="18" fill={fill} />
      <rect x="44" y="104" width="72" height="50" rx="14" fill={fill} />
      <path d="M40 116 q-14 6 -14 20" stroke={fill} strokeWidth="6" fill="none" strokeLinecap="round" />
      {variant !== "one-arm" && <path d="M120 116 q14 6 14 20" stroke={fill} strokeWidth="6" fill="none" strokeLinecap="round" />}
      <rect x="52" y="158" width="24" height="12" rx="6" fill={fill} />
      <rect x="86" y="158" width="24" height="12" rx="6" fill={fill} />
      {picked && ok && <text x="80" y="186" textAnchor="middle" fontSize="17" fontWeight="900" fill="#2E7D32">✓</text>}
      {picked && !ok && <text x="80" y="186" textAnchor="middle" fontSize="17" fontWeight="900" fill="#E53935">✗</text>}
    </svg>
  );
}

const VARIANTS: Array<{ key: "no-antenna" | "full" | "one-arm"; correct: boolean; labelFa: string; labelEn: string }> = [
  { key: "no-antenna", correct: false, labelFa: "سایهٔ بدون آنتن", labelEn: "shadow without antenna" },
  { key: "full", correct: true, labelFa: "سایهٔ کامل با آنتن", labelEn: "full shadow with antenna" },
  { key: "one-arm", correct: false, labelFa: "سایهٔ تک‌بازو", labelEn: "one-armed shadow" },
];

export default function Level230({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const pick = (i: number) => {
    if (solved || doneRef.current) return;
    setPicked(i);
    if (VARIANTS[i].correct) {
      doneRef.current = true;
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
      onMistake({
        fa: "این سایه با ربات جور نیست! به آنتن و هر دو بازو نگاه کن.",
        en: "That shadow doesn't match the robot! Check the antenna and both arms.",
      });
      timers.current.push(setTimeout(() => setPicked(null), 900));
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E4D8D0 100%)">
      {/* wall with soft light */}
      <div className="absolute inset-x-0 top-0" style={{ height: "60%", background: "linear-gradient(180deg,#F7F1EA 0%, transparent 100%)" }} aria-hidden />

      {/* the real robot */}
      <div className="absolute" style={{ left: "5%", top: "16%", width: "28%" }} aria-hidden>
        <RobotColored />
        <span
          className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]"
          style={{ border: "2.5px solid #3B2E5A", bottom: "-10%", whiteSpace: "nowrap" }}
        >
          {fa ? "ربات من!" : "it's me!"}
        </span>
      </div>

      {/* three shadows */}
      <div className="absolute" style={{ left: "40%", top: "14%", width: "56%" }}>
        <div className="flex items-start justify-between" dir="ltr">
          {VARIANTS.map((v, i) => (
            <div key={v.key} className="relative" style={{ width: "30%", filter: hintPulse > 0 && !solved && v.correct ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
              <ShadowShape variant={v.key} picked={picked === i} ok={v.correct} />
              <button
                onClick={() => pick(i)}
                disabled={solved}
                aria-label={fa ? v.labelFa : v.labelEn}
                className="absolute inset-0 h-full w-full cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "سایهٔ درست پیدا شد!" : "Found the right shadow!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#8BC34A", "#4A4458", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
