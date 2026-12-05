"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 572 — Light and Five Mirrors («نور و پنج آینه»). DOCX (572):    */
/* «پنج قطعه آینه وجود دارد؛ نور را به کریستال برسان» — rotate mirrors  */
/* so the beam threads all five and reaches the crystal.                */
/* Mechanic: Mirror-Beam Angle Routing (hard).                          */
/* SCENE: crystal cave (#1E3A3F outer, #24484F inner frame, stalactites */
/* and glowing decorative crystals). Playfield grid: origin (90,60),    */
/* cell 96×74, 8 cols × 5 rows. Torch at cell (0,0) fires a beam RIGHT; */
/* purple crystal at cell (6,4). Five "/" or "\" mirrors at cells       */
/* (2,0) (2,4) (4,4) (4,1) (6,1). Solution = \,\,/,/,\ ; initial        */
/* (never-solving) state = /,\,\,/,/.                                   */
/* BEAM: true cell-by-cell raycast with reflection rules ("/" : R→U,    */
/* L→D, U→R, D→L ; "\" : R→D, U→L, D→R, L→U), rebuilt on every toggle;  */
/* drawn as an animated dashed gold polyline with a glow filter, white  */
/* sparkles at bounce points and a gray fizzle dot when it exits.       */
/* INTERACTION: tap a mirror → toggles "/" ↔ "\" (rotate transition,    */
/* sfx.tick) and the beam recomputes. Beam reaching the crystal ignites */
/* it (white-gold burst + prismatic sparkles) → win. Tapping the torch  */
/* or crystal → wrong("Only rotate the mirrors!").                      */
/* hintPulse: mirror M1 (l572-hint).                                    */
/* DIFFERS from old Rotate-(Pipes) tiles and L511 heat-trace switch     */
/* mapping: a real ray-reflection chain — one continuous beam must      */
/* thread all five mirrors into the crystal.                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const OX = 90;
const OY = 60;
const CW = 96;
const CH = 74;
const COLS = 8;
const ROWS = 5;
const CRYSTAL = { c: 6, r: 4, x: OX + 6 * CW, y: OY + 4 * CH };
const MIRRORS = [
  { c: 2, r: 0 },
  { c: 2, r: 4 },
  { c: 4, r: 4 },
  { c: 4, r: 1 },
  { c: 6, r: 1 },
];
const INITIAL: boolean[] = [true, false, false, true, true]; // "/","\","\","/","/"
const SOLUTION: boolean[] = [false, false, true, true, false]; // "\","\","/","/","\"
const BURST_COLORS = ["#FFD154", "#B39DDB", "#7FDBDA", "#FFFFFF"];
const ONLY_MIRRORS = { fa: "", en: "" }; /* interaction-directive message removed by request */

interface Beam {
  pts: Array<{ x: number; y: number }>;
  hits: Array<{ x: number; y: number }>;
  reached: boolean;
}

/** Cell-by-cell raycast with mirror reflections (screen coords, y down). */
function traceBeam(slash: boolean[]): Beam {
  const pts = [{ x: OX, y: OY }];
  const hits: Array<{ x: number; y: number }> = [];
  let c = 0;
  let r = 0;
  let dx = 1;
  let dy = 0;
  let reached = false;
  for (let step = 0; step < 60; step++) {
    const nc = c + dx;
    const nr = r + dy;
    if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) {
      pts.push({ x: OX + c * CW + dx * (CW / 2), y: OY + r * CH + dy * (CH / 2) });
      break;
    }
    const mi = MIRRORS.findIndex((m) => m.c === nc && m.r === nr);
    if (mi >= 0) {
      pts.push({ x: OX + nc * CW, y: OY + nr * CH });
      hits.push({ x: OX + nc * CW, y: OY + nr * CH });
      if (slash[mi]) {
        // "/" mirror
        if (dx === 1 && dy === 0) { dx = 0; dy = -1; } else if (dx === -1 && dy === 0) { dx = 0; dy = 1; } else if (dy === -1 && dx === 0) { dx = 1; dy = 0; } else { dx = -1; dy = 0; }
      } else {
        // "\" mirror
        if (dx === 1 && dy === 0) { dx = 0; dy = 1; } else if (dy === -1 && dx === 0) { dx = -1; dy = 0; } else if (dy === 1 && dx === 0) { dx = 1; dy = 0; } else { dx = 0; dy = -1; }
      }
      c = nc;
      r = nr;
      continue;
    }
    if (nc === CRYSTAL.c && nr === CRYSTAL.r) {
      pts.push({ x: CRYSTAL.x, y: CRYSTAL.y });
      reached = true;
      break;
    }
    c = nc;
    r = nr;
  }
  return { pts, hits, reached };
}

