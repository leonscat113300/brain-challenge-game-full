"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 242 — The Broken Wire. DOCX: کدام مسیر برق قطع شده است؟ /      */
/* سیمی را انتخاب کن که اتصال آن از وسط جدا شده است. (Observe — Break) */
/* Four wires (red, green, yellow, blue) run from a power box to four  */
/* lamps. Three lamps are lit; the yellow wire has a visible gap in    */
/* the middle (two ends apart, spark flickering). Tapping the yellow   */
/* wire solders it, the dark lamp lights → all four glow → win.        */
/* Tapping a healthy wire or the dark lamp = mistake.                  */
/* ------------------------------------------------------------------ */

const WIRES = [
  { id: "red", color: "#EF5350", y: 24, broken: false },
  { id: "green", color: "#66BB6A", y: 52, broken: false },
  { id: "yellow", color: "#F2C94C", y: 80, broken: true },
  { id: "blue", color: "#4FA3E3", y: 108, broken: false },
];

export default function Level242({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [repaired, setRepaired] = useState(false);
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

  const tapWire = (id: string, broken: boolean) => () => {
    if (solved || doneRef.current || repaired) return;
    if (broken) {
      setRepaired(true);
      sfx.sparkle();
      onProgress(0.8);
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(setTimeout(finish, 1500));
      return;
    }
    sfx.fail();
    onMistake({
      fa: "این سیم سالم است و چراغش روشن! به دنبال سیمی بگرد که از وسط جدا شده.",
      en: "This wire is healthy and its lamp is lit! Look for the wire cut in the middle.",
    });
  };

  const tapLamp = () => () => {
    if (solved || doneRef.current || repaired) return;
    sfx.fail();
    onMistake({
      fa: "چراغ فقط خاموش است؛ مشکل از سیم قطع‌شده است، نه چراغ!",
      en: "The lamp is only dark; the trouble is the cut wire, not the lamp!",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* power box */}
      <div className="absolute" style={{ left: "6%", top: "14%", width: "26%" }} aria-hidden>
        <svg viewBox="0 0 110 160" className="block w-full">
          <rect x="6" y="10" width="98" height="140" rx="14" fill="#9F8AB8" stroke="#3B2E5A" strokeWidth="4" />
          <text x="55" y="40" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff">
            {fa ? "برق" : "power"}
          </text>
          <circle cx="55" cy="70" r="14" fill="#2E2438" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M55 62 l-6 10 h5 l-3 10 8 -12 h-5 Z" fill={repaired || done ? "#7CFFB2" : "#FFD154"} />
          <text x="55" y="120" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EDE0F0">
            {fa ? "۴ مسیر" : "4 paths"}
          </text>
        </svg>
      </div>

      {/* wires board */}
      <div className="absolute" style={{ left: "26%", top: "12%", width: "48%", height: "70%" }} aria-hidden>
        <svg viewBox="0 0 240 140" className="block w-full" style={{ height: "100%" }}>
          {WIRES.map((w) => {
            const healed = repaired && w.broken;
            if (w.broken) {
              return (
                <g key={w.id}>
                  <path d={`M0 ${w.y} q60 -8 100 -4`} fill="none" stroke={w.color} strokeWidth="8" strokeLinecap="round" />
                  <path d={`M140 ${w.y + 6} q60 6 100 4`} fill="none" stroke={w.color} strokeWidth="8" strokeLinecap="round" />
                  {/* exposed ends */}
                  <circle cx="101" cy={w.y - 4} r="4.4" fill="#78909C" stroke="#3B2E5A" strokeWidth="2" />
                  <circle cx="139" cy={w.y + 6} r="4.4" fill="#78909C" stroke="#3B2E5A" strokeWidth="2" />
                  {!repaired && (
                    <g style={{ animation: "breathe .7s ease-in-out infinite" }}>
                      <path d={`M116 ${w.y - 10} l-4 8 h7 l-4 8 9 -10 h-7 Z`} fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.4" />
                    </g>
                  )}
                  {healed && <path d={`M0 ${w.y} q60 -8 100 -4 q40 8 40 10 q60 6 100 4`} fill="none" stroke="#FFD154" strokeWidth="10" strokeLinecap="round" opacity="0.85" />}
                </g>
              );
            }
            return <path key={w.id} d={`M0 ${w.y} q60 -8 100 0 q40 8 40 10 q60 6 100 4`} fill="none" stroke={w.color} strokeWidth="8" strokeLinecap="round" />;
          })}
        </svg>

        {/* wire tap zones */}
        {WIRES.map((w) => (
          <button
            key={w.id}
            onClick={tapWire(w.id, w.broken)}
            disabled={solved || done || repaired}
            aria-label={fa ? `سیم ${w.id === "red" ? "قرمز" : w.id === "green" ? "سبز" : w.id === "yellow" ? "زرد" : "آبی"}` : `${w.id} wire`}
            className="absolute cursor-pointer"
            style={{
              left: "0%",
              top: `${((w.y - 12) / 140) * 100}%`,
              width: "100%",
              height: "20%",
              background: "transparent",
              border: "none",
              filter: hintPulse > 0 && !solved && w.broken ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          />
        ))}
      </div>

      {/* lamps */}
      <div className="absolute flex flex-col justify-around" style={{ left: "78%", top: "12%", width: "16%", height: "70%" }}>
        {WIRES.map((w) => {
          const lit = repaired || !w.broken ? true : false;
          return (
            <button
              key={w.id}
              onClick={tapLamp()}
              disabled={solved || done || lit}
              aria-label={fa ? "چراغ" : "lamp"}
              className="relative cursor-pointer"
              style={{ width: "70%", alignSelf: "center" }}
            >
              <svg viewBox="0 0 40 56" className="block w-full">
                <rect x="14" y="0" width="12" height="12" rx="3" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.4" />
                <path d="M10 14 a10 12 0 0 1 20 0 l-3 12 h-14 Z" fill={lit ? "#FFE082" : "#5D5470"} stroke="#3B2E5A" strokeWidth="2.8" />
                <path d="M14 26 v8 h12 v-8" fill={lit ? "#FFD154" : "#4A4360"} stroke="#3B2E5A" strokeWidth="2.4" />
                {lit && (
                  <g stroke="#FFD154" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M6 6 l-4 -4 M34 6 l4 -4 M20 2 v-5" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
                  </g>
                )}
              </svg>
            </button>
          );
        })}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "16%", bottom: "3%", width: "68%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3B2E5A]">
          {fa ? "چراغ خاموش یعنی سیمش قطع شده؛ جرقه را پیدا کن!" : "A dark lamp means its wire is cut — find the spark!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#F2C94C", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مدار کامل شد؛ همه چراغ‌ها روشن!" : "Circuit complete; all lamps lit!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#66BB6A", "#F2C94C", "#4FA3E3"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
