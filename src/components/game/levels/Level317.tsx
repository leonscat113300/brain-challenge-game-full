"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 317 — The Constellation. DOCX: سه ستاره باید به هم متصل شوند    */
/* / خطوط را طوری رسم کن که هر سه ستاره به هم وصل شوند، بدون عبور از     */
/* سیاره وسط. (رسم مسیر) Three stars form a triangle around a big       */
/* planet. Press a star and draw freehand; sampled points entering the  */
/* planet circle flash red, clear the stroke and count a mistake.       */
/* Releasing near another star registers that pair's segment (each of   */
/* the 3 pairs drawn once). Releasing in space just fades the stroke.   */
/* All 3 pairs → golden constellation glow → win.                       */
/* Differs from L243 (grid-wall maze with robot walk) and L322 (fixed   */
/* tunnel tracing): freehand pair-to-pair linking with a circular       */
/* obstacle collision.                                                  */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const STARS = [
  { x: 260, y: 130 },
  { x: 660, y: 150 },
  { x: 430, y: 440 },
];
const PLANET = { x: 450, y: 260, r: 92 };
const SNAP = 52;
const HIT_PAD = 14;

interface Pt {
  x: number;
  y: number;
}
type Pair = [number, number];

const PAIRS: Pair[] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

const pairKey = (p: Pair) => `${Math.min(p[0], p[1])}-${Math.max(p[0], p[1])}`;

