"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 351 — The Wizard's Wand. DOCX: «جادوگر عصایش را گم کرده است.»  */
/* / راه‌حل: «عصا را پشت کتاب جادو پیدا کن و به دست جادوگر بده.»        */
/* (Hidden Object) A cozy warm-purple magic room: floating sparkles, a  */
/* shelf with potion bottles, a bubbling cauldron. A sad wizard stands  */
/* at the right with EMPTY hands; center-left a BIG magic book stands   */
/* upright on the floor, hiding the golden wand BEHIND it (only tiny    */
/* sparkles leak from its edge). STEP 1: tap the book → it tips over    */
/* and lies flat on the floor (rotate ~-74° with a springy transition), */
/* revealing the standing wand (whoosh + pop, progress 0.5). STEP 2:    */
/* drag the wand (useDragMove) to the wizard's raised hand (invisible   */
/* drop zone verified with overElement) → the wand snaps into his grip, */
/* the wizard beams, the wand wobbles, a star burst + rainbow arc       */
/* appear → win (progress 1). Tapping the wizard before the wand is     */
/* found = mistake; dragging the wand anywhere else = silent return to  */
/* its spot (no mistake). hintPulse targets the book first, then the    */
/* wand. Differs from L300 (hidden TRIO to spot) and L356-style         */
/* push-aside levels: one hidden item behind a TOPPLE-ABLE book plus a  */
/* hand-off delivery drag.                                              */
/* ------------------------------------------------------------------ */

const RAINBOW: Array<{ c: string; r: number }> = [
  { c: "#F48FB1", r: 90 },
  { c: "#FFB74D", r: 74 },
  { c: "#FFF176", r: 58 },
  { c: "#7FCB8F", r: 42 },
  { c: "#4DD0E1", r: 26 },
];

