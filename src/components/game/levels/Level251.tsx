"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 251 — Ambulance in Traffic. DOCX: ماشین آمبولانس در ترافیک     */
/* گیر کرده؛ راه را باز کن! / خودروهای جلوی آمبولانس را در فضای خالی    */
/* جابه‌جا کن تا مسیر باز شود. (جابه‌جایی) A 3x3 street grid: the        */
/* ambulance (2 cells, bottom row) must reach the hospital exit at the  */
/* right of the bottom row. A vertical car blocks the exit cell; a      */
/* second car idles on the middle row. At every state each vehicle has  */
/* at most ONE legal one-cell slide, so tapping a vehicle slides it in  */
/* its only legal direction (kid-friendly). Tapping a vehicle with no   */
/* legal move (or the ambulance while blocked) = mistake. When the      */
/* exit cell frees up, tap the ambulance → it drives out → win.         */
/* Classic rush-hour sliding puzzle — no similar level exists.          */
/* ------------------------------------------------------------------ */

type Cell = string; // "r,c"
interface Vehicle {
  id: "amb" | "carA" | "carB";
  r: number;
  c: number;
  len: 2;
  dir: "h" | "v";
}

const GRID = 3;
const INIT: Record<Vehicle["id"], { r: number; c: number }> = {
  amb: { r: 2, c: 0 },
  carA: { r: 1, c: 2 },
  carB: { r: 1, c: 0 },
};

function cellsOf(id: Vehicle["id"], pos: { r: number; c: number }): Cell[] {
  if (id === "amb") return [`${pos.r},${pos.c}`, `${pos.r},${pos.c + 1}`]; // horizontal
  if (id === "carA") return [`${pos.r},${pos.c}`, `${pos.r + 1},${pos.c}`]; // vertical
  return [`${pos.r},${pos.c}`, `${pos.r},${pos.c + 1}`]; // carB horizontal
}

