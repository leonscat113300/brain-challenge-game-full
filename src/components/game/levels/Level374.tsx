"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 374 — The Hidden Gate. DOCX: «دروازه جنگل ناپدید شده است.»    */
/* راه‌حل: «دو درخت را به طرفین بکش تا مسیر مخفی آشکار شود.» A dense   */
/* forest wall hides a stone gate (arch + wooden rune door) in the     */
/* middle: the LEFT tree covers its left half, the RIGHT tree the      */
/* right half (they overlap slightly). Both trees are draggable; only  */
/* horizontal travel matters — slide the left tree past x ≤ -70 and it */
/* locks aside left (whoosh + pop, opacity .85, non-draggable), slide  */
/* the right tree past x ≥ +70 and it locks right; releasing earlier   */
/* just springs back with a soft click. When BOTH trees stand aside    */
/* the gate is revealed with a golden glow → tapping it swings the     */
/* door open, a warm light beam + fireflies burst out and the win      */
/* banner shows. No mistakes: wrong-direction drags simply spring      */
/* back. hintPulse glows the unmoved trees first, then the gate.       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const LOCK_X = 70;
const ASIDE_PX = 158;

const BURST_FLIES = [
  { x: 420, y: 218 },
  { x: 482, y: 238 },
  { x: 430, y: 300 },
  { x: 470, y: 342 },
  { x: 452, y: 186 },
  { x: 502, y: 278 },
  { x: 398, y: 262 },
  { x: 522, y: 216 },
];

export default function Level374({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [movedL, setMovedL] = useState(false);
  const [movedR, setMovedR] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [beam, setBeam] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const revealed = movedL && movedR;
  const hlTreeL = hintPulse > 0 && !movedL && !done && !solved;
  const hlTreeR = hintPulse > 0 && !movedR && !done && !solved;
  const hlGate = hintPulse > 0 && revealed && !doorOpen && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setDoorOpen(true);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        setBeam(true);
        sfx.whoosh();
      }, 550)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 950));
    timers.current.push(setTimeout(() => sfx.cheer(), 1400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1900));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2600)
    );
  }

  function openGate() {
    if (solved || doneRef.current || doorOpen || !revealed) return;
    winSeq();
  }

  function endL(d: DragState, api: { reset: () => void }) {
    if (solved || doneRef.current || movedL) {
      api.reset();
      return;
    }
    const ok = d.x <= -LOCK_X;
    api.reset();
    if (!ok) {
      sfx.click();
      return;
    }
    setMovedL(true);
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.pop(), 120));
    if (movedR) {
      sfx.chime();
      onProgress(1);
    } else {
      onProgress(0.5);
    }
  }

  function endR(d: DragState, api: { reset: () => void }) {
    if (solved || doneRef.current || movedR) {
      api.reset();
      return;
    }
    const ok = d.x >= LOCK_X;
    api.reset();
    if (!ok) {
      sfx.click();
      return;
    }
    setMovedR(true);
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.pop(), 120));
    if (movedL) {
      sfx.chime();
      onProgress(1);
    } else {
      onProgress(0.5);
    }
  }

  const dragL = useDragMove((d, api) => endL(d, api));
  const dragR = useDragMove((d, api) => endR(d, api));

  return (
    <Scene bg="linear-gradient(180deg,#12301F 0%,#1E4A2E 55%,#2E6B3E 100%)">
      {/* ambient forest fireflies */}
      {[
        { x: 120, y: 90 },
        { x: 300, y: 60 },
        { x: 620, y: 70 },
        { x: 810, y: 110 },
        { x: 180, y: 280 },
        { x: 760, y: 250 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.2%", opacity: 0.55, zIndex: 2, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* forest + gate scenery (gate stays hidden behind the interactive trees) */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l374-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE082" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFE082" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="l374-light" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF3C4" />
              <stop offset="100%" stopColor="#FFB300" />
            </linearGradient>
          </defs>

          {/* dense forest wall */}
          <rect x="0" y="0" width="900" height="360" fill="#173A24" />
          <circle cx="60" cy="42" r="74" fill="#1E4D2E" />
          <circle cx="220" cy="34" r="82" fill="#234A2C" />
          <circle cx="380" cy="44" r="72" fill="#1E4D2E" />
          <circle cx="545" cy="30" r="80" fill="#234A2C" />
          <circle cx="705" cy="42" r="76" fill="#1E4D2E" />
          <circle cx="862" cy="30" r="70" fill="#234A2C" />
          <circle cx="130" cy="136" r="62" fill="#25603A" />
          <circle cx="300" cy="150" r="58" fill="#1E4D2E" />
          <circle cx="620" cy="146" r="60" fill="#25603A" />
          <circle cx="800" cy="140" r="62" fill="#1E4D2E" />
          <rect x="96" y="150" width="30" height="210" rx="10" fill="#14331F" />
          <rect x="252" y="160" width="28" height="200" rx="10" fill="#14331F" />
          <rect x="600" y="156" width="28" height="204" rx="10" fill="#14331F" />
          <rect x="756" y="150" width="30" height="210" rx="10" fill="#14331F" />
          {[
            [180, 90],
            [340, 70],
            [500, 100],
            [660, 80],
            [830, 96],
            [240, 200],
            [700, 210],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill="#2E7D32" opacity="0.6" />
          ))}

          {/* ground + mossy path to the gate */}
          <rect x="0" y="340" width="900" height="120" fill="#2B5B33" />
          <rect x="0" y="340" width="900" height="8" fill="#224B29" />
          <path d="M 372 460 Q 424 428 446 398 L 454 398 Q 476 428 528 460 Z" fill="#3E7E50" opacity="0.5" />
          {[120, 250, 330, 580, 680, 830].map((x, i) => (
            <path key={i} d={`M ${x} 406 q 4 -12 8 0 M ${x + 11} 408 q 4 -10 8 0`} stroke="#4E9A5C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          ))}

          {/* golden glow once the gate is revealed */}
          {revealed && (
            <ellipse cx="450" cy="300" rx="118" ry="142" fill="#FFD154" opacity="0.16" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
          )}

          {/* stone gate: pillars + arch + keystone */}
          <rect x="366" y="236" width="40" height="162" rx="8" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
          <rect x="494" y="236" width="40" height="162" rx="8" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
          <line x1="374" y1="270" x2="398" y2="270" stroke="#546E7A" strokeWidth="3" opacity="0.7" />
          <line x1="374" y1="310" x2="398" y2="310" stroke="#546E7A" strokeWidth="3" opacity="0.7" />
          <line x1="502" y1="270" x2="526" y2="270" stroke="#546E7A" strokeWidth="3" opacity="0.7" />
          <line x1="502" y1="310" x2="526" y2="310" stroke="#546E7A" strokeWidth="3" opacity="0.7" />
          <path d="M 370 246 Q 450 162 530 246" stroke="#78909C" strokeWidth="26" fill="none" strokeLinecap="round" />
          <path d="M 370 246 Q 450 162 530 246" stroke="#546E7A" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.55" />
          <circle cx="450" cy="196" r="17" fill="#90A4AE" stroke="#546E7A" strokeWidth="4" />
          <path d="M 450 188 v 16 M 443 196 h 14" stroke="#546E7A" strokeWidth="3" strokeLinecap="round" />
          {revealed && (
            <path d="M 370 246 Q 450 162 530 246" stroke="#FFD154" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.55" />
          )}

          {/* doorway behind the wooden door */}
          <rect x="416" y="242" width="70" height="150" rx="5" fill={doorOpen ? "url(#l374-light)" : "#131824"} style={{ transition: "fill .5s ease" }} />

          {/* wooden rune door (swings on its left hinge) */}
          <g style={{ transformBox: "fill-box", transformOrigin: "0% 50%", transform: doorOpen ? "rotate(-76deg)" : "rotate(0deg)", transition: "transform .9s cubic-bezier(.45,1.4,.5,1)" }}>
            <rect x="414" y="240" width="74" height="152" rx="6" fill="#8D6E63" stroke="#6D4C41" strokeWidth="5" />
            <line x1="439" y1="244" x2="439" y2="388" stroke="#6D4C41" strokeWidth="3" opacity="0.7" />
            <line x1="464" y1="244" x2="464" y2="388" stroke="#6D4C41" strokeWidth="3" opacity="0.7" />
            <circle cx="451" cy="300" r="17" fill="none" stroke="#C9A227" strokeWidth="3.5" />
            <path d="M 451 288 v 24 M 443 300 h 16" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
            <circle cx="481" cy="316" r="3.4" fill="#C9A227" />
          </g>

          {/* warm beam spilling out of the opened gate */}
          {beam && (
            <polygon points="414,244 486,244 700,460 200,460" fill="url(#l374-beam)" opacity="0.5" style={{ animation: "breathe 1.8s ease-in-out infinite" }} />
          )}
        </svg>
      </div>

      {/* fireflies burst out of the opened gate */}
      {beam &&
        BURST_FLIES.map((p, i) => (
          <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "1.7%", zIndex: 16, animation: `pop-in .4s ${i * 0.08}s ease both, breathe ${1 + (i % 3) * 0.3}s ${0.4 + i * 0.08}s ease-in-out infinite` }} aria-hidden>
            <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
          </svg>
        ))}

      {/* invisible gate tap target (only active once revealed) */}
      {revealed && !doorOpen && (
        <button
          type="button"
          aria-label={fa ? "دروازهٔ جنگل" : "forest gate"}
          disabled={solved || done}
          onClick={openGate}
          className="absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(450)}%`, top: `${pctY(313)}%`, width: "10.5%", aspectRatio: "0.48 / 1", transform: "translate(-50%, -50%)", zIndex: 30, cursor: "pointer", filter: hlGate ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        />
      )}

      {/* LEFT tree: slide left past the threshold to lock it aside */}
      <div
        {...(movedL || solved || done ? {} : dragL.bind)}
        className="absolute"
        style={{
          left: `${pctX(365)}%`,
          top: `${pctY(280)}%`,
          width: "27%",
          zIndex: movedL ? 14 : dragL.dragging ? 50 : 22,
          opacity: movedL ? 0.85 : 1,
          transform: movedL ? `translate(-50%, -50%) translateX(-${ASIDE_PX}px)` : `translate(-50%, -50%) translate(${dragL.x}px, ${dragL.y}px)`,
          transition: dragL.dragging && !movedL ? "none" : "transform .45s cubic-bezier(.3,1.3,.5,1), opacity .45s ease",
          pointerEvents: movedL ? "none" : undefined,
          touchAction: "none",
        }}
      >
        <button
          type="button"
          aria-label={fa ? "درخت سمت چپ" : "left tree"}
          disabled={solved || done || movedL}
          className="block w-full rounded-full border-none bg-transparent p-0"
          style={{ cursor: dragL.dragging ? "grabbing" : movedL ? "default" : "grab", filter: hlTreeL ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <TreeArt />
        </button>
      </div>

      {/* RIGHT tree: slide right past the threshold to lock it aside */}
      <div
        {...(movedR || solved || done ? {} : dragR.bind)}
        className="absolute"
        style={{
          left: `${pctX(535)}%`,
          top: `${pctY(280)}%`,
          width: "27%",
          zIndex: movedR ? 14 : dragR.dragging ? 50 : 22,
          opacity: movedR ? 0.85 : 1,
          transform: movedR ? `translate(-50%, -50%) translateX(${ASIDE_PX}px)` : `translate(-50%, -50%) translate(${dragR.x}px, ${dragR.y}px)`,
          transition: dragR.dragging && !movedR ? "none" : "transform .45s cubic-bezier(.3,1.3,.5,1), opacity .45s ease",
          pointerEvents: movedR ? "none" : undefined,
          touchAction: "none",
        }}
      >
        <button
          type="button"
          aria-label={fa ? "درخت سمت راست" : "right tree"}
          disabled={solved || done || movedR}
          className="block w-full rounded-full border-none bg-transparent p-0"
          style={{ cursor: dragR.dragging ? "grabbing" : movedR ? "default" : "grab", filter: hlTreeR ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <TreeArt flip />
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8F3E4]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "دروازهٔ جنگل پیدا شد!"
              : "The forest gate is found!"
            : revealed
              ? fa
                ? "دروازه پیدا شد! روی دروازه بزن تا باز شود."
                : "The gate is revealed! Tap it to open."
              : fa
                ? "دروازهٔ جنگل ناپدید شده است! درخت‌ها را به طرفین بکش."
                : "The forest gate has vanished! Drag the trees aside."}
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
            <span className="text-sm font-black">{fa ? "دروازهٔ جنگل پیدا شد! 🚪✨" : "The forest gate is found! 🚪✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#7FCB8F", "#F48FB1", "#4DD0E1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* big friendly forest tree with a cute face */
function TreeArt({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 220 260" className="block w-full" style={{ filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))", transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <path d="M 92 254 Q 98 200 96 168 L 124 168 Q 122 200 128 254 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="5" strokeLinejoin="round" />
      <path d="M 74 254 Q 86 240 94 236" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M 146 254 Q 134 240 126 236" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="110" cy="88" r="62" fill="#2E7D32" stroke="#1B4D2A" strokeWidth="5" />
      <circle cx="58" cy="122" r="46" fill="#2E7D32" stroke="#1B4D2A" strokeWidth="5" />
      <circle cx="162" cy="120" r="46" fill="#2E7D32" stroke="#1B4D2A" strokeWidth="5" />
      <circle cx="110" cy="62" r="38" fill="#66BB6A" opacity="0.85" />
      <circle cx="70" cy="102" r="20" fill="#66BB6A" opacity="0.7" />
      <circle cx="150" cy="100" r="20" fill="#7FCB8F" opacity="0.7" />
      <circle cx="102" cy="196" r="3.4" fill="#3E2723" />
      <circle cx="118" cy="196" r="3.4" fill="#3E2723" />
      <path d="M 103 206 Q 110 212 117 206" stroke="#3E2723" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
