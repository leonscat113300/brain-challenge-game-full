"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 507 — The Missing Piece («قطعهٔ گم‌شده»). World 53: a craft     */
/* table with a big rounded picture card: a cute flat hill+sun motif    */
/* filled with diagonal candy stripes (45°, bands #F4B942 / #E57373 /   */
/* #7CB56B). A wedge is cut out of its right side (dashed wine outline  */
/* + subtle darker fill). Three fragment tiles wait in a tray: tile 0   */
/* carries the SAME 45° stripes, same band width and color order        */
/* (CORRECT — its lines continue the card's lines exactly across the    */
/* seam); tile 1 has stripes at a wrong ~20° slope; tile 2 keeps the    */
/* 45° angle but with double-width bands in reversed color order.       */
/* Dragging tile 0 over the wedge snaps it in (scale to fit, stripes    */
/* continue), a golden seam line draws along the cut (l507-seam),       */
/* sfx.sparkle → winSequence 800ms later. Wrong tiles bounce back +     */
/* mistake. Tapping a tile (drag with no move) wiggles it with a slight */
/* glow (no progress).                                                  */
/* Mechanic: Stripe-Flow Fragment Fit (easy).                           */
/* SCENE: bg #F1E9DB; picture card (450,200) w44% (viewBox 400x250);    */
/* wedge region card-svg x 250..390 / y 45..205; tiles (240/450/660,    */
/* 390) w12.5% (viewBox 140x160); tray board, scissors, yarn, buttons.  */
/* hintPulse: 1→glow the wedge; 2→glow all three tiles; 3→strong glow   */
/* tile 0 + strong glow the wedge.                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const TILES: { x: number; y: number }[] = [
  { x: 240, y: 390 },
  { x: 450, y: 390 },
  { x: 660, y: 390 },
];
/* wedge center in scene coordinates (card svg 320,125 → scene) */
const WEDGE_C = { x: 573.75, y: 200 };
const WEDGE_PATH_TILE = "M 12 0 L 140 0 L 140 160 L 0 160 Z";
const STRIPE_COLORS = ["#F4B942", "#E57373", "#7CB56B"];
const REV_COLORS = ["#7CB56B", "#E57373", "#F4B942"];

interface StripeLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  w: number;
}

/* 45° stripe family: every line satisfies x + y = c (c = j*step) */
function diagLines(step: number, w: number, colors: string[]): StripeLine[] {
  const out: StripeLine[] = [];
  for (let j = -2; j <= 10; j++) {
    const c = j * step;
    out.push({ x1: c - 180, y1: 180, x2: c + 20, y2: -20, color: colors[((j % 3) + 3) % 3], w });
  }
  return out;
}

/* card stripes: fragment-local line j maps onto card line k=j
   (fragment origin sits at card svg 250,45 → x+y offset 295) */
const CARD_LINES: StripeLine[] = [];
for (let k = -9; k <= 10; k++) {
  const c = 295 + k * 36;
  CARD_LINES.push({ x1: c - 240, y1: 260, x2: c + 40, y2: -20, color: STRIPE_COLORS[((k % 3) + 3) % 3], w: 26 });
}

/* tile 1: wrong ~20° downhill slope */
const SLOPE_LINES: StripeLine[] = [];
for (let k = 0; k <= 6; k++) {
  const y0 = k * 44;
  SLOPE_LINES.push({ x1: -30, y1: y0 - 45, x2: 170, y2: y0 + 27, color: STRIPE_COLORS[k % 3], w: 30 });
}

const TILE_LINES: StripeLine[][] = [diagLines(36, 26, STRIPE_COLORS), SLOPE_LINES, diagLines(72, 54, REV_COLORS)];

