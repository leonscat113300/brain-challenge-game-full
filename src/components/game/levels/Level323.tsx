"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 323 — The Silent Satellite. DOCX: ماهواره سیگنال ارسال        */
/* نمی‌کند. / آنتن ماهواره را به سمت زمین بچرخان. (چرخاندن) A cute     */
/* satellite floats top-center with its dish pointing straight up at   */
/* empty space. Press anywhere near the dish and drag around its hub:  */
/* the dish follows the pointer angle continuously. A 5-bar signal     */
/* gauge fills as the dish nears Earth at the bottom (within ±9° is    */
/* perfect lock). Pressing TRANSMIT out of range = mistake + shake;    */
/* in range = signal waves flow to Earth → win.                        */
/* Differs from L247 (discrete clock-arm rotation), L286 (compass      */
/* snap rotation) and L298 (piece rotation into a slot): continuous    */
/* free angle tracking with a live feedback meter and a lock window.   */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const HUB = { x: 450, y: 195 };
const TARGET = 90; // degrees, screen coords (y-down): pointing straight down at Earth
const LOCK_DEG = 9;
const GRAB_R = 185;
const BARS = [0.15, 0.35, 0.55, 0.75, 0.92];

const norm180 = (a: number) => ((a % 360) + 540) % 360 - 180;

