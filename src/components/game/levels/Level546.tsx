"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 546 — The Domino Chessboard («دومینو و شطرنج»). DOCX (546):    */
/* «صفحهٔ شطرنج؛ دو گوشهٔ مخالف حذف شوند — با دومینو پوشانده می‌شود؟»    */
/* answer: NO — the two opposite corners are the SAME color, so the    */
/* 30/32 color balance breaks and every domino (1 light + 1 dark)      */
/* can never cover the last two squares.                               */
/* Mechanic: Drag-Domino Tiling Attempt (medium). Final Trial.         */
/* SCENE: 8×8 board with two opposite corners cut out; a domino stack  */
/* on the right; two verdict chips at the bottom.                      */
/* INTERACTION: drag dominoes from the stack onto adjacent empty cell  */
/* pairs (nearest-pair snap). Then answer with the «نمی‌شود!» chip.    */
/* WIN: leftover squares flash red + banner + confetti. hintPulse:     */
/* the domino stack.                                                   */
/* DIFFERS from every tiling/cover level before: impossibility-proof   */
/* play — the goal is to PROVE it fails, not to finish the board.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const CELL = 26;
const BX = 110;
const BY = 74;
const SNAP_R = 50;
const TOTAL_DOMINOES = 6;
const REMOVED = [0, 63]; /* top-left + bottom-right — same (r+c) parity */

const cellRC = (i: number) => ({ r: Math.floor(i / 8), c: i % 8 });
const cellXY = (i: number) => {
  const { r, c } = cellRC(i);
  return { x: BX + c * CELL, y: BY + r * CELL };
};
const cellMid = (i: number) => {
  const p = cellXY(i);
  return { x: p.x + CELL / 2, y: p.y + CELL / 2 };
};

