"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 239 — The Dot Buttons. DOCX: سه دکمه باید به ترتیب فعال شوند. /*/
/* ابتدا دکمهٔ دارای یک نقطه، سپس دو نقطه و در آخر سه نقطه را فشار بده. */
/* (Order — Dots)                                                      */
/* Three big buttons on a panel, shuffled: [3 dots, 1 dot, 2 dots].     */
/* Press 1-dot → then 2-dot → then 3-dot. A wrong press = shake +       */
/* mistake + progress resets (lights go off) and the buttons swap       */
/* places. All three lit = hatch opens with a star → win.               */
/* ------------------------------------------------------------------ */

const LAYOUT = [3, 1, 2]; // initial buttons left→right carry 3, 1, 2 dots (order reshuffles after a wrong press)
const DOTS_POS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[36, 50], [64, 50]],
  3: [[50, 32], [32, 62], [68, 62]],
};

export default function Level239({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [step, setStep] = useState(0); // 0..3 correct presses done
  const [layout, setLayout] = useState(LAYOUT);
  const [wrongBtn, setWrongBtn] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  /** reshuffle the button positions (guaranteed different from current) */
  const scramble = () => {
    setLayout((prev) => {
      const next = [...prev];
      let changed = false;
      while (!changed) {
        for (let i = next.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [next[i], next[j]] = [next[j], next[i]];
        }
        changed = next.some((v, i) => v !== prev[i]);
      }
      return next;
    });
  };

  const press = (dots: number) => () => {
    if (solved || doneRef.current) return;
    const expected = step + 1;
    if (dots === expected) {
      const next = step + 1;
      setStep(next);
      sfx.tick();
      onProgress(0.3 + 0.2 * next);
      if (next === 3) {
        timers.current.push(setTimeout(() => sfx.pop(), 250));
        timers.current.push(setTimeout(finish, 800));
      }
      return;
    }
    // wrong press
    sfx.fail();
    setWrongBtn(dots);
    timers.current.push(setTimeout(() => setWrongBtn(null), 500));
    setStep(0);
    scramble();
    onMistake({
      fa: dots < expected
        ? "این دکمه نقطهٔ کمتری دارد! ترتیب از کم به زیاد است و باید از نو شروع کنی."
        : "هنوز دکمه‌های قبلی فشرده نشده‌اند! اول نقطه‌های کمتر، بعد بیشتر.",
      en: dots < expected
        ? "This button has fewer dots! The order is few-to-many; start over."
        : "Not all earlier buttons are pressed yet! Fewer dots first, then more.",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* control panel */}
      <div className="absolute" style={{ left: "12%", top: "10%", width: "76%" }} aria-hidden>
        <svg viewBox="0 0 320 110" className="block w-full">
          <rect x="8" y="6" width="304" height="98" rx="18" fill="#C9B8DA" stroke="#3B2E5A" strokeWidth="4" />
          {/* progress lamps */}
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={40 + i * 30} cy="28" r="9" fill={step > i ? "#4CAF50" : "#5D5470"} stroke="#3B2E5A" strokeWidth="3" />
          ))}
        </svg>
      </div>

      {/* three buttons (shuffled layout) */}
      <div className="absolute flex items-center justify-center gap-[6%]" style={{ left: "10%", top: "36%", width: "80%", height: "44%" }}>
        {layout.map((dots, idx) => {
          const lit = dots <= step; // buttons lit once their step reached
          const isWrong = wrongBtn === dots;
          return (
            <button
              key={idx}
              onClick={press(dots)}
              disabled={solved || done || lit}
              aria-label={fa ? `دکمهٔ ${dots === 1 ? "یک" : dots === 2 ? "دو" : "سه"} نقطه` : `${dots}-dot button`}
              className="relative cursor-pointer"
              style={{
                width: "26%",
                animation: isWrong ? "shake-hard .4s ease" : undefined,
                filter: hintPulse > 0 && !solved && dots === step + 1 ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <svg viewBox="0 0 100 100" className="block w-full">
                <circle cx="50" cy="52" r="42" fill={lit ? "#4CAF50" : "#EF8A8A"} stroke="#3B2E5A" strokeWidth="4" />
                <circle cx="50" cy="50" r="36" fill={lit ? "#66BB6A" : "#F48FB1"} stroke="#3B2E5A" strokeWidth="3" />
                {DOTS_POS[dots].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="8.5" fill={lit ? "#1B5E20" : "#3B2E5A"} />
                ))}
              </svg>
              {lit && (
                <svg viewBox="0 0 30 30" className="absolute" style={{ left: "70%", top: "-6%", width: "26%", animation: "pop-in .3s ease both" }} aria-hidden>
                  <path d="M15 2 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
                </svg>
              )}
            </button>
          );
        })}
      </div>

      {/* hatch / reward */}
      <div className="absolute flex justify-center" style={{ left: "30%", bottom: "4%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 120 54" className="block w-full">
          <rect x="10" y="8" width="100" height="42" rx="10" fill="#9F8AB8" stroke="#3B2E5A" strokeWidth="3.4" />
          {step < 3 ? (
            <>
              <rect x="24" y="16" width="72" height="26" rx="8" fill="#6D5A87" stroke="#3B2E5A" strokeWidth="3" />
              <circle cx="60" cy="29" r="5" fill="#3B2E5A" />
            </>
          ) : (
            <g style={{ animation: "pop-in .45s ease both" }}>
              <rect x="24" y="16" width="72" height="26" rx="8" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M60 16 l3.4 8 8.6 1 -6.4 5 2.4 9 -8 -5 -8 5 2.4 -9 -6.4 -5 8.6 -1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" />
            </g>
          )}
        </svg>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ترتیب درست بود!" : "The right order!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8E24AA", "#FFD154", "#4CAF50", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
