"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 322 — The Base Path. DOCX: کدام مسیر به پایگاه فضایی می‌رسد؟ /   */
/* مسیر نورانی را از نقطه شروع تا علامت پایگاه دنبال کن. (ماز) Three    */
/* tubes leave the start pad; only lane A carries faint glowing dots    */
/* and ends at the base flag. B dead-ends at a closed hatch, C at an    */
/* asteroid. Press the pad and trace with one finger: points inside     */
/* lane A's corridor advance the stroke; sliding into B or C triggers   */
/* a mistake flash and resets; leaving all corridors just pauses.       */
/* Reaching lane A's end lights the base → win.                         */
/* Differs from L243 (freehand maze with wall collision + robot walk)   */
/* and L317 (freehand constellation linking): fixed-fork lane tracing   */
/* with corridor membership checks.                                     */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const START = { x: 70, y: 300 };
const FREE_ZONE = 66;
const LANE_HALF = 27;

const LANE_A: Pt[] = [
  { x: 70, y: 300 },
  { x: 250, y: 180 },
  { x: 450, y: 240 },
  { x: 650, y: 120 },
  { x: 860, y: 130 },
];
const LANE_B: Pt[] = [
  { x: 70, y: 300 },
  { x: 300, y: 360 },
  { x: 520, y: 420 },
  { x: 700, y: 430 },
];
const LANE_C: Pt[] = [
  { x: 70, y: 300 },
  { x: 220, y: 440 },
  { x: 430, y: 490 },
  { x: 640, y: 500 },
  { x: 840, y: 480 },
];

interface Pt {
  x: number;
  y: number;
}

const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

const distToLane = (p: Pt, lane: Pt[]) => {
  let best = Infinity;
  for (let i = 0; i < lane.length - 1; i++) {
    best = Math.min(best, segDist(p, lane[i], lane[i + 1]));
  }
  return best;
};

const pathOf = (lane: Pt[]) => lane.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

