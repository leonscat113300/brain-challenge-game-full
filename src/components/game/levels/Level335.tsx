"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 335 — Out of Reach. DOCX: فضانورد نمی‌تواند به پرچم برسد. /   */
/* جعبه ابزار را زیر پای او قرار بده تا ارتفاعش بیشتر شود. (Drag)      */
/* A cute astronaut stands on the ground; a flag flies on a tall pole  */
/* to the right; a toolbox rests on the ground near him. Drag the      */
/* toolbox and drop it directly under the astronaut's feet → he        */
/* climbs on it (pop animation) and his arm can now reach the flag.    */
/* Tapping the flag before the boost = mistake ("he can't reach!").    */
/* Tapping the flag after the boost → astronaut grabs it → win.        */
/* Differs from L313 (attaching boots onto the body) and L34: placing  */
/* an object UNDER a character changes scene geometry/height.          */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const GROUND_Y = 470;
const ASTRO_X = 300;
const BOX_HOME = { x: 130, y: GROUND_Y - 26 };
const BOX_TARGET = { x: ASTRO_X, y: GROUND_Y - 26 };
const SNAP_R = 90;
const FLAG_X = 760;

export default function Level335({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [box, setBox] = useState(BOX_HOME);
  const [stacked, setStacked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || stacked) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - box.x, p.y - box.y) > 80) return;
    setDragging(true);
    sfx.click();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (p) setBox({ x: Math.max(60, Math.min(860, p.x)), y: Math.max(180, Math.min(GROUND_Y - 26, p.y)) });
  };

  const onUp = () => {
    if (!dragging) return;
    setDragging(false);
    const near = Math.hypot(box.x - BOX_TARGET.x, box.y - BOX_TARGET.y) < SNAP_R;
    if (near) {
      setBox(BOX_TARGET);
      setStacked(true);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.unlock(), 300));
      onProgress(0.5);
    } else {
      setBox(BOX_HOME);
      sfx.tick();
    }
  };

  const grabFlag = () => {
    if (solved || doneRef.current) return;
    if (!stacked) {
      sfx.fail();
      onMistake({
        fa: "دستش نمی‌رسد! اول جعبه ابزار را زیر پایش بگذار.",
        en: "He can't reach! First put the toolbox under his feet.",
      });
      setShake(true);
      timers.current.push(setTimeout(() => setShake(false), 500));
      return;
    }
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const astroLift = stacked ? -52 : 0;
  const hlBox = hintPulse > 0 && !stacked && !solved;
  const hlFlag = hintPulse > 0 && stacked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#2B1E52 0%,#4A3170 45%,#3A2450 100%)">
      {/* stars */}
      {[{ l: "8%", t: "8%" }, { l: "24%", t: "5%" }, { l: "46%", t: "10%" }, { l: "66%", t: "6%" }, { l: "88%", t: "9%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + i * 0.25}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* ground */}
          <rect x="0" y={GROUND_Y} width={VW} height={VH - GROUND_Y} fill="#5C3E7E" />
          <rect x="0" y={GROUND_Y} width={VW} height="12" fill="#6E4C96" />
          {/* crater dots */}
          {[[120, 505], [420, 520], [640, 500], [820, 525]].map(([cx, cy], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx="26" ry="8" fill="#4A2F68" />
          ))}

          {/* flag pole */}
          <g style={{ filter: hlFlag ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
            <rect x={FLAG_X - 7} y={GROUND_Y - 260} width="14" height="260" rx="6" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" />
            <circle cx={FLAG_X} cy={GROUND_Y - 262} r="10" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
            {/* flag cloth */}
            <g style={{ animation: done ? "none" : "breathe 1.6s ease-in-out infinite", transformOrigin: `${FLAG_X}px ${GROUND_Y - 250}px` }}>
              <path d={`M ${FLAG_X + 7} ${GROUND_Y - 250} L ${FLAG_X + 110} ${GROUND_Y - 228} L ${FLAG_X + 7} ${GROUND_Y - 196} Z`} fill={done ? "#7FCB8F" : "#F4511E"} stroke={done ? "#3E8E52" : "#B5380E"} strokeWidth="5" strokeLinejoin="round" />
              <circle cx={FLAG_X + 46} cy={GROUND_Y - 226} r="9" fill="#FFF3D6" />
            </g>
          </g>

          {/* toolbox (draggable) */}
          <g
            transform={`translate(${box.x} ${box.y})`}
            style={{
              cursor: stacked ? "default" : "grab",
              animation: shake ? "shake-hard .45s ease-in-out" : undefined,
              filter: hlBox ? "drop-shadow(0 0 14px #FFD154)" : undefined,
              transition: dragging ? "none" : "left .25s ease, transform .25s ease",
            }}
          >
            <rect x="-46" y="-26" width="92" height="52" rx="10" fill="#EF6C42" stroke="#B5380E" strokeWidth="5" />
            <rect x="-46" y="-4" width="92" height="10" fill="#B5380E" opacity="0.6" />
            <rect x="-12" y="-34" width="24" height="10" rx="5" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
            {/* tool decals */}
            <circle cx="-24" cy="10" r="6" fill="#FFE0B2" />
            <rect x="8" y="4" width="20" height="8" rx="4" fill="#FFE0B2" />
          </g>

          {/* astronaut */}
          <g transform={`translate(${ASTRO_X} ${GROUND_Y + astroLift})`} style={{ transition: "transform .5s ease" }}>
            {/* legs */}
            <rect x="-26" y="-44" width="18" height="46" rx="8" fill="#E8EAF0" stroke="#9AA5B1" strokeWidth="4" />
            <rect x="8" y="-44" width="18" height="46" rx="8" fill="#E8EAF0" stroke="#9AA5B1" strokeWidth="4" />
            {/* body */}
            <rect x="-34" y="-118" width="68" height="82" rx="24" fill="#F4F6FA" stroke="#9AA5B1" strokeWidth="5" />
            <rect x="-20" y="-96" width="40" height="26" rx="8" fill="#FFB74D" stroke="#C98820" strokeWidth="4" />
            {/* helmet */}
            <circle cx="0" cy="-146" r="34" fill="#D7E3F4" stroke="#9AA5B1" strokeWidth="5" />
            <circle cx="0" cy="-146" r="24" fill="#3A4A66" />
            <circle cx="-8" cy="-152" r="5" fill="#fff" />
            <circle cx="8" cy="-152" r="5" fill="#fff" />
            <path d="M -7 -138 q 7 7 14 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            {/* reaching arm */}
            <g style={{ animation: stacked ? "breathe 1s ease-in-out infinite" : undefined, transformOrigin: "34px -100px" }}>
              <line x1="30" y1="-100" x2={stacked ? 420 : 120} y2={stacked ? -160 : -140} stroke="#E8EAF0" strokeWidth="16" strokeLinecap="round" />
              <line x1="30" y1="-100" x2={stacked ? 420 : 120} y2={stacked ? -160 : -140} stroke="#9AA5B1" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 14" />
              <circle cx={stacked ? 420 : 120} cy={stacked ? -160 : -140} r="14" fill="#F4F6FA" stroke="#9AA5B1" strokeWidth="4" />
            </g>
            {/* other arm */}
            <line x1="-30" y1="-96" x2="-58" y2="-60" stroke="#E8EAF0" strokeWidth="16" strokeLinecap="round" />
          </g>

          {/* reach line to flag when stacked */}
          {stacked && !done && (
            <path d={`M ${ASTRO_X + 40} ${GROUND_Y + astroLift - 160} Q ${(ASTRO_X + FLAG_X) / 2} ${GROUND_Y - 260} ${FLAG_X} ${GROUND_Y - 226}`} fill="none" stroke="#FFD154" strokeWidth="5" strokeDasharray="4 12" strokeLinecap="round" opacity="0.8" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          )}
        </svg>
      </div>

      {/* flag grab button */}
      <div className="absolute z-30" style={{ left: "30%", right: 0, bottom: "3.5%", display: "flex", justifyContent: "center" }}>
        <button
          onClick={grabFlag}
          className="btn-chunky"
          style={{ background: stacked && !done ? "#7FCB8F" : "#EF5350", color: "#26343B", border: "3px solid #26343B", borderRadius: 16, padding: "8px 26px", boxShadow: "0 4px 0 #1B2630", cursor: "pointer", opacity: solved ? 0.6 : 1 }}
          aria-label={fa ? "پرچم را بگیر" : "Grab the flag"}
        >
          <span className="text-sm font-black">{fa ? "🚩 پرچم" : "🚩 Flag"}</span>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "پرچم کاشته شد! فضانورد قهرمان است." : "The flag is planted! The astronaut is a hero."
            : stacked
              ? fa ? "او بلندتر شد؛ حالا پرچم را بگیر." : "He's taller now; grab the flag."
              : fa ? "جعبه ابزار را بکش و زیر پای فضانورد بگذار." : "Drag the toolbox under the astronaut's feet."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "به پرچم رسید! 🚩" : "Reached the flag! 🚩"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#F4511E", "#7FCB8F", "#CE93D8"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
