"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 575 — The No-Return Path («مسیر بی‌بازگشت»). DOCX (575):        */
/* «یک صفحه با ۹ خانه وجود دارد؛ باید همه خانه‌ها را بدون عبور دوباره   */
/* روشن کنی» — solution: draw ONE continuous path that passes through  */
/* all 9 cells of a 3×3 lantern garden without ever revisiting a cell. */
/* Mechanic: All-Cells No-Revisit Trace (medium).                       */
/* SCENE: night garden (#122E26 outer, #1B4034 inner frame with #7CB56B */
/* stroke), pale cratered moon top-left, 3 drifting fireflies, grass    */
/* tufts along the bottom. Grid: 9 lantern cells (86×86 rx20, ring      */
/* handle on top), centers x∈{330,450,570}, y∈{130,225,320}; grid box   */
/* x 287..613, y 87..363. Cell states: dim body #33584D + #5A6E5A       */
/* flame → in current path: warm half-lit #8A6B2F + #FFD154 flame →     */
/* committed/won: full glow #FFD154 stroke #E0A62B + white flame.       */
/* INTERACTION: one transparent HTML overlay div over the grid box      */
/* (touch-action:none) + window pointermove/pointerup listeners while   */
/* drawing; cells hit-tested in SVG coords via sceneRef→toSvg. An       */
/* unvisited orthogonally-adjacent cell (|dc|+|dr|===1) extends the     */
/* gold thread (drag OR tap-by-tap, sfx.tick); touching an OLDER cell   */
/* = brief red flash, no mistake counted; non-adjacent unvisited cells  */
/* are ignored. Pointerup: 9 cells → staggered full light-up            */
/* (l575-lightup, delay i*90ms in path order) then win() ~1s later;     */
/* a dragged-but-short release → "path incomplete" mistake + 500ms      */
/* fade reset of the thread. Progress line = dashed #FFD154 polyline    */
/* through visited centers with l575-dash crawl.                        */
/* onProgress(.5) the first time the path reaches 4 cells; win() → 1.   */
/* Counter chip «فانوس‌ها: X از ۹» updates live under the grid.          */
/* hintPulse: the top-left lantern cell (l575-hint box-shadow pulse).   */
/* DIFFERS from L572 mirror-beam routing and every maze/pipe/heat       */
/* tracer (L511 etc.): a free-start Hamiltonian walk — ANY cell may     */
/* begin, there are no walls or fixed endpoints, the single binding     */
/* rule is "never step on a lantern twice".                             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#2A5C5A", "#FFD154", "#7CB56B", "#E0A62B"];

/* 3×3 lantern grid: idx = r*3 + c */
const GX = [330, 450, 570];
const GY = [130, 225, 320];
const CELLS = GY.flatMap((y, r) => GX.map((x) => ({ x, y })));

/** canonical demo path (snake) used when the level is already solved */
const SNAKE = [0, 1, 2, 5, 4, 3, 6, 7, 8];

const GRID_L = 287; // 330 - 43
const GRID_T = 87; // 130 - 43
const GRID_R = 613; // 570 + 43
const GRID_B = 363; // 320 + 43

const INCOMPLETE = {
  fa: `مسیر ناتمام بود! هر ${num(9, "fa")} فانوس را روشن کن.`,
  en: `The path is incomplete! Light all ${num(9, "en")} lanterns.`,
};

/** which lantern (if any) contains an SVG point */
function cellAt(x: number, y: number): number {
  const c = Math.round((x - GX[0]) / 120);
  const r = Math.round((y - GY[0]) / 95);
  if (c < 0 || c > 2 || r < 0 || r > 2) return -1;
  if (Math.abs(x - GX[c]) > 43 || Math.abs(y - GY[r]) > 43) return -1;
  return r * 3 + c;
}

