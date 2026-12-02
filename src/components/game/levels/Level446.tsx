"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Shadow Order («ترتیب سایه‌ها»). DOCX:                   */
/* «چهار عکس از یک حادثه وجود دارد؛ ترتیب واقعی را مشخص کن.»           */
/* Solution: photo A (long shadow RIGHT, early morning) → slot 1,      */
/* B (medium RIGHT) → slot 2, C (tiny under-tree, noon) → slot 3,      */
/* D (medium LEFT, afternoon) → slot 4.                                */
/* Mechanic: Shadow Chronology Sort (medium).                          */
/* SCENE: sky band with a dashed sun arc; a wooden timeline strip with */
/* 4 dashed polaroid slots (numbered ۱..۴ via num()) at y 150; a tray  */
/* with the 4 shuffled photo cards at y 350 (FIXED order C, A, D, B).  */
/* Each polaroid shows the same cute tree with a different shadow.     */
/* INTERACTION (drag): useDragMove per card; on release                */
/* overElement(dragRefs.current[i], slotRefs.current[k], 14) decides   */
/* the slot. Correct → snaps in (sfx.pop, onProgress(n/4)); wrong      */
/* photo on a slot → sfx.fail + mistake «سایه‌ها با خورشید جور نیستند!»*/
/* + card returns to the tray. All 4 placed → the sun slides along the */
/* arc (CSS), badge «ترتیب درست: صبح تا عصر!» + confetti → onSolved.   */
/* hintPulse: the card belonging to the next empty slot pulses, then   */
/* the empty slot itself.                                              */
/* KEY LAYOUT: slots x 160/360/560/760 y 150 w 17%; tray cards same    */
/* x at y 350; sun arc M 100 98 Q 450 -20 800 98.                      */
/* DIFFERS from L441 (single mirror drag): multi-card drag-to-slot     */
/* with ref ARRAYS — always dragRefs.current[i] / slotRefs.current[k]. */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const SLOT_X = [160, 360, 560, 760];
const TRAY_X = [160, 360, 560, 760];
const TRAY_ORDER = [2, 0, 3, 1]; // fixed shuffle: tray shows C, A, D, B
/* shadow geometry per photo (photo index == correct slot index) */
const SHADOWS = [
  { x1: 72, x2: 138, sun: [24, 34] }, // A: long, right
  { x1: 72, x2: 116, sun: [32, 40] }, // B: medium, right
  { x1: 62, x2: 82, sun: [75, 22] }, // C: tiny, under tree
  { x1: 68, x2: 16, sun: [126, 36] }, // D: medium, left
];

function PhotoArt({ p }: { p: number }) {
  const sh = SHADOWS[p];
  const sx = Math.min(sh.x1, sh.x2);
  const w = Math.abs(sh.x2 - sh.x1);
  return (
    <svg viewBox="0 0 150 158" className="block h-full w-full" aria-hidden>
      {/* polaroid frame */}
      <rect x="1" y="1" width="148" height="156" rx="10" fill="#FFFDF5" stroke="#D9C9A6" strokeWidth="3" />
      <rect x="9" y="9" width="132" height="120" rx="6" fill="#F2EBDD" />
      <rect x="9" y="100" width="132" height="29" rx="6" fill="#E4D6B2" />
      {/* tiny sun in the photo */}
      <circle cx={sh.sun[0]} cy={sh.sun[1]} r="7" fill="#FFD154" stroke="#DBA93B" strokeWidth="2.5" />
      {/* tree */}
      <rect x="66" y="62" width="9" height="42" rx="4" fill="#8D6E63" stroke="#6D4C41" strokeWidth="2" />
      <circle cx="70" cy="50" r="22" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
      <circle cx="56" cy="60" r="14" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
      <circle cx="84" cy="60" r="14" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
      {/* the shadow */}
      <rect x={sx} y="101" width={w} height="9" rx="4.5" fill="#B49B72" opacity="0.85" />
      <circle cx="116" cy="138" r="4" fill="#E05A4E" opacity="0.6" />
    </svg>
  );
}

