"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 240 — The Microphone. DOCX: ربات نمی‌تواند صدای دانشمند را    */
/* بشنود. / میکروفون را از روی میز بردار و به ورودی دستگاه وصل کن.      */
/* (Drag — Microphone)                                                 */
/* The scientist talks (speech bubble) but the robot stands still;     */
/* the amplifier device in the middle has an empty round audio jack.   */
/* The mic lies on the table with a coiled cable. Drag the mic onto    */
/* the jack → cable plugs in, sound waves flow to the robot, robot     */
/* lights up and greets → win. Dropping the mic elsewhere = mistake.   */
/* ------------------------------------------------------------------ */

export default function Level240({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [plugged, setPlugged] = useState(false);
  const [waving, setWaving] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const micRef = useRef<HTMLDivElement | null>(null);
  const jackRef = useRef<HTMLDivElement | null>(null);
  const mic = useDragMove();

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
      }, 2000)
    );
  };

  const onUp = () => {
    if (!mic.dragging) return;
    if (micRef.current && jackRef.current && overElement(micRef, jackRef, 18)) {
      setPlugged(true);
      sfx.pop();
      onProgress(0.6);
      mic.reset();
      timers.current.push(setTimeout(() => sfx.chime(), 300));
      timers.current.push(setTimeout(() => setWaving(true), 700));
      timers.current.push(setTimeout(finish, 1600));
      return;
    }
    if (mic.everMoved) {
      sfx.fail();
      onMistake({
        fa: "میکروفون باید به ورودی گرد دستگاه وصل شود!",
        en: "The mic must plug into the device's round jack!",
      });
    }
    mic.reset();
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* scientist */}
      <div className="absolute" style={{ left: "4%", top: "8%", width: "20%" }} aria-hidden>
        <svg viewBox="0 0 90 110" className="block w-full">
          <circle cx="45" cy="22" r="15" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M32 16 a15 15 0 0 1 26 0" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="39" cy="22" r="2.4" fill="#3B2E5A" />
          <circle cx="51" cy="22" r="2.4" fill="#3B2E5A" />
          <path d="M40 29 q5 3 10 0" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="28" y="37" width="34" height="42" rx="12" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* waving arm */}
          <rect x={waving ? "14" : "20"} y={waving ? "24" : "40"} width="8" height="26" rx="4" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="3" transform={waving ? "rotate(-24 26 46)" : undefined} style={{ transition: "all .4s" }} />
          <rect x="60" y="40" width="8" height="26" rx="4" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="32" y="79" width="11" height="22" rx="5" fill="#5D5470" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="46" y="79" width="11" height="22" rx="5" fill="#5D5470" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {/* speech bubble */}
        <div className="absolute" style={{ left: "76%", top: "-14%", width: "130%" }}>
          <div className="w-fit px-2 py-1" style={{ background: "#fff", border: "2.5px solid #3B2E5A", borderRadius: 12, animation: "breathe 1.6s ease-in-out infinite" }}>
            <span className="text-[11px] font-black text-[#3B2E5A]">{fa ? "سلام ربات!" : "Hello robot!"}</span>
          </div>
        </div>
      </div>

      {/* robot */}
      <div className="absolute" style={{ left: "76%", top: "10%", width: "20%" }} aria-hidden>
        <svg viewBox="0 0 90 100" className="block w-full">
          <line x1="45" y1="10" x2="45" y2="24" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="45" cy="8" r="5" fill={waving || done ? "#4CAF50" : "#B0BEC5"} stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="20" y="24" width="50" height="38" rx="12" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="36" cy="42" r="5.6" fill={waving || done ? "#1B5E20" : "#3B2E5A"} />
          <circle cx="54" cy="42" r="5.6" fill={waving || done ? "#1B5E20" : "#3B2E5A"} />
          <path d={waving || done ? "M35 53 q10 6 20 0" : "M36 55 q9 -4 18 0"} fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="28" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="50" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="12" y="30" width="9" height="22" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="69" y="30" width="9" height="22" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {plugged && (
          <div className="pointer-events-none absolute" style={{ left: "-40%", top: "-24%" }} aria-hidden>
            <div className="w-fit px-2 py-0.5" style={{ background: "#E1F5FE", border: "2.5px solid #3B2E5A", borderRadius: 10, animation: "pop-in .4s ease both" }}>
              <span className="text-[11px] font-black text-[#3B2E5A]">{fa ? "سلام! می‌شنوم!" : "I hear you!"}</span>
            </div>
          </div>
        )}
      </div>

      {/* amplifier device */}
      <div className="absolute" style={{ left: "36%", top: "18%", width: "28%" }} aria-hidden>
        <svg viewBox="0 0 140 110" className="block w-full">
          <rect x="8" y="8" width="124" height="94" rx="14" fill="#9F8AB8" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="20" y="20" width="100" height="26" rx="8" fill="#2E2438" />
          <text x="70" y="38" textAnchor="middle" fontSize="13" fontWeight="900" fill={plugged ? "#7CFFB2" : "#5D5470"} fontFamily="monospace">
            {plugged ? (fa ? "● صدا فعال" : "● audio on") : fa ? "○ بدون ورودی" : "○ no input"}
          </text>
          {/* two speaker knobs */}
          <circle cx="40" cy="74" r="12" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="100" cy="74" r="12" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {/* empty jack socket */}
        {!plugged && (
          <div className="absolute" style={{ left: "44%", top: "58%", width: "12%", height: "13%" }} aria-hidden>
            <svg viewBox="0 0 30 30" className="block w-full">
              <circle cx="15" cy="15" r="11" fill="#2E2438" stroke="#FFD154" strokeWidth="2.6" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
              <circle cx="15" cy="15" r="4" fill="#000" />
            </svg>
          </div>
        )}
        {/* jack hit zone (always present for drop detection) */}
        <div ref={jackRef} className="absolute" style={{ left: "40%", top: "52%", width: "20%", height: "26%" }} aria-hidden />
      </div>

      {/* sound waves when plugged */}
      {plugged && (
        <div className="pointer-events-none absolute" style={{ left: "24%", top: "8%", width: "52%", height: "60%" }} aria-hidden>
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 200 60" className="absolute w-full" style={{ top: `${10 + i * 26}%`, animation: `breathe 1.2s ${i * 0.2}s ease-in-out infinite` }}>
              <path d="M0 30 q50 -22 100 0 q50 22 100 0" fill="none" stroke="#4DD0E1" strokeWidth="4" strokeLinecap="round" />
            </svg>
          ))}
        </div>
      )}

      {/* mic on the table (draggable) */}
      {!plugged && (
        <div
          ref={micRef}
          {...mic.bind}
          onPointerUp={onUp}
          className="absolute cursor-grab touch-none"
          style={{
            left: "12%",
            bottom: "10%",
            width: "18%",
            transform: `translate(${mic.x}px, ${mic.y}px) rotate(${mic.dragging ? -6 : 0}deg)`,
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 30,
          }}
          role="button"
          aria-label={fa ? "میکروفون" : "microphone"}
        >
          <svg viewBox="0 0 80 96" className="block w-full">
            {/* coiled cable */}
            <path d="M40 62 q-16 8 0 16 q16 8 0 16" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="7 4" />
            <rect x="26" y="40" width="28" height="22" rx="9" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.4" />
            <circle cx="40" cy="24" r="18" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.4" />
            <path d="M30 18 a12 12 0 0 1 14 -4" stroke="#FFCDD2" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* grille dots */}
            {[0, 1, 2].map((r) => (
              <g key={r}>
                {[0, 1].map((c) => (
                  <circle key={c} cx={34 + c * 12} cy={16 + r * 8} r="1.6" fill="#3B2E5A" opacity="0.6" />
                ))}
              </g>
            ))}
          </svg>
        </div>
      )}

      {/* table */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#C4B1D6" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4DD0E1", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات صدای دانشمند را شنید!" : "The robot heard the scientist!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8E24AA", "#FFD154", "#4DD0E1", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