export default function Level572({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [slash, setSlash] = useState<boolean[]>(() => (solved ? SOLUTION : INITIAL));
  const slashRef = useRef<boolean[]>(slash);
  const [ignited, setIgnited] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function toggleMirror(i: number) {
    if (solved || celebrate) return;
    sfx.tick();
    const next = slashRef.current.map((v, idx) => (idx === i ? !v : v));
    slashRef.current = next;
    setSlash(next);
    // ignite the crystal the moment the beam reaches it
    if (traceBeam(next).reached) {
      setIgnited(true);
      win();
    }
  }

  const beam = traceBeam(slash);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const lastPt = beam.pts[beam.pts.length - 1];

  return (
    <Scene bg="#143036">
      <style>{`
        @keyframes l572-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l572-dash { to { stroke-dashoffset: -28; } }
        @keyframes l572-tw { 0%,100% { opacity: .95; } 50% { opacity: .35; } }
        @keyframes l572-burst { 0% { transform: scale(.4); opacity: 1; } 100% { transform: scale(3.4); opacity: 0; } }
        @keyframes l572-spark { 0% { transform: scale(0); opacity: 1; } 100% { transform: scale(1.7); opacity: 0; } }
        @keyframes l572-cg { 0%,100% { opacity: .25; } 50% { opacity: .55; } }
        @keyframes l572-deco { 0%,100% { opacity: .2; } 50% { opacity: .5; } }
        @keyframes l572-flame { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.2); } }
      `}</style>

      {/* crystal cave scenery + beam */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <filter id="l572-beamGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#FFD154" floodOpacity="0.9" />
            </filter>
            <linearGradient id="l572-silver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E8EEF2" />
              <stop offset="0.55" stopColor="#AFC0CC" />
              <stop offset="1" stopColor="#DDE6EC" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#24484F" stroke="#B87333" strokeWidth="7" />
          {/* stalactites */}
          {[
            [108, 44],
            [300, 58],
            [480, 36],
            [660, 62],
            [796, 34],
            [204, 26],
            [576, 24],
          ].map(([x, d], i) => (
            <path key={`st${i}`} d={`M${x - 14},12 L${x},${12 + d} L${x + 14},12 Z`} fill="#1B333A" />
          ))}
          {/* decorative glowing crystals */}
          <g>
            <path d="M56,436 L64,414 L74,436 Z" fill="#4FA3A5" stroke="#2E6E70" strokeWidth="2.5" />
            <path d="M78,438 L86,420 L94,438 Z" fill="#B39DDB" stroke="#7E57C2" strokeWidth="2.5" />
            <circle cx="74" cy="424" r="16" fill="#7FDBDA" style={{ animation: "l572-deco 2.4s ease-in-out infinite" }} />
            <path d="M824,438 L832,416 L842,438 Z" fill="#4FA3A5" stroke="#2E6E70" strokeWidth="2.5" />
            <path d="M844,438 L852,422 L860,438 Z" fill="#B39DDB" stroke="#7E57C2" strokeWidth="2.5" />
            <circle cx="842" cy="426" r="16" fill="#B39DDB" style={{ animation: "l572-deco 2.8s ease-in-out infinite" }} />
          </g>
          {/* playfield grid */}
          {Array.from({ length: COLS + 1 }, (_, cidx) => (
            <line key={`gx${cidx}`} x1={OX - CW / 2 + cidx * CW} y1={OY - CH / 2} x2={OX - CW / 2 + cidx * CW} y2={OY + (ROWS - 1) * CH + CH / 2} stroke="#2F5B66" strokeWidth="2" opacity="0.7" />
          ))}
          {Array.from({ length: ROWS + 1 }, (_, ri) => (
            <line key={`gy${ri}`} x1={OX - CW / 2} y1={OY - CH / 2 + ri * CH} x2={OX + (COLS - 1) * CW + CW / 2} y2={OY - CH / 2 + ri * CH} stroke="#2F5B66" strokeWidth="2" opacity="0.7" />
          ))}
          {/* torch (beam source) */}
          <circle cx="90" cy="58" r="19" fill="rgba(255,183,77,.3)" />
          <rect x="83" y="64" width="14" height="18" rx="4" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="2.5" />
          <path d="M90,40 C99,50 101,58 90,65 C79,58 81,50 90,40 Z" fill="#FFB74D" stroke="#E8935C" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l572-flame 1.1s ease-in-out infinite" }} />
          <path d="M90,50 C95,55 96,59 90,63 C84,59 85,55 90,50 Z" fill="#FFE082" />
          {/* the beam */}
          {beam.pts.length >= 2 && (
            <polyline
              points={beam.pts.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke="#FFD154"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="16 12"
              filter="url(#l572-beamGlow)"
              style={{ animation: "l572-dash .6s linear infinite" }}
            />
          )}
          {/* sparkles at each bounce */}
          {beam.hits.map((h, i) => (
            <circle key={`bs${i}`} cx={h.x} cy={h.y} r="5" fill="#FFFFFF" stroke="#C9A227" strokeWidth="1.5" style={{ animation: "l572-tw .8s ease-in-out infinite" }} />
          ))}
          {/* gray fizzle where the beam dies at the boundary */}
          {!beam.reached && lastPt && (
            <g>
              <circle cx={lastPt.x} cy={lastPt.y} r="5.5" fill="#8FA3AB" opacity="0.9" />
              <circle cx={lastPt.x} cy={lastPt.y} r="10" fill="none" stroke="#8FA3AB" strokeWidth="2" opacity="0.4" />
            </g>
          )}
          {/* the crystal */}
          <ellipse cx={CRYSTAL.x} cy={CRYSTAL.y + 26} rx="28" ry="8" fill="#163036" />
          <circle cx={CRYSTAL.x} cy={CRYSTAL.y - 4} r="32" fill="#FFD154" style={ignited ? { animation: "l572-cg 1.2s ease-in-out infinite" } : undefined} />
          <path
            d={`M${CRYSTAL.x},${CRYSTAL.y - 30} L${CRYSTAL.x + 18},${CRYSTAL.y - 12} L${CRYSTAL.x + 12},${CRYSTAL.y + 22} L${CRYSTAL.x - 12},${CRYSTAL.y + 22} L${CRYSTAL.x - 18},${CRYSTAL.y - 12} Z`}
            fill="#B39DDB"
            stroke="#7E57C2"
            strokeWidth="4"
            strokeLinejoin="round"
            style={ignited ? { filter: "drop-shadow(0 0 10px #FFD154)" } : undefined}
          />
          <path d={`M${CRYSTAL.x},${CRYSTAL.y - 30} L${CRYSTAL.x},${CRYSTAL.y + 22} M${CRYSTAL.x - 18},${CRYSTAL.y - 12} L${CRYSTAL.x},${CRYSTAL.y} L${CRYSTAL.x + 18},${CRYSTAL.y - 12}`} stroke="#9575CD" strokeWidth="2.5" fill="none" />
          <path d={`M${CRYSTAL.x - 8},${CRYSTAL.y - 20} L${CRYSTAL.x - 4},${CRYSTAL.y - 8}`} stroke="#E1D9F5" strokeWidth="3" strokeLinecap="round" />
          {/* ignition burst */}
          {ignited && (
            <>
              <circle cx={CRYSTAL.x} cy={CRYSTAL.y} r="14" fill="none" stroke="#FFD154" strokeWidth="6" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l572-burst .8s ease-out both" }} />
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i * Math.PI) / 4;
                return (
                  <circle
                    key={`bsp${i}`}
                    cx={CRYSTAL.x + Math.cos(a) * 30}
                    cy={CRYSTAL.y + Math.sin(a) * 30}
                    r="5"
                    fill={BURST_COLORS[i % 4]}
                    style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l572-spark .7s ${i * 60}ms ease-out both` }}
                  />
                );
              })}
            </>
          )}
        </svg>
      </div>

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #B87333", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "آینه‌ها را بچرخان و نور را به کریستال برسان" : "Turn the mirrors; light the crystal"}
        </span>
      </div>

      {/* mirror rotation buttons */}
      {MIRRORS.map((m, i) => (
        <button
          type="button"
          key={`mir${i}`}
          onClick={() => toggleMirror(i)}
          disabled={frozen}
          aria-label={fa ? `آینه ${num(i + 1, "fa")}` : `Mirror ${i + 1}`}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(OX + m.c * CW)}%`,
            top: `${pctY(OY + m.r * CH)}%`,
            width: 56,
            height: 56,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            borderRadius: 16,
            cursor: frozen ? "default" : "pointer",
            animation: hl && i === 0 ? "l572-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <svg
            viewBox="-30 -30 60 60"
            width="56"
            height="56"
            style={{ transform: `rotate(${slash[i] ? -45 : 45}deg)`, transition: "transform .35s ease", display: "block" }}
            aria-hidden
          >
            <rect x="-24" y="-8" width="48" height="16" rx="8" fill="url(#l572-silver)" stroke="#5E6E7E" strokeWidth="3" />
            <line x1="-12" y1="-3" x2="8" y2="-3" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
          </svg>
        </button>
      ))}

      {/* torch + crystal tap guards */}
      <button
        type="button"
        onClick={() => !frozen && wrong(ONLY_MIRRORS)}
        disabled={frozen}
        aria-label={fa ? "مشعل" : "Torch"}
        className="absolute block border-0 bg-transparent p-0"
        style={{ left: `${pctX(90)}%`, top: `${pctY(56)}%`, transform: "translate(-50%, -50%)", width: 48, height: 52, zIndex: 22, cursor: frozen ? "default" : "pointer" }}
      />
      <button
        type="button"
        onClick={() => !frozen && wrong(ONLY_MIRRORS)}
        disabled={frozen}
        aria-label={fa ? "کریستال" : "Crystal"}
        className="absolute block border-0 bg-transparent p-0"
        style={{ left: `${pctX(CRYSTAL.x)}%`, top: `${pctY(CRYSTAL.y)}%`, transform: "translate(-50%, -50%)", width: 64, height: 74, zIndex: 22, cursor: frozen ? "default" : "pointer" }}
      />

      {/* toast bubble */}
      {toast && toast.fa && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9E4E8]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کریستال با نورِ هر پنج آینه روشن شد!"
              : "The crystal blazes with light from all five mirrors!"
            : fa
              ? "آینه‌ها را بچرخان تا نور به کریستال برسد."
              : "Rotate the mirrors until the light reaches the crystal."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کریستال روشن شد!" : "The crystal lights up!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
