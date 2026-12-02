"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 518 — The Painted Cube («مکعب رنگ‌خورده»). DOCX:              */
/* «یک مکعب از ۶ طرف رنگ شده و به ۲۷ مکعب کوچک تقسیم شده است؛          */
/* چند مکعب سه طرف رنگی دارند؟» — answer: the 8 corner cubes.          */
/* Mechanic: Exploded-Layer Corner Hunt (special). Isometric 2.5D.     */
/* SCENE: workshop wall; big 3x3x3 cube centered (450,230) built from  */
/* small iso cubes (rhombus top + left + right polygons). Exterior     */
/* faces painted amber, cut faces cream. Round button «باز کن»/«بستن»  */
/* (450,400) slides the 3 layers apart (top -80 / bottom +80).         */
/* INTERACTION: in exploded view tap every cube with exactly 3 painted */
/* faces — the 8 corner cubes (4 top layer + 4 bottom layer). Corner   */
/* tap → ✓ stamp + counter «N از ۸»; other cubes flash their painted-  */
/* face count («۲ وجه» etc.) + mistake.                                */
/* WIN: all 8 found → layers slide back, corners glow, big badge «۸»   */
/* + confetti → onSolved.                                              */
/* hintPulse: the explode button until opened, then the cube layers.   */
/* KEY LAYOUT: cube center (450,230) s=42; explode offset 80; button   */
/* (450,400).                                                          */
/* DIFFERS from L502 (side-count odd box): spatial layer explode +     */
/* corner hunt — new mechanism, never used before.                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const S = 42; /* small cube edge */
const ISO = 0.87;
const X0 = 450;
const Y0 = 230;
const EXPLODE = 80;

const PAINT_TOP = "#C98A2E";
const PAINT_LEFT = "#B26A00";
const PAINT_RIGHT = "#96590D";
const CUT_TOP = "#FFF6E3";
const CUT_LEFT = "#EFE0C3";
const CUT_RIGHT = "#E2D2AE";

interface Cell {
  gi: number;
  gj: number;
  gk: number;
}

/* screen position of the front-top vertex of cube (gi,gj,gk) */
function frontTop(gi: number, gj: number, gk: number): [number, number] {
  return [X0 + (gi - gj) * ISO * S, Y0 + (gi + gj) * 0.5 * S - gk * S];
}

/* how many of the big cube's exterior faces touch this small cube */
function paintedFaces(gi: number, gj: number, gk: number): number {
  return (gi === 0 ? 1 : 0) + (gi === 2 ? 1 : 0) + (gj === 0 ? 1 : 0) + (gj === 2 ? 1 : 0) + (gk === 0 ? 1 : 0) + (gk === 2 ? 1 : 0);
}

function isCorner(c: Cell): boolean {
  return paintedFaces(c.gi, c.gj, c.gk) === 3;
}

/* one small cube: three visible faces + invisible hit hexagon */
function SmallCube({
  c,
  found,
  flashLabel,
  onTap,
}: {
  c: Cell;
  found: boolean;
  flashLabel: string | null;
  onTap: (c: Cell) => void;
}) {
  const [cx, cy] = frontTop(c.gi, c.gj, c.gk);
  const d = ISO * S;
  const top = `${cx},${cy - S} ${cx + d},${cy - S / 2} ${cx},${cy} ${cx - d},${cy - S / 2}`;
  const left = `${cx - d},${cy - S / 2} ${cx},${cy} ${cx},${cy + S} ${cx - d},${cy + S / 2}`;
  const right = `${cx},${cy} ${cx + d},${cy - S / 2} ${cx + d},${cy + S / 2} ${cx},${cy + S}`;
  const hex = `${cx},${cy - S} ${cx + d},${cy - S / 2} ${cx + d},${cy + S / 2} ${cx},${cy + S} ${cx - d},${cy + S / 2} ${cx - d},${cy - S / 2}`;
  const pf = paintedFaces(c.gi, c.gj, c.gk);
  return (
    <g
      onClick={() => onTap(c)}
      style={{ cursor: "pointer" }}
      opacity={found ? 1 : 1}
    >
      <polygon points={top} fill={c.gk === 2 ? PAINT_TOP : CUT_TOP} stroke={found ? "#FFD154" : "#7A5A32"} strokeWidth={found ? 4 : 1.6} style={found ? { filter: "drop-shadow(0 0 6px #FFD154)" } : undefined} />
      <polygon points={left} fill={c.gj === 2 ? PAINT_LEFT : CUT_LEFT} stroke={found ? "#FFD154" : "#7A5A32"} strokeWidth={found ? 4 : 1.6} />
      <polygon points={right} fill={c.gi === 2 ? PAINT_RIGHT : CUT_RIGHT} stroke={found ? "#FFD154" : "#7A5A32"} strokeWidth={found ? 4 : 1.6} />
      {found && (
        <text x={cx} y={cy + 6} textAnchor="middle" fontSize="20" fontWeight={900} fill="#2E7D32" style={{ pointerEvents: "none" }}>
          ✓
        </text>
      )}
      {flashLabel && (
        <text x={cx} y={cy - S - 8} textAnchor="middle" fontSize="14" fontWeight={900} fill="#BF360C" style={{ pointerEvents: "none" }}>
          {flashLabel}
        </text>
      )}
      {/* invisible fat hit area */}
      <polygon points={hex} fill="transparent" />
    </g>
  );
}

const CELLS: Cell[] = [];
for (let gk = 0; gk < 3; gk++) for (let gi = 0; gi < 3; gi++) for (let gj = 0; gj < 3; gj++) CELLS.push({ gi, gj, gk });

