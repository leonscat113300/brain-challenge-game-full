"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 425 — The Torn Map («نقشه پاره‌شده»). DOCX:                     */
/* «قطعات نقشه را طوری بچین که خیابان‌ها به یکدیگر متصل شوند.» —        */
/* «با جابه‌جایی قطعات، خیابان‌ها پیوسته شدند و خانهٔ مجرم پیدا شد.»    */
/* Mechanic: Tap-Swap Map Pieces (medium). Detective desk (#EFE6D8):   */
/* a 2x2 grid of four parchment map pieces on a desk blotter. Each     */
/* piece carries ONE road segment (grey #78909C, width 14, round caps, */
/* yellow center dashes) whose endpoints touch the piece-edge midpoints*/
/* exactly, so the solved arrangement reads as one continuous road:    */
/*   content TL: straight horizontal LEFT edge → RIGHT edge + the      */
/*               culprit's house (red roof)                            */
/*   content TR: LEFT edge → curves down → BOTTOM edge (x=112/160)     */
/*   content BR: TOP edge (x=112/160) → curves → LEFT edge             */
/*   content BL: RIGHT edge → straight horizontal → LEFT edge          */
/* INITIAL SHUFFLE: slot→content = [1, 3, 2, 0] (3 pieces misplaced,   */
/* never starts solved). INTERACTION: tap a misplaced piece → selected */
/* (scale 1.06 + dashed outline + sfx.tick); tap another → they swap   */
/* slots with an animated left/top transition (sfx.pop). Tapping the   */
/* same piece deselects. Selecting an ALREADY-CORRECT piece fires a    */
/* rate-limited onMistake + wobble. First swap → onProgress(.5). When  */
/* every piece is home: roads turn green with a glow pulse, then a RED */
/* X badge pops over the culprit's house (TL piece) — tapping the X    */
/* badge → success flow → onSolved ~1.4s (onProgress 1).               */
/* hintPulse: the currently-misplaced pieces pulse; after the roads    */
/* connect, the red X pulses.                                          */
/* KEY SVG COORDS: slots (365,155)(535,155)(365,325)(535,325), cards   */
/* 17% wide (min 124px, square-ish); house in TL piece at svg (89,46); */
/* X badge at (374,128); desk blotter (255,58)-(645,410).              */
/* NOTE: pieces were shrunk from the ~34% suggestion to 17% so a 2x2   */
/* square grid actually fits the 900x460 scene (2×34% squares would    */
/* need ~650 units of height).                                         */
/* DIFFERS from L402/L413-style ordering levels: single-tap selection  */
/* + positional swap with gliding transition, and a second-phase tap   */
/* target (the X badge).                                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };

const SLOTS = [
  { x: 368, y: 157 },
  { x: 532, y: 157 },
  { x: 368, y: 323 },
  { x: 532, y: 323 },
];
const INITIAL_POS = [1, 3, 2, 0]; /* pos[content]=slot; 3 pieces misplaced, never starts solved */
const X_POS = { x: 377, y: 128 };
const WIN_SPARKS = [
  { x: 336, y: 96, d: 0 },
  { x: 414, y: 92, d: 0.12 },
  { x: 342, y: 164, d: 0.24 },
  { x: 408, y: 160, d: 0.36 },
  { x: 376, y: 70, d: 0.48 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function PieceArt({ c, green }: { c: number; green: boolean }) {
  const road = green ? "#7CB56B" : "#78909C";
  const dash = green ? "#F1F8EC" : "#FFF3C9";
  const paths = [
    "M 0 80 L 160 80",
    "M 0 80 C 70 80 112 100 112 160",
    "M 160 80 L 0 80",
    "M 112 0 C 112 50 70 80 0 80",
  ];
  return (
    <svg viewBox="0 0 160 160" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="154" height="154" rx="14" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="4" />
      <g style={{ animation: green ? "l425-green 1.2s ease-in-out 2" : undefined, filter: green ? "drop-shadow(0 0 6px rgba(124,181,107,.7))" : undefined }}>
        <path d={paths[c]} fill="none" stroke={road} strokeWidth="14" strokeLinecap="round" />
        <path d={paths[c]} fill="none" stroke={dash} strokeWidth="3.5" strokeDasharray="10 12" strokeLinecap="round" opacity="0.9" />
      </g>
      {c === 0 && (
        <g>
          <rect x="72" y="44" width="34" height="26" rx="3" fill="#FFE9B8" stroke="#B08968" strokeWidth="2.5" />
          <path d="M 66 46 L 89 26 L 112 46 Z" fill="#E57373" stroke="#C62828" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="84" y="56" width="10" height="14" rx="2" fill="#8D6E63" />
          <circle cx="78" cy="56" r="2" fill="#5D4037" />
        </g>
      )}
      {c === 1 && (
        <g>
          <rect x="34" y="116" width="6" height="20" fill="#8D6E63" />
          <circle cx="37" cy="106" r="12" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
        </g>
      )}
      {c === 2 && (
        <g>
          <ellipse cx="118" cy="120" rx="16" ry="9" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <ellipse cx="134" cy="124" rx="9" ry="6" fill="#8BC34A" opacity="0.8" />
        </g>
      )}
      {c === 3 && (
        <g>
          <circle cx="34" cy="34" r="5" fill="#F48FB1" />
          <circle cx="48" cy="30" r="5" fill="#FFD154" />
          <circle cx="42" cy="42" r="5" fill="#FFF3C9" />
        </g>
      )}
    </svg>
  );
}

export default function Level425({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pos, setPos] = useState<number[]>(INITIAL_POS); /* pos[content] = slot */
  const [sel, setSel] = useState<number | null>(null);
  const [mapSolved, setMapSolved] = useState(false);
  const [xVisible, setXVisible] = useState(false);
  const [wobble, setWobble] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [swaps, setSwaps] = useState(0);
  const doneRef = useRef(false);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function tapPiece(c: number) {
    if (solved || doneRef.current || mapSolved) return;
    if (sel === c) {
      /* deselect */
      setSel(null);
      sfx.click();
      return;
    }
    if (sel === null) {
      if (pos[c] === c) {
        /* this piece is already correct */
        const now = Date.now();
        if (now - lastWrongRef.current < 1400) return;
        lastWrongRef.current = now;
        sfx.fail();
        setWobble(c);
        timers.current.push(window.setTimeout(() => setWobble(null), 650));
        onMistake({
          fa: "این قطعه سر جایش است؛ قطعه‌های جابه‌جا را عوض کن.",
          en: "This piece is already in place; swap the misplaced ones.",
        });
        return;
      }
      setSel(c);
      sfx.tick();
      return;
    }
    /* swap the selected piece with this one */
    const a = sel;
    const next = [...pos];
    next[a] = pos[c];
    next[c] = pos[a];
    setPos(next);
    setSel(null);
    sfx.pop();
    setSwaps((s) => s + 1);
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.5);
    }
    if (next.every((v, i) => v === i)) {
      setMapSolved(true);
      timers.current.push(window.setTimeout(() => sfx.sparkle(), 400));
      timers.current.push(window.setTimeout(() => setXVisible(true), 850));
    }
  }

  function tapX() {
    if (solved || doneRef.current || !mapSolved) return;
    doneRef.current = true;
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400)
    );
  }

  const misplaced = (c: number) => pos[c] !== c;
  const hlMis = hintPulse > 0 && !mapSolved && !done && !solved;
  const hlX = hintPulse > 0 && mapSolved && !done && !solved;

  return (
    <Scene bg="#EFE6D8">
      <style>{`
        @keyframes l425-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l425-green { 0%,100% { filter: drop-shadow(0 0 3px rgba(124,181,107,.4)); } 50% { filter: drop-shadow(0 0 12px #7CB56B); } }
        @keyframes l425-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-4deg); } 60% { transform: rotate(4deg); } }
        @keyframes l425-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* detective desk scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#E7DCC8" stroke="#A1887F" strokeWidth="8" />
          {/* desk blotter under the grid */}
          <rect x="255" y="58" width="390" height="352" rx="22" fill="#E0D2B6" stroke="#C9B896" strokeWidth="4" />
          {/* magnifier decor */}
          <circle cx="146" cy="126" r="27" fill="#B3E5FC" opacity="0.45" stroke="#607D8B" strokeWidth="6" />
          <rect x="160" y="146" width="14" height="46" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" transform="rotate(45 167 169)" />
          {/* mug decor */}
          <rect x="738" y="212" width="34" height="38" rx="7" fill="#F48FB1" stroke="#D96C92" strokeWidth="3" />
          <path d="M 772 222 Q 786 227 772 238" fill="none" stroke="#D96C92" strokeWidth="3.5" strokeLinecap="round" />
          {/* pinned note decor */}
          <rect x="746" y="296" width="52" height="64" rx="5" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="2.5" transform="rotate(7 772 328)" />
          <line x1="756" y1="312" x2="790" y2="316" stroke="#D9C6A6" strokeWidth="2.5" strokeLinecap="round" transform="rotate(7 772 328)" />
          <line x1="756" y1="326" x2="786" y2="330" stroke="#D9C6A6" strokeWidth="2.5" strokeLinecap="round" transform="rotate(7 772 328)" />
          <circle cx="772" cy="302" r="4" fill="#E57373" transform="rotate(7 772 328)" />
        </svg>
      </div>

      {/* the four map pieces (rendered per content, gliding between slots) */}
      {[0, 1, 2, 3].map((c) => {
        const slot = pos[c];
        const p = SLOTS[slot];
        return (
          <div
            key={`pc${c}`}
            className="absolute"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: "17.8%",
              minWidth: 128,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              zIndex: sel === c ? 26 : 18,
              transition: "left .55s cubic-bezier(.3,1.2,.5,1), top .55s cubic-bezier(.3,1.2,.5,1)",
            }}
          >
            <button
              type="button"
              aria-label={fa ? `قطعهٔ نقشهٔ ${["اول", "دوم", "سوم", "چهارم"][c]}` : `map piece ${c + 1}`}
              onClick={() => tapPiece(c)}
              disabled={solved || done || mapSolved}
              className="block w-full border-none bg-transparent p-0"
              style={{
                cursor: solved || done || mapSolved ? "default" : "pointer",
                transform: sel === c ? "scale(1.06)" : undefined,
                transition: "transform .25s ease",
                outline: sel === c ? "3px dashed #E57373" : undefined,
                outlineOffset: 3,
                borderRadius: 14,
              }}
            >
              <div
                style={{
                  animation: wobble === c ? "l425-no .5s ease both" : hlMis && misplaced(c) ? `l425-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                  filter: "drop-shadow(0 3px 5px rgba(0,0,0,.18))",
                  borderRadius: 14,
                }}
              >
                <PieceArt c={c} green={mapSolved} />
              </div>
            </button>
          </div>
        );
      })}

      {/* the red X badge over the culprit's house (appears once roads connect) */}
      {xVisible && (
        <button
          type="button"
          aria-label={fa ? "ضربدر قرمز خانهٔ مجرم" : "the red X on the culprit's house"}
          onClick={tapX}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(X_POS.x)}%`, top: `${pctY(X_POS.y)}%`, width: "9%", minWidth: 60, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, cursor: solved || done ? "default" : "pointer", animation: "pop-in .45s ease both" }}
        >
          <div style={{ animation: hlX ? `l425-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.25))" }}>
            <svg viewBox="0 0 44 44" className="block w-full" aria-hidden>
              <circle cx="22" cy="22" r="19" fill="#FFFDF5" stroke="#C62828" strokeWidth="3" />
              <path d="M 15 15 L 29 29 M 29 15 L 15 29" stroke="#E53935" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </div>
        </button>
      )}

      {/* check badge after tapping the X */}
      {done && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(X_POS.x)}%`, top: `${pctY(88)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 32, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* sparkle burst over the house */}
      {(xVisible || done) &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: done ? `l425-star 1s ${p.d}s ease both` : "l425-star 1s ease both" }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "خانهٔ مجرم روی نقشه پیدا شد! 🏠"
              : "The culprit's house is found on the map! 🏠"
            : mapSolved
              ? fa
                ? "خیابان‌ها وصل شدند! حالا ضربدر قرمز را بزن."
                : "Streets connected! Now tap the red X."
              : swaps > 0
                ? fa
                  ? "جابه‌جایی خوب بود! ادامه بده تا همهٔ خیابان‌ها از لبه به لبه بپيوندند."
                  : "Nice swap! Keep going until every street reaches the edges."
                : fa
                  ? "قطعه‌های نقشه جابه‌جا شده‌اند؛ دو قطعه را انتخاب کن تا جایشان عوض شود."
                  : "The map pieces are scrambled; tap two pieces to swap them."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "نقشه کامل شد! 🗺️✨" : "The map is restored! 🗺️✨"}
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
