"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 596 — The Sign Grid («جدول نشانه‌ها»). DOCX (596):            */
/* «صفحه‌ای با ۱۶ خانه وجود دارد؛ باید چهار علامت یکسان در هر ردیف و   */
/* ستون قرار بگیرند.» solution: «علامت‌ها را مثل یک جدول لاتین مرتب    */
/* کن؛ در هر ردیف و ستون هر علامت فقط یک بار قرار بگیرد.»             */
/* Mechanic: Latin-Square Sign Placement (special).                   */
/* SCENE: dark study wall (#2E2233) above a wooden table; a 4×4 grid  */
/* of 62×62 cells (12px gap) at scene (300,46). The locked diagonal   */
/* is pre-filled: star / moon / leaf / drop with a gold corner lock   */
/* dot. A wooden tray at the bottom holds four chips (sign icon +     */
/* count badge with num()); counts start at 3 each.                   */
/* PLAY: drag a chip (its own useDragMove; ghost follows). On release */
/* the nearest EMPTY cell center within 80px is picked; if the sign   */
/* already exists in that row or column → REJECT (cell shakes, toast  */
/* «در این ردیف یا ستون تکراری است!»), else the sign is placed        */
/* (count−1, sfx.pop). Tapping a placed non-locked sign returns it to */
/* the tray (+1, sfx.tick). When all 16 cells are filled → formal     */
/* Latin validation (each sign once per row and column) → win.        */
/* onProgress: 0.3 first placement, 0.7 at 8 placed, 1 on win.        */
/* hintPulse: the first empty cell + the first valid tray chip for it */
/* both pulse gold (l596-hint).                                       */
/* DIFFERS from lights-out flipping and tap-grid games: Latin-square  */
/* uniqueness placement with drag-from-tray.                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#C9A0DC", "#7FD8A0", "#7FD8CF"];

type Sym = "star" | "moon" | "leaf" | "drop";
type Grid = Array<Array<Sym | null>>;
type Counts = Record<Sym, number>;

const SYMS: Sym[] = ["star", "moon", "leaf", "drop"];
const SIGN_FA: Record<Sym, string> = { star: "ستاره", moon: "ماه", leaf: "برگ", drop: "قطره" };
const SIGN_EN: Record<Sym, string> = { star: "star", moon: "moon", leaf: "leaf", drop: "drop" };

/* cell geometry (scene units) */
const CELL = 62;
const GAP = 12;
const STEP = CELL + GAP; // 74
const GRID_X = 300;
const GRID_Y = 46;
const GRID_SIZE = 4 * CELL + 3 * GAP; // 284

/* a completed Latin square honoring the locked diagonal (for revisits) */
const SOLVED_GRID: Grid = [
  ["star", "leaf", "drop", "moon"],
  ["drop", "moon", "star", "leaf"],
  ["moon", "drop", "leaf", "star"],
  ["leaf", "star", "moon", "drop"],
];

const CHIP_X = [135, 320, 505, 690];
const CHIP_Y = 424;
const DROP_RADIUS = 80;

const DUP_TOAST = { fa: "در این ردیف یا ستون تکراری است!", en: "Duplicate in that row or column!" };

function startGrid(): Grid {
  return [
    ["star", null, null, null],
    [null, "moon", null, null],
    [null, null, "leaf", null],
    [null, null, null, "drop"],
  ];
}
function zeroCounts(): Counts {
  return { star: 0, moon: 0, leaf: 0, drop: 0 };
}
function freshCounts(): Counts {
  return { star: 3, moon: 3, leaf: 3, drop: 3 };
}

