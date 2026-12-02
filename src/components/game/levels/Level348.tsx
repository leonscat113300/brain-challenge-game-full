"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 348 — The Three Moons. DOCX: «سه ماه باید در مدار درست قرار   */
/* بگیرند.» / راه‌حل: «ماه‌ها را بر اساس فاصله‌شان از سیاره مرتب کن.»      */
/* (مرتب‌سازی) A cute planet sits center-left with three concentric    */
/* dashed orbit rings (r 70/110/150). Each ring carries a size legend: */
/* a tiny / medium / large moon icon drawn in the exact style of the   */
/* matching tray moon. The tray on the right holds three moons SHUFFLED */
/* by size (medium icy teal r22, large cratered orange r32, small      */
/* rocky gray r14). The kid drags each moon onto a ring: the ring       */
/* whose legend matches the moon's size accepts it — the moon snaps in  */
/* and REVOLVES forever (SVG animateTransform orbit + counter-rotation */
/* so its face stays upright). Wrong ring → bounce back to tray +      */
/* mistake + shake. Dropped in open space → gentle return, no mistake. */
/* All three revolving → win; progress = placed/3; hintPulse makes the */
/* rings glow gold (outer ring stroke highlights). Differs from L331    */
/* (shadow pick) and L325 (planet pick): physical size-sorting ONTO    */
/* orbit rings with a revolving result.                                */
/* ------------------------------------------------------------------ */

type MoonId = "gray" | "teal" | "orange";

const CX = 300;
const CY = 230;
const RING_R = [70, 110, 150];
const RING_FOR: Record<MoonId, number> = { gray: 0, teal: 1, orange: 2 };

const MOON_STYLE: Record<MoonId, { body: string; dark: string; crater: string }> = {
  gray: { body: "#B0BEC5", dark: "#78909C", crater: "#9AA5B1" },
  teal: { body: "#4DB6AC", dark: "#00796B", crater: "#26A69A" },
  orange: { body: "#FFB74D", dark: "#C98820", crater: "#E09B3D" },
};

interface MoonDef {
  id: MoonId;
  r: number;
  name: { fa: string; en: string };
  tray: { x: number; y: number };
  wrapPct: number;
  svgPct: number;
  orbitDur: number;
}

/* tray order is deliberately shuffled: medium, large, small */
const MOONS: MoonDef[] = [
  { id: "teal", r: 22, name: { fa: "ماه یخی متوسط", en: "medium icy moon" }, tray: { x: 730, y: 118 }, wrapPct: 5.4, svgPct: 76, orbitDur: 11 },
  { id: "orange", r: 32, name: { fa: "ماه پرگیر بزرگ", en: "large cratered moon" }, tray: { x: 730, y: 238 }, wrapPct: 7.4, svgPct: 92, orbitDur: 15 },
  { id: "gray", r: 14, name: { fa: "ماه سنگی کوچک", en: "small rocky moon" }, tray: { x: 730, y: 352 }, wrapPct: 4.2, svgPct: 60, orbitDur: 7 },
];

const LEGENDS: Array<{ id: MoonId; x: number; y: number; r: number }> = [
  { id: "gray", x: CX, y: CY - RING_R[0], r: 8 },
  { id: "teal", x: CX + RING_R[1], y: CY, r: 12 },
  { id: "orange", x: CX - RING_R[2], y: CY, r: 17 },
];

