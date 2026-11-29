"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 272 — The Stuck Elevator. DOCX: آسانسور بین دو طبقه گیر کرده   */
/* است / دکمهٔ طبقهٔ همکف را نگه دار و سپس دکمهٔ باز شدن در را بزن.       */
/* (لمس طولانی) Two ordered phases: (1) HOLD the ground-floor button    */
/* — a rescue ring fills over ~1.6s while the car shudders and slowly   */
/* descends to the lobby (release early = progress drains); (2) tap     */
/* the door-open button — the doors slide apart, the passenger steps    */
/* out and waves → win. Pressing door-open while stuck = mistake.       */
/* Differs from L259 (pump strokes): one continuous hold with a ring    */
/* gauge + a follow-up tap instead of repeated strokes.                 */
/* ------------------------------------------------------------------ */

const HOLD_MS = 1600;

export default function Level272({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [out, setOut] = useState(false);
  const [done, setDone] = useState(false);
  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef(0);
  const progressRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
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
      }, 2100)
    );
  };

  /* hold loop: fill while holding, drain when released */
  useEffect(() => {
    if (holding && !arrived && !doneRef.current) {
      holdStartRef.current = performance.now();
      const base = progressRef.current;
      const step = (t: number) => {
        const p = Math.min(1, base + (t - holdStartRef.current) / HOLD_MS);
        progressRef.current = p;
        setProgress(p);
        if (p >= 1) {
          rafRef.current = null;
          setHolding(false);
          setArrived(true);
          sfx.unlock();
          onProgress(0.85);
          timers.current.push(setTimeout(() => sfx.chime(), 350));
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
      return () => {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }
  }, [holding, arrived]);

  useEffect(() => {
    if (!holding && !arrived && !doneRef.current && progressRef.current > 0) {
      const base = progressRef.current;
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.max(0, base - (t - t0) / 900 * base);
        progressRef.current = p;
        setProgress(p);
        if (p > 0) rafRef.current = requestAnimationFrame(step);
        else rafRef.current = null;
      };
      rafRef.current = requestAnimationFrame(step);
      return () => {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }
  }, [holding, arrived]);

  const holdStart = () => {
    if (solved || doneRef.current || arrived || doorsOpen) return;
    setHolding(true);
    sfx.tick();
  };
  const holdEnd = () => {
    if (!arrived) setHolding(false);
  };

  const openDoors = () => {
    if (solved || doneRef.current || doorsOpen) return;
    if (!arrived) {
      sfx.fail();
      onMistake({
        fa: "آسانسور هنوز بین طبقه‌هاست؛ دکمهٔ همکف را نگه دار!",
        en: "The car is still stuck; hold the ground-floor button!",
      });
      return;
    }
    setDoorsOpen(true);
    sfx.whoosh();
    onProgress(0.95);
    timers.current.push(
      setTimeout(() => {
        setOut(true);
        sfx.cheer();
        timers.current.push(setTimeout(() => sfx.chime(), 700));
        timers.current.push(setTimeout(finish, 1900));
      }, 900)
    );
  };

  const highlightHold = hintPulse > 0 && !solved && !arrived;
  const highlightOpen = hintPulse > 0 && !solved && arrived && !doorsOpen;

  const carTop = arrived || doorsOpen || out || done ? "64%" : 34 + progress * 30; /* between floors → descends */

  return (
    <Scene bg="linear-gradient(180deg,#ECEFF1 0%,#E3E9EC 55%,#CFD8DC 100%)">
      {/* building cutaway */}
      <div className="absolute" style={{ left: "8%", top: "4%", width: "56%" }} aria-hidden>
        <svg viewBox="0 0 240 320" className="block w-full">
          {/* shaft frame */}
          <rect x="70" y="10" width="100" height="300" rx="8" fill="#B0BEC5" stroke="#546E7A" strokeWidth="5" />
          <rect x="82" y="22" width="76" height="276" fill="#90A4AE" />
          {/* ground floor line */}
          <line x1="70" y1="268" x2="170" y2="268" stroke="#546E7A" strokeWidth="4" strokeDasharray="7 6" />
          <text x="196" y="274" fontSize="14" fontWeight="900" fill="#546E7A">G</text>
          <text x="196" y="140" fontSize="14" fontWeight="900" fill="#546E7A">1</text>
          {/* floor landings */}
          <rect x="170" y="230" width="60" height="8" rx="3" fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5" />
          <rect x="170" y="268" width="60" height="8" rx="3" fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5" />
        </svg>
        {/* elevator car (animated) */}
        <div
          className="absolute"
          style={{
            left: "38%",
            top: typeof carTop === "string" ? carTop : `${carTop}%`,
            width: "28%",
            transition: holding || arrived ? "top 1.2s ease-in-out" : "none",
            animation: holding ? "shake-hard 0.4s linear infinite" : undefined,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 90 110" className="block w-full">
            <rect x="4" y="4" width="82" height="100" rx="7" fill="#FFB300" stroke="#8D5B00" strokeWidth="4.5" />
            {/* doors: closed → open */}
            {doorsOpen || out || done ? null : (
              <g>
                <rect x="8" y="10" width="36" height="84" rx="5" fill="#FFE082" stroke="#8D5B00" strokeWidth="3" />
                <rect x="46" y="10" width="36" height="84" rx="5" fill="#FFE082" stroke="#8D5B00" strokeWidth="3" />
              </g>
            )}
            {(doorsOpen || out || done) && (
              <g>
                <rect x="4" y="6" width="7" height="94" rx="3" fill="#FFE082" stroke="#8D5B00" strokeWidth="2.5" />
                <rect x="79" y="6" width="7" height="94" rx="3" fill="#FFE082" stroke="#8D5B00" strokeWidth="2.5" />
              </g>
            )}
            {/* passenger inside */}
            {!out && !done && (doorsOpen || !arrived) && (
              <g>
                <circle cx="45" cy="46" r="10" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="2.5" />
                <circle cx="42" cy="46" r="1.6" fill="#3B2E5A" />
                <circle cx="49" cy="46" r="1.6" fill="#3B2E5A" />
                <rect x="35" y="57" width="21" height="26" rx="8" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="2.5" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* passenger steps out */}
      {out && (
        <div className="pointer-events-none absolute" style={{ left: "62%", top: "70%", width: "12%" }} aria-hidden>
          <svg viewBox="0 0 70 110" className="block w-full" style={{ transform: done ? "translateX(120%)" : "translateX(0)", transition: "transform 1s ease-in-out" }}>
            <circle cx="35" cy="20" r="12" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="31" cy="20" r="1.8" fill="#3B2E5A" />
            <circle cx="39" cy="20" r="1.8" fill="#3B2E5A" />
            <path d="M29 26 q6 6 12 0" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="24" y="34" width="22" height="30" rx="9" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M25 40 q-12 -6 -12 -20" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" style={{ animation: "bob 0.9s ease-in-out infinite" }} />
            <path d="M46 40 q10 6 8 18" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
            <path d="M30 64 l-4 34 M42 64 l4 34" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* button panel */}
      <div className="absolute" style={{ right: "4%", top: "24%", width: "26%" }} aria-hidden>
        <svg viewBox="0 0 140 210" className="block w-full">
          <rect x="6" y="6" width="128" height="198" rx="12" fill="#546E7A" stroke="#263238" strokeWidth="4.5" />
          {/* floor indicator */}
          <rect x="24" y="20" width="92" height="34" rx="7" fill="#10161A" stroke="#263238" strokeWidth="3" />
          <text x="70" y="44" textAnchor="middle" fontSize="20" fontWeight="900" fill={arrived || doorsOpen || out || done ? "#7CFFB2" : "#FFAB40"}>
            {arrived || doorsOpen || out || done ? "G" : fa ? "بین طبقه" : "—"}
          </text>
          {/* ground button (hold) */}
          <circle cx="48" cy="92" r="22" fill={holding ? "#FFAB40" : "#FFB300"} stroke="#8D5B00" strokeWidth="4" />
          <text x="48" y="99" textAnchor="middle" fontSize="17" fontWeight="900" fill="#4E342E">G</text>
          {/* door-open button */}
          <circle cx="94" cy="92" r="22" fill="#81C784" stroke="#2E7D32" strokeWidth="4" />
          <path d="M85 92 h18 M96 85 l7 7 -7 7" fill="none" stroke="#1B5E20" strokeWidth="3.5" strokeLinecap="round" />
          {/* rescue ring gauge under buttons */}
          <circle cx="70" cy="160" r="26" fill="none" stroke="#37474F" strokeWidth="8" />
          <circle
            cx="70"
            cy="160"
            r="26"
            fill="none"
            stroke={progress >= 1 || arrived ? "#7CFFB2" : "#FFAB40"}
            strokeWidth="8"
            strokeDasharray={`${2 * Math.PI * 26}`}
            strokeDashoffset={`${2 * Math.PI * 26 * (1 - progress)}`}
            transform="rotate(-90 70 160)"
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset .1s linear" }}
          />
          <text x="70" y="166" textAnchor="middle" fontSize="13" fontWeight="900" fill={progress >= 1 || arrived ? "#2E7D32" : "#8D5B00"}>
            {progress >= 1 || arrived ? "✓" : `${Math.round(progress * 100)}`}
          </text>
        </svg>
        {/* ground hold zone */}
        <button
          onPointerDown={holdStart}
          onPointerUp={holdEnd}
          onPointerLeave={holdEnd}
          onPointerCancel={holdEnd}
          disabled={solved || done || arrived}
          aria-label={fa ? "دکمهٔ طبقهٔ همکف" : "ground floor button"}
          className="absolute cursor-pointer"
          style={{ left: "18%", top: "26%", width: "36%", height: "26%", background: "transparent", border: "none", filter: highlightHold ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
        {/* door-open tap zone */}
        <button
          onClick={openDoors}
          disabled={solved || done || doorsOpen}
          aria-label={fa ? "دکمهٔ باز شدن در" : "door open button"}
          className="absolute cursor-pointer"
          style={{ left: "54%", top: "26%", width: "36%", height: "26%", background: "transparent", border: "none", filter: highlightOpen ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#455A64]">
          {done
            ? fa
              ? "سرنشین نجات پیدا کرد!"
              : "The passenger is safe!"
            : out
              ? fa
                ? "سرنشین بیرون آمد!"
                : "The passenger steps out!"
              : doorsOpen
                ? fa
                  ? "درها باز شدند!"
                  : "The doors opened!"
                : arrived
                  ? fa
                    ? "آسانسور به همکف رسید؛ حالا در را باز کن."
                    : "The car reached the lobby — now open the doors."
                  : holding
                    ? fa
                      ? "نگه دار... آسانسور آرام پایین می‌آید."
                      : "Keep holding... the car is descending."
                    : fa
                      ? "دکمهٔ همکف را نگه دار تا آسانسور پایین بیاید."
                      : "Hold the G button to lower the elevator."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7E57C2", color: "#fff", border: "3px solid #4A2E8C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "نجات موفق!" : "Rescued!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7E57C2", "#FFD54F", "#7CFFB2", "#FFB300"][i]} stroke="#4A2E8C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
