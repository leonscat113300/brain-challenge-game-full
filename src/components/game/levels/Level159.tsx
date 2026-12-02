"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 159 — Which Month Has 28 Days? DOCX: پاسخ «همه ماه‌ها» است.   */
/* A trick-question riddle. Four answer chips; only "همهٔ ماه‌ها"       */
/* (All of them) is correct — every month has at least 28 days.        */
/* ------------------------------------------------------------------ */

const CHOICES = [
  { id: "esfand", fa: "اسفند", en: "Esfand", bg: "#E6DFF7" },
  { id: "mehr", fa: "مهر", en: "Mehr", bg: "#FFEAD9" },
  { id: "none", fa: "هیچ‌کدام", en: "None of them", bg: "#FFE1E7" },
  { id: "all", fa: "همهٔ ماه‌ها", en: "All of them", bg: "#DFF3E1" },
];

export default function Level159({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (id: string) => {
    if (solved || doneRef.current) return;
    if (id === "all") {
      doneRef.current = true;
      setDone(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.cheer(), 450));
      timers.current.push(setTimeout(() => sfx.fanfare(), 850));
      timers.current.push(setTimeout(() => onSolved(), 1500));
    } else {
      sfx.pop();
      setShakeId(id);
      timers.current.push(setTimeout(() => setShakeId(null), 500));
      onMistake(
        id === "none"
          ? { fa: "هیچ‌کدام هم جواب نیست؛ کلک در سؤال است!", en: "None is not the answer either; it's a trick!" }
          : { fa: "فقط یک ماه نیست؛ دوباره فکر کن!", en: "It's not just one month; think again!" }
      );
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FADEEC 0%,#F6CFE0 100%)">
      {/* teacher owl with graduation cap */}
      <svg viewBox="0 0 130 110" className="absolute" style={{ left: "4%", top: "4%", width: "27%" }} aria-hidden>
        <ellipse cx="65" cy="104" rx="34" ry="4.6" fill="#3B2E5A" opacity="0.12" />
        <ellipse cx="65" cy="60" rx="34" ry="36" fill="#A97142" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M28 34 L65 12 L102 34 Z" fill="#2E2A44" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="52" y="8" width="26" height="8" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
        <circle cx="52" cy="52" r="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.2" />
        <circle cx="78" cy="52" r="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.2" />
        <circle cx="52" cy="52" r="5" fill="#3B2E5A" />
        <circle cx="78" cy="52" r="5" fill="#3B2E5A" />
        <path d="M61 76 L69 76 L65 83 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M96 84 L116 52" stroke="#8C5A2B" strokeWidth="5" strokeLinecap="round" />
        <circle cx="116" cy="50" r="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      {/* speech bubble */}
      <div className="absolute rounded-2xl border-[3px] border-[#3B2E5A] bg-white px-3 py-2" style={{ left: "33%", top: "7%", width: "38%", animation: "bob 1.4s ease-in-out infinite" }} aria-hidden>
        <span className="font-black text-[#3B2E5A]" style={{ fontSize: "clamp(11px,3.2vw,17px)" }}>
          {lang === "fa" ? "کدام ماه ۲۸ روز دارد؟" : "Which month has 28 days?"}
        </span>
        <svg viewBox="0 0 30 20" className="absolute" style={{ left: "12%", bottom: "-13px", width: "18%" }}>
          <path d="M4 0 L15 16 L26 0 Z" fill="#fff" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      {/* mini calendar (decor) */}
      <svg viewBox="0 0 90 80" className="pointer-events-none absolute" style={{ right: "4%", top: "6%", width: "22%" }} aria-hidden>
        <rect x="6" y="10" width="78" height="64" rx="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="6" y="10" width="78" height="16" rx="9" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" />
        {[0, 1, 2, 3].map((c) =>
          [0, 1, 2].map((r) => (
            <circle key={`${c}-${r}`} cx={22 + c * 16} cy={40 + r * 12} r="4.4" fill={c + r === 3 ? "#FFD154" : "#E4E1EE"} stroke="#3B2E5A" strokeWidth="1.6" />
          ))
        )}
      </svg>

      {/* answer chips 2x2 */}
      <div className="absolute grid grid-cols-2" style={{ left: "8%", right: "8%", bottom: "6%", gap: "4%", top: "42%" }}>
        {CHOICES.map((c) => {
          const hot = done && c.id === "all";
          return (
            <button
              key={c.id}
              onClick={() => pick(c.id)}
              aria-label={lang === "fa" ? c.fa : c.en}
              className="btn-chunky grid place-items-center rounded-2xl border-[3px] border-[#3B2E5A] px-2 py-3"
              style={{
                background: hot ? "#4CAF50" : c.bg,
                color: hot ? "#fff" : "#3B2E5A",
                animation: shakeId === c.id ? "shake-hard .45s ease-in-out" : done ? "wobble .6s ease-in-out" : undefined,
                filter: hintPulse > 0 && !solved && !done && c.id === "all" ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                touchAction: "manipulation",
              }}
            >
              <span className="font-black" style={{ fontSize: "clamp(14px,4.4vw,24px)" }}>
                {lang === "fa" ? c.fa : c.en}
              </span>
            </button>
          );
        })}
      </div>

      {/* explanation banner */}
      {done && (
        <div
          className="pointer-events-none absolute z-30 w-fit max-w-[88%] px-4 py-2 text-center"
          style={{ left: 0, right: 0, top: "30%", margin: "0 auto", width: "fit-content", background: "#FFD154", border: "3px solid #3B2E5A", borderRadius: 14, animation: "pop-in .4s ease both" }}
          role="status"
        >
          <span className="text-sm font-black leading-6 text-[#3B2E5A]">
            {lang === "fa" ? "همهٔ ماه‌ها دست‌کم ۲۸ روز دارند!" : "Every month has at least 28 days!"}
          </span>
        </div>
      )}
      {done &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${20 + i * 20}%`, top: "38%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
