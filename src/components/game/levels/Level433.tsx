"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 433 — The Rearranged Room («اتاق جابه‌جاشده»). DOCX:           */
/* «دزد سه شیء را جابه‌جا کرده است؛ ترتیب اصلی را برگردان.» —           */
/* "The thief moved three things; restore the original arrangement."   */
/* Mechanic: Old-Photo Room Restore (medium). Cozy room (cream wall,   */
/* warm wooden floor): an old sepia photo frame hangs on the right     */
/* wall (648,66) showing the ORIGINAL spots. Right now a vase sits on  */
/* the FLOOR (432,354), a book lies on the table (262,208) and a clock */
/* hangs on the spare hook beside the shelf (380,130) — all wrong.     */
/* Dashed ghost outlines mark the true spots: vase → table top         */
/* (200,185), book → shelf middle opening (200,160), clock → wall hook */
/* (486,118).                                                          */
/* DRAG: single useDragMove + activeIdx (all refs via refs.current[i]!)*/
/* On drop: overElement(objRefs.current[i], slotRefs.current[i], 26) → */
/* object snaps home (sfx.pop; the lying book rotates upright).        */
/* Dropping onto ANOTHER object's ghost → rate-limited onMistake +     */
/* sfx.fail + spring back. Dropping into empty space → silent spring   */
/* back. Progress: 1st placed → 0.4, 2nd → 0.7, all → 1 → ghosts glow  */
/* green + sparkles → success badge → onSolved ~1.4s.                  */
/* hintPulse: the misplaced objects pulse; nothing once all placed.    */
/* KEY COORDS: shelf unit (78,96,244,116); table top (108,236,224,18); */
/* photo inner (662,80,182,132); spare hook (380,92); true hook        */
/* (486,74); rug under the table; plant pot on the right.              */
/* DIFFERS from L432 (weigh-on-scale drag): three parallel ghost slot  */
/* targets with a 1:1 object→slot mapping and a reference photo to     */
/* compare the original arrangement against.                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

/* object 0 = vase, 1 = book, 2 = clock */
const HOME = [
  { x: 432, y: 354 }, /* vase dumped on the floor (wrong) */
  { x: 262, y: 208 }, /* book lying on the table (wrong) */
  { x: 380, y: 130 }, /* clock on the spare hook beside the shelf (wrong) */
];
const SLOT = [
  { x: 200, y: 185 }, /* vase → table top */
  { x: 200, y: 160 }, /* book → shelf middle opening */
  { x: 486, y: 118 }, /* clock → wall hook */
];
const OBJ_W = ["8%", "7%", "7.4%"];
const OBJ_MIN = [62, 54, 58];
const OBJ_AR = ["64 / 92", "56 / 72", "64 / 78"];
const SPARKS = [
  { x: 360, y: 110, d: 0 },
  { x: 480, y: 78, d: 0.12 },
  { x: 580, y: 170, d: 0.24 },
  { x: 420, y: 300, d: 0.36 },
  { x: 640, y: 280, d: 0.48 },
];

function VaseArt() {
  return (
    <svg viewBox="0 0 64 92" className="block w-full" aria-hidden>
      <circle cx="32" cy="5" r="4.5" fill="#F48FB1" stroke="#C96F78" strokeWidth="1.8" />
      <circle cx="24" cy="9" r="3.8" fill="#F8BBD0" stroke="#C96F78" strokeWidth="1.6" />
      <circle cx="40" cy="9" r="3.8" fill="#F8BBD0" stroke="#C96F78" strokeWidth="1.6" />
      <circle cx="32" cy="12" r="3.2" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
      <path d="M 25 15 L 39 15 L 38 26 C 50 32 56 44 56 56 C 56 76 44 88 32 88 C 20 88 8 76 8 56 C 8 44 14 32 26 26 Z" fill="#E8A0A8" stroke="#C96F78" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="22" cy="52" rx="6" ry="12" fill="#F6C3C8" opacity="0.85" />
      <rect x="8" y="60" width="48" height="7" rx="3.5" fill="#D97F8A" opacity="0.55" />
    </svg>
  );
}

