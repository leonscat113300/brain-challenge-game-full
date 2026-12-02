"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 332 — Between Two Planets. DOCX: سفینه در میان دو سیاره گیر   */
/* کرده است. / مسیر حرکت را به سمت سیاره‌ای با جاذبه کمتر تنظیم کن.    */
/* (منطق فضایی) A tug-of-war in zero-G: the heavy red planet (gravity  */
/* 9) drags the ship rightward a little every frame while the small    */
/* green planet (gravity 3) waits on the left. Grab the ship and keep  */
/* pushing it left faster than the drift; reach the green escape zone  */
/* → the ship slingshots away (win). Drifting into the red capture     */
/* zone (or dragging it there) = mistake + snap back to the middle.    */
/* Differs from L314 (knowledge pick) and L326 (flip logic): a         */
/* continuous force tug that fights back against the player's drag.    */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const CENTER_X = 450;
const SHIP_Y = 280;
const LIGHT_ZONE = 235; // x <= this → escaped
const HEAVY_ZONE = 665; // x >= this → captured
const DRIFT = 1.5; // px per tick toward the heavy planet

export default function Level332({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shipX, setShipX] = useState(CENTER_X);
  const [dragging, setDragging] = useState(false);
  const [pullShake, setPullShake] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const shipRef = useRef(CENTER_X);
  const dragRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const iv = window.setInterval(() => {
      if (doneRef.current || dragRef.current) return;
      const nx = shipRef.current + DRIFT;
      if (nx >= HEAVY_ZONE) {
        shipRef.current = CENTER_X;
        setShipX(CENTER_X);
        sfx.fail();
        onMistake({
          fa: "سیارهٔ سنگین سفینه را قفل کرد! به سمت سبز برو.",
          en: "The heavy planet captured the ship! Go for the green one.",
        });
        setPullShake(true);
        timers.current.push(setTimeout(() => setPullShake(false), 500));
        return;
      }
      shipRef.current = nx;
      setShipX(nx);
      onProgress(Math.max(0.05, Math.min(0.9, (CENTER_X - nx) / (CENTER_X - LIGHT_ZONE) + 0.45)));
    }, 40);
    return () => window.clearInterval(iv);
  }, []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - shipRef.current, p.y - SHIP_Y) > 86) return;
    dragRef.current = true;
    setDragging(true);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const nx = Math.max(LIGHT_ZONE - 40, Math.min(HEAVY_ZONE + 20, p.x));
    shipRef.current = nx;
    setShipX(nx);
    onProgress(Math.max(0.05, Math.min(0.9, (CENTER_X - nx) / (CENTER_X - LIGHT_ZONE) + 0.45)));
    if (nx <= LIGHT_ZONE) escape();
    else if (nx >= HEAVY_ZONE) {
      dragRef.current = false;
      setDragging(false);
      shipRef.current = CENTER_X;
      setShipX(CENTER_X);
      sfx.fail();
      onMistake({
        fa: "سیارهٔ سنگین سفینه را قفل کرد! به سمت سبز برو.",
        en: "The heavy planet captured the ship! Go for the green one.",
      });
      setPullShake(true);
      timers.current.push(setTimeout(() => setPullShake(false), 500));
    }
  };

  const onUp = () => {
    dragRef.current = false;
    setDragging(false);
  };

  const escape = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    dragRef.current = false;
    setDragging(false);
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
  };

  const hl = hintPulse > 0 && !solved && !done;

  return (
    <Scene bg="linear-gradient(180deg,#0C0F1F 0%,#1C2340 55%,#12172B 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "7%" }, { l: "22%", t: "5%" }, { l: "38%", t: "9%" }, { l: "56%", t: "5%" },
        { l: "74%", t: "8%" }, { l: "90%", t: "6%" }, { l: "12%", t: "84%" }, { l: "48%", t: "86%" },
        { l: "80%", t: "84%" },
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
          {/* light planet (escape target) */}
          <g style={{ filter: done ? "drop-shadow(0 0 16px #7FCB8F)" : undefined }}>
            <circle cx="110" cy="280" r="78" fill="#7FCB8F" stroke="#4E9E60" strokeWidth="6" />
            <path d="M 70 250 q 26 -14 52 0 q 12 10 -10 16 q -34 8 -42 -6 Z" fill="#A5D6A7" />
            <circle cx="88" cy="286" r="7" fill="#2E5E3A" />
            <circle cx="128" cy="286" r="7" fill="#2E5E3A" />
            <path d="M 96 304 q 14 10 28 0" fill="none" stroke="#2E5E3A" strokeWidth="5" strokeLinecap="round" />
            <text x="110" y="392" textAnchor="middle" fontSize="19" fontWeight="900" fill="#A5D6A7" style={{ direction: fa ? "rtl" : "ltr" }}>
              {fa ? "جاذبه ۳" : "Gravity 3"}
            </text>
          </g>

          {/* heavy planet */}
          <g style={{ filter: pullShake ? "drop-shadow(0 0 14px #EF5350)" : undefined }}>
            <circle cx="795" cy="280" r="100" fill="#E57350" stroke="#B23B39" strokeWidth="6" />
            <path d="M 730 240 q 40 -20 84 0 q 16 12 -14 20 q -52 12 -70 -8 Z" fill="#C05538" />
            <circle cx="770" cy="292" r="9" fill="#7A2E20" />
            <circle cx="816" cy="292" r="9" fill="#7A2E20" />
            <path d="M 780 314 q 16 12 32 0" fill="none" stroke="#7A2E20" strokeWidth="5" strokeLinecap="round" />
            {/* pull streaks */}
            {!done && (
              <g opacity="0.7">
                {[0, 1, 2].map((i) => (
                  <line key={i} x1={700 - i * 4} y1={240 + i * 40} x2={726 - i * 4} y2={240 + i * 40} stroke="#EF5350" strokeWidth="5" strokeLinecap="round" style={{ animation: `breathe 1s ${i * 0.3}s ease-in-out infinite` }} />
                ))}
              </g>
            )}
            <text x="795" y="408" textAnchor="middle" fontSize="19" fontWeight="900" fill="#FFCDD2" style={{ direction: fa ? "rtl" : "ltr" }}>
              {fa ? "جاذبه ۹" : "Gravity 9"}
            </text>
          </g>

          {/* escape / capture zone markers */}
          <line x1={LIGHT_ZONE} y1="120" x2={LIGHT_ZONE} y2="440" stroke="#7FCB8F" strokeWidth="3" strokeDasharray="8 8" opacity="0.6" />
          <line x1={HEAVY_ZONE} y1="120" x2={HEAVY_ZONE} y2="440" stroke="#EF5350" strokeWidth="3" strokeDasharray="8 8" opacity="0.6" />

          {/* trail while pushing left */}
          {!done && shipX < CENTER_X - 12 && (
            <g opacity="0.75">
              {[1, 2, 3].map((i) => (
                <circle key={i} cx={shipX + 34 + i * 22} cy={SHIP_Y + (i % 2 ? 8 : -8)} r={5 - i} fill="#FFF3D6" />
              ))}
            </g>
          )}

          {/* ship */}
          <g
            style={{
              transform: done ? `translate(${shipX - 470}px, ${SHIP_Y - 190}px) scale(.6)` : `translate(${shipX}px, ${SHIP_Y}px)`,
              transition: done ? "transform 1.3s cubic-bezier(.4,0,.8,1), opacity 1.3s" : "none",
              opacity: done ? 0.4 : 1,
              animation: pullShake ? "shake-hard .45s ease-in-out" : undefined,
              filter: hl ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            }}
          >
            <path d="M -50 0 Q -26 -22 24 -18 Q 48 -13 48 0 Q 48 13 24 18 Q -26 22 -50 0 Z" fill="#B0BEC5" stroke="#78909C" strokeWidth="5" />
            <circle cx="-2" cy="0" r="9" fill="#B3E5FC" stroke="#78909C" strokeWidth="3.5" />
            {dragging && <path d="M -50 0 l -20 -8 l 0 16 Z" fill="#FFD154" />}
          </g>
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سفینه فرار کرد!" : "The ship escaped!"
            : fa ? "سفینه را بکش و مدام به سمت سیارهٔ سبز هُل بده!" : "Grab the ship and keep pushing toward the green planet!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "گریز از جاذبه!" : "Escaped the pull!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#A5D6A7", "#F7B2CC", "#FFB74D"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