export default function Level323({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angle, setAngle] = useState(-90);
  const [dragging, setDragging] = useState(false);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const diff = Math.abs(norm180(angle - TARGET));
  const strength = Math.max(0, Math.min(1, 1 - diff / 140));
  const locked = diff < LOCK_DEG;

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - HUB.x, p.y - HUB.y) > GRAB_R) return;
    setDragging(true);
    applyAngle(p);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const applyAngle = (p: { x: number; y: number }) => {
    const deg = (Math.atan2(p.y - HUB.y, p.x - HUB.x) * 180) / Math.PI;
    setAngle(deg);
    const d = Math.abs(norm180(deg - TARGET));
    onProgress(Math.max(0, Math.min(0.95, 1 - d / 140)));
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (p) applyAngle(p);
  };

  const onUp = () => setDragging(false);

  const transmit = () => {
    if (solved || doneRef.current) return;
    if (locked) {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1600)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: "سیگنال ضعیف است؛ آنتن را رو به زمین بچرخان!",
        en: "Signal too weak; spin the dish toward Earth!",
      });
      setShake(true);
      timers.current.push(setTimeout(() => setShake(false), 500));
    }
  };

  const hlDish = hintPulse > 0 && !solved && !done;

  return (
    <Scene bg="linear-gradient(180deg,#0B1024 0%,#1A2340 55%,#0E1528 100%)">
      {/* stars */}
      {[
        { l: "5%", t: "9%" }, { l: "17%", t: "5%" }, { l: "30%", t: "12%" }, { l: "58%", t: "6%" },
        { l: "76%", t: "10%" }, { l: "90%", t: "7%" }, { l: "8%", t: "62%" }, { l: "94%", t: "46%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "16%", touchAction: "none", cursor: dragging ? "grabbing" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* Earth at the bottom */}
          <g style={{ filter: done ? "drop-shadow(0 0 14px #A5D6A7)" : undefined }}>
            <clipPath id="earth-clip">
              <rect x="250" y="430" width="400" height="200" />
            </clipPath>
            <circle cx="450" cy="560" r="150" fill="#4CAF50" clipPath="url(#earth-clip)" />
            <circle cx="450" cy="560" r="150" fill="none" stroke="#2E7D32" strokeWidth="8" clipPath="url(#earth-clip)" />
            <g clipPath="url(#earth-clip)" opacity="0.9">
              <path d="M330 470 q30 -18 60 0 q20 14 -8 24 q-40 10 -52 -6 Z" fill="#81C784" />
              <path d="M500 500 q34 -14 58 6 q14 16 -14 22 q-36 6 -44 -12 Z" fill="#81C784" />
            </g>
            {/* cute face on Earth */}
            <g clipPath="url(#earth-clip)">
              <circle cx="415" cy="500" r="7" fill="#1B3A1E" />
              <circle cx="485" cy="500" r="7" fill="#1B3A1E" />
              <path d="M428 520 q22 16 44 0" fill="none" stroke="#1B3A1E" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>

          {/* signal waves when locked or done */}
          {(locked || done) && (
            <g opacity="0.85">
              {[0, 1, 2].map((i) => (
                <path
                  key={i}
                  d={`M 450 ${300 + i * 44} q -34 26 0 52 q 34 26 0 52`}
                  fill="none"
                  stroke="#A5D6A7"
                  strokeWidth="7"
                  strokeLinecap="round"
                  style={{ animation: `breathe 1s ${i * 0.25}s ease-in-out infinite` }}
                />
              ))}
            </g>
          )}

          {/* satellite group — dish rotates around hub by angle */}
          <g
            style={{
              animation: shake ? "shake-hard .45s ease-in-out" : undefined,
              filter: hlDish ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            }}
          >
            {/* static body */}
            <g>
              <rect x={HUB.x - 34} y={HUB.y - 26} width="68" height="52" rx="14" fill="#78909C" stroke="#455A64" strokeWidth="5" />
              <rect x={HUB.x - 40} y={HUB.y - 64} width="26" height="38" rx="6" fill="#FFB74D" stroke="#C9A227" strokeWidth="4" />
              <rect x={HUB.x + 14} y={HUB.y - 64} width="26" height="38" rx="6" fill="#FFB74D" stroke="#C9A227" strokeWidth="4" />
              <circle cx={HUB.x - 12} cy={HUB.y} r="6" fill="#26343B" />
              <circle cx={HUB.x + 12} cy={HUB.y} r="6" fill="#26343B" />
              <path d={`M ${HUB.x - 8} ${HUB.y + 12} q 8 8 16 0`} fill="none" stroke="#26343B" strokeWidth="5" strokeLinecap="round" />
            </g>
            {/* rotating dish arm — art points right at angle 0 */}
            <g transform={`rotate(${Math.round(angle)} ${HUB.x} ${HUB.y})`}>
              <g transform={`translate(${HUB.x + 40} ${HUB.y})`}>
                <path d="M0 -44 A44 44 0 0 1 0 44 L16 0 Z" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="5" />
                <circle cx="28" cy="0" r="10" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
                <line x1="10" y1="0" x2="28" y2="0" stroke="#90A4AE" strokeWidth="6" strokeLinecap="round" />
              </g>
            </g>
            <circle cx={HUB.x} cy={HUB.y} r="12" fill="#37474F" stroke="#FFD154" strokeWidth="4" />
          </g>

          {/* signal gauge bars (left side) */}
          <g transform="translate(64 240)">
            <rect x="-26" y="-96" width="52" height="200" rx="14" fill="#182238" stroke="#37474F" strokeWidth="4" />
            {BARS.map((th, i) => {
              const on = strength >= th;
              return (
                <rect key={i} x="-14" y={-78 + i * 36} width="28" height="26" rx="6"
                  fill={on ? (i >= 3 ? "#7FCB8F" : "#FFD154") : "#263248"}
                  stroke={on ? "#C9A227" : "#37474F"} strokeWidth="3"
                  style={on ? { animation: "breathe 1.1s ease-in-out infinite" } : undefined} />
              );
            })}
          </g>

          {/* a decoy moon to the right */}
          <g transform="translate(790 120)">
            <circle cx="0" cy="0" r="34" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
            <circle cx="-10" cy="-8" r="7" fill="#6D4C41" />
            <circle cx="12" cy="6" r="5" fill="#6D4C41" />
          </g>
        </svg>
      </div>

      {/* transmit button */}
      <div className="absolute z-30" style={{ left: 0, right: 0, bottom: "3.5%", display: "flex", justifyContent: "center" }}>
        <button
          onClick={transmit}
          className="btn-chunky"
          style={{ background: locked && !done ? "#7FCB8F" : "#EF5350", color: "#26343B", border: "3px solid #26343B", borderRadius: 16, padding: "8px 26px", boxShadow: "0 4px 0 #1B2630", cursor: "pointer", opacity: solved ? 0.6 : 1 }}
          aria-label={fa ? "ارسال سیگنال" : "Transmit signal"}
        >
          <span className="text-sm font-black">{fa ? "📡 ارسال" : "📡 Transmit"}</span>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "14%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سیگنال به زمین رسید!" : "The signal reached Earth!"
            : locked
              ? fa ? "قفل شد! دکمهٔ ارسال را بزن." : "Locked on! Press transmit."
              : dragging
                ? fa ? "ادامه بده؛ آنتن را رو به زمین بچرخان." : "Keep going; aim the dish at Earth."
                : fa ? "دستهٔ آنتن را بگیر و به سمت زمین بچرخان." : "Grab the dish and rotate it toward Earth."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "ارتباط برقرار شد!" : "Contact established!"}</span>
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
