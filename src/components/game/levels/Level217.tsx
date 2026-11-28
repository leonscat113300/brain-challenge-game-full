"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 217 — Little Robot in the Dark. DOCX: ربات کوچک از تاریکی      */
/* می‌ترسد / باتری را به چراغ بالای سرش وصل کن. (Drag)                  */
/* A dim room; the little robot shivers with only its glowing eyes      */
/* showing and a scared bubble. A battery lies on the floor: drag it    */
/* up to the lamp socket above the robot. The lamp lights, the room     */
/* brightens, the robot cheers — solved.                                */
/* ------------------------------------------------------------------ */

function RobotSVG({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 200 220" className="block w-full">
      {/* antenna */}
      <line x1="100" y1="16" x2="100" y2="36" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="12" r="8" fill={lit ? "#8BC34A" : "#4A4458"} stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <rect x="30" y="36" width="140" height="100" rx="24" fill={lit ? "#ECEFF1" : "#565064"} stroke="#3B2E5A" strokeWidth="4" />
      {/* eyes (lit = happy) */}
      {lit ? (
        <g stroke="#3B2E5A" strokeWidth="4.4" fill="none" strokeLinecap="round">
          <path d="M58 88 q9 -11 18 0" />
          <path d="M124 88 q9 -11 18 0" />
        </g>
      ) : (
        <g fill="#FFFDF5">
          <circle cx="67" cy="88" r="8" />
          <circle cx="133" cy="88" r="8" />
        </g>
      )}
      {/* mouth */}
      {lit ? (
        <path d="M80 112 q20 14 40 0" stroke="#3B2E5A" strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M84 114 q16 -8 32 0" stroke="#3B2E5A" strokeWidth="4" fill="none" strokeLinecap="round" />
      )}
      {/* body */}
      <rect x="56" y="140" width="88" height="58" rx="20" fill={lit ? "#CFD8DC" : "#4A4458"} stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="100" cy="169" r="13" fill={lit ? "#FFD154" : "#3A3547"} stroke="#3B2E5A" strokeWidth="3" />
      {/* arms (raised when lit) */}
      {lit ? (
        <>
          <path d="M52 150 q-18 -16 -14 -34" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M148 150 q18 -16 14 -34" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M52 152 q-16 8 -14 24" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M148 152 q16 8 14 24" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* feet */}
      <rect x="62" y="198" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="108" y="198" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

export default function Level217({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [lit, setLit] = useState(false);
  const [done, setDone] = useState(false);
  const batRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const batDrag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    const ok = overElement(batRef, socketRef, 20);
    api.reset();
    if (!ok) {
      sfx.pop();
      return;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    setLit(true);
    sfx.unlock();
    sfx.click();
    onProgress(0.9);
    timers.current.push(setTimeout(() => sfx.sparkle(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(setTimeout(() => sfx.cheer(), 1800));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2200)
    );
  });

  return (
    <Scene bg="#241F2B">
      {/* room layer (dims while dark) */}
      <div className="absolute inset-0" style={{ filter: lit ? undefined : "brightness(0.42) opacity(0.85)", transition: "filter 1.2s ease, opacity 1.2s ease" }}>
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#FFF3E0 0%,#FFE0C2 100%)" }} />
        {/* window */}
        <div className="absolute" style={{ left: "6%", top: "10%", width: "20%" }} aria-hidden>
          <svg viewBox="0 0 100 110" className="block w-full">
            <rect x="4" y="4" width="92" height="102" rx="12" fill="#B3E5FC" stroke="#3B2E5A" strokeWidth="3.4" />
            <line x1="50" y1="4" x2="50" y2="106" stroke="#3B2E5A" strokeWidth="3" />
            <line x1="4" y1="55" x2="96" y2="55" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="26" cy="30" r="10" fill="#FFD154" />
          </svg>
        </div>
        {/* lamp above the robot */}
        <div className="absolute" style={{ left: "39%", top: "3%", width: "22%" }} aria-hidden>
          <svg viewBox="0 0 100 120" className="block w-full">
            <line x1="50" y1="0" x2="50" y2="26" stroke="#3B2E5A" strokeWidth="4" />
            <path d="M50 26 L20 64 H80 Z" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
            {/* light cone when lit */}
            {lit && <path d="M20 66 L80 66 L98 118 L2 118 Z" fill="#FFD154" opacity="0.4" style={{ animation: "pop-in .6s ease both" }} />}
            <circle
              cx="50"
              cy="72"
              r="11"
              fill={lit ? "#FFD154" : "#9E94B8"}
              stroke="#3B2E5A"
              strokeWidth="3"
              style={lit ? { filter: "drop-shadow(0 0 12px #FFD154)" } : undefined}
            />
          </svg>
          {/* socket hit zone */}
          <div ref={socketRef} aria-hidden className="absolute" style={{ left: "30%", top: "46%", width: "40%", aspectRatio: "1" }} />
        </div>
        {/* robot */}
        <div className="absolute" style={{ left: "36%", bottom: "10%", width: "28%" }}>
          <RobotSVG lit={lit} />
        </div>
        {/* floor */}
        <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "8%" }} aria-hidden>
          <rect width="400" height="30" fill="#E4D6C8" />
          <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
        </svg>
        {/* plant for coziness */}
        <div className="absolute" style={{ right: "6%", bottom: "8%", width: "16%" }} aria-hidden>
          <svg viewBox="0 0 100 110" className="block w-full">
            <path d="M50 62 q-26 -8 -22 -34 q22 6 22 34 Z" fill="#66BB6A" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M50 62 q26 -8 22 -34 q-22 6 -22 34 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M50 64 v-40" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M32 64 h36 l-6 40 h-24 Z" fill="#EF8A62" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* glowing eyes above the dim layer (dark only) */}
      {!lit && (
        <div className="pointer-events-none absolute" style={{ left: "36%", bottom: "10%", width: "28%", opacity: 0.95 }} aria-hidden>
          <svg viewBox="0 0 200 220" className="block w-full">
            <circle cx="67" cy="88" r="8" fill="#FFFDF5" style={{ filter: "drop-shadow(0 0 7px #FFFDF5)" }} />
            <circle cx="133" cy="88" r="8" fill="#FFFDF5" style={{ filter: "drop-shadow(0 0 7px #FFFDF5)" }} />
          </svg>
        </div>
      )}

      {/* speech bubble */}
      <div
        className="pointer-events-none absolute z-30 w-fit px-3 py-1"
        style={{ left: "63%", bottom: "52%", background: "#FFF8F0", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
        role="status"
      >
        <span className="text-xs font-black text-[#3B2E5A]">
          {lit ? (fa ? "مرسی! دیگر نمی‌ترسم!" : "Thanks! Not scared anymore!") : fa ? "می‌ترسم!" : "I'm scared!"}
        </span>
      </div>

      {/* draggable battery */}
      <div
        {...batDrag.bind}
        ref={batRef}
        role="button"
        aria-label={fa ? "باتری" : "battery"}
        className="absolute z-30 cursor-grab active:cursor-grabbing"
        style={{
          left: "7%",
          bottom: "9%",
          width: "16%",
          touchAction: "none",
          transform: `translate(${batDrag.x}px, ${batDrag.y}px)`,
          filter: lit ? undefined : "brightness(0.75)",
          ...(hintPulse > 0 && !solved ? { filter: "drop-shadow(0 0 12px #FFD154)" } : {}),
        }}
      >
        <svg viewBox="0 0 110 70" className="block w-full">
          <rect x="14" y="10" width="78" height="46" rx="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="92" y="22" width="10" height="20" rx="4" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <text x="34" y="42" fontSize="20" fontWeight="900" fill="#3B2E5A">+</text>
          <text x="66" y="42" fontSize="20" fontWeight="900" fill="#3B2E5A">−</text>
        </svg>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "اتاق روشن شد؛ ربات خوشحال است!" : "The room is lit — the robot is happy!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#4DD0E1", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
