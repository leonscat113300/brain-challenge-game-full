"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 341 — The Safety Rope. DOCX: فضانورد باید به سفینه برگردد. /  */
/* مسیر طناب ایمنی را از لباس تا دریچه سفینه دنبال کن. (مشاهده) The    */
/* astronaut is clipped to a safety rope that curves across space      */
/* from his suit to the ship hatch. Drag the astronaut: he is RAIL     */
/* CONSTRAINED — he only ever sits at the nearest point of the rope    */
/* and glides along it as you pull. Reaching the hatch ring at the     */
/* end docks him → win. Differs from L322 (trace draws your own path)  */
/* and L339 (follow a self-moving comet): here YOU move the character  */
/* but only along a fixed rope rail.                                   */
/* ------------------------------------------------------------------ */

const HATCH = { x: 818, y: 130 };

const ROPE: { x: number; y: number }[] = (() => {
  const pts: { x: number; y: number }[] = [];
  const segs: [number, number, number, number, number, number, number, number][] = [
    [140, 430, 220, 300, 330, 470, 420, 360],
    [420, 360, 520, 250, 590, 430, 680, 300],
    [680, 300, 730, 220, 780, 150, 812, 134],
  ];
  for (const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] of segs) {
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const u = 1 - t;
      pts.push({
        x: u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1,
        y: u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1,
      });
    }
  }
  return pts;
})();

