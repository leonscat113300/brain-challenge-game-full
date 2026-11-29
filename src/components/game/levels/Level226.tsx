"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 226 — The Right Clock. DOCX: کدام ساعت آزمایشگاه درست کار      */
/* می‌کند؟ / ساعتی را انتخاب کن که عقربه‌هایش با زمان نمایشگر دیجیتال     */
/* هماهنگ است. (مقایسه)                                                */
/* A digital display shows ۰۳:۰۰; three analog clocks hang below.      */
/* Only one shows 3:00 with its hands. Tap it → the lab timer chimes.  */
/* Wrong clocks = mistake.                                             */
/* ------------------------------------------------------------------ */

function ClockFace({ hourAngle, minuteAngle, picked, ok }: { hourAngle: number; minuteAngle: number; picked: boolean; ok: boolean }) {
  const hand = (angle: number, len: number, w: number, color: string) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return <line x1="50" y1="50" x2={50 + len * Math.cos(rad)} y2={50 + len * Math.sin(rad)} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <svg viewBox="0 0 100 110" className="block w-full">
      <circle cx="50" cy="50" r="40" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.6" />
      {[0, 30, 60, 120, 150, 180, 210, 240, 300, 330].map((a) => {
        const rad = ((a - 90) * Math.PI) / 180;
        return <circle key={a} cx={50 + 32 * Math.cos(rad)} cy={50 + 32 * Math.sin(rad)} r="2.4" fill="#90A4AE" />;
      })}
      {[90, 180, 270, 0].map((a) => {
        const rad = ((a - 90) * Math.PI) / 180;
        return <circle key={a} cx={50 + 32 * Math.cos(rad)} cy={50 + 32 * Math.sin(rad)} r="3.6" fill="#3B2E5A" />;
      })}
      {hand(hourAngle, 18, 5, "#3B2E5A")}
      {hand(minuteAngle, 27, 3.6, "#EF6C00")}
      <circle cx="50" cy="50" r="4" fill="#3B2E5A" />
      {picked && ok && <text x="50" y="106" textAnchor="middle" fontSize="18" fontWeight="900" fill="#2E7D32">✓</text>}
      {picked && !ok && <text x="50" y="106" textAnchor="middle" fontSize="18" fontWeight="900" fill="#E53935">✗</text>}
    </svg>
  );
}

export default function Level226({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  // clocks: 0 = 9:00 (wrong), 1 = 3:00 (correct), 2 = 6:30 (wrong)
  const CLOCKS = [
    { hourAngle: 270, minuteAngle: 0, correct: false },
    { hourAngle: 90, minuteAngle: 0, correct: true },
    { hourAngle: 195, minuteAngle: 180, correct: false },
  ];

  const pick = (i: number) => {
    if (solved || doneRef.current) return;
    setPicked(i);
    if (CLOCKS[i].correct) {
      doneRef.current = true;
      sfx.unlock();
      sfx.tick();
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
        fa: "عقربه‌های این ساعت با نمایشگر جور نیست! عقربهٔ بلند روی ۱۲ و کوتاه روی ۳ باشد.",
        en: "This clock's hands don't match the display! The long hand on 12, short hand on 3.",
      });
      timers.current.push(setTimeout(() => setPicked(null), 900));
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E7DDD6 100%)">
      {/* digital display */}
      <div className="absolute" style={{ left: "50%", top: "7%", width: "46%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 240 90" className="block w-full">
          <rect x="4" y="4" width="232" height="82" rx="14" fill="#263238" stroke="#3B2E5A" strokeWidth="4" />
          <text x="120" y="52" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FFD154" fontFamily="monospace">
            {fa ? "۰۳:۰۰" : "03:00"}
          </text>
          <circle cx="222" cy="18" r="4" fill="#8BC34A" />
        </svg>
      </div>

      {/* three wall clocks */}
      <div className="absolute" style={{ left: "50%", top: "34%", width: "78%", transform: "translateX(-50%)" }}>
        <div className="flex items-start justify-between" dir="ltr">
          {CLOCKS.map((c, i) => (
            <div key={i} className="relative" style={{ width: "29%", filter: hintPulse > 0 && !solved && c.correct ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
              <ClockFace hourAngle={c.hourAngle} minuteAngle={c.minuteAngle} picked={picked === i} ok={c.correct} />
              <button
                onClick={() => pick(i)}
                disabled={solved}
                aria-label={fa ? `ساعت ${["یک", "دو", "سه"][i]}` : `clock ${i + 1}`}
                className="absolute inset-0 h-full w-full cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* desk */}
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
            <span className="text-sm font-black">{fa ? `ساعت درست: ${num(3, lang)} دقی!` : "Right clock: 3 o'clock!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#8BC34A", "#EF6C00", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
