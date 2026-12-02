"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 386 — The Dragon Egg. DOCX: «اژدها نمی‌تواند تخم خود را گرم    */
/* نگه دارد.» / راه‌حل: «تخم را داخل لانه قرار بده و پتو را روی آن بکش.» */
/* Mechanic: Egg-to-Nest Drag + Blanket Cover Step (medium). Mountain  */
/* ledge: a speckled egg shivers on the cold ground (wiggle + shiver   */
/* arcs + «لررر!/Brr!» bubble) beside a straw nest, a folded red       */
/* blanket rests on a stump, and a worried mama dragon watches from    */
/* the right. STEP 1: drag the egg and drop it over the nest           */
/* (overElement pad 20) → it snaps into the bowl (sfx.pop,             */
/* onProgress(0.5)), the dragon relaxes; a miss bounces the egg back   */
/* (sfx.whoosh + rate-limited mistake). STEP 2: the blanket wakes up   */
/* (subtle pulse) — drag it over the egg (overElement pad 30) → it     */
/* drapes over, warmth hearts float, the egg glows warm orange, a      */
/* tiny crack opens and a baby dragon snout peeks out with sparkles    */
/* (sfx.fanfare) → onSolved(). Differs from L380 (fit-by-shape drops): */
/* here two SEQUENTIAL drag phases gate each other. hintPulse glows    */
/* the egg in phase 1 and the blanket in phase 2.                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const EGG_START = { x: 292, y: 330 };
const NEST = { x: 452, y: 336 };
const EGG_IN_NEST = { x: 452, y: 314 };
const STUMP = { x: 132, y: 348 };
const BLANKET_START = { x: 132, y: 302 };
const DRAGON = { x: 700, y: 264 };

export default function Level386({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState(0);
  const [cracked, setCracked] = useState(false);
  const [done, setDone] = useState(false);
  const [eggShakeT, setEggShakeT] = useState(0);
  const [blanketShakeT, setBlanketShakeT] = useState(0);
  const eggRef = useRef<HTMLButtonElement | null>(null);
  const nestRef = useRef<HTMLDivElement | null>(null);
  const blanketRef = useRef<HTMLButtonElement | null>(null);
  const eggNestRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const active = !solved && !done;
  const hlEgg = hintPulse > 0 && phase === 0 && active;
  const hlBlanket = hintPulse > 0 && phase === 1 && active;

  function wrong(msgFa: string, msgEn: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: msgFa, en: msgEn });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase(2);
    onProgress(1);
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.sparkle(), 400));
    timers.current.push(
      setTimeout(() => {
        setCracked(true);
        sfx.tick();
      }, 800)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2200)
    );
  }

  function dropEgg(d: DragState, api: { reset: () => void }) {
    if (solved || doneRef.current || phase !== 0) {
      api.reset();
      return;
    }
    const hit = overElement(eggRef.current, nestRef.current, 20);
    api.reset();
    if (!hit) {
      if (!d.everMoved) {
        sfx.click();
        return;
      }
      sfx.whoosh();
      setEggShakeT(Date.now());
      wrong("ای وای! تخم را داخل لانه رها کن.", "Oops! Drop the egg inside the nest.");
      return;
    }
    setPhase(1);
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.chime(), 160));
    onProgress(0.5);
  }

  function dropBlanket(d: DragState, api: { reset: () => void }) {
    if (solved || doneRef.current || phase !== 1) {
      api.reset();
      return;
    }
    const hit = overElement(blanketRef.current, eggNestRef.current, 30);
    api.reset();
    if (!hit) {
      if (!d.everMoved) {
        sfx.click();
        return;
      }
      sfx.whoosh();
      setBlanketShakeT(Date.now());
      wrong("پتو را روی تخمِ داخل لانه بکش!", "Drag the blanket over the egg in the nest!");
      return;
    }
    winSeq();
  }

  const eggDrag = useDragMove((d, api) => dropEgg(d, api));
  const blanketDrag = useDragMove((d, api) => dropBlanket(d, api));

  const mood = done || phase === 2 ? "happy" : phase === 1 ? "relieved" : "worried";

  return (
    <Scene bg="#F3E8F7">
      {/* snowy mountain ledge scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* distant mountains */}
          <path d="M 0 372 L 132 258 L 250 372 Z" fill="#C4B3D6" opacity="0.85" />
          <path d="M 98 296 L 132 258 L 166 296 Q 132 282 98 296 Z" fill="#FDF8FE" />
          <path d="M 360 372 L 540 234 L 700 372 Z" fill="#B9A6CC" opacity="0.85" />
          <path d="M 500 272 L 540 234 L 580 272 Q 540 258 500 272 Z" fill="#FDF8FE" />
          <path d="M 700 372 L 812 292 L 900 372 Z" fill="#C4B3D6" opacity="0.85" />
          {/* snowy ground */}
          <rect x="0" y="372" width="900" height="88" fill="#E6D5EE" />
          <rect x="0" y="372" width="900" height="9" fill="#F8F2FA" />
          {/* snow dots */}
          {[
            { x: 60, y: 396, r: 4 }, { x: 210, y: 412, r: 5 }, { x: 330, y: 400, r: 3.5 },
            { x: 560, y: 420, r: 4.5 }, { x: 640, y: 396, r: 3.5 }, { x: 830, y: 410, r: 5 },
            { x: 90, y: 340, r: 3 }, { x: 260, y: 310, r: 2.6 }, { x: 620, y: 320, r: 3 },
            { x: 780, y: 250, r: 2.6 }, { x: 120, y: 200, r: 2.6 }, { x: 470, y: 190, r: 3 },
          ].map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity="0.85" />
          ))}
          {/* straw nest */}
          <ellipse cx={NEST.x} cy={NEST.y} rx="80" ry="30" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <ellipse cx={NEST.x} cy={NEST.y - 4} rx="60" ry="18" fill="#A1887F" />
          <path d={`M ${NEST.x - 52} ${NEST.y - 2} q 14 -10 28 0 M ${NEST.x - 18} ${NEST.y - 8} q 14 -10 28 0 M ${NEST.x + 16} ${NEST.y - 2} q 14 -10 28 0`} stroke="#D9C08A" strokeWidth="3" fill="none" strokeLinecap="round" />
          {[-52, -26, 0, 26, 52].map((dx, i) => (
            <circle key={i} cx={NEST.x + dx} cy={NEST.y + 22 - (i % 2) * 3} r="8" fill="#A1887F" stroke="#8D6E63" strokeWidth="2.5" />
          ))}
          {/* wooden stump with the folded blanket resting spot */}
          <rect x={STUMP.x - 22} y={STUMP.y - 8} width="44" height="40" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <ellipse cx={STUMP.x} cy={STUMP.y - 8} rx="24" ry="9" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
          <ellipse cx={STUMP.x} cy={STUMP.y - 8} rx="13" ry="4.5" fill="none" stroke="#8D6E63" strokeWidth="2.5" />
        </svg>
      </div>
      {/* ground strip continuation below the svg band */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: 0, height: "16%", background: "#E6D5EE" }} aria-hidden />

      {/* invisible drop zones */}
      <div
        ref={(el) => {
          nestRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(NEST.x)}%`, top: `${pctY(NEST.y)}%`, width: "22%", height: "16%", transform: "translate(-50%, -50%)", zIndex: 4 }}
        aria-hidden
      />
      <div
        ref={(el) => {
          eggNestRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(EGG_IN_NEST.x)}%`, top: `${pctY(EGG_IN_NEST.y)}%`, width: "15%", height: "18%", transform: "translate(-50%, -50%)", zIndex: 4 }}
        aria-hidden
      />

      {/* egg snugged into the nest (after step 1) — outer keeps the
          translate(-50%,-50%) centering, inner runs the pop-in animation
          so the keyframes can never override the centering transform */}
      {phase >= 1 && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(EGG_IN_NEST.x)}%`,
            top: `${pctY(EGG_IN_NEST.y)}%`,
            width: "11%",
            minWidth: 58,
            transform: "translate(-50%, -50%)",
            zIndex: 12,
          }}
        >
          <div
            style={{
              animation: "pop-in .4s ease both",
              filter: phase >= 2 ? "drop-shadow(0 0 16px rgba(255,112,67,.85))" : "drop-shadow(0 0 9px rgba(255,213,84,.7))",
            }}
          >
            <svg viewBox="0 0 100 120" className="block w-full" aria-hidden>
              <EggArt />
            </svg>
          </div>
        </div>
      )}

      {/* covered egg: blanket drape + warmth + baby peek (after step 2);
          centering kept on the outer div, pop-in runs on the inner div */}
      {phase >= 2 && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(NEST.x)}%`, top: `${pctY(300)}%`, width: "26%", minWidth: 150, transform: "translate(-50%, -50%)", zIndex: 14 }}
        >
          <div style={{ animation: "pop-in .45s ease both" }}>
          <svg viewBox="0 0 220 120" className="block w-full" aria-hidden>
            {/* egg crown poking above the blanket */}
            <path d="M 92 14 Q 110 5 128 14 L 128 30 Q 110 22 92 30 Z" fill="#F6EFDA" stroke="#C9B99A" strokeWidth="3" />
            {cracked && <path d="M 104 8 L 111 15 L 106 21 L 113 27" stroke="#8D6E63" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
            {/* red blanket drape */}
            <path d="M 12 34 Q 110 10 208 34 L 214 92 Q 110 116 6 92 Z" fill="#EF5350" stroke="#C62828" strokeWidth="4" />
            <path d="M 40 44 Q 110 26 180 44 M 26 66 Q 110 48 194 66" stroke="#C62828" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
            <path d="M 8 92 Q 110 114 212 92" stroke="#FFD54F" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="148" y="56" width="22" height="15" rx="4" fill="#FFD54F" stroke="#C9A227" strokeWidth="2.5" transform="rotate(-8 159 63)" />
            {/* baby dragon snout peeking out */}
            {cracked && (
              <g style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                <ellipse cx="110" cy="103" rx="17" ry="11" fill="#4DB6AC" stroke="#2E8B83" strokeWidth="3" />
                <circle cx="104" cy="100" r="2.2" fill="#1F6E66" />
                <circle cx="116" cy="100" r="2.2" fill="#1F6E66" />
              </g>
            )}
            {/* sparkles */}
            {[
              { x: 24, y: 22 }, { x: 196, y: 24 }, { x: 40, y: 100 }, { x: 182, y: 98 },
            ].map((p, i) => (
              <path key={i} d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z" transform={`translate(${p.x} ${p.y})`} fill="#FFE082" style={{ animation: `star-pop .5s ${0.2 + i * 0.13}s ease both` }} />
            ))}
          </svg>
          {/* warmth hearts */}
          {[
            { x: 372, y: 250, d: 0 }, { x: 452, y: 238, d: 0.4 }, { x: 528, y: 254, d: 0.8 },
          ].map((h, i) => (
            <svg key={i} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: `${pctX(h.x)}%`, top: `${pctY(h.y)}%`, width: "2.6%", transform: "translate(-50%, -50%)", animation: `float-up 1.8s ${h.d}s ease-in-out infinite` }} aria-hidden>
              <path d="M 10 17 C 4 12 1 8.5 1 5.5 C 1 3 3 1 5.5 1 C 7.5 1 9 2 10 4 C 11 2 12.5 1 14.5 1 C 17 1 19 3 19 5.5 C 19 8.5 16 12 10 17 Z" fill="#F48FB1" stroke="#C2185B" strokeWidth="1.2" />
            </svg>
          ))}
          </div>
        </div>
      )}

      {/* the shivering egg (draggable in step 1) */}
      {phase === 0 && (
        <div className="absolute" style={{ left: `${pctX(EGG_START.x)}%`, top: `${pctY(EGG_START.y)}%`, width: "12%", minWidth: 62, aspectRatio: "100 / 120", transform: "translate(-50%, -50%)", zIndex: eggDrag.dragging ? 50 : 30 }}>
          <button
            type="button"
            ref={(el) => {
              eggRef.current = el;
            }}
            {...(active ? eggDrag.bind : {})}
            aria-label={fa ? "تخم اژدها؛ به لانه ببرش" : "dragon egg; drag it to the nest"}
            disabled={!active}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${eggDrag.x}px, ${eggDrag.y}px)`,
              transition: eggDrag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: active ? (eggDrag.dragging ? "grabbing" : "grab") : "default",
              filter: hlEgg ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <span key={eggShakeT} className="block" style={eggShakeT ? { animation: "shake-hard .5s ease-in-out" } : undefined}>
              <svg viewBox="0 0 100 120" className="block w-full" style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,.15))" }} aria-hidden>
                <g style={{ animation: "wobble 1.3s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 92%" }}>
                  <EggArt />
                  <path d="M 4 38 q -5 7 0 14 M 96 38 q 5 7 0 14" stroke="#B4A6CC" strokeWidth="3" fill="none" strokeLinecap="round" />
                </g>
              </svg>
            </span>
          </button>
          {/* Brr bubble */}
          <div className="pointer-events-none absolute" style={{ left: "50%", top: "-24%", transform: "translate(-50%, -50%)" }}>
            <span dir={fa ? "rtl" : "ltr"} className="inline-block rounded-full px-2.5 py-0.5 text-[12px] font-black" style={{ background: "#FFF8E1", color: "#4A3660", border: "2.5px solid #C9A227", whiteSpace: "nowrap", animation: "wobble 1.6s ease-in-out infinite" }}>
              {fa ? "لررر!" : "Brr!"}
            </span>
          </div>
        </div>
      )}

      {/* the folded blanket (active in step 2) */}
      {phase <= 1 && (
        <div className="absolute" style={{ left: `${pctX(BLANKET_START.x)}%`, top: `${pctY(BLANKET_START.y)}%`, width: "14%", minWidth: 74, aspectRatio: "130 / 86", transform: "translate(-50%, -50%)", zIndex: blanketDrag.dragging ? 50 : 28 }}>
          <button
            type="button"
            ref={(el) => {
              blanketRef.current = el;
            }}
            {...(active && phase === 1 ? blanketDrag.bind : {})}
            onClick={() => {
              if (phase === 0 && active) sfx.click();
            }}
            aria-label={fa ? "پتو؛ روی تخم بکشش" : "blanket; drag it over the egg"}
            disabled={!active}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${blanketDrag.x}px, ${blanketDrag.y}px)`,
              transition: blanketDrag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: active ? (phase === 1 ? (blanketDrag.dragging ? "grabbing" : "grab") : "default") : "default",
              filter: hlBlanket ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <span
              key={blanketShakeT}
              className="block"
              style={{ animation: blanketShakeT ? "shake-hard .5s ease-in-out" : phase === 1 ? "breathe 1.6s ease-in-out infinite" : undefined }}
            >
              <svg viewBox="0 0 130 86" className="block w-full" style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,.15))" }} aria-hidden>
                <rect x="12" y="42" width="106" height="32" rx="12" fill="#EF5350" stroke="#C62828" strokeWidth="3.5" />
                <rect x="22" y="20" width="86" height="30" rx="12" fill="#F16862" stroke="#C62828" strokeWidth="3.5" />
                <path d="M 30 35 q 18 -8 36 0 M 68 56 q 16 -7 32 0" stroke="#C62828" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75" />
                <path d="M 14 68 h 102" stroke="#FFD54F" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        </div>
      )}

      {/* mama dragon */}
      <button
        type="button"
        aria-label={fa ? "اژدهای مادر" : "mama dragon"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(DRAGON.x)}%`, top: `${pctY(DRAGON.y)}%`, width: "24%", minWidth: 170, transform: "translate(-50%, -50%)", zIndex: 18, cursor: "default" }}
      >
        <svg viewBox="0 0 230 210" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.15))", animation: mood === "happy" ? "bob .9s ease-in-out 2" : undefined }} aria-hidden>
          <DragonArt mood={mood} />
        </svg>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p dir={fa ? "rtl" : "ltr"} className="text-center text-xs font-black text-[#5A4676]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "تخم گرم شد و اژدهای کوچک سرک کشید!"
              : "The egg is warm and the baby dragon peeks out!"
            : phase === 0
              ? fa
                ? "تخم روی زمین سرد لرزیده؛ آن را داخل لانه بگذار!"
                : "The egg is shivering on the cold ground; put it in the nest!"
              : fa
                ? "آفرین! حالا پتو را روی تخم بکش تا گرم شود."
                : "Well done! Now drag the blanket over the egg to warm it."}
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
            <span dir={fa ? "rtl" : "ltr"} className="text-sm font-black">
              {fa ? "تخم گرم شد! 🐉💛" : "The egg is warm! 🐉💛"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 3 2 h 10 v 8 l -5 5 -5 -5 Z" fill={["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.5" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* speckled cream egg */
function EggArt() {
  return (
    <g>
      <path d="M 50 8 C 74 8 88 46 88 74 C 88 100 72 112 50 112 C 28 112 12 100 12 74 C 12 46 26 8 50 8 Z" fill="#F6EFDA" stroke="#C9B99A" strokeWidth="4" />
      {[
        { x: 36, y: 44, c: "#AB47BC" }, { x: 62, y: 36, c: "#8D6E63" }, { x: 70, y: 66, c: "#AB47BC" },
        { x: 34, y: 74, c: "#8D6E63" }, { x: 52, y: 92, c: "#AB47BC" }, { x: 58, y: 56, c: "#8D6E63" },
      ].map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r="3.2" fill={s.c} opacity="0.75" />
      ))}
      <path d="M 30 26 Q 38 18 48 16" stroke="#FFFFFF" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

/* kawaii mama dragon with mood-dependent face: worried | relieved | happy */
function DragonArt({ mood }: { mood: "worried" | "relieved" | "happy" }) {
  return (
    <g>
      {/* tail */}
      <path d="M 44 152 Q 12 152 14 118 Q 16 100 32 104" stroke="#4CAF50" strokeWidth="13" fill="none" strokeLinecap="round" />
      {/* wings */}
      <path d="M 60 110 Q 30 76 46 58 Q 64 70 68 98 Z" fill="#4CAF50" stroke="#356E37" strokeWidth="3" />
      <path d="M 170 110 Q 200 76 184 58 Q 166 70 162 98 Z" fill="#4CAF50" stroke="#356E37" strokeWidth="3" />
      {/* body + belly */}
      <ellipse cx="115" cy="138" rx="60" ry="50" fill="#66BB6A" stroke="#356E37" strokeWidth="4" />
      <ellipse cx="115" cy="156" rx="36" ry="28" fill="#C8E6C9" />
      {/* feet */}
      <ellipse cx="92" cy="192" rx="16" ry="9" fill="#4CAF50" stroke="#356E37" strokeWidth="3" />
      <ellipse cx="138" cy="192" rx="16" ry="9" fill="#4CAF50" stroke="#356E37" strokeWidth="3" />
      {/* head */}
      <circle cx="115" cy="68" r="42" fill="#66BB6A" stroke="#356E37" strokeWidth="4" />
      {/* horns */}
      <path d="M 82 38 Q 88 18 96 36 Z" fill="#FFF6DF" stroke="#C9B99A" strokeWidth="2.5" />
      <path d="M 134 36 Q 142 18 148 38 Z" fill="#FFF6DF" stroke="#C9B99A" strokeWidth="2.5" />
      {/* snout */}
      <ellipse cx="115" cy="88" rx="26" ry="17" fill="#A5D6A7" stroke="#356E37" strokeWidth="3" />
      <circle cx="106" cy="84" r="2.6" fill="#356E37" />
      <circle cx="124" cy="84" r="2.6" fill="#356E37" />
      {/* face by mood */}
      {mood === "worried" && (
        <>
          <path d="M 88 44 L 104 51" stroke="#356E37" strokeWidth="3" strokeLinecap="round" />
          <path d="M 142 44 L 126 51" stroke="#356E37" strokeWidth="3" strokeLinecap="round" />
          <circle cx="98" cy="60" r="4.5" fill="#2E4A2E" />
          <circle cx="132" cy="60" r="4.5" fill="#2E4A2E" />
          <circle cx="99.5" cy="58.5" r="1.5" fill="#FFFFFF" />
          <circle cx="133.5" cy="58.5" r="1.5" fill="#FFFFFF" />
          <path d="M 100 99 Q 108 94 115 99 Q 122 104 130 99" stroke="#356E37" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* claws wrung near the mouth */}
          <circle cx="86" cy="106" r="7" fill="#A5D6A7" stroke="#356E37" strokeWidth="2.5" />
          <circle cx="144" cy="106" r="7" fill="#A5D6A7" stroke="#356E37" strokeWidth="2.5" />
        </>
      )}
      {mood === "relieved" && (
        <>
          <circle cx="98" cy="60" r="4.5" fill="#2E4A2E" />
          <circle cx="132" cy="60" r="4.5" fill="#2E4A2E" />
          <path d="M 102 100 Q 115 108 128 100" stroke="#356E37" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "happy" && (
        <>
          <path d="M 91 60 Q 98 53 105 60" stroke="#2E4A2E" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 125 60 Q 132 53 139 60" stroke="#2E4A2E" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 100 98 Q 115 112 130 98 Z" fill="#356E37" />
          <circle cx="84" cy="72" r="5.5" fill="#F8BBD0" opacity="0.8" />
          <circle cx="146" cy="72" r="5.5" fill="#F8BBD0" opacity="0.8" />
          <path d="M 60 110 Q 44 92 52 80" stroke="#4CAF50" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M 170 110 Q 186 92 178 80" stroke="#4CAF50" strokeWidth="9" fill="none" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}