/** orthogonal (4-directional) adjacency between two cell indexes */
function adjacent(a: number, b: number): boolean {
  const ca = a % 3;
  const ra = Math.floor(a / 3);
  const cb = b % 3;
  const rb = Math.floor(b / 3);
  return Math.abs(ca - cb) + Math.abs(ra - rb) === 1;
}

export default function Level575({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [path, setPath] = useState<number[]>(() => (solved ? SNAKE : []));
  const pathRef = useRef<number[]>(solved ? SNAKE : []);
  const [wonLit, setWonLit] = useState(() => solved);
  const [fading, setFading] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const drawingRef = useRef(false);
  const movedRef = useRef(false);
  const downXY = useRef<{ x: number; y: number } | null>(null);
  const [flashCell, setFlashCell] = useState(-1);
  const flashRef = useRef(-1);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const everProgressRef = useRef(false);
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

  function toSvg(clientX: number, clientY: number) {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  /** brief red flash on a revisited lantern (no mistake counted) */
  function flash(idx: number) {
    if (flashRef.current === idx) return;
    flashRef.current = idx;
    setFlashCell(idx);
    timers.current.push(
      window.setTimeout(() => {
        flashRef.current = -1;
        setFlashCell(-1);
      }, 300)
    );
  }

  /** append a lantern to the no-revisit thread */
  function extendPath(idx: number) {
    const next = [...pathRef.current, idx];
    pathRef.current = next;
    setPath(next);
    sfx.tick();
    if (!everProgressRef.current && next.length >= 4) {
      everProgressRef.current = true;
      onProgress(0.5);
    }
  }

  /** pointerup: commit a full 9-lantern walk or fail a short drag */
  function finishStroke() {
    drawingRef.current = false;
    setDrawing(false);
    const cur = pathRef.current;
    if (cur.length === 9) {
      sfx.pop();
      setWonLit(true);
      timers.current.push(window.setTimeout(() => win(), 1000));
      return;
    }
    if (!movedRef.current) return; // plain tap: keep building tap-by-tap
    wrong(INCOMPLETE);
    setFading(true);
    timers.current.push(
      window.setTimeout(() => {
        pathRef.current = [];
        setPath([]);
        setFading(false);
      }, 500)
    );
  }

  function onGridDown(e: React.PointerEvent<HTMLDivElement>) {
    if (frozen || wonLit || drawingRef.current) return;
    const p = toSvg(e.clientX, e.clientY);
    const idx = cellAt(p.x, p.y);
    if (idx < 0) return;
    e.preventDefault();
    downXY.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    drawingRef.current = true;
    setDrawing(true);
    const cur = pathRef.current;
    if (cur.length === 0) {
      extendPath(idx); // any lantern may start the walk
      return;
    }
    const last = cur[cur.length - 1];
    if (idx === last) return; // tapping the current lantern: no-op
    if (cur.includes(idx)) {
      flash(idx); // revisit attempt → red flash, no penalty
      return;
    }
    if (adjacent(idx, last)) extendPath(idx); // tap-by-tap extension
    // non-adjacent unvisited → ignored
  }

  // global pointer tracking while a stroke is in progress
  useEffect(() => {
    if (!drawing) return;
    const move = (e: PointerEvent) => {
      const d = downXY.current;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 16) movedRef.current = true;
      const p = toSvg(e.clientX, e.clientY);
      const idx = cellAt(p.x, p.y);
      if (idx < 0) return;
      const cur = pathRef.current;
      if (cur.length === 0) return;
      const last = cur[cur.length - 1];
      if (idx === last) return;
      if (cur.includes(idx)) {
        flash(idx);
        return;
      }
      if (adjacent(idx, last)) extendPath(idx);
    };
    const up = () => finishStroke();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drawing]);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const litCount = wonLit ? 9 : path.length;

  return (
    <Scene bg="#122E26">
      <style>{`
        @keyframes l575-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l575-dash { to { stroke-dashoffset: -24; } }
        @keyframes l575-fly { 0%,100% { transform: translate(0,0); } 25% { transform: translate(10px,-12px); } 50% { transform: translate(-8px,7px); } 75% { transform: translate(7px,9px); } }
        @keyframes l575-glow { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
        @keyframes l575-flash { 0% { opacity: .9; } 100% { opacity: 0; } }
        @keyframes l575-glowin { from { opacity: 0; } to { opacity: 1; } }
        @keyframes l575-lightup { 0% { transform: scale(1); } 45% { transform: scale(1.14); } 100% { transform: scale(1); } }
        @keyframes l575-fadeout { from { opacity: .9; } to { opacity: 0; } }
      `}</style>

      {/* night garden scenery + lantern grid */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1B4034" stroke="#7CB56B" strokeWidth="7" />

          {/* moon (top-left) */}
          <g>
            <circle cx="66" cy="64" r="32" fill="rgba(255,243,205,.16)" style={{ animation: "l575-glow 3s ease-in-out infinite" }} />
            <circle cx="66" cy="64" r="22" fill="#FFF3CD" stroke="#F0E2B6" strokeWidth="2.5" />
            <circle cx="58" cy="58" r="4.5" fill="#F0E2B6" />
            <circle cx="72" cy="70" r="3.5" fill="#F0E2B6" />
            <circle cx="71" cy="53" r="2.5" fill="#F0E2B6" />
          </g>

          {/* drifting fireflies */}
          {[
            { x: 150, y: 150, d: 0 },
            { x: 104, y: 330, d: 0.6 },
            { x: 782, y: 186, d: 1.2 },
          ].map((f, i) => (
            <g
              key={`ff${i}`}
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l575-fly ${2.6 + i * 0.7}s ease-in-out ${f.d}s infinite` }}
            >
              <circle cx={f.x} cy={f.y} r="8" fill="#FFD154" opacity="0.18" />
              <circle cx={f.x} cy={f.y} r="2.6" fill="#FFE792" style={{ animation: `l575-glow ${1.4 + i * 0.3}s ease-in-out infinite` }} />
            </g>
          ))}

          {/* grass tufts */}
          {[78, 152, 232, 318, 412, 508, 596, 682, 762, 838].map((x, i) => (
            <path
              key={`gr${i}`}
              d={`M ${x - 7} 449 Q ${x - 5} 433 ${x - 3} 449 M ${x - 1} 449 Q ${x + 1} 427 ${x + 3} 449 M ${x + 7} 449 Q ${x + 9} 437 ${x + 11} 449`}
              fill="none"
              stroke={i % 2 ? "#2E6B45" : "#3E8E5F"}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}

          {/* the 9 lantern cells */}
          {CELLS.map((cell, i) => {
            const wonIdx = wonLit ? path.indexOf(i) : -1;
            const halfLit = !wonLit && path.includes(i);
            const ringStroke = wonIdx >= 0 ? "#E0A62B" : halfLit ? "#FFD154" : "#5F8A6E";
            const delay = wonIdx >= 0 ? wonIdx * 90 : 0;
            return (
              <g key={`cell${i}`}>
                <circle cx={cell.x} cy={cell.y - 52} r="7" fill="none" stroke={ringStroke} strokeWidth="3" />
                <rect x={cell.x - 43} y={cell.y - 43} width="86" height="86" rx="20" fill="#33584D" stroke="#7CB56B" strokeWidth="2.5" />
                {halfLit && (
                  <>
                    <rect x={cell.x - 43} y={cell.y - 43} width="86" height="86" rx="20" fill="#8A6B2F" />
                    <circle cx={cell.x} cy={cell.y} r="11" fill="rgba(255,209,84,.28)" />
                    <circle cx={cell.x} cy={cell.y} r="6" fill="#FFD154" />
                  </>
                )}
                {wonIdx >= 0 && (
                  <g
                    style={{
                      transformBox: "fill-box",
                      transformOrigin: "center",
                      animation: `l575-glowin .5s ${delay}ms both, l575-lightup .55s ${delay}ms ease`,
                    }}
                  >
                    <rect
                      x={cell.x - 43}
                      y={cell.y - 43}
                      width="86"
                      height="86"
                      rx="20"
                      fill="#FFD154"
                      stroke="#E0A62B"
                      strokeWidth="3"
                      style={{ filter: "drop-shadow(0 0 7px rgba(255,209,84,.85))" }}
                    />
                    <circle cx={cell.x} cy={cell.y} r="11" fill="rgba(255,255,255,.4)" />
                    <circle cx={cell.x} cy={cell.y} r="6.5" fill="#FFFFFF" />
                  </g>
                )}
                {!halfLit && wonIdx < 0 && <circle cx={cell.x} cy={cell.y} r="6" fill="#5A6E5A" />}
                {flashCell === i && (
                  <rect
                    x={cell.x - 43}
                    y={cell.y - 43}
                    width="86"
                    height="86"
                    rx="20"
                    fill="rgba(229,115,115,.35)"
                    stroke="#E57373"
                    strokeWidth="4"
                    style={{ animation: "l575-flash .3s ease both" }}
                  />
                )}
              </g>
            );
          })}

          {/* the gold no-return thread */}
          {path.length >= 2 && (
            <polyline
              points={path.map((i) => `${CELLS[i].x},${CELLS[i].y}`).join(" ")}
              fill="none"
              stroke="#FFD154"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
              strokeDasharray="14 10"
              style={{
                filter: "drop-shadow(0 0 5px rgba(255,209,84,.55))",
                animation: fading ? "l575-fadeout .5s ease both" : "l575-dash .55s linear infinite",
              }}
            />
          )}
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #7CB56B", color: "#274d1f" }} dir={fa ? "rtl" : "ltr"}>
            {fa
              ? `مسیر پیوسته‌ای بکش که هر ${num(9, "fa")} فانوس را بدون تکرار روشن کند`
              : `Draw one continuous path through all ${num(9, "en")} lanterns without revisiting`}
          </span>
        </div>
      )}

      {/* live lantern counter chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "71.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2.5 py-1 text-[10.5px] font-black" style={{ background: "#FFF3CD", border: "2px solid #7CB56B", color: "#274d1f" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `فانوس‌ها: ${num(litCount, "fa")} از ${num(9, "fa")}` : `Lanterns: ${num(litCount, "en")} of ${num(9, "en")}`}
        </span>
      </div>

      {/* transparent input overlay over the 3×3 grid box */}
      <div
        role="group"
        aria-label={fa ? "شبکه ۹ فانوس" : "Grid of nine lanterns"}
        onPointerDown={onGridDown}
        className="absolute"
        style={{
          left: `${pctX(GRID_L)}%`,
          top: `${pctY(GRID_T)}%`,
          width: `${pctX(GRID_R) - pctX(GRID_L)}%`,
          height: `${pctY(GRID_B) - pctY(GRID_T)}%`,
          zIndex: 22,
          touchAction: "none",
          borderRadius: 20,
          cursor: frozen || wonLit ? "default" : "pointer",
        }}
      />

      {/* hint pulse: top-left lantern */}
      {hl && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(330)}%`,
            top: `${pctY(130)}%`,
            width: 96,
            height: 96,
            transform: "translate(-50%, -50%)",
            borderRadius: 22,
            zIndex: 24,
            animation: "l575-hint 1.1s ease-in-out infinite",
          }}
          aria-hidden
        />
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "81%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#CFE8D6]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "مسیرت هوشمندانه و بی‌بازگشت بود!"
              : "Your path was clever — it never doubled back!"
            : fa
              ? "از یک فانوس شروع کن و مسیر را ادامه بده."
              : "Start from one lantern and keep the path going."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #7CB56B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `هر ${num(9, "fa")} فانوس روشن شد!` : "All nine lanterns are lit!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#2A5C5A" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