export default function Level348({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Partial<Record<MoonId, boolean>>>({});
  const [shakeMoon, setShakeMoon] = useState<MoonId | null>(null);
  const [shakeRing, setShakeRing] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const moonRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = MOONS.filter((m) => placed[m.id]).length;
  const allPlaced = placedCount === 3;
  const hlRings = hintPulse > 0 && !allPlaced && !done && !solved;

  function handleDrop(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const m = MOONS[i];
    if (placed[m.id]) {
      api.reset();
      return;
    }
    const el = moonRefs.current[i];
    const field = fieldRef.current;
    if (!el || !field) {
      api.reset();
      return;
    }
    const er = el.getBoundingClientRect();
    const fr = field.getBoundingClientRect();
    const sx = ((er.left + er.width / 2 - fr.left) / fr.width) * 900;
    const sy = ((er.top + er.height / 2 - fr.top) / fr.height) * 460;
    const dist = Math.hypot(sx - CX, sy - CY);
    let ring = -1;
    let best = Infinity;
    RING_R.forEach((r, ri) => {
      const d = Math.abs(dist - r);
      if (d < best) {
        best = d;
        ring = ri;
      }
    });
    if (best > 34) {
      /* dropped in open space → gentle return, no mistake */
      sfx.whoosh();
      api.reset();
      return;
    }
    if (RING_FOR[m.id] === ring) {
      sfx.pop();
      const n = placedCount + 1;
      setPlaced((p) => ({ ...p, [m.id]: true }));
      if (n === 3) {
        doneRef.current = true;
        onProgress(1);
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.sparkle(), 350));
        timers.current.push(setTimeout(() => sfx.fanfare(), 950));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1300)
        );
      } else {
        onProgress(n / 3);
      }
    } else {
      sfx.fail();
      onMistake({
        fa: "این مدار اندازهٔ دیگری می‌خواهد؛ علامت روی حلقه را ببین!",
        en: "This orbit wants another size; check the ring's mark!",
      });
      setShakeMoon(m.id);
      setShakeRing(ring);
      timers.current.push(
        setTimeout(() => {
          setShakeMoon(null);
          setShakeRing(null);
        }, 500)
      );
      api.reset();
    }
  }

  const drags = [
    useDragMove((_, api) => handleDrop(0, api)),
    useDragMove((_, api) => handleDrop(1, api)),
    useDragMove((_, api) => handleDrop(2, api)),
  ];

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      {/* twinkling stars */}
      {[
        { l: "5%", t: "7%" },
        { l: "22%", t: "12%" },
        { l: "42%", t: "5%" },
        { l: "58%", t: "14%" },
        { l: "79%", t: "6%" },
        { l: "93%", t: "16%" },
        { l: "12%", t: "36%" },
        { l: "88%", t: "40%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div ref={fieldRef} className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* moon tray panel */}
          <g>
            <rect x="616" y="56" width="268" height="356" rx="26" fill="#111C38" opacity="0.85" stroke="#3E4F7E" strokeWidth="4" strokeDasharray="12 9" />
            <text x="750" y="94" textAnchor="middle" fontSize="20" fontWeight="900" fill="#8FA6D9">
              {fa ? "سینی ماه‌ها" : "MOON TRAY"}
            </text>
          </g>

          {/* orbit rings (hintPulse → outer ring highlights + group glow) */}
          <g style={{ filter: hlRings ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            {RING_R.map((r, ri) => (
              <circle
                key={ri}
                cx={CX}
                cy={CY}
                r={r}
                fill="none"
                stroke={shakeRing === ri ? "#EF5350" : ri === 2 && hlRings ? "#FFD154" : "#7E8CC4"}
                strokeWidth={shakeRing === ri || (ri === 2 && hlRings) ? 6 : 4}
                strokeDasharray="12 12"
                opacity="0.8"
                style={{ animation: shakeRing === ri ? "shake-hard .45s ease-in-out" : undefined, transformBox: "fill-box", transformOrigin: "center" }}
              />
            ))}
          </g>

          {/* size legends sitting on the rings */}
          {LEGENDS.map((lg) => (
            <g key={lg.id} transform={`translate(${lg.x} ${lg.y})`}>
              <circle r={lg.r + 9} fill="#111C38" stroke="#3E4F7E" strokeWidth="3" strokeDasharray="6 5" />
              <MoonArt id={lg.id} r={lg.r} face={false} />
            </g>
          ))}

          {/* cute planet */}
          <g transform={`translate(${CX} ${CY})`}>
            <circle r="46" fill="#9575CD" stroke="#5E4B8B" strokeWidth="6" />
            <path d="M -30 -20 q 22 -14 46 -2" fill="none" stroke="#7E63B5" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
            <path d="M -34 14 q 26 12 52 0" fill="none" stroke="#7E63B5" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
            <circle cx="-13" cy="-4" r="6.5" fill="#26343B" />
            <circle cx="13" cy="-4" r="6.5" fill="#26343B" />
            <circle cx="-10.6" cy="-6.4" r="2.3" fill="#fff" />
            <circle cx="15.4" cy="-6.4" r="2.3" fill="#fff" />
            <path d="M -8 12 q 8 9 16 0" fill="none" stroke="#26343B" strokeWidth="5" strokeLinecap="round" />
            <circle cx="-26" cy="8" r="5" fill="#B39DDB" opacity="0.8" />
            <circle cx="26" cy="8" r="5" fill="#B39DDB" opacity="0.8" />
          </g>

          {/* placed moons revolve forever; counter-rotation keeps faces upright */}
          {MOONS.filter((m) => placed[m.id]).map((m) => (
            <g key={m.id}>
              <animateTransform attributeName="transform" attributeType="XML" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur={`${m.orbitDur}s`} repeatCount="indefinite" />
              <g transform={`translate(${CX} ${CY})`}>
                <g transform={`translate(0 ${-RING_R[RING_FOR[m.id]]})`}>
                  <g>
                    <animateTransform attributeName="transform" attributeType="XML" type="rotate" from="360" to="0" dur={`${m.orbitDur}s`} repeatCount="indefinite" />
                    <g style={{ animation: "pop-in .4s ease both" }}>
                      <MoonArt id={m.id} r={m.r} />
                    </g>
                  </g>
                </g>
              </g>
            </g>
          ))}
        </svg>
      </div>

      {/* draggable tray moons (HTML wrappers over the SVG field) */}
      {MOONS.map((m, i) => {
        const d = drags[i];
        if (placed[m.id]) return null;
        return (
          <div
            key={m.id}
            ref={(el) => {
              moonRefs.current[i] = el;
            }}
            {...(solved || done ? {} : d.bind)}
            className="absolute"
            style={{
              left: `${(m.tray.x / 900) * 96 + 2}%`,
              top: `${(m.tray.y / 460) * 82 + 2}%`,
              width: `${m.wrapPct}%`,
              minWidth: 44,
              aspectRatio: "1 / 1",
              transform: `translate(${d.x}px, ${d.y}px) translate(-50%, -50%)`,
              transition: d.dragging ? "none" : "transform .3s ease",
              zIndex: d.dragging ? 35 : 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              aria-label={fa ? m.name.fa : m.name.en}
              disabled={solved || done}
              className="flex items-center justify-center rounded-full border-none bg-transparent p-0"
              style={{ width: "100%", height: "100%", minWidth: 44, minHeight: 44, cursor: d.dragging ? "grabbing" : "grab", animation: shakeMoon === m.id ? "shake-hard .45s ease-in-out" : undefined }}
            >
              <span className="block" style={{ width: `${m.svgPct}%`, animation: "bob 2s ease-in-out infinite alternate" }}>
                <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
                  <g transform="translate(40 40)">
                    <MoonArt id={m.id} r={34} />
                  </g>
                </svg>
              </span>
            </button>
          </div>
        );
      })}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: allPlaced ? "#7FCB8F" : "#2A3A55", color: allPlaced ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `ماه‌های در مدار: ${placedCount}/3` : `Moons in orbit: ${placedCount}/3`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "سه ماه در مدارهای درست می‌چرخند!"
              : "All three moons spin in their right orbits!"
            : fa
              ? "ماه‌ها را با اندازه‌شان روی مدارها مرتب کن؛ به نشان روی هر حلقه نگاه کن."
              : "Sort the moons onto the orbits by size; look at the mark on each ring."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "چرخش کامل! 🌙" : "Perfect orbits! 🌙"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#4DB6AC", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function MoonArt({ id, r, face = true }: { id: MoonId; r: number; face?: boolean }) {
  const st = MOON_STYLE[id];
  return (
    <g>
      <circle r={r} fill={st.body} stroke={st.dark} strokeWidth={Math.max(3, r * 0.18)} />
      {id === "teal" ? (
        <g opacity="0.7" stroke={st.dark} strokeWidth={Math.max(2, r * 0.09)} strokeLinecap="round" fill="none">
          <path d={`M ${-r * 0.45} ${-r * 0.3} q ${r * 0.2} ${-r * 0.12} ${r * 0.4} ${-r * 0.02}`} />
          <path d={`M ${-r * 0.2} ${r * 0.42} q ${r * 0.22} ${-r * 0.1} ${r * 0.45} 0`} />
        </g>
      ) : (
        <g fill={st.crater}>
          <circle cx={-r * 0.42} cy={-r * 0.3} r={r * 0.16} />
          <circle cx={r * 0.34} cy={r * 0.1} r={r * 0.12} />
          {id === "orange" && <circle cx={r * 0.05} cy={-r * 0.45} r={r * 0.1} />}
        </g>
      )}
      {face && (
        <g>
          <circle cx={-r * 0.26} cy={-r * 0.05} r={r * 0.14} fill="#26343B" />
          <circle cx={r * 0.26} cy={-r * 0.05} r={r * 0.14} fill="#26343B" />
          <circle cx={-r * 0.21} cy={-r * 0.1} r={r * 0.05} fill="#fff" />
          <circle cx={r * 0.31} cy={-r * 0.1} r={r * 0.05} fill="#fff" />
          <path d={`M ${-r * 0.14} ${r * 0.2} q ${r * 0.14} ${r * 0.16} ${r * 0.28} 0`} fill="none" stroke="#26343B" strokeWidth={Math.max(2.4, r * 0.12)} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}