function SignIcon({ s, size = 30 }: { s: Sym; size?: number | string }) {
  if (s === "star") {
    return (
      <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
        <path d="M15,2 L17.9,10 L26.5,10.5 L19.8,15.6 L22,23.8 L15,19.2 L8,23.8 L10.2,15.6 L3.5,10.5 L12.1,10 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (s === "moon") {
    return (
      <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
        <path d="M20,3 a12.5,12.5 0 1 0 7,22.5 a15,15 0 0 1 -7,-22.5" fill="#C9A0DC" stroke="#7C5BA6" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="22" cy="8" r="1.6" fill="#FFFDF5" />
        <circle cx="25" cy="13" r="1.2" fill="#FFFDF5" />
      </svg>
    );
  }
  if (s === "leaf") {
    return (
      <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
        <path d="M15,27 C6,21 6,10 15,3 C24,10 24,21 15,27 Z" fill="#7FD8A0" stroke="#3E8F62" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M15,6 L15,26" stroke="#3E8F62" strokeWidth="2" strokeLinecap="round" />
        <path d="M15,12 L20,9 M15,17 L21,14 M15,12 L10,9 M15,17 L9,14" stroke="#3E8F62" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
      <path d="M15,3 C15,3 6,15 6,19.5 A9,9 0 0 0 24,19.5 C24,15 15,3 15,3 Z" fill="#7FD8CF" stroke="#3E8FA0" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="12" cy="19" rx="2.6" ry="3.6" fill="#FFFDF5" opacity="0.6" />
    </svg>
  );
}

function rowHas(g: Grid, s: Sym, r: number): boolean {
  return g[r].includes(s);
}
function colHas(g: Grid, s: Sym, c: number): boolean {
  return g[0][c] === s || g[1][c] === s || g[2][c] === s || g[3][c] === s;
}
function allDistinct(cells: Array<Sym | null>): boolean {
  if (cells.some((v) => v === null)) return false;
  return new Set<Sym>(cells as Sym[]).size === 4;
}
function isLatin(g: Grid): boolean {
  for (let k = 0; k < 4; k++) {
    if (!allDistinct(g[k])) return false;
    if (!allDistinct([g[0][k], g[1][k], g[2][k], g[3][k]])) return false;
  }
  return true;
}

export default function Level596({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [grid, setGrid] = useState<Grid>(() => (solved ? SOLVED_GRID : startGrid()));
  const [counts, setCounts] = useState<Counts>(() => (solved ? zeroCounts() : freshCounts()));
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [shakeCell, setShakeCell] = useState<{ r: number; c: number } | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const frozenRef = useRef(false);
  const prog30Ref = useRef(false);
  const prog70Ref = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    frozenRef.current = solved || celebrate;
  }, [solved, celebrate]);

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
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function handleChipDrop(i: number, d: { everMoved: boolean }, api: { reset: () => void }) {
    if (!d.everMoved || frozenRef.current) {
      api.reset();
      return;
    }
    /* read the ghost's final client box BEFORE any state flush */
    const rect = chipRefs.current[i]?.getBoundingClientRect();
    api.reset();
    const gr = gridRef.current?.getBoundingClientRect();
    if (!rect || !gr) return;
    const gcx = rect.left + rect.width / 2;
    const gcy = rect.top + rect.height / 2;
    let best: { r: number; c: number; dist: number } | null = null;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] !== null) continue;
        const ccx = gr.left + ((c * STEP + CELL / 2) / GRID_SIZE) * gr.width;
        const ccy = gr.top + ((r * STEP + CELL / 2) / GRID_SIZE) * gr.height;
        const dist = Math.hypot(gcx - ccx, gcy - ccy);
        if (dist <= DROP_RADIUS && (best === null || dist < best.dist)) best = { r, c, dist };
      }
    }
    if (best === null) return; /* released far from the grid → snap back silently */
    const sym = SYMS[i];
    if (rowHas(grid, sym, best.r) || colHas(grid, sym, best.c)) {
      setShakeCell({ r: best.r, c: best.c });
      timers.current.push(window.setTimeout(() => setShakeCell(null), 700));
      wrong(DUP_TOAST);
      return;
    }
    const next = grid.map((row) => row.slice());
    next[best.r][best.c] = sym;
    setGrid(next);
    setCounts((prev) => ({ ...prev, [sym]: prev[sym] - 1 }));
    sfx.pop();
    const placedNow = next.flat().filter((v) => v !== null).length - 4; /* 4 locked diagonal */
    if (!prog30Ref.current) {
      prog30Ref.current = true;
      onProgress(0.3);
    }
    if (placedNow >= 8 && !prog70Ref.current) {
      prog70Ref.current = true;
      onProgress(0.7);
    }
    if (placedNow >= 12 && isLatin(next)) {
      sfx.whoosh();
      timers.current.push(window.setTimeout(() => win(), 500));
    }
  }

  const drag0 = useDragMove((d, api) => handleChipDrop(0, d, api));
  const drag1 = useDragMove((d, api) => handleChipDrop(1, d, api));
  const drag2 = useDragMove((d, api) => handleChipDrop(2, d, api));
  const drag3 = useDragMove((d, api) => handleChipDrop(3, d, api));
  const drags = [drag0, drag1, drag2, drag3];

  function removeSign(r: number, c: number) {
    if (frozenRef.current || r === c) return;
    const sym = grid[r][c];
    if (!sym) return;
    const next = grid.map((row) => row.slice());
    next[r][c] = null;
    setGrid(next);
    setCounts((prev) => ({ ...prev, [sym]: prev[sym] + 1 }));
    sfx.tick();
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  /* hint: first empty cell (row-major) + first valid chip for it */
  let hintCell: { r: number; c: number } | null = null;
  for (let r = 0; r < 4 && hintCell === null; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === null) {
        hintCell = { r, c };
        break;
      }
    }
  }
  let hintSym: Sym | null = null;
  if (hl && hintCell) {
    hintSym = SYMS.find((s) => counts[s] > 0 && !rowHas(grid, s, hintCell.r) && !colHas(grid, s, hintCell.c)) ?? null;
  }
  const hintChipIdx = hintSym ? SYMS.indexOf(hintSym) : -1;

  return (
    <Scene bg="#2E2233">
      <style>{`
        @keyframes l596-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l596-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>

      {/* study wall + wooden table + tray */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2233" stroke="#1A1420" strokeWidth="7" />
          {/* faint wall panels */}
          <rect x="40" y="34" width="220" height="270" rx="12" fill="#372A3D" opacity="0.6" />
          <rect x="650" y="50" width="200" height="240" rx="12" fill="#372A3D" opacity="0.6" />
          {/* left shelf with books */}
          <rect x="70" y="168" width="130" height="9" rx="3" fill="#4E3A5C" />
          <rect x="70" y="240" width="130" height="9" rx="3" fill="#4E3A5C" />
          {[[78, 140, 14, 28, "#55415F"], [96, 146, 12, 22, "#6E4A62"], [112, 138, 15, 30, "#4E3A5C"], [132, 144, 12, 24, "#7A3A5C"], [84, 214, 13, 26, "#6E4A62"], [102, 218, 11, 22, "#55415F"], [118, 212, 14, 28, "#7A3A5C"]].map(([bx, by, bw, bh, bc], k) => (
            <rect key={`sb${k}`} x={bx as number} y={by as number} width={bw as number} height={bh as number} rx="2" fill={bc as string} />
          ))}
          {/* right tapestry with a moon */}
          <rect x="686" y="70" width="140" height="170" rx="10" fill="#4E3A5C" stroke="#372A3D" strokeWidth="5" />
          <path d="M770,110 a26,26 0 1 0 18,44 a21,21 0 0 1 -18,-44" fill="#C9A0DC" opacity="0.85" />
          <path d="M700,220 H812" stroke="#372A3D" strokeWidth="5" />
          {/* wooden table */}
          <rect x="8" y="336" width="884" height="118" fill="#7A4A26" />
          <rect x="8" y="330" width="884" height="16" rx="7" fill="#9A6434" />
          <line x1="8" y1="380" x2="892" y2="380" stroke="#6B3E1E" strokeWidth="3" opacity="0.55" />
          <line x1="8" y1="414" x2="892" y2="414" stroke="#6B3E1E" strokeWidth="3" opacity="0.55" />
          {/* the tray */}
          <rect x="60" y="394" width="780" height="58" rx="14" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="5" />
          {CHIP_X.map((cx) => (
            <rect key={`sl${cx}`} x={cx - 46} y="400" width="92" height="46" rx="10" fill="none" stroke="#5E3A1C" strokeWidth="3" strokeDasharray="8 6" opacity="0.8" />
          ))}
          <circle cx="84" cy="423" r="7" fill="none" stroke="#5E3A1C" strokeWidth="4" />
          <circle cx="816" cy="423" r="7" fill="none" stroke="#5E3A1C" strokeWidth="4" />
        </svg>
      </div>

      {/* the 4×4 grid */}
      <div
        ref={gridRef}
        className="absolute"
        style={{
          left: `${pctX(GRID_X)}%`,
          top: `${pctY(GRID_Y)}%`,
          width: `${(GRID_SIZE / 900) * 96}%`,
          height: `${(GRID_SIZE / 460) * 96}%`,
          zIndex: 24,
        }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            const locked = r === c;
            const shaking = shakeCell !== null && shakeCell.r === r && shakeCell.c === c;
            const hinted = hl && hintCell !== null && hintCell.r === r && hintCell.c === c;
            return (
              <div
                key={`cl${r}-${c}`}
                className="absolute flex items-center justify-center"
                style={{
                  left: `${((c * STEP) / GRID_SIZE) * 100}%`,
                  top: `${((r * STEP) / GRID_SIZE) * 100}%`,
                  width: `${(CELL / GRID_SIZE) * 100}%`,
                  height: `${(CELL / GRID_SIZE) * 100}%`,
                  borderRadius: 12,
                  background: "rgba(255,248,225,0.14)",
                  border: "2px solid rgba(255,248,225,0.35)",
                  animation: shaking ? "l596-shake .45s ease both" : undefined,
                  outline: hinted ? "3px dashed #FFD154" : undefined,
                  outlineOffset: 2,
                  boxShadow: hinted ? "0 0 14px rgba(255,209,84,.65)" : undefined,
                }}
              >
                {val !== null && locked && (
                  <div className="flex h-full w-full items-center justify-center" aria-hidden>
                    <SignIcon s={val} size="58%" />
                    <span className="absolute" style={{ top: 3, right: 3, width: 9, height: 9, borderRadius: 999, background: "#FFD154", border: "2px solid #C9A227" }} />
                  </div>
                )}
                {val !== null && !locked && (
                  <button
                    type="button"
                    onClick={() => removeSign(r, c)}
                    disabled={frozen}
                    aria-label={fa ? `برداشتن ${SIGN_FA[val]}` : `remove ${SIGN_EN[val]}`}
                    className="flex h-full w-full items-center justify-center border-0 bg-transparent p-0"
                    style={{ cursor: frozen ? "default" : "pointer", borderRadius: 12 }}
                  >
                    <SignIcon s={val} size="58%" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* the four tray chips */}
      {SYMS.map((s, i) => {
        const dg = drags[i];
        const isDrag = dg.dragging && !frozen;
        const count = counts[s];
        const out = count <= 0;
        return (
          <button
            key={`ch${s}`}
            type="button"
            ref={(el) => {
              chipRefs.current[i] = el;
            }}
            {...dg.bind}
            onPointerDown={(e) => {
              if (!frozenRef.current && count > 0) dg.bind.onPointerDown(e);
            }}
            disabled={frozen || out}
            aria-label={fa ? `کشیدن ${SIGN_FA[s]}` : `drag ${SIGN_EN[s]}`}
            className="absolute flex items-center justify-center gap-1 border-0 p-0"
            style={{
              left: `${pctX(CHIP_X[i])}%`,
              top: `${pctY(CHIP_Y)}%`,
              width: "9.2%",
              height: "8.3%",
              transform: `translate(calc(-50% + ${isDrag ? dg.x : 0}px), calc(-50% + ${isDrag ? dg.y : 0}px))${isDrag ? " scale(1.15)" : ""}`,
              zIndex: isDrag ? 46 : 22,
              opacity: out ? 0.45 : isDrag ? 0.72 : 1,
              background: "#FFF3CD",
              border: "2.5px solid #C9A227",
              borderRadius: 999,
              boxShadow: "0 3px 0 rgba(0,0,0,.3)",
              cursor: frozen || out ? "default" : isDrag ? "grabbing" : "grab",
              touchAction: "none",
              transition: isDrag ? "none" : "transform .3s ease",
              animation: hl && hintChipIdx === i ? "l596-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <SignIcon s={s} size={20} />
            <span className="rounded-full px-1.5 text-[10px] font-black" style={{ background: "#E0A62B", border: "2px solid #C9A227", color: "#5E3A1C" }}>
              {num(count, fa ? "fa" : "en")}
            </span>
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "جدول لاتین کامل شد؛ هر نشانه یک بار در هر ردیف و ستون!"
              : "Latin square complete — each sign once per row and column!"
            : fa
              ? "نشانه‌ها را از سینی بکش؛ هر نشانه در هر ردیف و هر ستون فقط یک بار."
              : "Drag signs from the tray; each sign only once per row and column."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #7A4A26", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جدول لاتین کامل شد!" : "Latin square complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