export default function Level546({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [occ, setOcc] = useState<number[]>(() => {
    const base = new Array<number>(64).fill(-1);
    REMOVED.forEach((i) => (base[i] = -2));
    if (solved) {
      /* prefill a plausible partial cover so the solved board looks lived-in */
      const pairs = [
        [1, 2], [3, 4], [9, 17], [10, 11], [12, 20], [13, 14],
        [19, 27], [21, 22], [23, 24], [25, 33], [26, 34], [35, 36],
        [37, 38], [39, 47], [45, 46],
      ];
      pairs.forEach((p, id) => {
        base[p[0]] = id;
        base[p[1]] = id;
      });
    }
    return base;
  });
  const [placedCount, setPlacedCount] = useState(() => (solved ? 15 : 0));
  const [remaining, setRemaining] = useState(() => (solved ? 0 : TOTAL_DOMINOES));
  const [dragging, setDragging] = useState(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [reveal, setReveal] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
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

  function candidates(): Array<{ a: number; b: number; cx: number; cy: number }> {
    const out: Array<{ a: number; b: number; cx: number; cy: number }> = [];
    for (let i = 0; i < 64; i++) {
      if (occ[i] !== -1) continue;
      const { r, c } = cellRC(i);
      const nb = [c < 7 ? i + 1 : -1, r < 7 ? i + 8 : -1];
      nb.forEach((j) => {
        if (j >= 0 && occ[j] === -1) {
          const mi = cellMid(i);
          const mj = cellMid(j);
          out.push({ a: i, b: j, cx: (mi.x + mj.x) / 2, cy: (mi.y + mj.y) / 2 });
        }
      });
    }
    return out;
  }

  function startDrag() {
    if (solved || celebrate || remaining <= 0) return;
    sfx.tick();
    setDragging(true);
  }

  function onMove(e: React.PointerEvent) {
    if (!dragging) return;
    setGhost(toSvg(e.clientX, e.clientY));
  }

  function onUp(e: React.PointerEvent) {
    if (!dragging) return;
    setDragging(false);
    const p = toSvg(e.clientX, e.clientY);
    setGhost(null);
    let best: { a: number; b: number; cx: number; cy: number } | null = null;
    let bd = SNAP_R;
    candidates().forEach((cnd) => {
      const d = Math.hypot(cnd.cx - p.x, cnd.cy - p.y);
      if (d < bd) {
        bd = d;
        best = cnd;
      }
    });
    if (!best) return;
    const hit = best as { a: number; b: number; cx: number; cy: number };
    const id = placedCount;
    setOcc((o) => {
      const next = [...o];
      next[hit.a] = id;
      next[hit.b] = id;
      return next;
    });
    setPlacedCount((n) => n + 1);
    setRemaining((n) => n - 1);
    sfx.pop();
    if (!solved) onProgress(Math.min(0.7, ((placedCount + 1) / TOTAL_DOMINOES) * 0.7));
  }

  function verdict(ok: boolean) {
    if (solved || celebrate) return;
    if (ok) {
      setReveal(true);
      sfx.pop();
      timers.current.push(window.setTimeout(() => win(), 850));
    } else {
      wrong({
        fa: "امتحان کن! هر دومینو یک خانهٔ روشن و یک خانهٔ تیره می‌پوشاند؛ ولی خانه‌های مانده هم‌رنگ‌اند!",
        en: "Try it! Each domino covers one light + one dark square — yet the leftovers share one color!",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const placed: Array<{ a: number; b: number; id: number }> = [];
  occ.forEach((v, i) => {
    if (v >= 0 && !placed.some((d) => d.id === v)) {
      const other = occ.findIndex((w, j) => w === v && j !== i);
      placed.push({ a: Math.min(i, other), b: Math.max(i, other), id: v });
    }
  });
  const leftovers = occ.map((v, i) => (v === -1 ? i : -1)).filter((i) => i >= 0);

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l546-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l546-alarm { 0%,100% { filter: drop-shadow(0 0 2px rgba(216,84,74,.3)); } 50% { filter: drop-shadow(0 0 10px #D8544A); } }
      `}</style>

      {/* board + tray backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
          {/* board frame */}
          <rect x={BX - 10} y={BY - 10} width={8 * CELL + 20} height={8 * CELL + 20} rx="14" fill="#E7E2C8" stroke="#827717" strokeWidth="5" />
          {/* cells */}
          {Array.from({ length: 64 }, (_, i) => {
            const p = cellXY(i);
            const removed = occ[i] === -2;
            const isLight = (cellRC(i).r + cellRC(i).c) % 2 === 0;
            const isLeftover = reveal && occ[i] === -1;
            return (
              <rect
                key={`c${i}`}
                x={p.x}
                y={p.y}
                width={CELL}
                height={CELL}
                fill={removed ? "#E7E2C8" : isLight ? "#F1EEDD" : "#6E6A3F"}
                stroke={removed ? "#8B7B45" : isLeftover ? "#D8544A" : "#B8B39B"}
                strokeWidth={removed ? 2 : isLeftover ? 3 : 1}
                strokeDasharray={removed ? "5 4" : undefined}
                className={isLeftover ? "l546-cell-alarm" : undefined}
                style={isLeftover ? { animation: "l546-alarm 1s ease-in-out infinite" } : undefined}
              />
            );
          })}
          {/* removed corner X marks */}
          {REMOVED.map((i) => {
            const m = cellMid(i);
            return (
              <g key={`rx${i}`} stroke="#8B7B45" strokeWidth="3" strokeLinecap="round">
                <line x1={m.x - 7} y1={m.y - 7} x2={m.x + 7} y2={m.y + 7} />
                <line x1={m.x - 7} y1={m.y + 7} x2={m.x + 7} y2={m.y - 7} />
              </g>
            );
          })}
          {/* placed dominoes */}
          {placed.map((d) => {
            const pa = cellXY(d.a);
            const pb = cellXY(d.b);
            const x = Math.min(pa.x, pb.x);
            const y = Math.min(pa.y, pb.y);
            const w = pa.x === pb.x ? CELL : CELL * 2;
            const h = pa.x === pb.x ? CELL * 2 : CELL;
            const vertical = pa.x === pb.x;
            const midX = x + w / 2;
            const midY = y + h / 2;
            return (
              <g key={`d${d.id}`}>
                <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx="7" fill="#C9A227" stroke="#827717" strokeWidth="3.5" />
                <line x1={vertical ? x + 2 : midX} y1={vertical ? midY : y + 2} x2={vertical ? x + w - 2 : midX} y2={vertical ? midY : y + h - 2} stroke="#827717" strokeWidth="2.5" />
                <circle cx={x + (vertical ? w / 2 : w / 4)} cy={y + (vertical ? h / 4 : h / 2)} r="3" fill="#5d4700" />
                <circle cx={x + (vertical ? w / 2 : (3 * w) / 4)} cy={y + (vertical ? (3 * h) / 4 : h / 2)} r="3" fill="#FFF7DE" />
              </g>
            );
          })}
          {/* dragging ghost */}
          {dragging && ghost && (
            <rect x={ghost.x - 27} y={ghost.y - 14} width={54} height={28} rx="8" fill="#C9A227" stroke="#827717" strokeWidth="3.5" opacity="0.85" />
          )}
          {/* legend */}
          <g>
            <rect x="640" y="60" width="220" height="64" rx="14" fill="#FFFDF5" stroke="#C9C39B" strokeWidth="3" />
            <rect x="656" y="76" width="46" height="22" rx="6" fill="#C9A227" stroke="#827717" strokeWidth="2.5" />
            <rect x="680" y="76" width="2" height="22" fill="#827717" />
            <text x="716" y="93" fontSize="11" fontWeight="900" fill="#5a5233" textAnchor="middle">
              {fa ? "۱ روشن + ۱ تیره" : "1 light + 1 dark"}
            </text>
            <text x="750" y="112" fontSize="10" fontWeight="900" fill="#8B8055" textAnchor="middle">
              {fa ? "دومینوها جفتِ رنگ می‌خواهند!" : "dominoes need color pairs!"}
            </text>
          </g>
        </svg>

        {/* drop-capture overlay while dragging */}
        {dragging && <div className="absolute inset-0 z-30" style={{ touchAction: "none" }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />}
      </div>

      {/* domino stack (drag source) */}
      <button
        type="button"
        onPointerDown={startDrag}
        disabled={frozen || remaining <= 0}
        aria-label={fa ? "پشتهٔ دومینو" : "domino stack"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(560)}%`,
          top: `${pctY(175)}%`,
          width: 66,
          height: 50,
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          cursor: remaining > 0 && !frozen ? "grab" : "default",
          animation: hl && remaining > 0 ? "l546-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <span className="relative block h-full w-full">
          <span className="absolute rounded-md" style={{ left: 4, top: 8, width: 46, height: 22, background: "#D9B44A", border: "2px solid #827717", transform: "rotate(-6deg)" }} aria-hidden />
          <span className="absolute rounded-md" style={{ left: 2, top: 3, width: 46, height: 22, background: "#D9B44A", border: "2px solid #827717", transform: "rotate(3deg)" }} aria-hidden />
          <span className="absolute rounded-md" style={{ left: 5, top: 5, width: 46, height: 22, background: "#C9A227", border: "2px solid #827717" }} aria-hidden>
            <span className="absolute" style={{ left: "50%", top: "50%", width: 2, height: 14, transform: "translate(-50%, -50%)", background: "#827717" }} />
          </span>
          <span className="absolute rounded-full px-1 py-0 text-[9px] font-black" style={{ right: -6, top: -8, background: "#827717", color: "#FFF7DE" }} dir="ltr">
            ×{num(remaining, lang)}
          </span>
        </span>
      </button>

      {/* stack label */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(560)}%`, top: `${pctY(240)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2 py-0.5 text-[8px] font-black" style={{ background: "#827717", color: "#FFF7DE" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "دومینو را بکش و روی خانه‌ها بگذار" : "drag a domino onto the board"}
        </span>
      </div>

      {/* verdict chips */}
      {[
        { ok: true, fa: "نمی‌شود!", en: "Impossible!", x: 600, gold: true },
        { ok: false, fa: "می‌شود!", en: "Possible!", x: 750, gold: false },
      ].map((chip) => (
        <button
          key={chip.fa}
          type="button"
          onClick={() => verdict(chip.ok)}
          disabled={frozen}
          aria-label={fa ? chip.fa : chip.en}
          className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-105"
          style={{
            left: `${pctX(chip.x)}%`,
            top: `${pctY(398)}%`,
            width: 80,
            height: 30,
            transform: "translate(-50%, -50%)",
            background: chip.gold ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : "#FFFDF5",
            border: "2.5px solid #C9A227",
            boxShadow: "0 2px 0 #a97f1c",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
          }}
        >
          <span className="block text-center text-[10px] font-black leading-[23px]" style={{ color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? chip.fa : chip.en}
          </span>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دو گوشهٔ حذف‌شده هم‌رنگ‌اند؛ پس دو خانهٔ هم‌رنگ بی‌جفت می‌مانند!"
              : "The removed corners share one color, so two same-colored squares stay bare!"
            : fa
              ? "دومینوها را امتحان کن؛ بعد نتیجه را اعلام کن."
              : "Try the dominoes, then give your verdict."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "نشد! دو گوشه هم‌رنگ‌اند" : "Impossible — corners match colors!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
