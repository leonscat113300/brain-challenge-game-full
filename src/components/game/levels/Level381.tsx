"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 381 — The Invisible Fruit. DOCX: «کدام درخت میوه نامرئی        */
/* دارد؟» / راه‌حل: «نور جادویی را روی درخت‌ها بتابان تا میوه پنهان      */
/* آشکار شود.» Mechanic: Light Sweep Hidden Fruit Reveal + Pick.       */
/* Orchard at dusk with THREE cute trees. A magic star-lantern rests   */
/* bottom-center-left. Drag the lantern onto a tree (pad 34): a golden */
/* light cone sweeps it and reveals what hides there — tree 0: sleepy  */
/* bird nest, tree 1: beehive, tree 2 (CORRECT): GLOWING invisible     */
/* fruit (stays revealed, sfx.sparkle + chime, onProgress(0.5)). The   */
/* lantern parks beside the revealed tree. Once revealed the fruit is  */
/* tappable: it plucks off, arcs into the basket at the orchard base   */
/* with sparkle rain → win. Before the reveal the fruit is invisible   */
/* (opacity 0, pointer-events none). hintPulse: glow the lantern       */
/* first, then softly glow the correct tree.                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const TREES = [{ x: 170 }, { x: 450 }, { x: 730 }];
const PARK = [
  { x: 86, y: 340 },
  { x: 366, y: 340 },
  { x: 646, y: 340 },
];
const FRUIT_HOME = { x: 730, y: 148 };

export default function Level381({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [revealedArr, setRevealedArr] = useState<boolean[]>([false, false, false]);
  const [lanternPos, setLanternPos] = useState({ x: 320, y: 400 });
  const [fruitStage, setFruitStage] = useState(0); // 0 on tree, 1 fly up, 2 fall, 3 in basket
  const [fruitPos, setFruitPos] = useState(FRUIT_HOME);
  const [basketT, setBasketT] = useState(0);
  const [done, setDone] = useState(false);
  const treeZoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lanternRef = useRef<HTMLButtonElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fruitRevealed = revealedArr[2];
  const hlLantern = hintPulse > 0 && !fruitRevealed && !done && !solved;
  const hlTreeHint = hintPulse > 1 && !fruitRevealed && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
  }

  function revealTree(i: number) {
    if (revealedArr[i] || doneRef.current) {
      sfx.click();
      return;
    }
    const nx = [...revealedArr];
    nx[i] = true;
    setRevealedArr(nx);
    setLanternPos(PARK[i]);
    sfx.whoosh();
    if (i === 2) {
      timers.current.push(setTimeout(() => sfx.sparkle(), 320));
      timers.current.push(
        setTimeout(() => {
          sfx.chime();
          onProgress(0.5);
        }, 520)
      );
    } else {
      timers.current.push(setTimeout(() => sfx.pop(), 320));
    }
  }

  function dropLantern(api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    let hit = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(lanternRef, treeZoneRefs.current[i], 34)) {
        hit = i;
        break;
      }
    }
    api.reset();
    if (hit === -1) {
      sfx.click();
      return;
    }
    revealTree(hit);
  }

  function pickFruit() {
    if (solved || doneRef.current || !revealedArr[2] || fruitStage !== 0) return;
    winSeq();
    setFruitStage(1);
    setFruitPos({ x: 590, y: 240 });
    sfx.pop();
    timers.current.push(
      setTimeout(() => {
        setFruitStage(2);
        setFruitPos({ x: 430, y: 368 });
        sfx.whoosh();
      }, 330)
    );
    timers.current.push(
      setTimeout(() => {
        setFruitStage(3);
        setBasketT(Date.now());
        sfx.chime();
        sfx.sparkle();
      }, 850)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1900)
    );
  }

  const drag = useDragMove((_d, api) => dropLantern(api));

  const fruitTransition =
    fruitStage === 1
      ? "left .33s ease-out, top .33s ease-out"
      : fruitStage === 2
        ? "left .5s ease-in, top .5s cubic-bezier(.55,0,.9,.6)"
        : undefined;

  return (
    <Scene bg="linear-gradient(180deg,#2A3C55 0%,#33555E 55%,#3F6B5C 100%)">
      {/* stars */}
      {[
        { x: 110, y: 60 },
        { x: 300, y: 40 },
        { x: 520, y: 70 },
        { x: 660, y: 40 },
        { x: 850, y: 80 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.7, animation: `breathe ${1.3 + (i % 3) * 0.4}s ${i * 0.25}s ease-in-out infinite` }}
          aria-hidden
        >
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* orchard scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* moon */}
          <g transform="translate(838 62)">
            <circle r="30" fill="#FFF3C4" opacity="0.9" />
            <circle cx="-8" cy="-6" r="5" fill="#F5E1A4" />
            <circle cx="9" cy="7" r="4" fill="#F5E1A4" />
          </g>
          {/* far hills */}
          <path d="M 0 250 Q 220 210 450 244 Q 680 276 900 240 L 900 300 L 0 300 Z" fill="#28504C" opacity="0.75" />
          {/* orchard ground */}
          <rect x="0" y="308" width="900" height="152" fill="#3E5C46" />
          <rect x="0" y="308" width="900" height="7" fill="#35503C" />
          <path d="M 250 460 Q 380 380 520 330 Q 610 302 700 296" stroke="#8D6E63" strokeWidth="14" fill="none" opacity="0.5" strokeLinecap="round" />
          {[70, 260, 620, 840].map((x) => (
            <path key={x} d={`M ${x} 350 q 4 -14 8 0 M ${x + 16} 356 q 4 -10 8 0`} stroke="#4E9455" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          ))}
          {/* fence bits */}
          {[60, 300, 560, 820].map((x) => (
            <g key={x}>
              <rect x={x} y="296" width="8" height="26" rx="3" fill="#8D6E63" stroke="#5D4037" strokeWidth="2" />
            </g>
          ))}
          <rect x="48" y="304" width="290" height="6" rx="3" fill="#8D6E63" opacity="0.85" />
          <rect x="548" y="304" width="290" height="6" rx="3" fill="#8D6E63" opacity="0.85" />

          {/* light cones (fade in when a tree is revealed) */}
          {TREES.map((t, i) => {
            const lx = PARK[i].x;
            const ly = PARK[i].y;
            const on = revealedArr[i];
            return (
              <g key={`cone${i}`} style={{ opacity: on ? 1 : 0, transition: "opacity .6s ease" }}>
                <polygon points={`${lx - 10},${ly - 28} ${lx + 10},${ly - 28} ${t.x + 52},106 ${t.x - 52},106`} fill="#FFE082" opacity="0.17" />
                <polygon points={`${lx - 4},${ly - 28} ${lx + 4},${ly - 28} ${t.x + 24},106 ${t.x - 24},106`} fill="#FFF3C4" opacity="0.12" />
              </g>
            );
          })}

          {/* the three cute trees */}
          {TREES.map((t, i) => (
            <g key={`tree${i}`}>
              <ellipse cx={t.x} cy={316} rx={56} ry={10} fill="#22383C" opacity="0.6" />
              <path d={`M ${t.x - 17} 312 Q ${t.x - 13} 250 ${t.x - 9} 196 L ${t.x + 9} 196 Q ${t.x + 13} 250 ${t.x + 17} 312 Z`} fill="#6D4C41" stroke="#5D4037" strokeWidth="4" />
              <circle cx={t.x - 6} cy={252} r="3.4" fill="#4E342E" />
              <circle cx={t.x + 6} cy={252} r="3.4" fill="#4E342E" />
              <path d={`M ${t.x - 6} 264 Q ${t.x} 269 ${t.x + 6} 264`} stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d={`M ${t.x - 8} 214 Q ${t.x - 34} 200 ${t.x - 48} 184`} stroke="#5D4037" strokeWidth="9" fill="none" strokeLinecap="round" />
              <path d={`M ${t.x + 8} 214 Q ${t.x + 34} 200 ${t.x + 48} 184`} stroke="#5D4037" strokeWidth="9" fill="none" strokeLinecap="round" />
              <circle cx={t.x - 38} cy="172" r="34" fill="#2E7D32" stroke="#1B5E20" strokeWidth="3.5" />
              <circle cx={t.x + 38} cy="172" r="34" fill="#2E7D32" stroke="#1B5E20" strokeWidth="3.5" />
              <circle cx={t.x - 20} cy="126" r="32" fill="#43A047" stroke="#1B5E20" strokeWidth="3.5" />
              <circle cx={t.x + 20} cy="126" r="32" fill="#43A047" stroke="#1B5E20" strokeWidth="3.5" />
              <circle cx={t.x} cy="152" r="44" fill="#66BB6A" stroke="#1B5E20" strokeWidth="3.5" />
            </g>
          ))}

          {/* tree 0 reveal: sleepy bird nest */}
          <g style={{ opacity: revealedArr[0] ? 1 : 0, transition: "opacity .5s ease" }}>
            <ellipse cx="218" cy="182" rx="26" ry="14" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
            <ellipse cx="218" cy="178" rx="18" ry="8" fill="#5D4037" />
            <circle cx="210" cy="176" r="4.5" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="1.6" />
            <circle cx="224" cy="174" r="4.5" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="1.6" />
            <circle cx="218" cy="162" r="11" fill="#FFB74D" stroke="#E65100" strokeWidth="2.5" />
            <path d="M 212 162 Q 215 165 218 162" stroke="#3E2723" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 222 162 Q 225 165 228 162" stroke="#3E2723" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 226 166 l 6 2 -6 2.4 Z" fill="#FF8F00" />
            <text x="234" y="150" fontSize="13" fontWeight="900" fontStyle="italic" fill="#E8DCCE" opacity="0.8" style={{ animation: "float-up 1.8s ease-in-out infinite" }}>
              z
            </text>
          </g>

          {/* tree 1 reveal: beehive with bees */}
          <g style={{ opacity: revealedArr[1] ? 1 : 0, transition: "opacity .5s ease" }}>
            <line x1="450" y1="118" x2="450" y2="130" stroke="#5D4037" strokeWidth="3" />
            <ellipse cx="450" cy="140" rx="20" ry="10" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            <ellipse cx="450" cy="152" rx="26" ry="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            <ellipse cx="450" cy="164" rx="20" ry="10" fill="#FFCA28" stroke="#C9A227" strokeWidth="3" />
            <circle cx="450" cy="158" r="6" fill="#6D4C41" />
            <g style={{ animation: "bob 1.6s ease-in-out infinite" }}>
              <ellipse cx="412" cy="140" rx="7" ry="5" fill="#FFE082" stroke="#8A6D1B" strokeWidth="1.8" />
              <path d="M 408 136 L 416 144 M 416 136 L 408 144" stroke="#5D4037" strokeWidth="1.8" />
            </g>
            <g style={{ animation: "bob 1.9s .4s ease-in-out infinite" }}>
              <ellipse cx="492" cy="152" rx="7" ry="5" fill="#FFE082" stroke="#8A6D1B" strokeWidth="1.8" />
              <path d="M 488 148 L 496 156 M 496 148 L 488 156" stroke="#5D4037" strokeWidth="1.8" />
            </g>
          </g>

          {/* wicker basket at the orchard base */}
          <g transform="translate(430 402)">
            <ellipse cx="0" cy="34" rx="42" ry="7" fill="#22383C" opacity="0.5" />
            <path d="M 30 26 Q 55 -4 80 26" stroke="#8D6E63" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M 18 26 L 92 26 L 84 62 Q 55 70 26 62 Z" fill="#A1887F" stroke="#5D4037" strokeWidth="3.5" />
            <path d="M 22 36 Q 55 42 88 36 M 26 48 Q 55 54 84 48" stroke="#8D6E63" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            {(fruitStage >= 3 || done) && (
              <g style={{ animation: "pop-in .35s ease both" }}>
                <circle cx="55" cy="34" r="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* invisible tree zones */}
      {TREES.map((t, i) => (
        <div
          key={`tz${i}`}
          ref={(el) => {
            treeZoneRefs.current[i] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(t.x)}%`, top: `${pctY(205)}%`, width: "18%", height: "55%", transform: "translate(-50%, -50%)", zIndex: 4 }}
          aria-hidden
        />
      ))}

      {/* soft hint halo behind the correct tree */}
      {hlTreeHint && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(730)}%`,
            top: `${pctY(200)}%`,
            width: "24%",
            aspectRatio: "1 / 1.4",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "rgba(255,209,84,0.13)",
            animation: "breathe 1.4s ease-in-out infinite",
            zIndex: 3,
          }}
          aria-hidden
        />
      )}

      {/* the glowing invisible fruit (tree 2) — invisible until revealed, then tappable */}
      <button
        type="button"
        aria-label={fa ? "میوهٔ درخشان" : "glowing fruit"}
        disabled={solved || done || fruitStage !== 0}
        onClick={pickFruit}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(fruitPos.x)}%`,
          top: `${pctY(fruitPos.y)}%`,
          width: "8%",
          minWidth: 58,
          transform: "translate(-50%, -50%)",
          transition: fruitTransition,
          zIndex: fruitStage === 0 ? 11 : 30,
          opacity: fruitRevealed && fruitStage < 3 ? 1 : 0,
          pointerEvents: fruitRevealed && fruitStage === 0 && !solved && !done ? "auto" : "none",
          cursor: fruitStage === 0 ? "pointer" : "default",
        }}
        aria-hidden={!fruitRevealed}
      >
        <svg viewBox="0 0 70 74" className="block w-full" style={{ filter: "drop-shadow(0 0 14px #FFD154)", animation: "breathe 1.3s ease-in-out infinite" }} aria-hidden>
          <circle cx="35" cy="42" r="17" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
          <circle cx="29" cy="37" r="4.5" fill="#FFF3C4" opacity="0.85" />
          <line x1="35" y1="26" x2="35" y2="18" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
          <path d="M 35 20 Q 46 12 52 20 Q 44 26 35 20 Z" fill="#66BB6A" stroke="#2E7D32" strokeWidth="2.5" />
          <path d="M 12 14 l 1.6 4 4 0.5 -3 2.8 0.8 4 -3.4 -2 -3.4 2 0.8 -4 -3 -2.8 4 -0.5 Z" fill="#FFE082" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />
          <path d="M 58 24 l 1.4 3.4 3.4 0.4 -2.6 2.4 0.7 3.4 -2.9 -1.7 -2.9 1.7 0.7 -3.4 -2.6 -2.4 3.4 -0.4 Z" fill="#FFE082" style={{ animation: "breathe 1.4s .3s ease-in-out infinite" }} />
        </svg>
      </button>

      {/* the draggable magic lantern */}
      <div
        className="absolute"
        style={{
          left: `${pctX(lanternPos.x)}%`,
          top: `${pctY(lanternPos.y)}%`,
          width: "9%",
          minWidth: 68,
          transform: "translate(-50%, -50%)",
          transition: "left .55s cubic-bezier(.3,1.2,.5,1), top .55s cubic-bezier(.3,1.2,.5,1)",
          zIndex: drag.dragging ? 50 : 14,
        }}
      >
        <button
          type="button"
          ref={lanternRef}
          {...(solved || done ? {} : drag.bind)}
          aria-label={fa ? "فانوس جادویی" : "magic lantern"}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            transition: drag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: drag.dragging ? "grabbing" : "grab",
            filter: hlLantern ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 90 110" className="block w-full" style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }} aria-hidden>
            <circle cx="45" cy="64" r="36" fill="#FFD154" opacity="0.18" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
            <circle cx="45" cy="10" r="7" fill="none" stroke="#C9A227" strokeWidth="4" />
            <line x1="45" y1="17" x2="45" y2="28" stroke="#C9A227" strokeWidth="4" />
            <rect x="30" y="28" width="30" height="10" rx="4" fill="#C9A227" stroke="#8A6D1B" strokeWidth="2.5" />
            <rect x="24" y="38" width="42" height="52" rx="12" fill="#FFF3C4" opacity="0.35" stroke="#C9A227" strokeWidth="3.5" />
            <circle cx="45" cy="64" r="21" fill="#FFD154" opacity="0.3" />
            <path d="M 45 50 L 49.4 60 L 60.4 61 L 52.2 68.4 L 54.8 79 L 45 73 L 35.2 79 L 37.8 68.4 L 29.6 61 L 40.6 60 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" style={{ animation: "breathe 1.3s ease-in-out infinite" }} />
            <rect x="28" y="90" width="34" height="9" rx="4" fill="#C9A227" stroke="#8A6D1B" strokeWidth="2.5" />
          </svg>
        </button>
      </div>

      {/* sparkle rain around the basket when the fruit lands */}
      {basketT > 0 && (
        <div key={basketT} className="pointer-events-none absolute" style={{ left: `${pctX(430)}%`, top: `${pctY(390)}%`, width: "16%", transform: "translate(-50%, -50%)", zIndex: 28 }} aria-hidden>
          {[0, 1, 2, 3, 4].map((k) => (
            <svg key={k} viewBox="0 0 16 16" className="absolute" style={{ left: `${4 + k * 19}%`, top: `${10 + (k % 3) * 24}%`, width: "18%", animation: `float-up .9s ${k * 0.1}s ease-out both` }}>
              <path d="M 8 1 L 9.6 6 L 15 6.4 L 10.8 9.8 L 12 14.6 L 8 11.6 L 4 14.6 L 5.2 9.8 L 1 6.4 L 6.4 6 Z" fill="#FFE082" />
            </svg>
          ))}
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "میوهٔ نامرئی پیدا شد!"
              : "The invisible fruit is found!"
            : fruitRevealed
              ? fa
                ? "میوهٔ درخشان را لمس کن تا در سبد بیفتد!"
                : "Tap the glowing fruit to pluck it into the basket!"
              : fa
                ? "فانوس جادویی را روی درخت‌ها ببر تا میوهٔ پنهان آشکار شود!"
                : "Carry the magic lantern over the trees to reveal the hidden fruit!"}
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
            <span className="text-sm font-black">{fa ? "میوهٔ نامرئی پیدا شد! 🍎✨" : "The invisible fruit is found! 🍎✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <circle cx="8" cy="8" r="6" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