export default function Level322({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [trace, setTrace] = useState<Pt[]>([]);
  const [tracing, setTracing] = useState(false);
  const [badFlash, setBadFlash] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const traceRef = useRef<Pt[]>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const resetTrace = (msg?: { fa: string; en: string }) => {
    if (msg) {
      sfx.fail();
      onMistake(msg);
      setBadFlash(true);
      timers.current.push(
        setTimeout(() => {
          setBadFlash(false);
          setTrace([]);
          setTracing(false);
          traceRef.current = [];
        }, 480)
      );
    } else {
      setTrace([]);
      setTracing(false);
      traceRef.current = [];
    }
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || badFlash) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - START.x, p.y - START.y) > 52) return;
    traceRef.current = [START];
    setTrace([START]);
    setTracing(true);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!tracing || badFlash || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const last = traceRef.current[traceRef.current.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 8) return;
    const free = Math.hypot(p.x - START.x, p.y - START.y) < FREE_ZONE;
    const inA = distToLane(p, LANE_A) < LANE_HALF;
    const inB = !free && distToLane(p, LANE_B) < LANE_HALF;
    const inC = !free && distToLane(p, LANE_C) < LANE_HALF;
    if (inB || inC) {
      resetTrace({
        fa: "این تونل به بن‌بست می‌رسد؛ مسیر نورانی را ادامه بده!",
        en: "That tunnel dead-ends; follow the glowing path!",
      });
      return;
    }
    if (inA) {
      traceRef.current = [...traceRef.current, p];
      setTrace(traceRef.current);
      const prog = Math.min(0.95, traceRef.current.length / 140);
      onProgress(prog);
      const endPt = LANE_A[LANE_A.length - 1];
      if (Math.hypot(p.x - endPt.x, p.y - endPt.y) < 44) {
        doneRef.current = true;
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.sparkle(), 400));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 1700)
        );
      }
    }
  };

  const onUp = () => {
    if (!tracing || badFlash || solved || doneRef.current) return;
    const last = traceRef.current[traceRef.current.length - 1];
    const endPt = LANE_A[LANE_A.length - 1];
    if (last && Math.hypot(last.x - endPt.x, last.y - endPt.y) < 44) return;
    sfx.whoosh();
    resetTrace();
  };

  const hlPad = hintPulse > 0 && !solved && !done && trace.length === 0;

  return (
    <Scene bg="linear-gradient(180deg,#0E1226 0%,#1B2440 55%,#131A30 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "8%" }, { l: "20%", t: "6%" }, { l: "36%", t: "10%" }, { l: "54%", t: "7%" },
        { l: "72%", t: "6%" }, { l: "88%", t: "9%" }, { l: "30%", t: "84%" }, { l: "62%", t: "86%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* trace field */}
      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "3%", right: "3%", top: "5%", bottom: "11%", touchAction: "none", cursor: tracing ? "crosshair" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* tunnels */}
          <path d={pathOf(LANE_B)} fill="none" stroke="#5B3A66" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
          <path d={pathOf(LANE_B)} fill="none" stroke="#7E57C2" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
          <path d={pathOf(LANE_C)} fill="none" stroke="#4A3630" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
          <path d={pathOf(LANE_C)} fill="none" stroke="#8D6E63" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
          <path d={pathOf(LANE_A)} fill="none" stroke="#1E4058" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathOf(LANE_A)} fill="none" stroke="#2E6E8E" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
          {/* glowing dots along the correct lane */}
          <path
            d={pathOf(LANE_A)}
            fill="none"
            stroke="#FFD154"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="1 26"
            opacity="0.85"
            style={{ animation: "breathe 1.4s ease-in-out infinite" }}
          />
          {/* live trace */}
          {trace.length > 1 && (
            <polyline
              points={trace.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={badFlash ? "#EF5350" : "#FFF3D6"}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.95"
            />
          )}
          {/* dead-end hatch (B) */}
          <g transform="translate(700 430)">
            <rect x="-26" y="-22" width="52" height="44" rx="8" fill="#37474F" stroke="#78909C" strokeWidth="5" />
            <circle cx="0" cy="0" r="9" fill="#78909C" />
            <line x1="-9" y1="-9" x2="9" y2="9" stroke="#26343B" strokeWidth="4" />
            <line x1="9" y1="-9" x2="-9" y2="9" stroke="#26343B" strokeWidth="4" />
          </g>
          {/* dead-end asteroid (C) */}
          <g transform="translate(840 480)">
            <path d="M-30 -6 Q-34 -24 -12 -28 Q16 -34 30 -14 Q42 4 26 20 Q4 34 -18 24 Q-38 12 -30 -6 Z" fill="#9E9E9E" stroke="#6E6E6E" strokeWidth="5" />
            <circle cx="-8" cy="-8" r="6" fill="#7A7A7A" />
            <circle cx="10" cy="8" r="5" fill="#7A7A7A" />
          </g>
          {/* base at end of A */}
          <g transform="translate(860 130)" style={{ filter: done ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <rect x="-34" y="-4" width="68" height="34" rx="10" fill="#E8EAF0" stroke="#78909C" strokeWidth="4" />
            <path d="M-34 -4 L0 -26 L34 -4 Z" fill="#EF5350" stroke="#B23B39" strokeWidth="4" />
            <rect x="-6" y="8" width="12" height="22" rx="3" fill="#4A3660" />
            {done && <path d="M-16 -30 L-16 -46 L-4 -38 L-16 -30" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />}
          </g>
          {/* start pad */}
          <g style={{ filter: hlPad ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
            <circle cx={START.x} cy={START.y} r="30" fill="#22303A" stroke={tracing ? "#FFF3D6" : "#78909C"} strokeWidth="6" />
            <circle cx={START.x} cy={START.y} r="14" fill="#FFD154" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
          </g>
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "به پایگاه رسیدی!" : "Reached the base!"
            : tracing
              ? fa ? "ادامه بده؛ روی مسیر نورانی بمان." : "Keep going; stay on the glowing path."
              : fa ? "از سکوی شروع، مسیر نورانی را با انگشت دنبال کن." : "Trace the glowing path from the start pad."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پایگاه پیدا شد!" : "Base found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
