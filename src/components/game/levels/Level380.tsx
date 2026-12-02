"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 380 — The Broken Bridge. DOCX: «پل جادویی شکسته است.» /       */
/* راه‌حل: «قطعات پل را با توجه به شکل لبه‌ها کنار هم قرار بده.»        */
/* Mechanic: Bridge Plank Edge Fit (3 jigsaw pieces). A river gorge    */
/* (teal water, banks left and right); a wooden bridge crosses it      */
/* with THREE missing plank gaps. Each gap has a small plaque with an  */
/* EDGE SHAPE emblem: gap 0 = circle, gap 1 = triangle, gap 2 = square */
/* (shapes on plaques AND on planks). Three planks lie scattered on    */
/* the banks, draggable. Drop a plank into its matching gap (pad 22):  */
/* it snaps into the deck hole (sfx.unlock + pop, onProgress(n/3)); a  */
/* non-matching gap springs back with a rate-limited mistake; else     */
/* silent reset. When all 3 are placed the planks glow and a cute      */
/* hedgehog hops across the bridge (sfx.cheer) → win. hintPulse glows  */
/* the first unplaced plank + its matching gap.                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const GAPX = [365, 420, 475]; // gap 0 circle, gap 1 triangle, gap 2 square
const DECK_Y = 220;
const PLANK_SLOTS = [310, 530, 585]; // planks that are still intact
const SCATTER = [
  { x: 140, y: 320 },
  { x: 450, y: 432 },
  { x: 780, y: 320 },
];
const HOPS = [
  { x: 170, y: 206 },
  { x: 280, y: 206 },
  { x: 390, y: 206 },
  { x: 500, y: 206 },
  { x: 610, y: 206 },
  { x: 700, y: 214 },
];
const PLANK_NAMES_FA = ["تکهٔ پل با نشان دایره", "تکهٔ پل با نشان مثلث", "تکهٔ پل با نشان مربع"];
const PLANK_NAMES_EN = ["plank with circle emblem", "plank with triangle emblem", "plank with square emblem"];

export default function Level380({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placedArr, setPlacedArr] = useState<boolean[]>([false, false, false]);
  const [hedgePos, setHedgePos] = useState({ x: 110, y: 206 });
  const [done, setDone] = useState(false);
  const plankRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const gapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placedArr.filter(Boolean).length;
  const allPlaced = placedCount === 3;
  const firstUnplaced = placedArr.findIndex((p) => !p);
  const hlPlank = (i: number) => hintPulse > 0 && i === firstUnplaced && !done && !solved;
  const hlGap = (i: number) => hintPulse > 0 && i === firstUnplaced && !done && !solved;

  function wrong(faMsg: string, enMsg: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: faMsg, en: enMsg });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        sfx.cheer();
        setHedgePos(HOPS[0]);
      }, 350)
    );
    HOPS.forEach((h, k) => {
      if (k === 0) return;
      timers.current.push(
        setTimeout(() => {
          setHedgePos(h);
          sfx.pop();
        }, 350 + k * 480)
      );
    });
    timers.current.push(setTimeout(() => sfx.cheer(), 350 + HOPS.length * 480));
    timers.current.push(setTimeout(() => sfx.fanfare(), 350 + (HOPS.length + 1) * 480));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 350 + (HOPS.length + 1.6) * 480)
    );
  }

  function dropPlank(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    let hit = -1;
    let bestD = Infinity;
    for (let j = 0; j < 3; j++) {
      if (overElement(plankRefs.current[i], gapRefs.current[j], 22)) {
        const a = plankRefs.current[i]?.getBoundingClientRect();
        const b = gapRefs.current[j]?.getBoundingClientRect();
        if (!a || !b) continue;
        const dx = a.left + a.width / 2 - (b.left + b.width / 2);
        const dy = a.top + a.height / 2 - (b.top + b.height / 2);
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          hit = j;
        }
      }
    }
    api.reset();
    if (hit === -1) {
      sfx.click();
      return;
    }
    if (hit !== i) {
      wrong("شکل لبهٔ این تکه جور نیست!", "This piece's edge shape doesn't fit!");
      return;
    }
    const n = placedCount + 1;
    setPlacedArr((prev) => {
      const nx = [...prev];
      nx[i] = true;
      return nx;
    });
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.pop(), 130));
    onProgress(n / 3);
    if (n >= 3) winSeq();
  }

  const drag0 = useDragMove((_d, api) => dropPlank(0, api));
  const drag1 = useDragMove((_d, api) => dropPlank(1, api));
  const drag2 = useDragMove((_d, api) => dropPlank(2, api));
  const drags = [drag0, drag1, drag2];

  return (
    <Scene bg="linear-gradient(180deg,#22414C 0%,#2C565C 50%,#3A6B5F 100%)">
      {/* drifting dust motes */}
      {[
        { x: 90, y: 90 },
        { x: 260, y: 60 },
        { x: 620, y: 80 },
        { x: 830, y: 130 },
        { x: 180, y: 180 },
        { x: 720, y: 190 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}
          aria-hidden
        >
          <circle cx="6" cy="6" r="3.6" fill="#FFE9A8" />
        </svg>
      ))}

      {/* gorge scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* dusk sky + hills */}
          <circle cx="810" cy="70" r="30" fill="#FFF3C4" opacity="0.9" />
          <circle cx="800" cy="64" r="8" fill="#F5E1A4" />
          <circle cx="820" cy="80" r="5" fill="#F5E1A4" />
          <path d="M 0 210 Q 150 170 320 206 Q 500 240 660 200 Q 780 172 900 208 L 900 240 L 0 240 Z" fill="#2E5450" opacity="0.8" />
          {/* left bank */}
          <path d="M 0 236 L 298 236 Q 288 296 268 352 L 0 352 Z" fill="#7A5B4E" />
          <rect x="0" y="226" width="298" height="12" rx="6" fill="#66BB6A" />
          <path d="M 40 250 q 4 -12 8 0 M 120 262 q 4 -10 8 0 M 220 252 q 4 -12 8 0" stroke="#4E9455" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 250 270 l 12 -6 M 258 292 l 14 -4" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
          {/* right bank */}
          <path d="M 602 236 L 900 236 L 900 352 L 632 352 Q 612 296 602 236 Z" fill="#7A5B4E" />
          <rect x="602" y="226" width="298" height="12" rx="6" fill="#66BB6A" />
          <path d="M 680 250 q 4 -12 8 0 M 760 262 q 4 -10 8 0 M 850 252 q 4 -12 8 0" stroke="#4E9455" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 636 268 l -12 -6 M 630 292 l -14 -4" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
          {/* teal water in the gorge */}
          <rect x="262" y="346" width="376" height="62" fill="#00897B" />
          <rect x="262" y="346" width="376" height="7" fill="#4DB6AC" opacity="0.85" />
          <path d="M 300 372 q 14 -6 28 0 q 14 6 28 0 M 420 386 q 14 -6 28 0 q 14 6 28 0 M 330 396 q 12 -5 24 0" stroke="#B2DFDB" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55" />
          <circle cx="380" cy="364" r="3" fill="#B2DFDB" opacity="0.5" />
          <circle cx="500" cy="378" r="2.6" fill="#B2DFDB" opacity="0.5" />
          {/* foreground bank strip */}
          <rect x="0" y="404" width="900" height="56" fill="#3E5C46" />
          <rect x="0" y="404" width="900" height="6" fill="#35503C" />
          {[90, 240, 560, 700, 860].map((x) => (
            <path key={x} d={`M ${x} 440 q 4 -12 8 0 M ${x + 14} 444 q 4 -9 8 0`} stroke="#4E9455" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}
          {/* bridge rails + posts */}
          <rect x="289" y="192" width="10" height="30" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="601" y="192" width="10" height="30" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="285" y="190" width="330" height="7" rx="3.5" fill="#7A5B4E" stroke="#5D4037" strokeWidth="2.5" />
          <rect x="285" y="201" width="330" height="9" rx="4.5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          {/* deck stringer */}
          <rect x="285" y="222" width="330" height="10" rx="5" fill="#4E342E" />
          {/* missing-plank holes with dashed outlines */}
          {GAPX.map((gx, j) => (
            <g key={`h${j}`}>
              <rect x={gx - 24} y="231" width="48" height="26" rx="4" fill="#10262B" opacity="0.55" />
              <rect x={gx - 25} y="216" width="50" height="15" rx="5" fill="#14282C" opacity="0.9" />
              <rect x={gx - 25} y="216" width="50" height="15" rx="5" fill="none" stroke="#D9C08A" strokeWidth="2" strokeDasharray="5 5" opacity="0.5" />
            </g>
          ))}
          {/* intact planks */}
          {PLANK_SLOTS.map((x, k) => (
            <g key={`dp${k}`}>
              <rect x={x - 25} y="216" width="50" height="15" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
              <path d={`M ${x - 14} 221 h 16 M ${x + 2} 227 h 12`} stroke="#A1887F" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ))}
          {/* golden deck line when the bridge is complete */}
          <rect x="285" y="218" width="330" height="4" rx="2" fill="#FFD154" opacity={allPlaced ? 0.85 : 0} style={{ transition: "opacity .5s ease" }} />
          {/* shape plaques hanging under each gap */}
          {GAPX.map((gx, j) => (
            <g key={`pq${j}`} style={{ filter: hlGap(j) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
              <line x1={gx} y1="232" x2={gx} y2="246" stroke="#8D6E63" strokeWidth="2.5" />
              <rect x={gx - 17} y="246" width="34" height="27" rx="6" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
              {j === 0 && <circle cx={gx} cy="259.5" r="7" fill="none" stroke="#5D4037" strokeWidth="3" />}
              {j === 1 && <path d={`M ${gx} 252.5 L ${gx + 7.5} 266.5 L ${gx - 7.5} 266.5 Z`} fill="none" stroke="#5D4037" strokeWidth="3" strokeLinejoin="round" />}
              {j === 2 && <rect x={gx - 6.5} y="253" width="13" height="13" rx="2" fill="none" stroke="#5D4037" strokeWidth="3" />}
            </g>
          ))}
        </svg>
      </div>

      {/* invisible gap drop zones */}
      {GAPX.map((gx, j) => (
        <div
          key={`gz${j}`}
          ref={(el) => {
            gapRefs.current[j] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(gx)}%`, top: `${pctY(DECK_Y + 6)}%`, width: "8.5%", height: "14%", transform: "translate(-50%, -50%)", zIndex: 4 }}
          aria-hidden
        />
      ))}

      {/* placed planks snapped into the deck holes */}
      {GAPX.map((gx, i) =>
        placedArr[i] ? (
          <div
            key={`pp${i}`}
            className="absolute"
            style={{
              left: `${pctX(gx)}%`,
              top: `${pctY(DECK_Y)}%`,
              width: "7%",
              minWidth: 56,
              transform: "translate(-50%, -50%)",
              zIndex: 6,
              animation: "pop-in .4s ease both",
              filter: allPlaced ? "drop-shadow(0 0 10px rgba(255,209,84,.9))" : undefined,
            }}
            aria-hidden
          >
            <PlankArt i={i} />
          </div>
        ) : null
      )}

      {/* the cute hedgehog waiting on the left bank */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(hedgePos.x)}%`,
          top: `${pctY(hedgePos.y)}%`,
          width: "9%",
          minWidth: 64,
          transform: "translate(-50%, -50%)",
          transition: "left .45s cubic-bezier(.3,1.3,.5,1), top .45s ease",
          zIndex: 12,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 90 60" className="block w-full" style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,.3))" }} aria-hidden>
          <path d="M 16 34 L 24 12 L 32 30 L 40 8 L 48 28 L 56 10 L 62 30 L 70 16 L 74 34 Z" fill="#5D4037" />
          <ellipse cx="45" cy="38" rx="31" ry="18" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
          <circle cx="68" cy="36" r="12.5" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
          <circle cx="71" cy="33" r="2.4" fill="#3E2723" />
          <circle cx="63" cy="33" r="2.4" fill="#3E2723" />
          <circle cx="80" cy="38" r="3.2" fill="#5D4037" />
          <path d="M 68 42 Q 72 45 76 42" stroke="#5D4037" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="36" cy="55" rx="6" ry="4" fill="#5D4037" />
          <ellipse cx="58" cy="55" rx="6" ry="4" fill="#5D4037" />
          <circle cx="62" cy="41" r="2.4" fill="#F8BBD0" opacity="0.6" />
        </svg>
      </div>

      {/* draggable planks scattered on the banks */}
      {SCATTER.map((p, i) =>
        placedArr[i] ? null : (
          <div key={`pk${i}`} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "7%", minWidth: 56, transform: "translate(-50%, -50%)", zIndex: drags[i].dragging ? 50 : 10 }}>
            <button
              type="button"
              ref={(el) => {
                plankRefs.current[i] = el;
              }}
              {...(solved || done ? {} : drags[i].bind)}
              aria-label={fa ? PLANK_NAMES_FA[i] : PLANK_NAMES_EN[i]}
              disabled={solved || done}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${drags[i].x}px, ${drags[i].y}px)`,
                transition: drags[i].dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: drags[i].dragging ? "grabbing" : "grab",
                filter: hlPlank(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <PlankArt i={i} />
            </button>
          </div>
        )
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "پل جادویی کامل شد!"
              : "The magic bridge is complete!"
            : placedCount === 0
              ? fa
                ? "تکه‌های پل را با نشان‌های لبه‌شان به جای خالی ببر!"
                : "Drag the planks to the gaps by their edge emblems!"
              : fa
                ? "آفرین! بقیهٔ تکه‌ها را هم جور کن."
                : "Well done! Match the remaining planks."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پل جادویی کامل شد! 🌉✨" : "The magic bridge is complete! 🌉✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* wooden plank with jigsaw knobs and a golden shape emblem: 0 circle, 1 triangle, 2 square */
function PlankArt({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 100 40" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
      <rect x="4" y="6" width="92" height="28" rx="9" fill="#A1887F" stroke="#5D4037" strokeWidth="3.5" />
      <circle cx="26" cy="6" r="5.5" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
      <circle cx="74" cy="6" r="5.5" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
      <circle cx="26" cy="34" r="5.5" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
      <circle cx="74" cy="34" r="5.5" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
      <path d="M 12 14 h 24 M 64 26 h 22" stroke="#8D6E63" strokeWidth="2.4" strokeLinecap="round" />
      {i === 0 && <circle cx="50" cy="20" r="10.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />}
      {i === 1 && <path d="M 50 8 L 62.5 31 L 37.5 31 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />}
      {i === 2 && <rect x="39.5" y="9.5" width="21" height="21" rx="3.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />}
    </svg>
  );
}
