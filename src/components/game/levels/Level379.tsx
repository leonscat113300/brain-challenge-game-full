"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 379 — The Size Potion. DOCX: «معجون تغییر اندازه آماده         */
/* نیست.» / راه‌حل: «مواد را طبق ترتیب شکل‌های کوچک، متوسط و بزرگ        */
/* داخل دیگ بریز.» Mechanic: Size Sequence Cauldron Pour (S→M→L).      */
/* Brew corner: big cauldron center-right on a tripod with a small     */
/* fire; wooden shelf at left holds TINY blue crystal, MEDIUM green    */
/* herb bunch, LARGE red mushroom. A recipe card above the cauldron    */
/* shows small circle → medium square → large triangle. Drag each      */
/* ingredient into the cauldron: correct NEXT size sinks in (sfx.pop   */
/* + chime, splash, onProgress(n/3)); wrong order springs back with a  */
/* rate-limited dynamic mistake naming the needed size. When all 3 in  */
/* → potion turns purple, bubbles up, cauldron GROWS then SHRINKS      */
/* (the size-change magic) → win. hintPulse glows the next needed      */
/* ingredient + the recipe card.                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const CAULDRON = { x: 600, y: 300 };
const SIZES_FA = ["کوچک", "متوسط", "بزرگ"];
const SIZES_EN = ["small", "medium", "large"];
const ING_NAMES_FA = ["بلور کوچک", "سبزی متوسط", "قارچ بزرگ"];
const ING_NAMES_EN = ["small crystal", "medium herbs", "large mushroom"];
const INGS = [
  { x: 145, y: 142, w: "7.5%", min: 56 },
  { x: 145, y: 211, w: "10.5%", min: 78 },
  { x: 145, y: 282, w: "13%", min: 98 },
];

export default function Level379({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [poured, setPoured] = useState(0);
  const [sinking, setSinking] = useState<{ i: number; t: number } | null>(null);
  const [splashT, setSplashT] = useState(0);
  const [scale, setScale] = useState(1);
  const [brewing, setBrewing] = useState(false);
  const [done, setDone] = useState(false);
  const ingRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cauldronZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlCard = hintPulse > 0 && poured < 3 && !done && !solved;
  const hlIng = (i: number) => hintPulse > 0 && poured === i && poured < 3 && !done && !solved;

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
    setBrewing(true);
    sfx.sparkle();
    timers.current.push(
      setTimeout(() => {
        setScale(1.28);
        sfx.boing();
      }, 500)
    );
    timers.current.push(
      setTimeout(() => {
        setScale(1);
        sfx.pop();
      }, 1000)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1250));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2150)
    );
  }

  function dropIng(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = overElement(ingRefs.current[i], cauldronZoneRef, 20);
    api.reset();
    if (!hit) {
      sfx.click();
      return;
    }
    if (i !== poured) {
      wrong(`اول باید مادهٔ ${SIZES_FA[poured]} را بریزی!`, `Pour the ${SIZES_EN[poured]} ingredient first!`);
      return;
    }
    const n = poured + 1;
    setPoured(n);
    setSinking({ i, t: Date.now() });
    setSplashT(Date.now());
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.chime(), 140));
    onProgress(n / 3);
    timers.current.push(setTimeout(() => setSinking(null), 430));
    if (n >= 3) winSeq();
  }

  const drag0 = useDragMove((_d, api) => dropIng(0, api));
  const drag1 = useDragMove((_d, api) => dropIng(1, api));
  const drag2 = useDragMove((_d, api) => dropIng(2, api));
  const drags = [drag0, drag1, drag2];

  return (
    <Scene bg="linear-gradient(180deg,#2B3A44 0%,#39564E 55%,#47685A 100%)">
      {/* drifting dust motes */}
      {[
        { x: 330, y: 80 },
        { x: 500, y: 130 },
        { x: 760, y: 90 },
        { x: 840, y: 250 },
        { x: 300, y: 350 },
        { x: 700, y: 380 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.55, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}
          aria-hidden
        >
          <circle cx="6" cy="6" r="3.6" fill="#FFE9A8" />
        </svg>
      ))}

      {/* brew corner scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* stone wall */}
          <rect x="0" y="0" width="900" height="392" fill="#3A4C50" />
          <g stroke="#31414A" strokeWidth="3">
            {[70, 140, 210, 280, 350].map((y) => (
              <line key={y} x1="0" y1={y} x2="900" y2={y} />
            ))}
            {[130, 270, 410, 550, 690, 830].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="70" />
            ))}
            {[200, 340, 480, 620, 760].map((x) => (
              <line key={x} x1={x} y1="70" x2={x} y2="140" />
            ))}
          </g>
          {/* hanging dried herb bundles */}
          {[
            { x: 320, y: 46 },
            { x: 375, y: 38 },
          ].map((h, i) => (
            <g key={i} transform={`translate(${h.x} ${h.y})`}>
              <line x1="0" y1="-14" x2="0" y2="0" stroke="#8D6E63" strokeWidth="2.5" />
              {[0, 1, 2].map((k) => (
                <ellipse key={k} cx={(k - 1) * 8} cy="10" rx="5" ry="12" fill="#2E7D32" stroke="#1B5E20" strokeWidth="2" transform={`rotate(${(k - 1) * 14} ${(k - 1) * 8} 10)`} />
              ))}
            </g>
          ))}
          {/* wooden floor */}
          <rect x="0" y="392" width="900" height="68" fill="#5D4037" />
          <rect x="0" y="392" width="900" height="7" fill="#4E342E" />
          {[140, 320, 500, 680, 860].map((x) => (
            <line key={x} x1={x - 65} y1="428" x2={x + 65} y2="428" stroke="#4E342E" strokeWidth="3" />
          ))}
          {/* stone platform under the cauldron */}
          <ellipse cx={CAULDRON.x} cy="398" rx="150" ry="16" fill="#44584F" />
          <ellipse cx={CAULDRON.x} cy="394" rx="150" ry="14" fill="#52665C" />
          {/* shelf rack (left) */}
          <rect x="38" y="100" width="16" height="290" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3.5" />
          <rect x="228" y="100" width="16" height="290" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3.5" />
          {[180, 262, 344].map((y) => (
            <g key={y}>
              <rect x="30" y={y - 8} width="222" height="16" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
              <path d={`M 52 ${y + 8} l 12 14 h -24 Z`} fill="#5D4037" />
              <path d={`M 210 ${y + 8} l 12 14 h -24 Z`} fill="#5D4037" />
            </g>
          ))}
        </svg>
      </div>

      {/* cauldron (drop zone + art), grows/shrinks when the potion is done */}
      <div
        ref={cauldronZoneRef}
        className="absolute"
        style={{
          left: `${pctX(CAULDRON.x)}%`,
          top: `${pctY(CAULDRON.y)}%`,
          width: "24%",
          minWidth: 170,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transition: "transform .5s cubic-bezier(.3,1.4,.5,1)",
          zIndex: 13,
        }}
      >
        <svg viewBox="0 0 220 180" className="block w-full" style={{ filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))" }} aria-hidden>
          {/* magic glow while brewing */}
          <circle cx="110" cy="88" r="82" fill="#FFD154" opacity={brewing ? 0.16 : 0} style={{ transition: "opacity .6s ease" }} />
          {/* tripod legs */}
          <line x1="66" y1="142" x2="50" y2="176" stroke="#37474F" strokeWidth="8" strokeLinecap="round" />
          <line x1="154" y1="142" x2="170" y2="176" stroke="#37474F" strokeWidth="8" strokeLinecap="round" />
          <line x1="110" y1="148" x2="110" y2="178" stroke="#37474F" strokeWidth="8" strokeLinecap="round" />
          {/* small fire */}
          <g transform="translate(110 170)">
            <rect x="-30" y="-2" width="60" height="8" rx="4" fill="#5D4037" />
            <g style={{ animation: "breathe 1s ease-in-out infinite" }}>
              <path d="M -12 0 Q -16 -12 -8 -18 Q -8 -8 -2 -10 Q -4 -18 2 -22 Q 6 -12 10 -6 Q 14 0 8 4 Q 0 8 -12 0 Z" fill="#FFB74D" stroke="#E65100" strokeWidth="2.5" />
              <path d="M -2 -4 Q 2 -10 4 -4 Q 6 0 0 2 Q -4 0 -2 -4 Z" fill="#FFE082" />
            </g>
          </g>
          {/* pot body */}
          <path d="M 18 62 Q 22 150 110 150 Q 198 150 202 62 Z" fill="#37474F" stroke="#263238" strokeWidth="5" />
          <ellipse cx="110" cy="62" rx="92" ry="15" fill="#455A64" stroke="#263238" strokeWidth="5" />
          {/* liquid: teal → purple when the potion is ready */}
          <ellipse cx="110" cy="62" rx="78" ry="10" fill={brewing ? "#7E57C2" : "#26A69A"} style={{ transition: "fill .6s ease" }} />
          {brewing &&
            [0, 1, 2].map((k) => (
              <circle key={k} cx={78 + k * 32} cy={60} r={5 + (k % 2) * 2} fill="#B39DDB" opacity="0.85" style={{ animation: `float-up 1.3s ${k * 0.3}s ease-out infinite` }} />
            ))}
          {/* cute face on the pot */}
          <circle cx="86" cy="102" r="6" fill="#FFF8E1" />
          <circle cx="134" cy="102" r="6" fill="#FFF8E1" />
          <circle cx="87.5" cy="103.5" r="2.8" fill="#263238" />
          <circle cx="135.5" cy="103.5" r="2.8" fill="#263238" />
          <path d="M 96 120 Q 110 130 124 120" stroke="#FFF8E1" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="70" cy="116" r="6" fill="#E57373" opacity="0.5" />
          <circle cx="150" cy="116" r="6" fill="#E57373" opacity="0.5" />
        </svg>
      </div>

      {/* recipe card: small → medium → large */}
      <div
        className="absolute"
        style={{
          left: "63%",
          top: "9.5%",
          width: "28%",
          minWidth: 250,
          zIndex: 14,
          background: "#FFF8E1",
          border: "4px solid #D9C08A",
          borderRadius: 18,
          boxShadow: "0 6px 14px rgba(0,0,0,.35)",
          animation: "pop-in .4s ease both",
          filter: hlCard ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <p className="mb-1 mt-1.5 text-center text-[11px] font-black text-[#6D4C41]">{fa ? "ترتیب ریختن مواد" : "Pouring order"}</p>
        <div className="flex items-end justify-center gap-1 px-3 pb-2">
          <div className="flex flex-col items-center" style={{ width: "24%" }}>
            <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
              <circle cx="20" cy="20" r="9" fill="#4DD0E1" stroke="#00838F" strokeWidth="3" />
            </svg>
            <span className="text-[9px] font-black text-[#8D6E63]">{fa ? "کوچک" : "small"}</span>
          </div>
          <svg viewBox="0 0 28 16" className="w-[9%]" aria-hidden>
            <path d="M 2 8 H 22 M 16 2 L 23 8 L 16 14" stroke="#8A6D3B" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="flex flex-col items-center" style={{ width: "26%" }}>
            <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
              <rect x="7" y="7" width="26" height="26" rx="7" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
            </svg>
            <span className="text-[9px] font-black text-[#8D6E63]">{fa ? "متوسط" : "medium"}</span>
          </div>
          <svg viewBox="0 0 28 16" className="w-[9%]" aria-hidden>
            <path d="M 2 8 H 22 M 16 2 L 23 8 L 16 14" stroke="#8A6D3B" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="flex flex-col items-center" style={{ width: "28%" }}>
            <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
              <path d="M 20 3 L 37 36 L 3 36 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <span className="text-[9px] font-black text-[#8D6E63]">{fa ? "بزرگ" : "large"}</span>
          </div>
        </div>
      </div>

      {/* splash bubbles at the cauldron mouth */}
      {splashT > 0 && (
        <div key={splashT} className="pointer-events-none absolute" style={{ left: `${pctX(600)}%`, top: `${pctY(246)}%`, width: "12%", transform: "translate(-50%, -50%)", zIndex: 16 }} aria-hidden>
          {[0, 1, 2, 3].map((k) => (
            <svg key={k} viewBox="0 0 20 20" className="absolute" style={{ left: `${8 + k * 22}%`, top: `${10 + (k % 2) * 30}%`, width: "30%", animation: `float-up .7s ${k * 0.08}s ease-out both` }}>
              <circle cx="10" cy="10" r="7" fill="#B2DFDB" opacity="0.85" />
            </svg>
          ))}
        </div>
      )}

      {/* ingredients on the shelf (draggable) + sink-in overlay */}
      {INGS.map((p, i) => {
        const isGone = poured > i;
        const showSinking = isGone && sinking !== null && sinking.i === i;
        if (isGone && !showSinking) return null;
        const d = drags[i];
        return (
          <div key={i} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: p.w, minWidth: p.min, transform: "translate(-50%, -50%)", zIndex: d.dragging ? 50 : poured === i ? 16 : 12 }}>
            {showSinking ? (
              <div className="w-full" style={{ animation: "pop-in .4s ease-in both reverse" }} aria-hidden>
                <IngArt i={i} />
              </div>
            ) : (
              <button
                type="button"
                ref={(el) => {
                  ingRefs.current[i] = el;
                }}
                {...(solved || done ? {} : d.bind)}
                aria-label={fa ? ING_NAMES_FA[i] : ING_NAMES_EN[i]}
                disabled={solved || done}
                className="block h-full w-full border-none bg-transparent p-0"
                style={{
                  transform: `translate(${d.x}px, ${d.y}px)`,
                  transition: d.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
                  touchAction: "none",
                  cursor: d.dragging ? "grabbing" : "grab",
                  filter: hlIng(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                }}
              >
                <IngArt i={i} />
              </button>
            )}
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "معجون اندازه آماده شد!"
              : "The size potion is ready!"
            : poured === 0
              ? fa
                ? "مواد را به ترتیب کوچک، متوسط، بزرگ در دیگ بریز!"
                : "Pour the ingredients in order: small, medium, large!"
              : poured === 1
                ? fa
                  ? "عالی! حالا مادهٔ متوسط را بریز."
                  : "Great! Now the medium ingredient."
                : fa
                  ? "آخرین ماده: قارچ بزرگ را بریز!"
                  : "Last one: pour the large mushroom!"}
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
            <span className="text-sm font-black">{fa ? "معجون اندازه آماده شد! 🧪✨" : "The size potion is ready! 🧪✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* ingredient art: 0 tiny blue crystal, 1 medium green herb bunch, 2 large red mushroom */
function IngArt({ i }: { i: number }) {
  if (i === 0) {
    return (
      <svg viewBox="0 0 70 74" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
        <polygon points="35,8 54,34 35,62 16,34" fill="#4DD0E1" stroke="#00838F" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="35,8 44,34 35,62" fill="#80DEEA" opacity="0.7" />
        <polygon points="16,34 35,26 54,34" fill="#B2EBF2" opacity="0.5" />
        <path d="M 24 16 l 1.8 4.4 4.6 0.6 -3.4 3.2 0.9 4.6 -3.9 -2.3 -3.9 2.3 0.9 -4.6 -3.4 -3.2 4.6 -0.6 Z" fill="#FFFFFF" opacity="0.9" />
        <circle cx="50" cy="16" r="2.4" fill="#E0F7FA" />
      </svg>
    );
  }
  if (i === 1) {
    return (
      <svg viewBox="0 0 110 92" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
        <ellipse cx="30" cy="40" rx="12" ry="26" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" transform="rotate(-24 30 40)" />
        <ellipse cx="80" cy="40" rx="12" ry="26" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" transform="rotate(24 80 40)" />
        <ellipse cx="43" cy="30" rx="12" ry="28" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3" transform="rotate(-10 43 30)" />
        <ellipse cx="67" cy="30" rx="12" ry="28" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3" transform="rotate(10 67 30)" />
        <ellipse cx="55" cy="26" rx="12" ry="30" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
        <rect x="38" y="62" width="34" height="12" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5" />
        <circle cx="86" cy="20" r="2.6" fill="#C8E6C9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 130 120" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
      <path d="M 50 62 Q 46 100 52 110 Q 65 118 78 110 Q 84 100 80 62 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3.5" />
      <circle cx="58" cy="84" r="3" fill="#5D4037" />
      <circle cx="72" cy="84" r="3" fill="#5D4037" />
      <path d="M 58 92 Q 65 97 72 92" stroke="#5D4037" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M 20 62 Q 20 16 65 14 Q 110 16 110 62 Q 88 70 65 70 Q 42 70 20 62 Z" fill="#EF5350" stroke="#C62828" strokeWidth="4" />
      <circle cx="40" cy="36" r="6" fill="#FFFFFF" opacity="0.9" />
      <circle cx="66" cy="26" r="5" fill="#FFFFFF" opacity="0.9" />
      <circle cx="90" cy="42" r="6" fill="#FFFFFF" opacity="0.9" />
      <circle cx="56" cy="50" r="4" fill="#FFFFFF" opacity="0.9" />
      <path d="M 34 112 q 3 -10 6 0 M 92 112 q 3 -10 6 0" stroke="#66BB6A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