export default function Level341({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [idx, setIdx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [docked, setDocked] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * 900, y: ((e.clientY - rect.top) / rect.height) * 560 };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const a = ROPE[idx];
    if (Math.hypot(p.x - a.x, p.y - a.y) > 96) return;
    setDragging(true);
    sfx.click();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    // snap astronaut to nearest rope point within a corridor
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < ROPE.length; i++) {
      const d = Math.hypot(p.x - ROPE[i].x, p.y - ROPE[i].y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0 && bestD < 120) {
      setIdx(best);
      const frac = best / (ROPE.length - 1);
      onProgress(Math.max(0.05, Math.min(0.95, frac)));
      if (best >= ROPE.length - 3) dock();
    }
  };

  const dock = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDragging(false);
    setDocked(true);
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

  const onUp = () => setDragging(false);

  const astro = ROPE[idx];
  const nearEnd = idx >= ROPE.length - 8;
  const hlAstro = hintPulse > 0 && !docked && !solved;
  const hlHatch = hintPulse > 0 && idx > 2 && !docked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#0A0F24 0%,#152043 55%,#0C1228 100%)">
      {/* stars */}
      {[{ l: "8%", t: "8%" }, { l: "28%", t: "14%" }, { l: "47%", t: "6%" }, { l: "64%", t: "18%" }, { l: "84%", t: "26%" }, { l: "12%", t: "30%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none", cursor: dragging ? "grabbing" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox="0 0 900 560" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* ship at top right */}
          <g transform="translate(830 96)" style={{ filter: hlHatch ? "drop-shadow(0 0 14px #FFD154)" : docked ? "drop-shadow(0 0 16px #A5D6A7)" : undefined }}>
            <path d="M -110 40 Q -110 -50 -20 -66 L 30 -66 Q 96 -50 96 40 Q 60 66 -20 66 Q -90 66 -110 40 Z" fill="#B0BEC5" stroke="#78909C" strokeWidth="6" />
            <rect x="-70" y="-30" width="60" height="44" rx="10" fill="#3A4A66" stroke="#78909C" strokeWidth="4" />
            <circle cx="-40" cy="-8" r="10" fill="#FFD154" opacity="0.9" />
            <rect x="10" y="-20" width="52" height="34" rx="8" fill="#3A4A66" stroke="#78909C" strokeWidth="4" />
            {/* hatch ring (dock target) */}
            <circle cx="818 - 830" cy="134 - 96" r="26" fill="none" stroke={docked ? "#7FCB8F" : "#FFD154"} strokeWidth="7" strokeDasharray={docked ? "none" : "9 7"} style={{ animation: docked ? undefined : "breathe 1.2s ease-in-out infinite" }} />
            <text x="-40" y="52" textAnchor="middle" fontSize="18" fontWeight="900" fill="#455A64" fontFamily="inherit">{lang === "fa" ? "سفینه" : "SHIP"}</text>
          </g>

          {/* asteroid knots along the rope */}
          {[[220, 300], [520, 250], [680, 300]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="26" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
              <circle cx="-8" cy="-6" r="5" fill="#6D4C41" />
              <circle cx="10" cy="4" r="4" fill="#6D4C41" />
            </g>
          ))}

          {/* the rope */}
          <path
            d="M140 430 C220 300 330 470 420 360 C520 250 590 430 680 300 C730 220 780 150 812 134"
            fill="none"
            stroke={docked ? "#7FCB8F" : "#FFD154"}
            strokeWidth="7"
            strokeLinecap="round"
            style={{ filter: hlAstro ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          />
          {/* rope clip point at astronaut */}
          <circle cx={astro.x} cy={astro.y} r="10" fill="none" stroke="#C9A227" strokeWidth="5" />

          {/* astronaut riding the rope */}
          <g transform={`translate(${astro.x} ${astro.y})`} style={{ cursor: "grab", filter: hlAstro ? "drop-shadow(0 0 12px #FFD154)" : undefined, transition: dragging ? "none" : "transform .12s ease" }}>
            {/* body */}
            <rect x="-24" y="-26" width="48" height="52" rx="18" fill="#F4F6FA" stroke="#9AA5B1" strokeWidth="5" />
            <rect x="-12" y="-14" width="24" height="16" rx="6" fill="#FFB74D" stroke="#C98820" strokeWidth="3" />
            {/* helmet */}
            <circle cx="0" cy="-46" r="24" fill="#D7E3F4" stroke="#9AA5B1" strokeWidth="5" />
            <circle cx="0" cy="-46" r="17" fill="#3A4A66" />
            <circle cx="-6" cy="-50" r="4" fill="#fff" />
            <circle cx="6" cy="-50" r="4" fill="#fff" />
            <path d="M -5 -40 q 5 5 10 0" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
            {/* arms */}
            <line x1="-22" y1="-4" x2="-40" y2="14" stroke="#E8EAF0" strokeWidth="12" strokeLinecap="round" />
            <line x1="22" y1="-4" x2="40" y2="14" stroke="#E8EAF0" strokeWidth="12" strokeLinecap="round" />
            {/* jetpack puff when moving */}
            {dragging && !docked && (
              <g opacity="0.8">
                <circle cx="0" cy="36" r="6" fill="#FFE082" style={{ animation: "breathe .5s ease-in-out infinite" }} />
                <circle cx="-8" cy="46" r="4" fill="#FFF3C4" style={{ animation: "breathe .6s .1s ease-in-out infinite" }} />
                <circle cx="8" cy="46" r="4" fill="#FFF3C4" style={{ animation: "breathe .6s .2s ease-in-out infinite" }} />
              </g>
            )}
          </g>

          {/* docked sparkle */}
          {docked && (
            <g transform="translate(818 134)">
              {[0, 1, 2, 3].map((i) => (
                <path key={i} d="M0 -30 L5 -8 L26 -4 L5 6 L0 28 L-5 6 L-26 -4 L-5 -8 Z" fill="#FFD154" opacity={0.9 - i * 0.15} transform={`rotate(${i * 22}) scale(${1 - i * 0.16})`} style={{ animation: `pop-in .4s ${i * 0.12}s ease both` }} />
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "فضانورد به سفینه چسبید؛ مأموریت کامل شد!" : "The astronaut docked; mission complete!"
            : nearEnd
              ? fa ? "نزدیک دریچه‌ای؛ او را تا حلقه هُل بده!" : "Almost at the hatch; pull him to the ring!"
              : fa ? "فضانورد را بگیر و روی طناب تا دریچهٔ سفینه بکش." : "Grab the astronaut and pull him along the rope."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "چسبید! 🧑‍🚀" : "Docked! 🧑‍🚀"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B0BEC5", "#7FCB8F", "#FFE082"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
