"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 154 — Who Cheated? DOCX: برگه دانش‌آموزی را انتخاب کن که      */
/* پاسخ‌هایش با نوشته روی کف دستش مطابقت دارد. Three students, three   */
/* sheets, three palms; exactly one sheet matches its palm (middle    */
/* student). Tapping an innocent student makes them tear up.          */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

interface Student {
  shirt: string;
  hair: string;
  sheet: string;
  palm: string;
}

const STUDENTS: Student[] = [
  { shirt: "#FF6B81", hair: "#3B2E5A", sheet: "4 + 3 = 7", palm: "9 - 1 = 8" },
  { shirt: "#4CAF50", hair: "#8C5A2B", sheet: "5 + 2 = 7", palm: "5 + 2 = 7" },
  { shirt: "#FFD154", hair: "#6C4AB6", sheet: "6 - 1 = 5", palm: "2 + 2 = 4" },
];

function StudentArt({ shirt, hair, awake, wob }: { shirt: string; hair: string; awake: boolean; wob: boolean }) {
  return (
    <svg viewBox="0 0 110 130" className="block h-full w-full" aria-hidden style={{ animation: wob ? "shake-hard .5s ease-in-out" : undefined }}>
      <ellipse cx="55" cy="124" rx="36" ry="4.6" fill="#3B2E5A" opacity="0.12" />
      {/* head */}
      <circle cx="55" cy="34" r="22" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.6" />
      <path d="M33 30 Q35 12 55 12 Q75 12 77 30 Q68 20 55 21 Q42 20 33 30 Z" fill={hair} stroke="#3B2E5A" strokeWidth="3" />
      {/* face */}
      {awake ? (
        <>
          <circle cx="47" cy="36" r="4" fill="#3B2E5A" />
          <circle cx="63" cy="36" r="4" fill="#3B2E5A" />
          <path d="M49 46 Q55 51 61 46" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M43 36 Q47 40 51 36" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M59 36 Q63 40 67 36" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="55" cy="47" rx="3.6" ry="2.6" fill="#3B2E5A" />
        </>
      )}
      {/* body */}
      <rect x="36" y="58" width="38" height="42" rx="12" fill={shirt} stroke="#3B2E5A" strokeWidth="3.4" />
      {/* desk */}
      <rect x="10" y="96" width="90" height="12" rx="6" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="20" y="108" width="9" height="16" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="81" y="108" width="9" height="16" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
    </svg>
  );
}

function PalmSvg({ text, color, glow }: { text: string; color: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 130 62" className="block w-full" aria-hidden style={glow ? { filter: "drop-shadow(0 0 8px #FF6B81)" } : undefined}>
      <rect x="14" y="14" width="102" height="42" rx="16" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="18" y="2" width="14" height="24" rx="7" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="37" y="0" width="14" height="26" rx="7" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="56" y="1" width="14" height="25" rx="7" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="75" y="3" width="14" height="23" rx="7" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
      <text x="65" y="42" textAnchor="middle" fontSize="19" fontWeight="900" fill={color} style={{ direction: "ltr" }}>
        {text}
      </text>
    </svg>
  );
}

export default function Level154({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [caught, setCaught] = useState(false);
  const [cry, setCry] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = (s: string) => (lang === "fa" ? s.replace(/\d/g, (d) => FA_DIGITS[Number(d)]) : s);

  const pick = (i: number) => {
    if (solved || doneRef.current) return;
    if (i === 1) {
      doneRef.current = true;
      setCaught(true);
      setDone(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.cheer(), 450));
      timers.current.push(setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(setTimeout(() => onSolved(), 1500));
    } else {
      sfx.pop();
      setCry(i);
      timers.current.push(setTimeout(() => setCry(null), 900));
      onMistake({
        fa: "برگه و کف دست این یکی یکی نیست!",
        en: "This sheet and palm don't match!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF6E3 0%,#FFE9C8 100%)">
      {/* teacher poster (decor) */}
      <svg viewBox="0 0 80 60" className="pointer-events-none absolute" style={{ left: "2%", top: "3%", width: "20%" }} aria-hidden>
        <rect x="4" y="4" width="72" height="52" rx="8" fill="#2E5D4B" stroke="#3B2E5A" strokeWidth="3.4" />
        <path d="M16 20 h48 M16 32 h36 M16 44 h42" stroke="#F2F0FA" strokeWidth="3.6" strokeLinecap="round" opacity="0.85" />
      </svg>
      {/* exam warning (decor) */}
      <svg viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ right: "3%", top: "4%", width: "13%" }} aria-hidden>
        <circle cx="30" cy="30" r="24" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" />
        <text x="30" y="38" textAnchor="middle" fontSize="24" fontWeight="900" fill="#FAFAFA">
          !
        </text>
      </svg>

      {/* three students */}
      <div className="absolute inset-x-0 flex items-end justify-center gap-[3%]" style={{ top: "18%", bottom: "4%", padding: "0 2%" }}>
        {STUDENTS.map((st, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            {/* sheet on the desk */}
            <button
              onClick={() => pick(i)}
              aria-label={lang === "fa" ? `برگهٔ دانش‌آموز ${i + 1}` : `student ${i + 1} sheet`}
              className="w-full cursor-pointer"
              style={{ touchAction: "manipulation" }}
            >
              <div
                className="relative mx-auto w-[86%] rounded-lg border-[3px] border-[#3B2E5A] bg-white px-1 py-1.5 text-center"
                style={{ transform: `rotate(${i === 1 ? -1.5 : i === 0 ? 1.4 : -1}deg)` }}
              >
                <span className="font-black text-[#3B2E5A]" dir="ltr" style={{ fontSize: "clamp(11px,3.4vw,19px)" }}>
                  {fa(st.sheet)}
                </span>
              </div>
            </button>
            {/* student + desk */}
            <button
              onClick={() => pick(i)}
              aria-label={lang === "fa" ? `دانش‌آموز ${i + 1}` : `student ${i + 1}`}
              className="w-full cursor-pointer"
              style={{ touchAction: "manipulation" }}
            >
              <StudentArt shirt={st.shirt} hair={st.hair} awake={caught && i === 1} wob={cry === i} />
            </button>
            {/* open palm under the desk */}
            <button
              onClick={() => pick(i)}
              aria-label={lang === "fa" ? `کف دست دانش‌آموز ${i + 1}` : `student ${i + 1} palm`}
              className="w-[88%] cursor-pointer"
              style={{
                touchAction: "manipulation",
                filter: hintPulse > 0 && !solved && !done && i === 1 ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              }}
            >
              <PalmSvg text={fa(st.palm)} color={caught && i === 1 ? "#B02E44" : "#3B2E5A"} glow={caught && i === 1} />
            </button>
            {/* tear for the wrongly accused */}
            {cry === i && (
              <svg viewBox="0 0 20 30" className="w-[8%]" style={{ animation: "drop-fall .8s ease-in forwards" }} aria-hidden>
                <path d="M10 4 Q15 14 10 22 Q5 14 10 4 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" />
              </svg>
            )}
          </div>
        ))}
      </div>

      {/* caught banner */}
      {done && (
        <div
          className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
          style={{ left: "50%", top: "5%", transform: "translateX(-50%)", background: "#FF6B81", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
          role="status"
        >
          <span className="text-sm font-black">{lang === "fa" ? "دستش شد! تقلب کرده بود" : "Caught red-handed!"}</span>
        </div>
      )}
      {done &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${18 + i * 20}%`, top: "30%", animation: `confetti-fall 1.4s ${i * 0.14}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#1EC8CF", "#8BC34A", "#FF6B81"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
