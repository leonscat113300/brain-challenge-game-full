"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 391 — The Magic Pumpkin. DOCX: «موجود کوچک داخل کدو حبس شده  */
/* است.» / راه‌حل: «کدو را از وسط باز کن و موجود را بیرون بیاور.»      */
/* Mechanic: Pumpkin Split Halves + Creature Pull-out (medium). An     */
/* autumn patch: the big kawaii pumpkin WIGGLES periodically with a    */
/* «؟» bubble and a tiny knock (sfx.tick); a tiny purple eye peeks     */
/* from a crack — tapping it before the split is a mistake (it hides   */
/* deeper, sfx.fail + onMistake). STEP 1: a dashed seam runs down the  */
/* middle; the player drags the LEFT half leftward past ~60px → the    */
/* halves separate (left slides left, right slides right), a soft glow */
/* opens inside, sfx.pop + onProgress(0.5) — inside sits a tiny purple */
/* blob-creature with a leaf hat, teary happy face, waving. STEP 2:    */
/* the creature becomes draggable → drag it UP out of the gap into the */
/* "free air" zone above the pumpkin (overElement pad 14) → it hops to */
/* the grass beside the pumpkin, jumps twice, leaves sparkle trail,    */
/* sfx.fanfare → win (onProgress(0.8) mid creature-drag). Dropping the */
/* half or the creature short → bounce back, sfx.whoosh, onMistake.    */
/* DIFFERS from L386 (egg + blanket) and every prior split mechanic:   */
/* two-phase split-then-rescue with a draggable creature.              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const HALF_Y = 295;
const SPLIT_DX = 95;
const AIR = { x: 450, y: 125 };

export default function Level391({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [split, setSplit] = useState(false);
  const [freed, setFreed] = useState(false);
  const [done, setDone] = useState(false);
  const [peek, setPeek] = useState(true);
  const [wiggleT, setWiggleT] = useState(0);
  const [qaT, setQaT] = useState(0);
  const splitRef = useRef(false);
  const creatureRef = useRef<HTMLButtonElement | null>(null);
  const airZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progGrabRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* the pumpkin rattles and wiggles periodically (tiny knock) */
  useEffect(() => {
    if (split || solved) return;
    let cancelled = false;
    const loop = (delay: number) => {
      timers.current.push(
        setTimeout(() => {
          if (cancelled || splitRef.current) return;
          setWiggleT(Date.now());
          setQaT(Date.now());
          sfx.tick();
          loop(2800);
        }, delay)
      );
    };
    loop(1800);
    return () => {
      cancelled = true;
    };
  }, [split, solved]);

  const halfDrag = useDragMove((d, { reset }) => {
    if (solved || doneRef.current || splitRef.current) {
      reset();
      return;
    }
    if (!d.everMoved) {
      setWiggleT(Date.now());
      sfx.click();
      reset();
      return;
    }
    if (d.x <= -60) {
      /* halves separate */
      reset();
      splitRef.current = true;
      setSplit(true);
      setPeek(false);
      sfx.pop();
      onProgress(0.5);
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    } else {
      sfx.whoosh();
      reset();
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "نیمهٔ کدو را محکم‌تر به چپ بکش تا از هم باز شود!",
        en: "Pull the half further left so the pumpkin splits open!",
      });
    }
  });

  const creatureDrag = useDragMove((d, { reset }) => {
    if (solved || doneRef.current || freed) {
      reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      setWiggleT(Date.now());
      reset();
      return;
    }
    if (overElement(creatureRef, airZoneRef, 14)) {
      /* creature pulled out into the free air above */
      doneRef.current = true;
      onProgress(1);
      setFreed(true);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.cheer(), 500));
      timers.current.push(setTimeout(() => sfx.sparkle(), 900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2200)
      );
    } else {
      sfx.whoosh();
      reset();
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "موجود کوچک را بالاتر ببر و از کدو بیرون بیاور!",
        en: "Lift the tiny creature up and out of the pumpkin!",
      });
    }
  });

  /* mid-drag milestone while carrying the creature */
  useEffect(() => {
    if (creatureDrag.everMoved && !progGrabRef.current && split && !freed && !solved) {
      progGrabRef.current = true;
      onProgress(0.8);
    }
  }, [creatureDrag.everMoved, split, freed, solved, onProgress]);

  const hlLeftHalf = hintPulse > 0 && !split && !done && !solved;
  const hlCreature = hintPulse > 0 && split && !freed && !done && !solved;

  function eyeTap() {
    if (solved || doneRef.current || split) return;
    const now = Date.now();
    setPeek(false);
    setWiggleT(now);
    sfx.fail();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    onMistake({
      fa: "موجود کوچولو ترسید و توی کدو پنهان شد؛ کدو را از وسط باز کن!",
      en: "The tiny creature got scared and hid; split the pumpkin open!",
    });
    timers.current.push(
      setTimeout(() => {
        if (!splitRef.current) setPeek(true);
      }, 3200)
    );
  }

  return (
    <Scene bg="#F3E8F7">
      <style>{`
        @keyframes l391-hop { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-34px); } }
        @keyframes l391-qa { 0% { transform: translateY(6px) scale(.4); opacity: 0; } 25% { transform: translateY(0) scale(1.1); opacity: 1; } 75% { opacity: 1; } 100% { transform: translateY(-10px); opacity: 0; } }
        @keyframes l391-glow { 0%, 100% { opacity: .5; } 50% { opacity: 1; } }
      `}</style>

      {/* autumn patch scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* soft lilac sky + soft hills */}
          <circle cx="140" cy="80" r="26" fill="#FFF3C4" opacity="0.9" />
          <path d="M 0 250 Q 200 220 420 246 Q 640 270 900 238 L 900 300 L 0 300 Z" fill="#DFCBEF" />
          {/* grass patch */}
          <rect x="0" y="296" width="900" height="164" fill="#B4DBA8" />
          <rect x="0" y="296" width="900" height="8" fill="#9CCB8F" />
          {[70, 180, 700, 820].map((x) => (
            <path key={x} d={`M ${x} 320 q 4 -12 8 0 M ${x + 16} 324 q 4 -9 8 0`} stroke="#7FB972" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}
          {/* fallen leaves */}
          {[
            [110, 340, "#FF7043"],
            [200, 372, "#EF5350"],
            [290, 420, "#FFD54F"],
            [620, 340, "#EF5350"],
            [780, 372, "#FF7043"],
            [845, 428, "#FFD54F"],
          ].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${20 + i * 24})`}>
              <path d="M 0 -9 C 7 -4 7 4 0 9 C -7 4 -7 -4 0 -9 Z" fill={c as string} stroke="#B07B4F" strokeWidth="2" />
              <line x1="0" y1="-7" x2="0" y2="7" stroke="#B07B4F" strokeWidth="1.6" />
            </g>
          ))}
          {/* pumpkin shadow */}
          <ellipse cx="450" cy="408" rx="185" ry="18" fill="#9CCB8F" opacity="0.9" />
        </svg>
      </div>

      {/* gap interior: golden pulp + glow (visible after the split);
          centering stays on the outer div, pop-in runs on the inner div */}
      {split && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(298)}%`, width: "16%", minWidth: 124, transform: "translate(-50%, -50%)", zIndex: 6 }} aria-hidden>
          <div style={{ animation: "pop-in .45s ease both" }}>
          <svg viewBox="0 0 130 180" className="block w-full">
            <rect x="6" y="4" width="118" height="172" rx="26" fill="#5D4037" />
            <rect x="15" y="13" width="100" height="154" rx="20" fill="#FFE082" />
            {[
              [40, 50],
              [88, 68],
              [56, 104],
              [92, 128],
              [38, 142],
            ].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="7" ry="10" fill="#FFF3D6" stroke="#D9A94A" strokeWidth="2" />
            ))}
          </svg>
          <div
            className="absolute"
            style={{ inset: "-22%", borderRadius: "50%", background: "radial-gradient(circle, rgba(255,224,130,.55), rgba(255,224,130,0) 70%)", animation: "l391-glow 1.6s ease-in-out infinite", zIndex: -1 }}
          />
          </div>
        </div>
      )}

      {/* left pumpkin half (draggable handle before the split) */}
      <div className="absolute" style={{ left: `${pctX(375)}%`, top: `${pctY(HALF_Y)}%`, width: "17.5%", minWidth: 160, transform: "translate(-50%, -50%)", zIndex: split ? 5 : halfDrag.dragging ? 50 : 10 }}>
        <button
          type="button"
          {...(solved || done || split ? {} : halfDrag.bind)}
          aria-label={fa ? "نیمهٔ چپ کدو" : "left pumpkin half"}
          disabled={solved || done || split}
          className="block w-full border-none bg-transparent p-0"
          style={{
            aspectRatio: "150 / 210",
            transform: `translate(${halfDrag.x + (split ? -SPLIT_DX : 0)}px, ${halfDrag.y + (split ? -6 : 0)}px)`,
            transition: halfDrag.dragging ? "none" : "transform .5s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: solved || done || split ? "default" : "grab",
            filter: hlLeftHalf ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg key={`lh${wiggleT}`} viewBox="0 0 150 210" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.2))", animation: wiggleT && !split ? "wobble .6s ease-in-out" : undefined }} aria-hidden>
            <PumpkinBody />
            {/* pale flesh edge along the seam */}
            <rect x="145" y="34" width="6" height="146" rx="3" fill="#FFD98A" />
            {/* the crack where the creature peeks out */}
            <path d="M 138 88 L 131 104 L 140 118" stroke="#A1451E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* right pumpkin half (static; tap = wiggle clue before the split) */}
      <div className="absolute" style={{ left: `${pctX(525)}%`, top: `${pctY(HALF_Y)}%`, width: "17.5%", minWidth: 160, transform: "translate(-50%, -50%)", zIndex: split ? 5 : 10 }}>
        <button
          type="button"
          aria-label={fa ? "نیمهٔ راست کدو" : "right pumpkin half"}
          disabled={solved || done}
          onClick={() => {
            if (solved || doneRef.current || split) return;
            setWiggleT(Date.now());
            sfx.click();
          }}
          className="block w-full border-none bg-transparent p-0"
          style={{
            aspectRatio: "150 / 210",
            transform: `translate(${split ? SPLIT_DX : 0}px, ${split ? -6 : 0}px)`,
            transition: "transform .5s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: solved || done ? "default" : "pointer",
          }}
        >
          <svg key={`rh${wiggleT}`} viewBox="150 0 150 210" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.2))", animation: wiggleT && !split ? "wobble .6s ease-in-out" : undefined }} aria-hidden>
            <PumpkinBody />
            <rect x="150" y="34" width="6" height="146" rx="3" fill="#FFD98A" />
            {/* kawaii face lives on the right half */}
            <circle cx="196" cy="108" r="6" fill="#4E342E" />
            <circle cx="238" cy="108" r="6" fill="#4E342E" />
            <circle cx="198" cy="106" r="2" fill="#FFFFFF" />
            <circle cx="240" cy="106" r="2" fill="#FFFFFF" />
            {split ? <ellipse cx="217" cy="132" rx="8" ry="10" fill="#4E342E" /> : <path d="M 205 128 Q 217 138 229 128" stroke="#4E342E" strokeWidth="4" fill="none" strokeLinecap="round" />}
            <circle cx="184" cy="124" r="7" fill="#F8BBD0" opacity="0.7" />
            <circle cx="250" cy="124" r="7" fill="#F8BBD0" opacity="0.7" />
          </svg>
        </button>
      </div>

      {/* dashed seam line before the split */}
      {!split && (
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", width: "96%", height: "82%", zIndex: 11 }} aria-hidden>
          <line x1="450" y1="196" x2="450" y2="398" stroke="#8D6E63" strokeWidth="5" strokeDasharray="14 12" strokeLinecap="round" opacity="0.85" />
        </svg>
      )}

      {/* the tiny creature's peeking eye (tap = mistake: it hides deeper) */}
      {!split && peek && (
        <button
          type="button"
          aria-label={fa ? "چشمِ موجود کوچولو" : "tiny creature's eye"}
          onClick={eyeTap}
          className="absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(435)}%`, top: `${pctY(293)}%`, width: "6.5%", minWidth: 46, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 14, cursor: "pointer" }}
        >
          <svg viewBox="0 0 40 40" className="block w-full" style={{ animation: "breathe 2.2s ease-in-out infinite" }} aria-hidden>
            <circle cx="20" cy="20" r="13" fill="#FFFFFF" stroke="#7B1FA2" strokeWidth="3" />
            <circle cx="22" cy="21" r="5.5" fill="#4E342E" />
            <circle cx="24" cy="19" r="1.8" fill="#FFFFFF" />
          </svg>
        </button>
      )}

      {/* «؟» bubble when the pumpkin knocks — centering on outer div,
          l391-qa on inner div */}
      {!split && qaT > 0 && (
        <div
          className="pointer-events-none absolute z-20"
          style={{ left: `${pctX(450)}%`, top: `${pctY(168)}%`, width: "7%", minWidth: 48, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }}
          aria-hidden
        >
          <div
            key={`qa${qaT}`}
            className="flex h-full w-full items-center justify-center"
            style={{ background: "#FFFDF7", border: "3px solid #AB47BC", borderRadius: 999, color: "#AB47BC", fontWeight: 900, fontSize: "clamp(16px, 3.4vw, 26px)", animation: "l391-qa 1.7s ease both" }}
          >
            ؟
          </div>
        </div>
      )}

      {/* invisible free-air zone above the pumpkin */}
      <div
        ref={(el) => {
          airZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(AIR.x)}%`,
          top: `${pctY(AIR.y)}%`,
          width: "44%",
          height: "20%",
          transform: "translate(-50%, -50%)",
          zIndex: 4,
          border: hlCreature ? "4px dashed #FFD154" : undefined,
          borderRadius: 24,
          filter: hlCreature ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
        aria-hidden
      />

      {/* the tiny creature (draggable after the split) */}
      {split && !freed && (
        <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(298)}%`, width: "11.5%", minWidth: 84, transform: "translate(-50%, -50%)", zIndex: creatureDrag.dragging ? 50 : 12 }}>
          <button
            type="button"
            ref={creatureRef}
            {...(solved || done ? {} : creatureDrag.bind)}
            aria-label={fa ? "موجود کوچولو" : "tiny creature"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              aspectRatio: "90 / 92",
              transform: `translate(${creatureDrag.x}px, ${creatureDrag.y}px)`,
              transition: creatureDrag.dragging ? "none" : "transform .4s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: creatureDrag.dragging ? "grabbing" : "grab",
              filter: hlCreature ? "drop-shadow(0 0 12px #FFD154)" : "drop-shadow(0 3px 4px rgba(0,0,0,.2))",
            }}
          >
            <CreatureArt />
          </button>
        </div>
      )}

      {/* freed creature hopping on the grass + sparkle trail;
          centering on outer div, hop on inner div */}
      {freed && (
        <>
          <div className="absolute" style={{ left: `${pctX(760)}%`, top: `${pctY(396)}%`, width: "11.5%", minWidth: 84, transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
            <div style={{ animation: "l391-hop .8s ease-in-out 2" }}>
              <CreatureArt />
            </div>
          </div>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <svg
              key={`sp${k}`}
              viewBox="0 0 16 16"
              className="pointer-events-none absolute z-20 w-[2.4%]"
              style={{ left: `${pctX(555 + k * 38)}%`, top: `${pctY(310 + (k % 3) * 28)}%`, animation: `star-pop .5s ${k * 0.12}s ease both` }}
              aria-hidden
            >
              <path d="M 8 1 L 9.8 6.2 L 15 8 L 9.8 9.8 L 8 15 L 6.2 9.8 L 1 8 L 6.2 6.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "موجود کوچک آزاد شد!"
              : "The tiny creature is free!"
            : split && !freed
              ? fa
                ? "حالا موجود کوچک را بگیر و بالا ببر تا آزاد شود!"
                : "Now grab the tiny creature and lift it out to free it!"
              : !split
                ? fa
                  ? "کدو از داخل صدا می‌دهد؛ آن را از وسط باز کن!"
                  : "The pumpkin rattles; split it open from the middle!"
                : fa
                  ? "موجود کوچک آزاد شد!"
                  : "The tiny creature is free!"}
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
              {fa ? "موجود کوچک آزاد شد! 🎃✨" : "The tiny creature is free! 🎃✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF7043", "#AB47BC", "#FFD154", "#66BB6A"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* one full pumpkin body drawn in 300x210 coords; each half crops it via viewBox */
function PumpkinBody() {
  return (
    <g>
      <ellipse cx="150" cy="118" rx="142" ry="88" fill="#FF9800" stroke="#E65100" strokeWidth="5" />
      <ellipse cx="105" cy="118" rx="58" ry="84" fill="none" stroke="#E65100" strokeWidth="3.5" opacity="0.65" />
      <ellipse cx="195" cy="118" rx="58" ry="84" fill="none" stroke="#E65100" strokeWidth="3.5" opacity="0.65" />
      <ellipse cx="150" cy="118" rx="26" ry="86" fill="none" stroke="#E65100" strokeWidth="3.5" opacity="0.55" />
      <path d="M 152 36 Q 148 10 164 6 Q 180 4 180 20 Q 180 32 162 36 Z" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3.5" strokeLinejoin="round" />
      <ellipse cx="106" cy="60" rx="12" ry="7" fill="#FFB74D" opacity="0.8" transform="rotate(-18 106 60)" />
    </g>
  );
}

/* the tiny purple blob-creature with a leaf hat and a teary happy face */
function CreatureArt() {
  return (
    <svg viewBox="0 -8 90 92" className="block w-full" aria-hidden>
      <path d="M 45 10 Q 40 -2 52 -4 Q 60 2 47 10 Z" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 45 10 Q 72 10 74 40 Q 75 66 45 68 Q 15 66 16 40 Q 18 10 45 10 Z" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="4" />
      <path d="M 72 44 Q 84 34 80 24" stroke="#7B1FA2" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="80" cy="22" r="4.5" fill="#E1A7DC" stroke="#7B1FA2" strokeWidth="2" />
      <circle cx="36" cy="36" r="4.5" fill="#4E342E" />
      <circle cx="54" cy="36" r="4.5" fill="#4E342E" />
      <circle cx="37.5" cy="34.5" r="1.6" fill="#FFFFFF" />
      <circle cx="55.5" cy="34.5" r="1.6" fill="#FFFFFF" />
      <ellipse cx="30" cy="46" rx="3" ry="4.5" fill="#B3E5FC" stroke="#8ACBDD" strokeWidth="1.5" />
      <path d="M 38 48 Q 45 55 52 48" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="42" r="3.5" fill="#F8BBD0" opacity="0.75" />
      <circle cx="60" cy="42" r="3.5" fill="#F8BBD0" opacity="0.75" />
    </svg>
  );
}
