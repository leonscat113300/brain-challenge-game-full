"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 401 — The Lost Gem. DOCX: «جواهر گران‌قیمت ناپدید شده است؛    */
/* آن را پیدا کن!» / "The precious gem has vanished; find it!"         */
/* Mechanic: Rug Peel Gem Search (easy). A cozy study room: a          */
/* bookshelf, a table with a vase, a plant and a cushion are friendly  */
/* decoys (neutral clicks with a dust puff). A big round RUG lies      */
/* beside the table — a tiny sparkle line escapes its edge as a clue,  */
/* and a kawaii purple-pink GEM hides beneath it (lower z). STEP 1:    */
/* drag the rug in ANY direction ≥60px → it peels away (scales down    */
/* toward the corner and flips aside), revealing the gem               */
/* (sfx.whoosh → pop, onProgress(0.6)). STEP 2: tap the gem → it leaps */
/* up gleaming, sparkle → chime → fanfare → onSolved. After the reveal */
/* tapping decoys gently reminds: «جواهر همین‌جاست! رویش ضربه بزن.»    */
/* DIFFERS from L398 (lift frame UP on a wall) and L383 (chest): a     */
/* floor-rug peel/flip gesture in a room search.                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const RUG = { x: 430, y: 318 };
const PEELED_RUG = { x: 636, y: 392 };
const GEM = { x: 430, y: 318 };
const PEEL_PX = 60;

function GemArt() {
  return (
    <svg viewBox="0 0 120 100" className="block w-full" aria-hidden>
      <polygon points="60,4 96,32 82,92 38,92 24,32" fill="#E1A7DC" stroke="#AB47BC" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="60,4 78,32 60,52 42,32" fill="#F3C3F0" stroke="#AB47BC" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="42,32 78,32 82,92 38,92" fill="#C77BD4" stroke="#AB47BC" strokeWidth="3" strokeLinejoin="round" opacity="0.85" />
      <path d="M 30 36 L 42 32 L 60 52" fill="none" stroke="#F8E8FA" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      <circle cx="52" cy="62" r="3" fill="#4E342E" />
      <circle cx="68" cy="62" r="3" fill="#4E342E" />
      <path d="M 54 70 Q 60 76 66 70" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="68" r="3.4" fill="#F8BBD0" opacity="0.85" />
      <circle cx="74" cy="68" r="3.4" fill="#F8BBD0" opacity="0.85" />
      <path d="M 24 30 l 5 -5 M 20 44 l 6 -2" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function RugArt() {
  return (
    <svg viewBox="0 0 260 150" className="block w-full" aria-hidden>
      <ellipse cx="130" cy="75" rx="124" ry="66" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="6" />
      <ellipse cx="130" cy="75" rx="96" ry="48" fill="none" stroke="#E8A26B" strokeWidth="5" />
      <ellipse cx="130" cy="75" rx="66" ry="32" fill="none" stroke="#E8A26B" strokeWidth="3.5" strokeDasharray="12 9" />
      <circle cx="96" cy="66" r="9" fill="#E8A26B" />
      <circle cx="130" cy="86" r="9" fill="#E8A26B" />
      <circle cx="164" cy="66" r="9" fill="#E8A26B" />
      <path d="M 108 40 Q 130 30 152 40" stroke="#F3C08A" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level401({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [peeled, setPeeled] = useState(false);
  const [found, setFound] = useState(false);
  const [done, setDone] = useState(false);
  const [puff, setPuff] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const rugDrag = useDragMove((d, api) => {
    if (solved || doneRef.current || peeled) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      api.reset();
      return;
    }
    api.reset();
    if (Math.abs(d.x) > PEEL_PX || d.y < -PEEL_PX || d.y > PEEL_PX) {
      /* peel the rug away and reveal the gem */
      setPeeled(true);
      sfx.whoosh();
      timers.current.push(setTimeout(() => sfx.pop(), 420));
      onProgress(0.6);
      return;
    }
    /* too short — the rug falls softly back */
    sfx.click();
  });

  function tapDecoy() {
    if (solved || doneRef.current) return;
    if (peeled && !doneRef.current) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "جواهر همین‌جاست! رویش ضربه بزن.",
        en: "The gem is right here! Tap it.",
      });
      return;
    }
    sfx.click();
    setPuff((v) => v + 1);
  }

  function tapGem() {
    if (!peeled || solved || doneRef.current) return;
    doneRef.current = true;
    setFound(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.chime(), 400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  const hlRug = hintPulse > 0 && !peeled && !done && !solved;
  const hlGem = hintPulse > 0 && peeled && !found && !done && !solved;

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l401-dust { 0% { transform: translateY(0) scale(.6); opacity: .85; } 100% { transform: translateY(-18px) scale(1.15); opacity: 0; } }
        @keyframes l401-peel { 0% { transform: translate(0,0) rotate(0) scale(1); } 100% { transform: translate(206px, 74px) rotate(-14deg) scale(.42); } }
        @keyframes l401-jump { 0% { transform: translateY(0) scale(1); } 35% { transform: translateY(-34px) scale(1.16); } 62% { transform: translateY(0) scale(.94); } 82% { transform: translateY(-12px) scale(1.04); } 100% { transform: translateY(0) scale(1); } }
        @keyframes l401-clue { 0%, 100% { opacity: .25; } 50% { opacity: .9; } }
      `}</style>

      {/* study-room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F2E4CE" stroke="#C9A468" strokeWidth="5" />
          {/* floor boards */}
          <rect x="25" y="238" width="850" height="197" rx="28" fill="#E3C99C" />
          {[68, 170, 272, 374, 476, 578, 680, 782].map((x) => (
            <line key={x} x1={x} y1="246" x2={x} y2="428" stroke="#CBA971" strokeWidth="3" />
          ))}
          {/* bookshelf */}
          <rect x="60" y="88" width="132" height="176" rx="12" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="72" y="104" width="108" height="44" rx="4" fill="#6D4C41" />
          <rect x="72" y="156" width="108" height="44" rx="4" fill="#6D4C41" />
          <rect x="78" y="110" width="16" height="36" rx="3" fill="#C96F4A" />
          <rect x="98" y="114" width="14" height="32" rx="3" fill="#7CB56B" />
          <rect x="116" y="108" width="16" height="38" rx="3" fill="#E8A26B" />
          <rect x="80" y="162" width="14" height="34" rx="3" fill="#AB47BC" />
          <rect x="98" y="166" width="16" height="30" rx="3" fill="#FFD54F" />
          <rect x="118" y="160" width="14" height="36" rx="3" fill="#7CB56B" />
          <rect x="60" y="238" width="132" height="14" rx="6" fill="#5D4037" />
          {/* table with a vase */}
          <rect x="560" y="222" width="212" height="18" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="584" y="240" width="16" height="76" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="732" y="240" width="16" height="76" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="648" y="164" width="26" height="52" rx="9" fill="#B2DFDB" stroke="#26A69A" strokeWidth="3.5" />
          <path d="M 661 162 Q 648 138 656 124 Q 668 136 661 162 Z" fill="#7CB56B" />
          <path d="M 661 162 Q 676 140 672 122 Q 656 134 661 162 Z" fill="#5E9150" />
          {/* plant in the right corner */}
          <rect x="796" y="352" width="52" height="40" rx="9" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="4" />
          <path d="M 822 352 Q 800 316 788 300 Q 812 304 822 340 Z" fill="#7CB56B" />
          <path d="M 822 352 Q 842 312 856 298 Q 852 330 822 352 Z" fill="#5E9150" />
          <circle cx="822" cy="330" r="10" fill="#E8A26B" />
          {/* cushion near the left */}
          <ellipse cx="216" cy="382" rx="52" ry="22" fill="#E8A26B" stroke="#8D4A2E" strokeWidth="4" />
          <path d="M 176 376 Q 216 362 256 376" stroke="#F3C08A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {/* the gem's sparkle clue peeking out of the rug edge */}
          {!peeled && (
            <g style={{ animation: "l401-clue 2.4s ease-in-out infinite" }}>
              <path d="M 548 296 l 6 -6 M 556 310 l 7 -3" stroke="#FFFDF5" strokeWidth="3" strokeLinecap="round" />
              <path d="M 552 286 l 4 4 l -4 4 l -4 -4 Z" fill="#FFFDF5" />
            </g>
          )}
        </svg>
      </div>

      {/* the gem beneath the rug — tappable only after the peel */}
      <div
        className="absolute"
        style={{ left: `${pctX(GEM.x)}%`, top: `${pctY(GEM.y)}%`, width: "13%", minWidth: 96, transform: "translate(-50%, -50%)", zIndex: peeled ? 14 : 8 }}
      >
        <button
          type="button"
          aria-label={fa ? "جواهر گران‌قیمت" : "the precious gem"}
          onClick={tapGem}
          disabled={!peeled || solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            cursor: peeled && !done && !solved ? "pointer" : "default",
            pointerEvents: peeled && !solved && !done ? "auto" : "none",
          }}
        >
          <div
            style={{
              animation: found ? "l401-jump .7s ease both" : undefined,
              border: hlGem ? "4px dashed #FFD154" : undefined,
              borderRadius: 999,
              filter: found || hlGem ? "drop-shadow(0 0 14px rgba(255,209,84,.9))" : "drop-shadow(0 3px 4px rgba(0,0,0,.3))",
            }}
          >
            <GemArt />
          </div>
        </button>
      </div>

      {/* decoy dust puffs */}
      {puff > 0 && (
        <div className="pointer-events-none absolute" style={{ left: "50%", top: "58%", width: "8%", zIndex: 30 }} aria-hidden>
          <div key={puff} style={{ animation: "l401-dust .8s ease-out both" }}>
            <svg viewBox="0 0 60 30" className="block w-full">
              <circle cx="16" cy="20" r="6" fill="#D9C6A6" />
              <circle cx="30" cy="14" r="7" fill="#D9C6A6" />
              <circle cx="44" cy="20" r="5" fill="#D9C6A6" />
            </svg>
          </div>
        </div>
      )}

      {/* decoy: bookshelf books */}
      <button
        type="button"
        aria-label={fa ? "کتاب‌های قفسه" : "shelf books"}
        onClick={tapDecoy}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(126)}%`, top: `${pctY(176)}%`, width: "12%", minWidth: 76, transform: "translate(-50%, -50%)", zIndex: 12, cursor: "pointer" }}
      />

      {/* decoy: potted plant */}
      <button
        type="button"
        aria-label={fa ? "گلدان گل" : "flower pot"}
        onClick={tapDecoy}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(822)}%`, top: `${pctY(330)}%`, width: "10%", minWidth: 64, transform: "translate(-50%, -50%)", zIndex: 12, cursor: "pointer" }}
      />

      {/* decoy: cushion */}
      <button
        type="button"
        aria-label={fa ? "کوسن" : "cushion"}
        onClick={tapDecoy}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(216)}%`, top: `${pctY(382)}%`, width: "11%", minWidth: 70, transform: "translate(-50%, -50%)", zIndex: 12, cursor: "pointer" }}
      />

      {/* the peeled rug resting aside */}
      {peeled && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(PEELED_RUG.x)}%`, top: `${pctY(PEELED_RUG.y)}%`, width: "12%", minWidth: 78, transform: "translate(-50%, -50%)", zIndex: 11 }}
          aria-hidden
        >
          <div style={{ transform: "rotate(-14deg)", opacity: 0.95 }}>
            <RugArt />
          </div>
        </div>
      )}

      {/* the draggable rug */}
      {!peeled && (
        <div
          className="absolute"
          style={{ left: `${pctX(RUG.x)}%`, top: `${pctY(RUG.y)}%`, width: "24%", minWidth: 170, transform: "translate(-50%, -50%)", zIndex: rugDrag.dragging ? 50 : 13 }}
        >
          <button
            type="button"
            {...(solved || done ? {} : rugDrag.bind)}
            aria-label={fa ? "فرش را کنار بزن" : "drag the rug aside"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${rugDrag.x}px, ${rugDrag.y}px)`,
              transition: rugDrag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: rugDrag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
            }}
          >
            <div
              style={{
                border: hlRug ? "4px dashed #FFD154" : undefined,
                borderRadius: 999,
                background: hlRug ? "rgba(255,209,84,.10)" : undefined,
              }}
            >
              <RugArt />
            </div>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "جواهر پیدا شد!"
              : "The gem is found!"
            : peeled
              ? fa
                ? "جواهر زیر فرش بود! رویش ضربه بزن."
                : "The gem was under the rug! Tap it."
              : fa
                ? "اتاق را بگرد؛ جواهر کجاست؟"
                : "Search the room; where is the gem?"}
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
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جواهر پیدا شد! 💎✨" : "The gem is found! 💎✨"}
            </span>
          </div>
          {["#E1A7DC", "#FFD54F", "#F48FB1", "#7CB56B"].map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
