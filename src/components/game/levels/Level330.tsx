"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 330 — Escape the Gravity. DOCX: ربات باید از جاذبه سیاره فرار */
/* کند. / سوخت موشک را افزایش بده و موتور را روشن کن. (چندمرحله‌ای)    */
/* Step 1: drag the fuel handle UP the gauge — fuel fills in real      */
/* time; the green zone starts at 80%. Step 2: the ignition switch     */
/* only arms at ≥80%; tapping it early = mistake + shake. Armed tap →  */
/* countdown 3·2·1 (tick each), flames roar, gravity arrow vanishes,   */
/* the rocket lifts off and escapes → win.                             */
/* Differs from L301 (fuel line connect + launch) and L320 (cool-down  */
/* machine): a continuous slider-drag fuel meter feeding a switch      */
/* unlock, with an animated countdown sequence.                        */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const TRACK = { x: 640, top: 150, bottom: 470 };
const GREEN_FROM = 0.8;
const SWITCH = { x: 762, y: 330 };
const ROCKET = { x: 300, y: 396 };

export default function Level330({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [fuel, setFuel] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fuelRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const armed = fuel >= GREEN_FROM * 100;

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    // ignition switch zone
    if (Math.abs(p.x - SWITCH.x) < 46 && Math.abs(p.y - SWITCH.y) < 50) {
      ignite();
      return;
    }
    const hy = TRACK.bottom - (fuelRef.current / 100) * (TRACK.bottom - TRACK.top);
    if (Math.abs(p.x - TRACK.x) > 60 || Math.abs(p.y - hy) > 44) return;
    setDragging(true);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const f = Math.max(0, Math.min(100, ((TRACK.bottom - p.y) / (TRACK.bottom - TRACK.top)) * 100));
    fuelRef.current = f;
    setFuel(f);
    onProgress(0.15 + (f / 100) * 0.7);
  };

  const onUp = () => setDragging(false);

  const ignite = () => {
    if (solved || doneRef.current || count !== null) return;
    if (!armed) {
      sfx.fail();
      onMistake({
        fa: "سوخت کافی نیست؛ دستگیره را تا ناحیهٔ سبز بالا بکش!",
        en: "Not enough fuel; drag the handle into the green zone!",
      });
      setShake(true);
      timers.current.push(setTimeout(() => setShake(false), 500));
      return;
    }
    sfx.pop();
    setCount(3);
    timers.current.push(setTimeout(() => { setCount(2); sfx.tick(); }, 700));
    timers.current.push(setTimeout(() => { setCount(1); sfx.tick(); }, 1400));
    timers.current.push(setTimeout(() => {
      setCount(null);
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2400)
      );
    }, 2100));
  };

  const hl = hintPulse > 0 && !solved && !done;
  const hy = TRACK.bottom - (fuel / 100) * (TRACK.bottom - TRACK.top);

  return (
    <Scene bg="linear-gradient(180deg,#171026 0%,#2A2140 50%,#3A2A2E 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "8%" }, { l: "24%", t: "5%" }, { l: "46%", t: "9%" }, { l: "70%", t: "6%" },
        { l: "88%", t: "10%" }, { l: "14%", t: "58%" }, { l: "92%", t: "52%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "12%", touchAction: "none", cursor: dragging ? "grabbing" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* ground */}
          <path d="M0 500 Q 200 480 450 496 T 900 492 L 900 560 L 0 560 Z" fill="#5D4A57" stroke="#443440" strokeWidth="6" />

          {/* rocket group (lifts off) */}
          <g
            style={{
              transform: done ? "translateY(-620px)" : "translateY(0)",
              transition: "transform 2s cubic-bezier(.5,0,.9,1)",
              filter: hl && !armed ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            <g transform={`translate(${ROCKET.x} ${ROCKET.y})`}>
              {/* flames while lifting */}
              {done && (
                <>
                  <path d="M -16 66 Q 0 130 16 66 Z" fill="#FFB74D" style={{ animation: "breathe .35s ease-in-out infinite" }} />
                  <path d="M -8 66 Q 0 108 8 66 Z" fill="#FFD154" />
                </>
              )}
              {/* body */}
              <path d="M -34 60 Q -34 -20 0 -78 Q 34 -20 34 60 Z" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="5" />
              <circle cx="0" cy="-14" r="20" fill="#B3E5FC" stroke="#90A4AE" strokeWidth="5" />
              {/* cute robot pilot */}
              <rect x="-10" y="-20" width="20" height="14" rx="6" fill="#4A5A6A" />
              <circle cx="-4" cy="-13" r="2.6" fill="#7FCB8F" />
              <circle cx="4" cy="-13" r="2.6" fill="#7FCB8F" />
              {/* fins */}
              <path d="M -34 34 L -58 66 L -34 66 Z" fill="#EF5350" stroke="#B23B39" strokeWidth="4" />
              <path d="M 34 34 L 58 66 L 34 66 Z" fill="#EF5350" stroke="#B23B39" strokeWidth="4" />
              <rect x="-34" y="60" width="68" height="10" rx="5" fill="#78909C" />
            </g>
          </g>

          {/* gravity arrow (vanishes at liftoff) */}
          {!done && (
            <g opacity="0.85">
              <line x1={ROCKET.x - 78} y1="300" x2={ROCKET.x - 78} y2="420" stroke="#EF5350" strokeWidth="8" strokeLinecap="round" />
              <path d={`M ${ROCKET.x - 78} 440 L ${ROCKET.x - 94} 410 L ${ROCKET.x - 62} 410 Z`} fill="#EF5350" />
              <text x={ROCKET.x - 78} y="285" textAnchor="middle" fontSize="17" fontWeight="900" fill="#FFCDD2" style={{ direction: fa ? "rtl" : "ltr" }}>
                {fa ? "جاذبه" : "gravity"}
              </text>
            </g>
          )}

          {/* fuel gauge */}
          <g style={{ filter: hl && !armed ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <rect x={TRACK.x - 34} y={TRACK.top - 26} width="68" height={TRACK.bottom - TRACK.top + 52} rx="18" fill="#182228" stroke="#37474F" strokeWidth="5" />
            {/* green zone */}
            <rect x={TRACK.x - 22} y={TRACK.top} width="44" height={(TRACK.bottom - TRACK.top) * (1 - GREEN_FROM)} rx="8" fill="#7FCB8F" opacity="0.35" />
            <line x1={TRACK.x - 22} y1={TRACK.top + (TRACK.bottom - TRACK.top) * (1 - GREEN_FROM)} x2={TRACK.x + 22} y2={TRACK.top + (TRACK.bottom - TRACK.top) * (1 - GREEN_FROM)} stroke="#7FCB8F" strokeWidth="4" strokeDasharray="6 5" />
            {/* fuel column */}
            <rect x={TRACK.x - 22} y={TRACK.bottom - (fuel / 100) * (TRACK.bottom - TRACK.top)} width="44" height={(fuel / 100) * (TRACK.bottom - TRACK.top)} rx="8" fill={armed ? "#7FCB8F" : "#FFD154"} opacity="0.9" />
            {/* handle */}
            <g style={{ cursor: dragging ? "grabbing" : "grab" }}>
              <rect x={TRACK.x - 30} y={hy - 16} width="60" height="32" rx="10" fill="#FFB74D" stroke="#C9A227" strokeWidth="4" />
              <line x1={TRACK.x - 14} y1={hy} x2={TRACK.x + 14} y2={hy} stroke="#4A3660" strokeWidth="5" strokeLinecap="round" />
            </g>
            <text x={TRACK.x} y={TRACK.top - 38} textAnchor="middle" fontSize="17" fontWeight="900" fill="#E8DCCE">
              {fa ? "سوخت" : "FUEL"} {Math.round(fuel)}%
            </text>
          </g>

          {/* ignition switch */}
          <g
            style={{ cursor: "pointer", filter: hl && armed ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <rect x={SWITCH.x - 40} y={SWITCH.y - 44} width="80" height="88" rx="14" fill={armed ? "#3E4A2E" : "#37474F"} stroke={armed ? "#7FCB8F" : "#546E7A"} strokeWidth="5" />
            <rect x={SWITCH.x - 14} y={armed ? SWITCH.y - 26 : SWITCH.y + 2} width="28" height="24" rx="6" fill={armed ? "#7FCB8F" : "#78909C"} style={{ transition: "y .2s" }} />
            <text x={SWITCH.x} y={SWITCH.y + 66} textAnchor="middle" fontSize="17" fontWeight="900" fill={armed ? "#A5D6A7" : "#B0BEC5"}>
              {fa ? "موتور" : "IGNITE"}
            </text>
          </g>

          {/* countdown */}
          {count !== null && (
            <text x={ROCKET.x} y="150" textAnchor="middle" fontSize="64" fontWeight="900" fill="#FFD154" style={{ animation: "star-pop .3s ease both" }}>
              {count}
            </text>
          )}

          {/* lift-off stars streak */}
          {done && (
            <g opacity="0.8">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1={ROCKET.x - 90 + i * 55} y1={420 - i * 30} x2={ROCKET.x - 90 + i * 55} y2={480 - i * 30} stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" style={{ animation: `float-up .8s ${i * 0.1}s ease-out infinite` }} />
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "ربات از جاذبه فرار کرد!" : "The robot escaped gravity!"
            : armed
              ? fa ? "سوخت کامل است؛ موتور را روشن کن!" : "Fuel ready; hit the ignition!"
              : fa ? "دستگیرهٔ سوخت را تا ناحیهٔ سبز بالا بکش." : "Drag the fuel handle into the green zone."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پرواز موفق!" : "Liftoff!"}</span>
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