function BookArt() {
  return (
    <svg viewBox="0 0 56 72" className="block w-full" aria-hidden>
      <rect x="6" y="4" width="44" height="64" rx="6" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
      <rect x="11" y="9" width="34" height="54" rx="4" fill="#A5D6A7" opacity="0.5" />
      <rect x="6" y="4" width="10" height="64" rx="5" fill="#5E9150" />
      <rect x="22" y="18" width="24" height="9" rx="3.5" fill="#FFFDF5" opacity="0.92" />
      <rect x="22" y="33" width="18" height="6" rx="3" fill="#FFFDF5" opacity="0.65" />
      <rect x="22" y="44" width="21" height="6" rx="3" fill="#FFFDF5" opacity="0.65" />
    </svg>
  );
}

function ClockArt() {
  return (
    <svg viewBox="0 0 64 78" className="block w-full" aria-hidden>
      <rect x="25" y="2" width="14" height="12" rx="4" fill="none" stroke="#8D6E63" strokeWidth="3.5" />
      <circle cx="32" cy="46" r="28" fill="#FFF6E3" stroke="#8D6E63" strokeWidth="4" />
      <circle cx="32" cy="46" r="21" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="2" />
      <circle cx="26" cy="41" r="2.2" fill="#4E342E" />
      <circle cx="38" cy="41" r="2.2" fill="#4E342E" />
      <path d="M 28 50 Q 32 54 36 50" fill="none" stroke="#4E342E" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="32" y1="46" x2="32" y2="34" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
      <line x1="32" y1="46" x2="41" y2="51" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="46" r="2.4" fill="#5D4037" />
    </svg>
  );
}