/* one fragment tile: wedge-shaped piece filled with its stripe family */
function TileArt({ idx }: { idx: number }) {
  return (
    <svg viewBox="0 0 140 160" className="block h-full w-full" aria-hidden>
      <defs>
        <clipPath id={`l507-frag${idx}`}>
          <path d={WEDGE_PATH_TILE} />
        </clipPath>
      </defs>
      <g clipPath={`url(#l507-frag${idx})`}>
        {TILE_LINES[idx].map((l, li) => (
          <line key={`ln${li}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} strokeWidth={l.w} />
        ))}
      </g>
      <path d={WEDGE_PATH_TILE} fill="none" stroke="#6D1A36" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

export default function Level507({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [snapped0, setSnapped0] = useState(() => solved);
  const [wigTok, setWigTok] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const progressRef = useRef(false);
  const wedgeRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;
  const busy = frozen || snapped0;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* drop resolution: only the true-stripe tile completes the wedge */
  function handleDrop(i: number, d: { everMoved: boolean }) {
    if (winRef.current || busy) return;
    if (!d.everMoved) {
      /* a plain tap wiggles the tile + slight glow (no progress) */
      sfx.click();
      setWigTok({ i, t: wigTok.t + 1 });
      timers.current.push(window.setTimeout(() => setWigTok({ i: -1, t: wigTok.t + 1 }), 600));
      return;
    }
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.5);
    }
    if (!overElement(tileRefs.current[i], wedgeRef, 30)) return;
    if (i === 0) {
      setSnapped0(true);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => winSequence(), 800));
    } else {
      wrong({ fa: "خط‌های راه‌راه جور درنمی‌آیند!", en: "The candy stripes don't line up!" });
    }
  }

  const drag0 = useDragMove((d, api) => {
    api.reset();
    handleDrop(0, d);
  });
  const drag1 = useDragMove((d, api) => {
    api.reset();
    handleDrop(1, d);
  });
  const drag2 = useDragMove((d, api) => {
    api.reset();
    handleDrop(2, d);
  });
  const drags = [drag0, drag1, drag2];

  function tileHintAnim(i: number): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 2) return `l507-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3 && i === 0) return "l507-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  function wedgeHintAnim(): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 1) return `l507-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3) return "l507-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  return (
    <Scene bg="#F1E9DB">
      <style>{`
        @keyframes l507-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l507-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l507-wiggle { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-8deg); } 50% { transform: rotate(7deg); } 75% { transform: rotate(-4deg); } }
        @keyframes l507-seam { 0% { stroke-dashoffset: 100; opacity: 1; } 80% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
      `}</style>

      {/* craft table scenery: tray board, scissors, yarn, buttons */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F1E9DB" stroke="#B49B72" strokeWidth="7" />
          {/* table edge above the tray */}
          <rect x="10" y="314" width="880" height="8" rx="4" fill="#D9C8A8" />
          {/* tray board */}
          <rect x="56" y="318" width="788" height="124" rx="20" fill="#E7D9C4" stroke="#B49B72" strokeWidth="5" />
          {/* scissors */}
          <g transform="rotate(-18 110 190)">
            <ellipse cx="102" cy="204" rx="11" ry="8" fill="none" stroke="#5C86B8" strokeWidth="5" />
            <ellipse cx="122" cy="204" rx="11" ry="8" fill="none" stroke="#E57373" strokeWidth="5" />
            <path d="M 108 200 L 124 156 M 116 200 L 100 156" stroke="#8A7550" strokeWidth="6" strokeLinecap="round" />
          </g>
          {/* yarn ball */}
          <circle cx="92" cy="366" r="22" fill="#F48FB1" stroke="#C25E8A" strokeWidth="4" />
          <path d="M 74 358 Q 92 350 110 358 M 72 370 Q 92 362 112 370 M 78 380 Q 94 374 108 380" stroke="#C25E8A" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 112 372 Q 130 380 138 396" stroke="#C25E8A" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* buttons */}
          <circle cx="816" cy="348" r="15" fill="#CE93D8" stroke="#8E5BA6" strokeWidth="4" />
          <circle cx="812" cy="344" r="2.4" fill="#8E5BA6" />
          <circle cx="820" cy="344" r="2.4" fill="#8E5BA6" />
          <circle cx="812" cy="352" r="2.4" fill="#8E5BA6" />
          <circle cx="820" cy="352" r="2.4" fill="#8E5BA6" />
          <circle cx="846" cy="392" r="12" fill="#90CAF9" stroke="#5C86B8" strokeWidth="4" />
          <circle cx="843" cy="389" r="2.2" fill="#5C86B8" />
          <circle cx="849" cy="389" r="2.2" fill="#5C86B8" />
          <circle cx="843" cy="395" r="2.2" fill="#5C86B8" />
          <circle cx="849" cy="395" r="2.2" fill="#5C86B8" />
        </svg>
      </div>

      {/* the big striped picture card with its cut-out wedge */}
      <div aria-hidden style={{ position: "absolute", left: `${pctX(450)}%`, top: `${pctY(200)}%`, width: "44%", aspectRatio: "400 / 250", transform: "translate(-50%, -50%)", zIndex: 10 }}>
        <svg viewBox="0 0 400 250" className="block h-full w-full">
          <defs>
            <clipPath id="l507-card">
              <rect x="12" y="12" width="376" height="226" rx="22" />
            </clipPath>
          </defs>
          <rect x="4" y="4" width="392" height="242" rx="26" fill="#FFFDF4" stroke="#6D1A36" strokeWidth="8" />
          <g clipPath="url(#l507-card)">
            {CARD_LINES.map((l, i) => (
              <line key={`cl${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} strokeWidth={l.w} />
            ))}
            {/* sun + hill motif on top of the stripes */}
            <circle cx="95" cy="78" r="34" fill="rgba(255,255,255,.3)" stroke="#FFFFFF" strokeWidth="5" />
            {[0, 60, 120, 180, 240, 300].map((a, i) => {
              const r1 = 42;
              const r2 = 54;
              const x1 = 95 + r1 * Math.cos((a * Math.PI) / 180);
              const y1 = 78 + r1 * Math.sin((a * Math.PI) / 180);
              const x2 = 95 + r2 * Math.cos((a * Math.PI) / 180);
              const y2 = 78 + r2 * Math.sin((a * Math.PI) / 180);
              return <path key={`ry${i}`} d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />;
            })}
            <path d="M 14 238 Q 118 118 238 238 Z" fill="rgba(255,255,255,.22)" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" />
          </g>
        </svg>
      </div>

      {/* the wedge cut-out: dashed outline + darker fill (+ seam sparkle) */}
      <div
        ref={(el) => {
          wedgeRef.current = el;
        }}
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(WEDGE_C.x)}%`,
          top: `${pctY(WEDGE_C.y)}%`,
          width: "15.4%",
          aspectRatio: "140 / 160",
          transform: "translate(-50%, -50%)",
          zIndex: 15,
          animation: wedgeHintAnim(),
        }}
      >
        <svg viewBox="0 0 140 160" className="block h-full w-full">
          <path d={WEDGE_PATH_TILE} fill="rgba(109,26,54,.14)" stroke="#6D1A36" strokeWidth="5" strokeDasharray="10 8" strokeLinejoin="round" />
          {snapped0 && (
            <path d="M 12 0 L 0 160" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" fill="none" pathLength={100} strokeDasharray={100} strokeDashoffset={100} style={{ animation: "l507-seam .9s ease forwards" }} />
          )}
        </svg>
      </div>

      {/* the three fragment tiles */}
      {TILES.map((p, i) => {
        const dg = drags[i];
        const isDrag = dg.dragging && !busy;
        const snapped = i === 0 && snapped0;
        const pos = snapped ? WEDGE_C : p;
        const wiggling = wigTok.i === i;
        return (
          <div
            key={`tl${i}`}
            ref={(el) => {
              tileRefs.current[i] = el;
            }}
            role="button"
            aria-label={fa ? `قطعهٔ ${num(i + 1)}` : `fragment tile ${i + 1}`}
            {...(busy || snapped ? {} : dg.bind)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: snapped ? "15.4%" : "12.5%",
              minWidth: 88,
              aspectRatio: "140 / 160",
              transform: snapped ? "translate(-50%, -50%)" : isDrag ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))` : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : snapped ? 26 : 20,
              cursor: busy || snapped ? "default" : isDrag ? "grabbing" : "grab",
              transition: isDrag ? "none" : "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1), width .5s ease",
              filter: wiggling ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : "drop-shadow(0 4px 6px rgba(0,0,0,.2))",
              animation: tileHintAnim(i),
            }}
          >
            <div key={`wk${wiggling ? wigTok.t : 0}`} style={{ width: "100%", height: "100%", animation: wiggling ? "l507-wiggle .5s ease" : undefined }}>
              <TileArt idx={i} />
            </div>
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B573D]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قطعه‌ای را یافتم که راه‌راه‌ها را ادامه داد!"
              : "I found the piece that continues the stripes!"
            : fa
              ? "شکل ناقص را کامل کن."
              : "Complete the incomplete picture."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5C4636", border: "3px solid #8A7550", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قطعه جور شد!" : "The piece fits!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8A7550" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
