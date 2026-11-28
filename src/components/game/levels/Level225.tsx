"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";

/* ------------------------------------------------------------------ */
/* Level 225 — Long Legs. DOCX: ربات نمی‌تواند از مانع عبور کند /        */
/* پاهای ربات را بلندتر کن تا از مانع عبور کند. (تغییر شکل)              */
/* A robot stands before a tall ledge. Tap each foot to add a segment;  */
/* pressing GO! with short legs = a bump + mistake. With both legs      */
/* two segments tall, GO! sends the robot climbing over and beyond.     */
/* ------------------------------------------------------------------ */

import { Scene, sfx } from "./shared";

function RobotFigure({ tall }: { tall: 0 | 1 | 2 }) {
  const feet = 280;
  const legH = tall === 2 ? 110 : tall === 1 ? 80 : 50;
  const bodyH = 74;
  const bodyY = feet - 16 - legH - bodyH;
  return (
    <svg viewBox="0 0 200 290" className="block w-full">
      {/* antenna */}
      <line x1="100" y1={bodyY - 22} x2="100" y2={bodyY} stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy={bodyY - 26} r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <rect x="42" y={bodyY - 48} width="116" height="52" rx="16" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="74" cy={bodyY - 26} r="6" fill="#3B2E5A" />
      <circle cx="126" cy={bodyY - 26} r="6" fill="#3B2E5A" />
      <rect x="88" y={bodyY - 8} width="24" height="5" rx="2.5" fill="#3B2E5A" />
      {/* body */}
      <rect x="56" y={bodyY} width="88" height={bodyH} rx="18" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="100" cy={bodyY + 37} r="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* arms */}
      <path d={`M52 ${bodyY + 14} q-14 8 -14 22`} stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={`M148 ${bodyY + 14} q14 8 14 22`} stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
      {/* telescoping legs */}
      <rect x="74" y={feet - 16 - legH} width="22" height={legH} rx="10" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="104" y={feet - 16 - legH} width="22" height={legH} rx="10" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.4" />
      {tall >= 1 && (
        <g>
          <ellipse cx="85" cy={feet - 16 - legH + 26} rx="16" ry="7" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.8" />
          <ellipse cx="115" cy={feet - 16 - legH + 26} rx="16" ry="7" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.8" />
        </g>
      )}
      {tall === 2 && (
        <g>
          <ellipse cx="85" cy={feet - 16 - legH + 56} rx="16" ry="7" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.8" />
          <ellipse cx="115" cy={feet - 16 - legH + 56} rx="16" ry="7" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.8" />
        </g>
      )}
      {/* feet */}
      <rect x="62" y={feet - 16} width="42" height="16" rx="8" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="96" y={feet - 16} width="42" height="16" rx="8" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.4" />
    </svg>
  );
}

export default function Level225({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [taps, setTaps] = useState<0 | 1 | 2>(0);
  const [stage, setStage] = useState(0); // 0 stand, 1 at wall, 2 on ledge, 3 across, 4 landed
  const [done, setDone] = useState(false);
  const [bump, setBump] = useState(false);
  const doneRef = useRef(false);
  const tapsRef = useRef<0 | 1 | 2>(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const growLeg = () => {
    if (solved || doneRef.current || tapsRef.current === 2) return;
    const next = (tapsRef.current + 1) as 1 | 2;
    tapsRef.current = next;
    setTaps(next);
    sfx.click();
    sfx.boing();
    onProgress(next === 2 ? 0.7 : 0.4);
  };

  const go = () => {
    if (solved || doneRef.current || stage > 0) return;
    if (tapsRef.current === 2) {
      doneRef.current = true;
      sfx.whoosh();
      setStage(1);
      onProgress(0.8);
      timers.current.push(setTimeout(() => setStage(2), 800));
      timers.current.push(setTimeout(() => setStage(3), 1700));
      timers.current.push(setTimeout(() => setStage(4), 2600));
      timers.current.push(setTimeout(() => sfx.sparkle(), 2800));
      timers.current.push(setTimeout(() => sfx.fanfare(), 3200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 3600)
      );
    } else {
      sfx.fail();
      sfx.boing();
      setBump(true);
      timers.current.push(setTimeout(() => setBump(false), 700));
      onMistake({
        fa: "پاها هنوز کوتاه‌اند! هر دو پا را بلند کن.",
        en: "The legs are still short! Grow both of them first.",
      });
    }
  };

  const pos = (() => {
    switch (stage) {
      case 1: return { left: "30%", bottom: "8%" };
      case 2: return { left: "34%", bottom: "50%" };
      case 3: return { left: "72%", bottom: "50%" };
      case 4: return { left: "78%", bottom: "8%" };
      default: return { left: "6%", bottom: "8%" };
    }
  })();

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E7DDD6 100%)">
      {/* sky décor */}
      <div className="absolute" style={{ right: "8%", top: "8%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full">
          <circle cx="50" cy="50" r="22" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="50" y1="18" x2="50" y2="8" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
          ))}
        </svg>
      </div>

      {/* the ledge obstacle */}
      <div className="absolute" style={{ left: "44%", bottom: "8%", width: "16%", height: "42%" }} aria-hidden>
        <svg viewBox="0 0 100 260" preserveAspectRatio="none" className="block h-full w-full">
          <rect x="6" y="0" width="88" height="256" rx="12" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M6 90 h88 M6 170 h88" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
          <rect x="6" y="240" width="88" height="16" rx="6" fill="#A9825F" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "8%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* robot */}
      <div
        className="absolute z-10"
        style={{
          ...pos,
          width: "26%",
          transition: "left .8s ease, bottom .8s ease",
          animation: bump ? "shake-hard .55s ease both" : undefined,
        }}
        aria-hidden
      >
        <RobotFigure tall={taps} />
      </div>

      {/* leg tap zones (visible while standing) */}
      {stage === 0 && (
        <>
          <button
            onClick={growLeg}
            disabled={solved || taps === 2}
            aria-label={fa ? "پای چپ ربات" : "robot left leg"}
            className="absolute z-20"
            style={{ left: "8%", bottom: "8%", width: "12%", height: "14%", filter: hintPulse > 0 && !solved && taps < 2 ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
          <button
            onClick={growLeg}
            disabled={solved || taps === 2}
            aria-label={fa ? "پای راست ربات" : "robot right leg"}
            className="absolute z-20"
            style={{ left: "20%", bottom: "8%", width: "12%", height: "14%", filter: hintPulse > 0 && !solved && taps < 2 ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
        </>
      )}

      {/* GO button */}
      {stage < 3 && (
        <button
          onClick={go}
          disabled={solved || done}
          aria-label={fa ? "بریم" : "go"}
          className="absolute"
          style={{
            right: "6%",
            bottom: "12%",
            width: "22%",
            padding: "10px 6px",
            background: taps === 2 ? "#66BB6A" : "#B0BEC5",
            color: "#fff",
            border: "3.5px solid #3B2E5A",
            borderRadius: 999,
            boxShadow: "0 4px 0 #3B2E5A",
            cursor: "pointer",
            filter: hintPulse > 0 && !solved && taps === 2 ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <span className="text-sm font-black">{fa ? "بریم!" : "GO!"}</span>
        </button>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات از مانع رد شد!" : "The robot made it over!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#66BB6A", "#4DD0E1", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
