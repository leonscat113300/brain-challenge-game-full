"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 220 — The Gear Code. DOCX: عدد رمز دستگاه را پیدا کن /         */
/* تعداد چرخ‌دنده‌های قابل مشاهده را بشمار و رمز را وارد کن. (شمارش)     */
/* Seven gears of different sizes hide around the workshop (a big one,  */
/* tiny corner ones...). The code box has a keypad: count the gears and */
/* tap the right number. Wrong number = mistake + box shake. Correct    */
/* number = the box unlocks, gears spin happily, level solved.          */
/* ------------------------------------------------------------------ */

const GEARS: Array<{ x: string; y: string; size: string; fill: string; teeth: number }> = [
  { x: "6%", y: "16%", size: "13%", fill: "#EF5350", teeth: 8 },
  { x: "24%", y: "11%", size: "9%", fill: "#FFD154", teeth: 7 },
  { x: "76%", y: "12%", size: "7%", fill: "#8BC34A", teeth: 6 },
  { x: "88%", y: "30%", size: "8%", fill: "#4DD0E1", teeth: 7 },
  { x: "10%", y: "44%", size: "7%", fill: "#B39DDB", teeth: 6 },
  { x: "40%", y: "32%", size: "6%", fill: "#FF8A65", teeth: 5 },
  { x: "60%", y: "40%", size: "8%", fill: "#66BB6A", teeth: 7 },
];

function Gear({ g, spin }: { g: (typeof GEARS)[number]; spin: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
      <g style={spin ? { animation: "wobble .8s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" } : undefined}>
        {Array.from({ length: g.teeth }).map((_, i) => {
          const a = (i * 2 * Math.PI) / g.teeth;
          return <rect key={i} x="36.5" y="4" width="7" height="12" rx="3" fill={g.fill} stroke="#3B2E5A" strokeWidth="2" transform={`rotate(${(a * 180) / Math.PI} 40 40)`} />;
        })}
        <circle cx="40" cy="40" r="26" fill={g.fill} stroke="#3B2E5A" strokeWidth="3.2" />
        <circle cx="40" cy="40" r="9" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
      </g>
    </svg>
  );
}

export default function Level220({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
  const [shakeBox, setShakeBox] = useState(false);
  const [spinAll, setSpinAll] = useState(false);
  const [wrongDigit, setWrongDigit] = useState<number | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const tapDigit = (d: number) => {
    if (solved || doneRef.current) return;
    if (d === 7) {
      doneRef.current = true;
      sfx.unlock();
      setSpinAll(true);
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(setTimeout(() => sfx.cheer(), 1700));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
    } else {
      sfx.fail();
      setWrongDigit(d);
      setShakeBox(true);
      timers.current.push(setTimeout(() => setShakeBox(false), 600));
      onMistake({
        fa: "نه! دوباره بشمار؛ کوچک‌ها هم می‌شمارند.",
        en: "No! Count again — even the tiny ones count.",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FCE4EC 0%,#F6D8E5 100%)">
      {/* scattered gears — exactly 7 */}
      <div
        className="absolute inset-0"
        style={{ filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
      >
        {GEARS.map((g, i) => (
          <div key={i} className="absolute" style={{ left: g.x, top: g.y, width: g.size }} aria-hidden>
            <Gear g={g} spin={spinAll} />
          </div>
        ))}
      </div>

      {/* code box */}
      <div className="absolute" style={{ left: "50%", top: "44%", width: "44%", transform: "translateX(-50%)", animation: shakeBox ? "shake-hard .5s ease both" : undefined }}>
        <div className="card-chunky p-2.5" style={{ background: "#FFF8F0" }}>
          {/* screen */}
          <div className="mb-2 flex items-center justify-between" style={{ background: "#263238", borderRadius: 10, padding: "4px 10px", border: "3px solid #3B2E5A" }} aria-hidden>
            <span className="text-xs font-black text-[#B0BEC5]">{fa ? "رمز؟" : "code?"}</span>
            <span className="text-base font-black" style={{ color: done ? "#8BC34A" : "#FFD154" }}>
              {done ? "✓" : spinAll ? num(7, lang) : "?"}
            </span>
            <span className="text-xs font-black text-[#B0BEC5]">{fa ? "چرخ‌دنده‌ها" : "gears"}</span>
          </div>
          {/* keypad */}
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((d) => (
              <button
                key={d}
                onClick={() => tapDigit(d)}
                disabled={solved || done}
                aria-label={fa ? `عدد ${num(d, lang)}` : `digit ${d}`}
                className="btn-chunky py-1.5 text-center text-sm font-black"
                style={{
                  background: wrongDigit === d ? "#EF5350" : "#F6B6C9",
                  color: "#3B2E5A",
                }}
              >
                {num(d, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? `رمز درست بود: ${num(7, lang)} چرخ‌دنده!` : `Correct code: 7 gears!`}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#4DD0E1", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