export default function Level518({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [open, setOpen] = useState(() => solved);
  const [found, setFound] = useState<Set<string>>(() => (solved ? new Set(CELLS.filter(isCorner).map((c) => `${c.gi}${c.gj}${c.gk}`)) : new Set()));
  const [flash, setFlash] = useState<{ key: string; label: string } | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const progressRef = useRef(false);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    setOpen(false);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function toggleOpen() {
    if (solved || celebrate) return;
    setOpen((v) => {
      const next = !v;
      sfx.pop();
      if (next && !progressRef.current) {
        progressRef.current = true;
        onProgress(0.5);
      }
      return next;
    });
  }

  function tapCube(c: Cell) {
    if (solved || celebrate || !open) return;
    const key = `${c.gi}${c.gj}${c.gk}`;
    if (found.has(key)) {
      sfx.pop();
      return;
    }
    if (isCorner(c)) {
      const next = new Set(found);
      next.add(key);
      setFound(next);
      sfx.pop();
      if (next.size === 8) {
        timers.current.push(window.setTimeout(() => win(), 500));
      }
      return;
    }
    const n = paintedFaces(c.gi, c.gj, c.gk);
    setFlash({ key, label: fa ? `${num(n, "fa")} وجه` : `${n} ${n === 1 ? "face" : "faces"}` });
    timers.current.push(window.setTimeout(() => setFlash(null), 1100));
    wrong({
      fa: `این مکعب ${num(n, "fa")} وجه رنگی دارد؛ دنبال گوشه‌ها بگرد!`,
      en: `This cube has ${n} painted faces; hunt the corners!`,
    });
  }

  const frozen = solved || celebrate;
  const done = found.size === 8;
  const hlButton = hintPulse > 0 && !frozen && !open && !done;
  const hlCube = hintPulse > 0 && !frozen && open && !done;

  const layers: Cell[][] = [0, 1, 2].map((gk) => CELLS.filter((c) => c.gk === gk).sort((a, b) => a.gi + a.gj - (b.gi + b.gj)));
  const dy = (gk: number) => (open ? (gk === 2 ? -EXPLODE : gk === 0 ? EXPLODE : 0) : 0);
  const flashKey = flash?.key ?? null;

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l518-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l518-layer-hint { 0%,100% { filter: drop-shadow(0 0 2px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 10px #FFD154); } }
      `}</style>

      {/* workshop backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#C9B187" strokeWidth="7" />
          {/* pegboard dots */}
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 12 }).map((__, c) => (
              <circle key={`pd${r}-${c}`} cx={70 + c * 66} cy={52 + r * 22} r="3" fill="#E3CDA4" />
            ))
          )}
          {/* workbench */}
          <rect x="40" y="416" width="820" height="22" rx="10" fill="#B98A55" stroke="#8C5A2B" strokeWidth="4" />
        </svg>
      </div>

      {/* counter «N از ۸» */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(790)}%`, top: `${pctY(80)}%`, transform: "translate(-50%, -50%)", zIndex: 20, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-sm font-black" style={{ background: "#FFFDF5", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `${num(found.size, lang)} از ${num(8, lang)}` : `${found.size} of 8`}
        </span>
      </div>

      {/* the isometric cube — three layer groups (bottom→top painter order) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(230)}%`, width: "29%", minWidth: 100, aspectRatio: "260 / 432", transform: "translate(-50%, -50%)", zIndex: 16, animation: hlCube ? `l518-layer-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <svg viewBox="320 14 260 432" className="block h-full w-full" aria-hidden>
          {layers.map((layer, li) => (
            <g key={`layer${li}`} style={{ transform: `translateY(${dy(li)}px)`, transition: "transform .7s ease-in-out" }}>
              {layer.map((c) => {
                const key = `${c.gi}${c.gj}${c.gk}`;
                return (
                  <SmallCube key={key} c={c} found={found.has(key)} flashLabel={flashKey === key ? flash?.label ?? null : null} onTap={tapCube} />
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      {/* explode / close button */}
      <button
        type="button"
        onClick={toggleOpen}
        disabled={frozen || done}
        aria-label={open ? (fa ? "بستن مکعب" : "close cube") : fa ? "باز کردن مکعب" : "explode cube"}
        className="absolute block rounded-full border-0 p-0"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(408)}%`,
          transform: "translate(-50%, -50%)",
          width: "17%",
          minWidth: 128,
          height: 44,
          background: frozen || done ? "#D9CBB0" : "#FFD154",
          border: "3px solid #C9A227",
          color: "#4E342E",
          fontSize: 15,
          fontWeight: 900,
          cursor: frozen || done ? "default" : "pointer",
          zIndex: 24,
          animation: hlButton ? `l518-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <span dir={fa ? "rtl" : "ltr"}>{done ? (fa ? "کامل شد!" : "Complete!") : open ? (fa ? "بستن" : "Close") : fa ? "باز کن" : "Explode!"}</span>
      </button>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: "50%", top: "10%", transform: "translateX(-50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa
            ? `چند مکعب کوچک دقیقاً ${num(3, lang)} طرف رنگی دارند؟`
            : "How many small cubes have exactly 3 painted faces?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "94%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "مکعب را باز کردم و هر ۸ گوشه را پیدا کردم؛ فقط گوشه‌ها سه وجه رنگی دارند."
              : "I exploded the cube and found all 8 corners; only corners have three painted faces."
            : fa
              ? "مکعب را باز کن و مکعب‌های سه‌وجه‌رنگی را پیدا کن."
              : "Explode the cube and find every cube with three painted faces."}
        </p>
      </div>

      {/* win badge */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(8, lang)} مکعب گوشه‌ای!` : "8 corner cubes!"}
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