export default function Level251({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pos, setPos] = useState(INIT);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(false);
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
      }, 2000)
    );
  };

  const occupied = (id: Vehicle["id"]): Set<Cell> => {
    const s = new Set<Cell>();
    (Object.keys(pos) as Vehicle["id"][]).forEach((k) => {
      if (k === id) return;
      cellsOf(k, pos[k]).forEach((c) => s.add(c));
    });
    return s;
  };

  /** the unique legal one-cell slide for a vehicle, or null */
  const legalSlide = (id: Vehicle["id"]): { r: number; c: number } | null => {
    const p = pos[id];
    const occ = occupied(id);
    const cands: Array<{ r: number; c: number }> = [];
    if (id === "carA") {
      cands.push({ r: p.r - 1, c: p.c }, { r: p.r + 2, c: p.c });
    } else {
      cands.push({ r: p.r, c: p.c - 1 }, { r: p.r, c: p.c + 2 });
    }
    const legal = cands.filter((q) => q.r >= 0 && q.r < GRID && q.c >= 0 && q.c < GRID && !occ.has(`${q.r},${q.c}`));
    return legal.length === 1 ? legal[0] : null;
  };

  const tap = (id: Vehicle["id"]) => () => {
    if (solved || doneRef.current || exiting) return;
    const slide = legalSlide(id);
    if (!slide) {
      sfx.fail();
      onMistake(
        id === "amb"
          ? {
              fa: "راه خروجی هنوز بسته است؛ اول ماشین جلویی را جابه‌جا کن!",
              en: "The exit is still blocked; slide the car ahead first!",
            }
          : {
              fa: "این خودرو جایی برای رفتن ندارد؛ خانهٔ خالی را پیدا کن.",
              en: "This car has nowhere to go; look for the empty cell.",
            }
      );
      return;
    }
    const next = { ...pos, [id]: slide };
    setPos(next);
    sfx.whoosh();
    if (id === "carA") {
      onProgress(0.55);
    } else if (id === "amb") {
      // ambulance entered the exit cell → drive out
      onProgress(0.9);
      setExiting(true);
      timers.current.push(setTimeout(() => sfx.chime(), 700));
      timers.current.push(setTimeout(finish, 1600));
    } else {
      onProgress(0.3);
    }
  };

  const CELL = 100;
  const cellLeft = (c: number) => c * CELL;
  const cellTop = (r: number) => r * CELL;

  const highlightCarA = hintPulse > 0 && !solved && !done && !exiting;
  const highlightAmb = hintPulse > 0 && !solved && !done && pos.carA.r === 0 && !exiting;

  return (
    <Scene bg="linear-gradient(180deg,#FFF3E0 0%,#F5E9D3 100%)">
      {/* street board */}
      <div className="absolute" style={{ left: "4%", top: "8%", width: "76%", aspectRatio: "1 / 1" }} aria-hidden>
        <svg viewBox={`0 0 ${GRID * CELL} ${GRID * CELL}`} className="block h-full w-full">
          {/* asphalt */}
          <rect x="0" y="0" width="300" height="300" rx="18" fill="#546E7A" stroke="#37474F" strokeWidth="6" />
          {/* lane dashes */}
          <line x1="100" y1="0" x2="100" y2="300" stroke="#FFF" strokeWidth="5" strokeDasharray="22 18" opacity="0.75" />
          <line x1="200" y1="0" x2="200" y2="300" stroke="#FFF" strokeWidth="5" strokeDasharray="22 18" opacity="0.75" />
          <line x1="0" y1="100" x2="300" y2="100" stroke="#FFF" strokeWidth="5" strokeDasharray="22 18" opacity="0.75" />
          <line x1="0" y1="200" x2="300" y2="200" stroke="#FFF" strokeWidth="5" strokeDasharray="22 18" opacity="0.75" />
          {/* exit arrow */}
          <path d="M288 250 h-26 M288 250 l14 -0" stroke="#7CFFB2" strokeWidth="0" />
          <path d="M272 244 l16 6 -16 6" fill="none" stroke="#7CFFB2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          {/* hospital */}
          <rect x="306" y="216" width="52" height="60" rx="10" fill="#E8F5E9" stroke="#2E7D32" strokeWidth="4" />
          <rect x="322" y="238" width="20" height="20" rx="3" fill="#EF5350" />
          <rect x="328.6" y="231" width="6.8" height="34" fill="#fff" />
          <rect x="315" y="244.6" width="34" height="6.8" fill="#fff" />
        </svg>

        {/* vehicles */}
        {(
          [
            { id: "amb" as const, color: "#F2F4F7", stripe: "#EF5350" },
            { id: "carA" as const, color: "#4FA3E3", stripe: "#1B6FB8" },
            { id: "carB" as const, color: "#FFB74D", stripe: "#EF8A2C" },
          ]
        ).map((v) => {
          const p = pos[v.id];
          const horizontal = v.id !== "carA";
          const w = horizontal ? "66%" : "29.3%";
          const h = horizontal ? "29.3%" : "66%";
          const left = `${(cellLeft(p.c) / 300) * 100}%`;
          const top = `${(cellTop(p.r) / 300) * 100}%`;
          const exitingShift = v.id === "amb" && exiting ? "translateX(220%)" : undefined;
          return (
            <button
              key={v.id}
              onClick={tap(v.id)}
              disabled={solved || done}
              aria-label={fa ? (v.id === "amb" ? "آمبولانس" : "خودرو") : v.id === "amb" ? "ambulance" : "car"}
              className="absolute cursor-pointer rounded-2xl"
              style={{
                left,
                top,
                width: w,
                height: h,
                margin: 0,
                border: "none",
                background: "transparent",
                padding: 0,
                transition: "left .4s ease, top .4s ease",
                transform: exitingShift ?? undefined,
                animation: exitingShift ? "walk-out 1.1s ease-in forwards" : undefined,
              }}
            >
              <svg viewBox={horizontal ? "0 0 120 56" : "0 0 56 120"} className="block h-full w-full" preserveAspectRatio="none">
                {horizontal ? (
                  <>
                    <rect x="3" y="6" width="114" height="44" rx="14" fill={v.color} stroke="#263238" strokeWidth="5" />
                    {v.id === "amb" ? (
                      <>
                        <rect x="10" y="12" width="34" height="18" rx="6" fill="#EF5350" />
                        <circle cx="27" cy="21" r="6.5" fill="#fff" />
                        <rect x="50" y="10" width="52" height="16" rx="6" fill="#DDE5EC" />
                        <circle cx="112" cy="21" r="7" fill="#7CFFB2" stroke="#263238" strokeWidth="3" style={{ animation: "breathe .8s ease-in-out infinite", transformOrigin: "112px 21px" }} />
                        <rect x="14" y="36" width="20" height="10" rx="4" fill="#B0BEC5" stroke="#263238" strokeWidth="3" />
                        <rect x="86" y="36" width="20" height="10" rx="4" fill="#B0BEC5" stroke="#263238" strokeWidth="3" />
                      </>
                    ) : (
                      <>
                        <rect x="30" y="12" width="52" height="14" rx="6" fill={v.stripe} opacity="0.7" />
                        <rect x="14" y="34" width="20" height="10" rx="4" fill={v.stripe} stroke="#263238" strokeWidth="3" />
                        <rect x="86" y="34" width="20" height="10" rx="4" fill={v.stripe} stroke="#263238" strokeWidth="3" />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <rect x="6" y="3" width="44" height="114" rx="14" fill={v.color} stroke="#263238" strokeWidth="5" />
                    <rect x="12" y="30" width="14" height="52" rx="6" fill={v.stripe} opacity="0.7" />
                    <rect x="34" y="14" width="10" height="20" rx="4" fill={v.stripe} stroke="#263238" strokeWidth="3" />
                    <rect x="34" y="86" width="10" height="20" rx="4" fill={v.stripe} stroke="#263238" strokeWidth="3" />
                  </>
                )}
              </svg>
              {v.id === "carA" && highlightCarA && <span className="pointer-events-none absolute inset-0 rounded-2xl" style={{ boxShadow: "0 0 14px 4px #FFD154" }} />}
              {v.id === "amb" && highlightAmb && <span className="pointer-events-none absolute inset-0 rounded-2xl" style={{ boxShadow: "0 0 14px 4px #FFD154" }} />}
            </button>
          );
        })}
      </div>

      {/* hospital beside the exit */}
      <div className="absolute" style={{ left: "83%", top: "62%", width: "15%" }} aria-hidden>
        <svg viewBox="0 0 80 80" className="block w-full">
          <rect x="4" y="8" width="72" height="66" rx="12" fill="#E8F5E9" stroke="#2E7D32" strokeWidth="4.5" />
          <rect x="28" y="26" width="24" height="24" rx="4" fill="#EF5350" />
          <rect x="36.6" y="18" width="6.8" height="40" fill="#fff" />
          <rect x="20" y="34.6" width="40" height="6.8" fill="#fff" />
          <text x="40" y="68" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2E7D32">
            {fa ? "بیمارستان" : "HOSPITAL"}
          </text>
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {exiting || done
            ? fa
              ? "راه باز شد؛ آمبولانس می‌رسد!"
              : "Path clear — the ambulance gets through!"
            : fa
              ? "خودروها را بزن تا در فضای خالی بلغزند و راه باز شود."
              : "Tap the cars to slide them into the empty space and clear the way."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#EF5350", color: "#fff", border: "3px solid #B71C1C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "آمبولانس به بیمارستان رسید!" : "The ambulance reached the hospital!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#7CFFB2", "#FFD154", "#4FA3E3"][i]} stroke="#B71C1C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
