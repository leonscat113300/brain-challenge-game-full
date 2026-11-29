"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 221 — The Robot's New Hand. DOCX: ربات به یک دست جدید نیاز     */
/* دارد / دست مکانیکی را از روی میز بردار و به بازوی ربات وصل کن.       */
/* (Drag)                                                              */
/* A one-armed robot stands with an empty dashed shoulder socket; the   */
/* mechanical claw hand lies on the bench. Drag the claw into the       */
/* socket: it clicks on, the robot waves its new hand happily.          */
/* ------------------------------------------------------------------ */

function ClawSVG() {
  return (
    <svg viewBox="0 0 100 100" className="block w-full">
      {/* wrist ring */}
      <circle cx="50" cy="82" r="14" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="50" cy="82" r="6" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="2.6" />
      {/* palm */}
      <rect x="34" y="46" width="32" height="26" rx="9" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* two pincers */}
      <path d="M36 46 q-6 -20 6 -30 q10 -4 12 8 q-8 8 -8 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M64 46 q6 -20 -6 -30 q-10 -4 -12 8 q8 8 8 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
    </svg>
  );
}

function RobotSVG({ attached, wave }: { attached: boolean; wave: boolean }) {
  return (
    <svg viewBox="0 0 200 230" className="block w-full">
      {/* antenna */}
      <line x1="100" y1="14" x2="100" y2="34" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="10" r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <rect x="34" y="34" width="132" height="94" rx="24" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
      {/* eyes + smile */}
      {attached ? (
        <g stroke="#3B2E5A" strokeWidth="4.4" fill="none" strokeLinecap="round">
          <path d="M60 76 q8 -10 16 0" />
          <path d="M124 76 q8 -10 16 0" />
          <path d="M82 104 q18 12 36 0" />
        </g>
      ) : (
        <g>
          <circle cx="68" cy="78" r="7" fill="#3B2E5A" />
          <circle cx="132" cy="78" r="7" fill="#3B2E5A" />
          <rect x="90" y="102" width="20" height="5" rx="2.5" fill="#3B2E5A" />
        </g>
      )}
      {/* body */}
      <rect x="58" y="132" width="84" height="62" rx="20" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="100" cy="163" r="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* right arm (intact, waves when attached) */}
      <g style={wave ? { animation: "wobble .7s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "top center" } : undefined}>
        <path d="M144 144 q22 4 26 24" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="170" cy="170" r="9" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
      </g>
      {/* missing arm side: empty socket or the attached claw */}
      {!attached ? (
        <>
          <path d="M56 144 q-14 6 -16 18" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="42" cy="166" r="13" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" strokeDasharray="6 5" />
          <text x="42" y="171" textAnchor="middle" fontSize="13" fontWeight="900" fill="#B0A6B5">?</text>
        </>
      ) : (
        <>
          <path d="M56 144 q-16 4 -20 20" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "center" }}>
            <path d="M30 176 q-4 -12 6 -16" stroke="#3B2E5A" strokeWidth="5" fill="none" strokeLinecap="round" />
            <g transform="translate(14 182) scale(0.42) rotate(-14 50 50)">
              <ClawInner />
            </g>
          </g>
        </>
      )}
      {/* feet */}
      <rect x="62" y="194" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="108" y="194" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

/** inner claw pieces reused inside the robot svg (no outer wrapper) */
function ClawInner() {
  return (
    <g>
      <circle cx="50" cy="82" r="14" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="5" />
      <rect x="34" y="46" width="32" height="26" rx="9" fill="#EF5350" stroke="#3B2E5A" strokeWidth="5" />
      <path d="M36 46 q-6 -20 6 -30 q10 -4 12 8 q-8 8 -8 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M64 46 q6 -20 -6 -30 q-10 -4 -12 8 q8 8 8 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
    </g>
  );
}

export default function Level221({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [attached, setAttached] = useState(false);
  const [done, setDone] = useState(false);
  const clawRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const clawDrag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    const ok = overElement(clawRef, socketRef, 20);
    api.reset();
    if (!ok) {
      sfx.pop();
      return;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    setAttached(true);
    sfx.click();
    sfx.unlock();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.sparkle(), 600));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(setTimeout(() => sfx.cheer(), 1700));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  });

  return (
    <Scene bg="linear-gradient(180deg,#FCE4EC 0%,#F7D9E6 100%)">
      {/* robot */}
      <div className="absolute" style={{ left: "30%", top: "7%", width: "40%" }} aria-hidden>
        <RobotSVG attached={attached} wave={attached && !done} />
        {/* socket hit zone (over the dashed circle at 42,166 of 200x230) */}
        <div
          ref={socketRef}
          aria-hidden
          className="absolute"
          style={{ left: "11%", top: "62%", width: "22%", aspectRatio: "1" }}
        />
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* toolbox for flavor */}
      <div className="absolute" style={{ right: "5%", bottom: "7%", width: "17%" }} aria-hidden>
        <svg viewBox="0 0 100 80" className="block w-full">
          <rect x="8" y="30" width="84" height="42" rx="10" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M34 30 q0 -14 16 -14 q16 0 16 14" fill="none" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="42" y="24" width="16" height="12" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* draggable claw */}
      {!attached && (
        <div
          {...clawDrag.bind}
          ref={clawRef}
          role="button"
          aria-label={fa ? "دست مکانیکی" : "mechanical hand"}
          className="absolute z-20 cursor-grab active:cursor-grabbing"
          style={{
            left: "7%",
            bottom: "8%",
            width: "19%",
            touchAction: "none",
            transform: `translate(${clawDrag.x}px, ${clawDrag.y}px)`,
            animation: clawDrag.dragging ? undefined : "bob 2.8s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <ClawSVG />
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#EF5350", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دست جدید نصب شد!" : "The new hand is on!"}</span>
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