export default function Level317({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [segs, setSegs] = useState<string[]>([]);
  const [stroke, setStroke] = useState<Pt[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [startIdx, setStartIdx] = useState(-1);
  const [badFlash, setBadFlash] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const strokeRef = useRef<Pt[]>([]);
  const segsRef = useRef<string[]>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const nearStar = (p: Pt) => {
    for (let i = 0; i < STARS.length; i++) {
      const dx = p.x - STARS[i].x;
      const dy = p.y - STARS[i].y;
      if (Math.hypot(dx, dy) < SNAP) return i;
    }
    return -1;
  };

  const hitsPlanet = (p: Pt) => Math.hypot(p.x - PLANET.x, p.y - PLANET.y) < PLANET.r + HIT_PAD;

  const failDraw = (msg: { fa: string; en: string }) => {
    sfx.fail();
    onMistake(msg);
    setBadFlash(true);
    setStartIdx(-1);
    timers.current.push(
      setTimeout(() => {
        setBadFlash(false);
        setStroke([]);
        setDrawing(false);
        strokeRef.current = [];
      }, 480)
    );
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || badFlash) return;
    const p = toLocal(e);
    if (!p) return;
    const idx = nearStar(p);
    if (idx < 0) return;
    setStartIdx(idx);
    strokeRef.current = [STARS[idx]];
    setStroke([STARS[idx]]);
    setDrawing(true);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawing || badFlash || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const last = strokeRef.current[strokeRef.current.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 10) return;
    if (hitsPlanet(p)) {
      failDraw({
        fa: "خط از روی سیاره رد نشود؛ دورش بزن!",
        en: "The line can't cross the planet; go around it!",
      });
      return;
    }
    strokeRef.current = [...strokeRef.current, p];
    setStroke(strokeRef.current);
  };

  const onUp = () => {
    if (!drawing || badFlash || solved || doneRef.current) return;
    const s = strokeRef.current;
    setStartIdx(-1);
    setDrawing(false);
    setStroke([]);
    strokeRef.current = [];
    if (s.length < 3 || startIdx < 0) return;
    const endIdx = nearStar(s[s.length - 1]);
    if (endIdx < 0 || endIdx === startIdx) {
      sfx.whoosh();
      return;
    }
    const key = pairKey([startIdx, endIdx]);
    if (segsRef.current.includes(key)) {
      sfx.whoosh();
      return;
    }
    const ns = [...segsRef.current, key];
    segsRef.current = ns;
    setSegs(ns);
    sfx.chime();
    onProgress(0.3 + ns.length * 0.2);
    if (ns.length >= PAIRS.length) {
      doneRef.current = true;
      timers.current.push(setTimeout(() => sfx.sparkle(), 500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1700)
      );
    }
  };

  const segDone = (p: Pair) => segs.includes(pairKey(p));
  const hlStar = (i: number) =>
    hintPulse > 0 && !solved && !done && STARS[i];

  return (
    <Scene bg="linear-gradient(180deg,#0E1226 0%,#1B2440 55%,#131A30 100%)">
      {/* faint background stars */}
      {[
        { l: "6%", t: "10%" }, { l: "18%", t: "20%" }, { l: "84%", t: "12%" }, { l: "92%", t: "34%" },
        { l: "8%", t: "66%" }, { l: "90%", t: "72%" }, { l: "50%", t: "6%" }, { l: "70%", t: "84%" },
      ].map((st, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: st.l, top: st.t, width: "1.4%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* draw field */}
      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "4%", right: "4%", top: "6%", bottom: "10%", touchAction: "none", cursor: drawing ? "crosshair" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* completed segments */}
          {PAIRS.map((p) =>
            segDone(p) ? (
              <line
                key={pairKey(p)}
                x1={STARS[p[0]].x}
                y1={STARS[p[0]].y}
                x2={STARS[p[1]].x}
                y2={STARS[p[1]].y}
                stroke={done ? "#FFD154" : "#FFF3D6"}
                strokeWidth={done ? 9 : 6}
                strokeLinecap="round"
                opacity={done ? 1 : 0.85}
                style={{ filter: done ? "drop-shadow(0 0 8px #FFD154)" : undefined }}
              />
            ) : null
          )}
          {/* live stroke */}
          {stroke.length > 1 && (
            <polyline
              points={stroke.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={badFlash ? "#EF5350" : "#B3E5FC"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={badFlash ? undefined : "2 12"}
            />
          )}
          {/* middle planet */}
          <g>
            <circle cx={PLANET.x} cy={PLANET.y} r={PLANET.r} fill="#7E57C2" stroke="#5B3A96" strokeWidth="7" style={badFlash ? { filter: "drop-shadow(0 0 14px #EF5350)" } : undefined} />
            <ellipse cx={PLANET.x - 28} cy={PLANET.y - 30} rx="34" ry="22" fill="#A98FD9" opacity="0.85" />
            <circle cx={PLANET.x + 30} cy={PLANET.y + 26} r="16" fill="#5B3A96" opacity="0.6" />
            <circle cx={PLANET.x - 34} cy={PLANET.y + 34} r="10" fill="#5B3A96" opacity="0.5" />
          </g>
          {/* stars */}
          {STARS.map((st, i) => {
            const active = segDone([0, i]) || segDone([1, i]) || segDone([2, i]);
            return (
              <g key={i} style={{ filter: hlStar(i) ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
                <circle cx={st.x} cy={st.y} r={SNAP - 8} fill={drawing && startIdx === i ? "#FFF3D6" : "transparent"} opacity="0.25" />
                <path
                  d={`M${st.x} ${st.y - 34} L${st.x + 10} ${st.y - 10} L${st.x + 36} ${st.y} L${st.x + 10} ${st.y + 10} L${st.x} ${st.y + 34} L${st.x - 10} ${st.y + 10} L${st.x - 36} ${st.y} L${st.x - 10} ${st.y - 10} Z`}
                  fill={done ? "#FFD154" : active ? "#FFD154" : "#FFF8E6"}
                  stroke="#C9A227"
                  strokeWidth="3"
                  style={{ animation: active ? "breathe 1.2s ease-in-out infinite" : undefined, transformOrigin: `${st.x}px ${st.y}px` }}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "صورت فلکی کامل شد!" : "Constellation complete!"
            : segs.length >= PAIRS.length
              ? ""
              : segs.length > 0
                ? fa ? `${3 - segs.length} خط دیگر لازم است.` : `${3 - segs.length} more line${3 - segs.length > 1 ? "s" : ""} needed.`
                : fa ? "از یک ستاره به ستارهٔ دیگر خط بکش؛ از سیاره رد نشو!" : "Draw from star to star; don't cross the planet!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "صورت فلکی درخشید!" : "It shines!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#FFD154", "#A98FD9", "#FFF59D"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