export default function Level433({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [wobbleIdx, setWobbleIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const justDraggedRef = useRef(0);
  const activeIdxRef = useRef<number | null>(null);
  const placedRef = useRef<number[]>([]);
  const objRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null]);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* reopen of an already-solved level: frozen final state, no sounds */
  useEffect(() => {
    if (!solved) return;
    doneRef.current = true;
    placedRef.current = [0, 1, 2];
    setPlaced([0, 1, 2]);
    setDone(true);
  }, [solved]);

  function place(i: number) {
    sfx.pop();
    placedRef.current = [...placedRef.current, i];
    setPlaced(placedRef.current);
    const count = placedRef.current.length;
    if (count === 3) {
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 420));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 880));
      timers.current.push(window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400));
    } else {
      onProgress(count === 1 ? 0.4 : 0.7);
    }
  }

  function wrongDrop(i: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 650) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWobbleIdx(i);
    timers.current.push(window.setTimeout(() => setWobbleIdx(null), 650));
    onMistake({
      fa: "جای این شیء آنجا نیست؛ با عکس قدیمی مقایسه کن.",
      en: "That's not this object's spot; compare with the old photo.",
    });
  }

  const drag = useDragMove((d, api) => {
    if (d.everMoved) justDraggedRef.current = Date.now();
    const i = activeIdxRef.current;
    activeIdxRef.current = null;
    setActiveIdx(null);
    api.reset();
    if (solved || doneRef.current || i === null || placedRef.current.includes(i)) return;
    if (overElement(objRefs.current[i], slotRefs.current[i], 26)) {
      place(i);
      return;
    }
    const onOther = [0, 1, 2].some((j) => j !== i && overElement(objRefs.current[i], slotRefs.current[j], 20));
    if (onOther) wrongDrop(i);
  });

  function grab(i: number, e: React.PointerEvent) {
    if (solved || doneRef.current || placedRef.current.includes(i)) return;
    drag.reset();
    setActiveIdx(i);
    activeIdxRef.current = i;
    drag.bind.onPointerDown(e);
  }

  function tapObj(i: number) {
    if (solved || doneRef.current) return;
    if (Date.now() - justDraggedRef.current < 400) return;
    if (!placedRef.current.includes(i)) sfx.tick();
  }

  const allPlaced = placed.length === 3;
  const hlObj = hintPulse > 0 && !done && !solved && !allPlaced;
  const NAMES = fa ? ["گلدان", "کتاب", "ساعت دیواری"] : ["the vase", "the book", "the wall clock"];

  return (
    <Scene bg="#EFE6D8">
      <style>{`
        @keyframes l433-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l433-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l433-green { 0%,100% { filter: drop-shadow(0 0 3px rgba(124,181,107,.4)); } 50% { filter: drop-shadow(0 0 12px #7CB56B); } }
        @keyframes l433-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F8EDDC" stroke="#A1887F" strokeWidth="7" />
          <rect x="31" y="338" width="838" height="92" rx="18" fill="#DDBE92" />
          <line x1="34" y1="338" x2="866" y2="338" stroke="#B98E5F" strokeWidth="5" strokeLinecap="round" />
          <line x1="150" y1="348" x2="150" y2="424" stroke="#C9A87B" strokeWidth="2" opacity="0.6" />
          <line x1="450" y1="348" x2="450" y2="424" stroke="#C9A87B" strokeWidth="2" opacity="0.6" />
          <line x1="750" y1="348" x2="750" y2="424" stroke="#C9A87B" strokeWidth="2" opacity="0.6" />
          {/* rug */}
          <ellipse cx="300" cy="398" rx="88" ry="24" fill="#E7A18F" stroke="#C97F6B" strokeWidth="3" />
          <ellipse cx="300" cy="398" rx="62" ry="15" fill="none" stroke="#F2C4B4" strokeWidth="3" />
          {/* shelf unit with three openings (middle one is the book's true slot) */}
          <rect x="78" y="96" width="244" height="116" rx="8" fill="#C9A26B" stroke="#A96F3E" strokeWidth="4" />
          <rect x="88" y="106" width="66" height="94" rx="6" fill="#EBD8B4" stroke="#B98E5F" strokeWidth="2.5" />
          <rect x="161" y="106" width="78" height="94" rx="6" fill="#EBD8B4" stroke="#B98E5F" strokeWidth="2.5" />
          <rect x="246" y="106" width="66" height="94" rx="6" fill="#EBD8B4" stroke="#B98E5F" strokeWidth="2.5" />
          <rect x="100" y="150" width="14" height="50" rx="3" fill="#E57373" stroke="#C0554F" strokeWidth="2" />
          <rect x="118" y="146" width="14" height="54" rx="3" fill="#E3B23C" stroke="#B98A1F" strokeWidth="2" />
          <circle cx="279" cy="188" r="12" fill="#F48FB1" stroke="#D96C92" strokeWidth="2.5" />
          {/* table */}
          <rect x="108" y="236" width="224" height="18" rx="9" fill="#C98A54" stroke="#A96F3E" strokeWidth="3.5" />
          <rect x="128" y="254" width="16" height="84" rx="4" fill="#B97B44" stroke="#A96F3E" strokeWidth="3" />
          <rect x="288" y="254" width="16" height="84" rx="4" fill="#B97B44" stroke="#A96F3E" strokeWidth="3" />
          {/* wall hooks: spare one beside the shelf + the true clock hook */}
          <rect x="376" y="88" width="8" height="12" rx="3" fill="#8D6E63" />
          <rect x="482" y="70" width="8" height="12" rx="3" fill="#8D6E63" />
          {/* old photo frame on the right wall */}
          <rect x="648" y="66" width="210" height="168" rx="14" fill="#8D6E63" stroke="#6D4C41" strokeWidth="4" />
          <rect x="662" y="80" width="182" height="132" rx="8" fill="#F0E3C0" stroke="#D9C6A6" strokeWidth="3" />
          <line x1="668" y1="192" x2="838" y2="192" stroke="#D3BF97" strokeWidth="3" strokeLinecap="round" />
          <rect x="700" y="106" width="56" height="7" rx="3" fill="#A18262" />
          <path d="M 704 113 L 710 113 L 702 121 Z" fill="#A18262" />
          <path d="M 748 113 L 754 113 L 752 121 Z" fill="#A18262" />
          <rect x="718" y="88" width="11" height="18" rx="2" fill="#B98E5F" stroke="#8D6E63" strokeWidth="2" />
          <line x1="798" y1="88" x2="798" y2="95" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="798" cy="107" r="12" fill="#E3D3AC" stroke="#8D6E63" strokeWidth="2.5" />
          <line x1="798" y1="107" x2="798" y2="99" stroke="#8D6E63" strokeWidth="2" strokeLinecap="round" />
          <line x1="798" y1="107" x2="804" y2="111" stroke="#8D6E63" strokeWidth="2" strokeLinecap="round" />
          <rect x="692" y="168" width="80" height="7" rx="3" fill="#A18262" />
          <rect x="700" y="175" width="6" height="17" fill="#A18262" />
          <rect x="756" y="175" width="6" height="17" fill="#A18262" />
          <rect x="708" y="146" width="8" height="10" fill="#D9C49C" stroke="#8D6E63" strokeWidth="2" />
          <ellipse cx="712" cy="160" rx="8" ry="8" fill="#D9C49C" stroke="#8D6E63" strokeWidth="2" />
          <circle cx="712" cy="142" r="3.5" fill="#B98E5F" />
          <text x="753" y="250" textAnchor="middle" fill="#8D8064" fontSize="12.5" fontWeight={800}>
            {fa ? "عکس قدیمی (ترتیب اصلی)" : "old photo (original order)"}
          </text>
          {/* plant pot */}
          <rect x="688" y="350" width="46" height="40" rx="6" fill="#C98A54" stroke="#A96F3E" strokeWidth="3" />
          <circle cx="700" cy="342" r="13" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <circle cx="716" cy="335" r="15" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <circle cx="730" cy="343" r="12" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
        </svg>
      </div>

      {/* ghost outlines of the true spots */}
      {[0, 1, 2].map((i) => (
        <div
          key={`gh${i}`}
          ref={(el) => {
            slotRefs.current[i] = el;
          }}
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(SLOT[i].x)}%`,
            top: `${pctY(SLOT[i].y)}%`,
            width: OBJ_W[i],
            minWidth: OBJ_MIN[i],
            aspectRatio: OBJ_AR[i],
            transform: "translate(-50%, -50%)",
            borderRadius: 12,
            border: allPlaced ? "3px solid #7CB56B" : activeIdx === i ? "3px solid #A96F3E" : "3px dashed #B08968",
            background: allPlaced ? "rgba(124,181,107,.14)" : "rgba(176,137,104,.12)",
            zIndex: 12,
            animation: allPlaced ? "l433-green 1.2s ease-in-out 2" : undefined,
            filter: allPlaced ? "drop-shadow(0 0 8px rgba(124,181,107,.7))" : undefined,
          }}
        />
      ))}

      {/* the three movable objects */}
      {[0, 1, 2].map((i) => {
        const isPlaced = placed.includes(i);
        const p = isPlaced ? SLOT[i] : HOME[i];
        const dragging = activeIdx === i;
        return (
          <div
            key={`obj${i}`}
            className="absolute"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: OBJ_W[i],
              minWidth: OBJ_MIN[i],
              aspectRatio: OBJ_AR[i],
              transform: `translate(calc(-50% + ${dragging ? drag.x : 0}px), calc(-50% + ${dragging ? drag.y : 0}px))`,
              zIndex: dragging ? 40 : isPlaced ? 22 : 26,
              transition: dragging ? "none" : "left .45s cubic-bezier(.3,1.3,.5,1), top .45s cubic-bezier(.3,1.3,.5,1)",
            }}
          >
            <button
              type="button"
              ref={(el) => {
                objRefs.current[i] = el;
              }}
              aria-label={NAMES[i]}
              {...(solved || done || isPlaced ? {} : drag.bind)}
              onPointerDown={(e) => grab(i, e)}
              onClick={() => tapObj(i)}
              disabled={solved || done || isPlaced}
              className="block w-full border-none bg-transparent p-0"
              style={{ cursor: dragging ? "grabbing" : isPlaced || solved || done ? "default" : "grab" }}
            >
              {/* outer wrapper: the lying book rotates upright when placed */}
              <div style={{ transform: i === 1 && !isPlaced ? "rotate(90deg)" : undefined, transition: "transform .45s ease" }}>
                <div
                  style={{
                    animation: wobbleIdx === i ? "l433-no .55s ease both" : hlObj && !isPlaced ? `l433-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                    filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))",
                  }}
                >
                  {i === 0 ? <VaseArt /> : i === 1 ? <BookArt /> : <ClockArt />}
                </div>
              </div>
            </button>
          </div>
        );
      })}

      {/* sparkle burst when the room is restored */}
      {allPlaced &&
        SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: done ? `l433-star 1s ${p.d}s ease both` : "l433-star 1s ease both" }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "مقایسه با عکس قدیمی جواب داد! 🏠✨"
              : "Comparing with the old photo cracked it! 🏠✨"
            : allPlaced
              ? fa
                ? "همهٔ شیءها سر جایشان نشستند!"
                : "Everything is back in its original spot!"
              : placed.length > 0
                ? fa
                  ? "آفرین! یکی سر جایش نشست؛ بقیه را هم برگردان."
                  : "Nice! One is home; put the rest back too."
                : fa
                  ? "دزد سه شیء را جابه‌جا کرده؛ به عکس قدیمی نگاه کن و هر شیء را به جای اصلی‌اش بکش."
                  : "The thief moved three things; check the old photo and drag each one back to its original spot."}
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
              {fa ? "اتاق درست شد! 🏠✨" : "The room is restored! 🏠✨"}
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