export default function Level351({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [tipped, setTipped] = useState(false);
  const [gripped, setGripped] = useState(false);
  const [shakeWizard, setShakeWizard] = useState(false);
  const [done, setDone] = useState(false);
  const wandRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBook = hintPulse > 0 && !tipped && !done && !solved;
  const hlWand = hintPulse > 0 && tipped && !gripped && !done && !solved;

  function tapBook() {
    if (solved || doneRef.current || tipped) return;
    sfx.whoosh();
    setTipped(true);
    timers.current.push(
      setTimeout(() => {
        sfx.pop();
        onProgress(0.5);
      }, 650)
    );
  }

  function tapWizard() {
    if (solved || doneRef.current || gripped) return;
    sfx.fail();
    onMistake(
      tipped
        ? { fa: "حالا عصا را به دست جادوگر برسان!", en: "Now bring the wand to the wizard's hand!" }
        : { fa: "جادوگر دستش خالی است؛ اول عصا را پیدا کن!", en: "The wizard's hands are empty; find the wand first!" }
    );
    setShakeWizard(true);
    timers.current.push(setTimeout(() => setShakeWizard(false), 500));
  }

  const wand = useDragMove((d, { reset, setPos }) => {
    if (solved || doneRef.current || gripped || !tipped) {
      reset();
      return;
    }
    if (overElement(wandRef, handRef, 26)) {
      /* snap the wand into the wizard's grip (Level302-style snap) */
      const hand = handRef.current;
      const el = wandRef.current;
      if (hand && el) {
        const hr = hand.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        setPos(d.x + (hr.left + hr.width / 2 - (er.left + er.width / 2)), d.y + (hr.top + hr.height / 2 - (er.top + er.height * 0.78)));
      }
      setGripped(true);
      doneRef.current = true;
      sfx.unlock();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
    } else {
      /* dropped anywhere else → silently return to its spot */
      sfx.whoosh();
      reset();
    }
  });

  return (
    <Scene bg="linear-gradient(180deg,#3B2A55 0%,#5A3E7E 60%,#6B4E9B 100%)">
      {/* floating sparkle dots */}
      {[
        { x: 80, y: 210 },
        { x: 150, y: 90 },
        { x: 290, y: 60 },
        { x: 520, y: 76 },
        { x: 610, y: 46 },
        { x: 845, y: 110 },
        { x: 875, y: 250 },
        { x: 62, y: 300 },
        { x: 505, y: 140 },
        { x: 762, y: 66 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* room scenery: floor, rug, shadows, shelf, cauldron */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* floor + skirting */}
          <rect x="0" y="372" width="900" height="88" fill="#4A3368" />
          <rect x="0" y="372" width="900" height="8" fill="#3E2B58" />
          <ellipse cx="390" cy="404" rx="250" ry="26" fill="#5E4390" stroke="#7E63B5" strokeWidth="4" strokeDasharray="16 10" />
          {/* soft shadows */}
          <ellipse cx="380" cy="410" rx="95" ry="12" fill="#2F2143" opacity="0.6" />
          <ellipse cx="700" cy="414" rx="80" ry="12" fill="#2F2143" opacity="0.6" />
          {/* wall shelf with potion bottles */}
          <g transform="translate(58 56)">
            <rect x="0" y="78" width="185" height="13" rx="6" fill="#8A6D3B" stroke="#5D4037" strokeWidth="4" />
            <path d="M 28 78 L 28 52 Q 28 44 36 44 L 36 40 L 52 40 L 52 44 Q 60 44 60 52 L 60 78 Z" fill="#B39DDB" stroke="#5E4B8B" strokeWidth="4" />
            <circle cx="39" cy="52" r="2.6" fill="#37474F" />
            <circle cx="49" cy="52" r="2.6" fill="#37474F" />
            <path d="M 40 58 q 4 4 8 0" fill="none" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="44" cy="66" r="3" fill="#4A3368" opacity="0.8" />
            <circle cx="95" cy="60" r="18" fill="#F48FB1" stroke="#C24B78" strokeWidth="4" />
            <rect x="89" y="34" width="12" height="10" rx="3" fill="#8A6D3B" />
            <circle cx="89" cy="58" r="2.6" fill="#37474F" />
            <circle cx="101" cy="58" r="2.6" fill="#37474F" />
            <path d="M 91 64 q 4 4 8 0" fill="none" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="140" y="48" width="14" height="30" rx="4" fill="#FFF3C4" stroke="#C9A227" strokeWidth="3.5" />
            <ellipse cx="147" cy="42" rx="5" ry="8" fill="#FFB74D" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          </g>
          {/* small cauldron */}
          <g transform="translate(92 318)">
            <path d="M 0 14 Q 0 46 40 46 Q 80 46 80 14 Z" fill="#37474F" stroke="#26343B" strokeWidth="5" />
            <ellipse cx="40" cy="14" rx="42" ry="9" fill="#455A64" stroke="#26343B" strokeWidth="5" />
            <circle cx="28" cy="2" r="6" fill="#7E57C2" opacity="0.85" style={{ animation: "bob 1.6s ease-in-out infinite" }} />
            <circle cx="48" cy="-6" r="4.5" fill="#B39DDB" opacity="0.8" style={{ animation: "bob 1.9s .3s ease-in-out infinite" }} />
            <path d="M 10 46 L 6 56 M 70 46 L 74 56" stroke="#26343B" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* sad wizard at the right (tap before the wand is found = mistake) */}
      <div className="absolute" style={{ left: "76.7%", top: "54.6%", width: "21%", transform: "translate(-50%, -50%)", zIndex: 20 }}>
        <div style={{ animation: shakeWizard ? "shake-hard .45s ease-in-out" : undefined }}>
          <button type="button" onClick={tapWizard} disabled={gripped || solved || done} aria-label={fa ? "جادوگر" : "wizard"} className="block w-full cursor-pointer border-none bg-transparent p-0">
            <WizardSvg happy={gripped || done} />
          </button>
        </div>
        {/* invisible drop zone at his raised hand */}
        <div ref={handRef} className="pointer-events-none absolute" style={{ left: "15%", top: "41.5%", width: "16%", height: "16%", transform: "translate(-50%, -50%)" }} aria-hidden />
        {/* star burst when the wand is delivered */}
        {gripped && (
          <div className="pointer-events-none absolute" style={{ left: "15%", top: "41.5%" }} aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <svg key={i} viewBox="0 0 14 14" className="absolute" style={{ left: `${-34 + (i % 3) * 38}%`, top: `${-58 + Math.floor(i / 3) * 66}%`, width: "36%", animation: `star-pop .5s ${i * 0.08}s ease both` }}>
                <path d="M7 0 L8.6 5 L14 6 L8.6 7.4 L7 12.6 L5.4 7.4 L0 6 L5.4 5 Z" fill="#FFD154" />
              </svg>
            ))}
          </div>
        )}
      </div>

      {/* rainbow arc appears with the magic burst */}
      {gripped && (
        <div className="pointer-events-none absolute" style={{ left: "64%", top: "9%", width: "27%" }} aria-hidden>
          <svg viewBox="0 0 200 110" className="block w-full" style={{ animation: "pop-in .6s .15s ease both" }}>
            {RAINBOW.map((b, i) => (
              <path key={i} d={`M ${100 - b.r} 105 A ${b.r} ${b.r} 0 0 1 ${100 + b.r} 105`} fill="none" stroke={b.c} strokeWidth="9" strokeLinecap="round" opacity="0.9" />
            ))}
          </svg>
        </div>
      )}

      {/* big magic book standing on the floor (taps → topples aside) */}
      <div
        className="absolute"
        style={{
          left: "42.7%",
          top: "60.9%",
          width: "20%",
          transform: tipped ? "translate(-42%, -36%) rotate(-74deg)" : "translate(-50%, -50%)",
          transformOrigin: "82% 88%",
          transition: "transform .8s cubic-bezier(.4,1.4,.6,1)",
          zIndex: tipped ? 12 : 22,
        }}
      >
        <button type="button" onClick={tapBook} disabled={tipped || solved || done} aria-label={fa ? "کتاب جادوی بزرگ" : "big magic book"} className="relative block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hlBook ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <BookSvg tipped={tipped} />
          {/* tiny sparkles leaking from the book's edge before the reveal */}
          {!tipped && (
            <span className="pointer-events-none absolute" style={{ right: "-9%", top: "26%", width: "20%" }} aria-hidden>
              <svg viewBox="0 0 14 14" className="absolute" style={{ left: "0%", top: "0%", width: "52%", animation: "breathe 1.1s ease-in-out infinite" }}>
                <path d="M7 0 L8.6 5 L14 6 L8.6 7.4 L7 12.6 L5.4 7.4 L0 6 L5.4 5 Z" fill="#FFE082" />
              </svg>
              <svg viewBox="0 0 14 14" className="absolute" style={{ left: "40%", top: "120%", width: "42%", animation: "breathe 1.4s .3s ease-in-out infinite" }}>
                <path d="M7 0 L8.6 5 L14 6 L8.6 7.4 L7 12.6 L5.4 7.4 L0 6 L5.4 5 Z" fill="#FFE082" />
              </svg>
            </span>
          )}
        </button>
      </div>

      {/* the golden wand revealed behind the book (drag it to the wizard) */}
      {tipped && (
        <div
          ref={wandRef}
          {...(gripped || solved || done ? {} : wand.bind)}
          className="absolute"
          style={{
            left: "50%",
            top: "59%",
            width: "7%",
            minWidth: 44,
            transform: `translate(${wand.x}px, ${wand.y}px) translate(-50%, -50%)`,
            transition: wand.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            zIndex: gripped ? 18 : 30,
            pointerEvents: gripped ? "none" : "auto",
          }}
        >
          <button type="button" aria-label={fa ? "عصای جادویی" : "magic wand"} disabled={gripped || solved || done} className="block w-full rounded-full border-none bg-transparent p-0" style={{ cursor: wand.dragging ? "grabbing" : "grab", filter: hlWand ? "drop-shadow(0 0 12px #FFD154)" : undefined, animation: gripped ? undefined : "pop-in .4s .55s ease both" }}>
            <span className="block" style={{ width: "100%", transformOrigin: "50% 88%", animation: gripped ? "wobble .7s ease-in-out 2" : "bob 1.8s ease-in-out infinite alternate" }}>
              <WandSvg />
            </span>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa
              ? "جادوگر دوباره جادو می‌کند!"
              : "The wizard is casting spells again!"
            : tipped
              ? fa
                ? "عصا را پیدا کردی! حالا آن را به دست جادوگر بکش."
                : "You found it! Now drag the wand to the wizard's hand."
              : fa
                ? "جادوگر عصایش را گم کرده است؛ کتاب جادوی بزرگ را لمس کن!"
                : "The wizard lost his wand; touch the big magic book!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "عصا پیدا شد! ✨" : "Wand delivered! ✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#F48FB1", "#B39DDB", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function WizardSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 200 260" className="block w-full" aria-hidden>
      {/* robe */}
      <path d="M 62 130 Q 100 118 138 130 L 152 242 Q 100 256 48 242 Z" fill="#6A4FA3" stroke="#5E4B8B" strokeWidth="5" />
      <path d="M 85 175 l 3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#FFD154" opacity="0.9" />
      <path d="M 115 205 l 2.4 5.6 5.6 0.8 -4 4 0.8 5.6 -4.8 -2.4 -4.8 2.4 0.8 -5.6 -4 -4 5.6 -0.8 Z" fill="#FFD154" opacity="0.8" />
      {/* belt */}
      <rect x="66" y="160" width="68" height="12" rx="6" fill="#5E4B8B" />
      <circle cx="100" cy="166" r="6" fill="#FFD154" />
      {/* raised left arm with an open empty hand */}
      <path d="M 68 142 Q 46 132 34 114" fill="none" stroke="#6A4FA3" strokeWidth="15" strokeLinecap="round" />
      <circle cx="30" cy="108" r="10" fill="#FFDFB8" stroke="#D9A066" strokeWidth="3.5" />
      {/* right arm down */}
      <path d="M 132 142 Q 148 158 150 184" fill="none" stroke="#6A4FA3" strokeWidth="15" strokeLinecap="round" />
      <circle cx="151" cy="190" r="9" fill="#FFDFB8" stroke="#D9A066" strokeWidth="3.5" />
      {/* feet */}
      <ellipse cx="80" cy="248" rx="12" ry="6" fill="#5E4B8B" />
      <ellipse cx="120" cy="248" rx="12" ry="6" fill="#5E4B8B" />
      {/* head + beard */}
      <circle cx="100" cy="86" r="27" fill="#FFDFB8" stroke="#D9A066" strokeWidth="4" />
      <path d="M 76 96 Q 78 128 100 132 Q 122 128 124 96 Q 112 104 100 104 Q 88 104 76 96 Z" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3.5" />
      <circle cx="90" cy="82" r="3.6" fill="#37474F" />
      <circle cx="110" cy="82" r="3.6" fill="#37474F" />
      {happy ? (
        <path d="M 92 92 q 8 8 16 0" fill="none" stroke="#37474F" strokeWidth="3.4" strokeLinecap="round" />
      ) : (
        <path d="M 92 97 q 8 -7 16 0" fill="none" stroke="#37474F" strokeWidth="3.4" strokeLinecap="round" />
      )}
      {!happy && <path d="M 84 74 l 10 4 M 116 74 l -10 4" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />}
      {/* pointy hat */}
      <path d="M 100 8 L 74 62 L 126 62 Z" fill="#7E57C2" stroke="#5E4B8B" strokeWidth="5" />
      <ellipse cx="100" cy="62" rx="44" ry="10" fill="#7E57C2" stroke="#5E4B8B" strokeWidth="5" />
      <path d="M 96 30 l 2.6 6 6 0.9 -4.3 4.3 1 6 -5.3 -2.8 -5.3 2.8 1 -6 -4.3 -4.3 6 -0.9 Z" fill="#FFD154" />
    </svg>
  );
}

function BookSvg({ tipped }: { tipped: boolean }) {
  return (
    <svg viewBox="0 0 180 220" className="block w-full" aria-hidden>
      <rect x="25" y="14" width="130" height="192" rx="14" fill="#8E24AA" stroke="#5E35B1" strokeWidth="6" />
      <rect x="25" y="14" width="18" height="192" rx="9" fill="#6A1B9A" stroke="#5E35B1" strokeWidth="4" />
      <rect x="147" y="22" width="10" height="176" rx="5" fill="#FFF8E1" stroke="#D7CCC8" strokeWidth="3" />
      {/* gold star emblem */}
      <path d="M 90 44 L 97 64 L 118 66 L 102 79 L 108 100 L 90 88 L 72 100 L 78 79 L 62 66 L 83 64 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
      {/* title band with rune squiggles */}
      <rect x="44" y="112" width="92" height="24" rx="10" fill="#FFD154" opacity="0.92" />
      <path d="M 56 124 h 10 M 72 124 h 14 M 92 124 h 10 M 108 124 h 12" stroke="#8E24AA" strokeWidth="4" strokeLinecap="round" />
      {/* cute face: grins happily when toppled */}
      {tipped ? (
        <g>
          <path d="M 68 152 q 5 -6 10 0" fill="none" stroke="#F3E5F5" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 94 152 q 5 -6 10 0" fill="none" stroke="#F3E5F5" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 74 164 q 12 10 24 0" fill="none" stroke="#F3E5F5" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="73" cy="154" r="4.6" fill="#F3E5F5" />
          <circle cx="99" cy="154" r="4.6" fill="#F3E5F5" />
          <path d="M 79 166 q 7 6 14 0" fill="none" stroke="#F3E5F5" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}
      {/* clasp */}
      <rect x="140" y="92" width="14" height="18" rx="5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
    </svg>
  );
}

function WandSvg() {
  return (
    <svg viewBox="0 0 44 160" className="block w-full" aria-hidden>
      <rect x="18" y="34" width="9" height="112" rx="4.5" fill="#C9A227" stroke="#8A6D1C" strokeWidth="3" />
      <rect x="15" y="118" width="15" height="12" rx="4" fill="#8A6D1C" />
      <g style={{ filter: "drop-shadow(0 0 6px #FFE082)" }}>
        <path d="M 22 8 L 25.8 17.4 L 36 18.6 L 28.4 25.4 L 30.8 35.4 L 22 30 L 13.2 35.4 L 15.6 25.4 L 8 18.6 L 18.2 17.4 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      </g>
      <path d="M 34 44 L 36.5 50 L 43 51 L 38.5 55.5 L 40 62 L 34 58.5 L 28 62 L 29.5 55.5 L 25 51 L 31.5 50 Z" fill="#FFE082" opacity="0.9" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
    </svg>
  );
}