export default function Level446({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placed, setPlaced] = useState<boolean[]>(() => [solved, solved, solved, solved]);
  const [slotFill, setSlotFill] = useState<(number | null)[]>(() => (solved ? [0, 1, 2, 3] : [null, null, null, null]));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const dragRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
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

  function placePhoto(p: number, k: number) {
    const nextFill = [...slotFill];
    nextFill[k] = p;
    const nextPlaced = [...placed];
    nextPlaced[p] = true;
    setSlotFill(nextFill);
    setPlaced(nextPlaced);
    sfx.pop();
    const count = nextPlaced.filter(Boolean).length;
    onProgress(count / 4);
    if (count === 4) {
      setCelebrate(true);
      onProgress(1);
      sfx.whoosh();
      timers.current.push(window.setTimeout(() => sfx.sparkle(), 400));
      timers.current.push(window.setTimeout(() => sfx.chime(), 800));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
    }
  }

  function endDrag(p: number, everMoved: boolean, reset: () => void) {
    reset();
    if (frozen || !everMoved) return;
    /* find the slot under the dropped card (HARD RULE: .current access) */
    let k: number | undefined;
    for (let s = 0; s < 4; s++) {
      if (overElement(dragRefs.current[p], slotRefs.current[s], 14)) {
        k = s;
        break;
      }
    }
    if (k === undefined) return; // dropped outside: card returns to the tray
    if (slotFill[k] !== null) {
      if (slotFill[k] === p) return; // already there
      wrong({ fa: "سایه‌ها با خورشید جور نیستند!", en: "The shadows don't match the sun!" });
      return;
    }
    if (k === p) {
      placePhoto(p, k);
    } else {
      wrong({ fa: "سایه‌ها با خورشید جور نیستند!", en: "The shadows don't match the sun!" });
    }
  }

  const drag0 = useDragMove((d, api) => endDrag(0, d.everMoved, api.reset));
  const drag1 = useDragMove((d, api) => endDrag(1, d.everMoved, api.reset));
  const drag2 = useDragMove((d, api) => endDrag(2, d.everMoved, api.reset));
  const drag3 = useDragMove((d, api) => endDrag(3, d.everMoved, api.reset));
  const drags = [drag0, drag1, drag2, drag3];

  const nextEmpty = slotFill.findIndex((v) => v === null);
  const hlCard = (p: number) => hintPulse > 0 && !frozen && p === nextEmpty;
  const hlSlot = (k: number) => hintPulse > 0 && !frozen && k === nextEmpty;
  const trayXFor = (p: number) => TRAY_X[TRAY_ORDER.indexOf(p)];

  return (
    <Scene bg="#F1ECDC">
      <style>{`
        @keyframes l446-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l446-sun {
          0% { transform: translate(0,0); }
          25% { transform: translate(175px,-48px); }
          50% { transform: translate(350px,-57px); }
          75% { transform: translate(525px,-48px); }
          100% { transform: translate(700px,0); }
        }
      `}</style>

      {/* scenery: sky band, sun arc, timeline strip, tray */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F4F1DF" stroke="#D8C6A4" strokeWidth="7" />
          <rect x="6" y="6" width="888" height="244" rx="30" fill="#EDF3E1" />
          <rect x="14" y="250" width="872" height="196" rx="14" fill="#EAE0C3" />
          {/* dashed sun arc */}
          <path d="M 100 98 Q 450 -20 800 98" fill="none" stroke="#D9C08A" strokeWidth="4" strokeDasharray="10 12" />
          {/* the little sun slides along the arc on success */}
          <g style={{ animation: celebrate ? "l446-sun 1.8s ease-in-out forwards" : undefined }}>
            <circle cx="100" cy="96" r="16" fill="#FFD154" stroke="#DBA93B" strokeWidth="3.5" />
            <g stroke="#DBA93B" strokeWidth="3" strokeLinecap="round">
              <line x1="100" y1="72" x2="100" y2="78" />
              <line x1="100" y1="114" x2="100" y2="120" />
              <line x1="76" y1="96" x2="82" y2="96" />
              <line x1="118" y1="96" x2="124" y2="96" />
            </g>
          </g>
          {/* wooden timeline strip */}
          <rect x="70" y="104" width="760" height="92" rx="14" fill="#C99B6A" stroke="#8D6E63" strokeWidth="5" />
          {/* tray band */}
          <rect x="34" y="286" width="832" height="132" rx="18" fill="#E7D3AB" stroke="#C9AC7C" strokeWidth="5" />
          <rect x="46" y="298" width="808" height="26" rx="10" fill="#DFC898" />
        </svg>
      </div>

      {/* timeline slots */}
      {SLOT_X.map((x, k) => (
        <div
          key={`slot${k}`}
          ref={(el) => {
            slotRefs.current[k] = el;
          }}
          className="absolute"
          style={{ left: `${pctX(x)}%`, top: `${pctY(150)}%`, width: "17%", minWidth: 118, aspectRatio: "150 / 120", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          {slotFill[k] !== null ? (
            <div className="h-full w-full" style={{ animation: "pop-in .35s ease both" }}>
              <PhotoArt p={slotFill[k] as number} />
            </div>
          ) : (
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ border: "3.5px dashed #FBF0D8", borderRadius: 12, background: "rgba(255,253,245,.32)", animation: hlSlot(k) ? `l446-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
            >
              <span className="text-xl font-black text-[#FBF0D8]" dir={fa ? "rtl" : "ltr"}>
                {num(k + 1, lang)}
              </span>
            </div>
          )}
        </div>
      ))}

      {/* tray photo cards (fixed shuffle C, A, D, B) */}
      {[0, 1, 2, 3].map((p) =>
        placed[p] ? null : (
          <div
            key={`card${p}`}
            ref={(el) => {
              dragRefs.current[p] = el;
            }}
            className="absolute"
            role="img"
            aria-label={fa ? `عکس ${num(p + 1, lang)} (کشیدنی)` : `photo ${num(p + 1, lang)} (draggable)`}
            {...(frozen ? {} : drags[p].bind)}
            style={{
              touchAction: "none",
              left: `${pctX(trayXFor(p))}%`,
              top: `${pctY(350)}%`,
              width: "17%",
              minWidth: 118,
              aspectRatio: "150 / 158",
              transform: `translate(calc(-50% + ${drags[p].x}px), calc(-50% + ${drags[p].y}px))`,
              zIndex: drags[p].dragging ? 20 : 14,
              cursor: frozen ? "default" : drags[p].dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 4px 7px rgba(0,0,0,.18))",
            }}
          >
            <div style={{ animation: hlCard(p) ? `l446-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
              <PhotoArt p={p} />
            </div>
          </div>
        )
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", top: "0.8%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سایه‌ها ترتیب زمان را لو دادند! 🌳"
              : "The shadows told the timeline! 🌳"
            : fa
              ? "چهار عکس از یک حادثه وجود دارد؛ ترتیب واقعی را مشخص کن."
              : "Four photos of one incident; put them in the true order."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ترتیب درست: صبح تا عصر! 🌳✨" : "Right order: morning to evening! 🌳✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
