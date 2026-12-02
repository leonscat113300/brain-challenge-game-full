"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, Pulse } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 415 — The Hidden Key («کلید پنهان»). DOCX:                     */
/* «کلید اتاق مخفی کجاست؟» — «دسته‌گل را کنار بکش؛ کلید زیر گلدان      */
/* است — روی کلید بزن تا قفل باز شود.»                                 */
/* Mechanic: Bouquet Lift Key Reveal (easy). Cozy night hallway: slate */
/* wall #455A64, wood floor, plant pot decor far left (70,316), wooden */
/* TABLE (x180-520, top y≈330) with a book stack at (458,312); ON the  */
/* table a cute VASE with flower BOUQUET — an HTML draggable unit      */
/* (start center 350,264; vase base sits on the table top). RIGHT: the */
/* secret room DOOR (center 760,248) with a gold lock plate (HTML at   */
/* 786,266). Hidden under the vase base: a golden KEY at (350,340),    */
/* rendered ONLY after the bouquet moves aside (dust puffs + sparkle). */
/* INTERACTION: drag the bouquet (useDragMove; free drag; on release   */
/* >60px → it settles aside snapped to (210,264): sfx.pop + sparkle,   */
/* onProgress 0.5; small drag → falls back). Quick tap on the bouquet  */
/* → gentle wobble + sfx.click + a 1.5s chip «دسته‌گل را بکش!» (no     */
/* penalty). Then TAP the golden key → it flies onto the lock plate    */
/* (rect-measured translate tween), plate + key turn 30°, sfx.unlock,  */
/* door swings open (rotateY) with warm interior + light beam,         */
/* sfx.fanfare, onSolved ~1.7s (onProgress 1 at tap). Tapping the door */
/* BEFORE the key is revealed → rate-limited onMistake «در قفل است؛   */
/* اول کلید را پیدا کن!» + lock wiggle. hintPulse → bouquet before     */
/* reveal, key after (gold Pulse rings).                               */
/* KEY SVG COORDS: bouquet start (350,264), snap (210,264), key        */
/* (350,340), door (760,248), lock plate (786,266), plant pot (70,340),*/
/* table top y≈330.                                                    */
/* DIFFERS from L405 (drag paper onto lamp) and L413 (slide curtain):  */
/* a lift-and-settle reveal on the same surface + a fly-to-lock tween. */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.45)" };

const BOUQUET_START = { x: 350, y: 264 };
const BOUQUET_SNAP = { x: 210, y: 264 };
const KEY_POS = { x: 350, y: 340 };
const DOOR = { x: 760, y: 248 };
const LOCK = { x: 786, y: 266 };
const DUST = [
  { x: 322, y: 318, d: 0 },
  { x: 378, y: 318, d: 0.06 },
  { x: 336, y: 300, d: 0.12 },
  { x: 366, y: 300, d: 0.18 },
];
const STARS = [
  { x: 300, y: 272, d: 0 },
  { x: 400, y: 262, d: 0.1 },
  { x: 348, y: 232, d: 0.2 },
];
const FLOWERS = [
  { x: 48, y: 46, c: "#FFD154", s: "#C9A227" },
  { x: 75, y: 36, c: "#F8BBD0", s: "#E890AC" },
  { x: 102, y: 46, c: "#FFF8E1", s: "#D9C6A6" },
  { x: 60, y: 58, c: "#F48FB1", s: "#D77A9E" },
  { x: 92, y: 58, c: "#FFD154", s: "#C9A227" },
];
const PETAL_OFFSETS = [
  [0, -9],
  [8.6, -2.8],
  [5.3, 7.3],
  [-5.3, 7.3],
  [-8.6, -2.8],
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function BouquetArt() {
  return (
    <svg viewBox="0 0 150 150" className="block w-full" aria-hidden>
      <path d="M 75 96 Q 60 70 48 52" stroke="#5E9150" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M 75 96 Q 75 66 75 46" stroke="#5E9150" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M 75 96 Q 90 70 102 52" stroke="#5E9150" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M 62 78 Q 48 72 44 60 Q 58 62 62 78 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2" />
      <path d="M 88 78 Q 102 72 106 60 Q 92 62 88 78 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2" />
      {FLOWERS.map((f, i) => (
        <g key={`fl${i}`}>
          {PETAL_OFFSETS.map((o, k) => (
            <circle key={`p${i}-${k}`} cx={f.x + o[0]} cy={f.y + o[1]} r="7" fill={f.c} stroke={f.s} strokeWidth="2" />
          ))}
          <circle cx={f.x} cy={f.y} r="5.5" fill="#FFFDF5" stroke="#C9A227" strokeWidth="2" />
        </g>
      ))}
      {/* cute vase */}
      <path d="M 60 88 L 90 88 Q 100 96 98 116 Q 96 136 75 138 Q 54 136 52 116 Q 50 96 60 88 Z" fill="#F48FB1" stroke="#D77A9E" strokeWidth="4" />
      <ellipse cx="75" cy="88" rx="20" ry="6" fill="#EC6E9C" stroke="#D77A9E" strokeWidth="3" />
      <ellipse cx="75" cy="140" rx="16" ry="5" fill="#D77A9E" />
      <circle cx="64" cy="112" r="2.6" fill="#8E3B60" />
      <circle cx="86" cy="112" r="2.6" fill="#8E3B60" />
      <path d="M 68 120 Q 75 126 82 120" stroke="#8E3B60" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="118" r="4" fill="#F8BBD0" />
      <circle cx="92" cy="118" r="4" fill="#F8BBD0" />
    </svg>
  );
}

function KeyArt() {
  return (
    <svg viewBox="0 0 100 44" className="block h-full w-full" aria-hidden>
      <circle cx="20" cy="22" r="15" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
      <circle cx="20" cy="22" r="6" fill="none" stroke="#C9A227" strokeWidth="3.5" />
      <rect x="33" y="17" width="54" height="10" rx="5" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
      <rect x="72" y="27" width="9" height="10" rx="2.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <rect x="84" y="27" width="9" height="13" rx="2.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <line x1="40" y1="20" x2="74" y2="20" stroke="#FFF3C9" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

function DoorArt() {
  return (
    <svg viewBox="0 0 110 250" className="block h-full w-full" aria-hidden>
      <rect x="2" y="2" width="106" height="246" rx="12" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
      <rect x="12" y="14" width="90" height="222" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="24" y="34" width="66" height="86" rx="9" fill="none" stroke="#7A5C50" strokeWidth="3.5" opacity="0.85" />
      <rect x="24" y="140" width="66" height="80" rx="9" fill="none" stroke="#7A5C50" strokeWidth="3.5" opacity="0.85" />
      <circle cx="16" cy="80" r="3" fill="#5D4037" />
      <circle cx="16" cy="170" r="3" fill="#5D4037" />
      <circle cx="16" cy="125" r="3" fill="#5D4037" />
    </svg>
  );
}

export default function Level415({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [revealed, setRevealed] = useState(false);
  const [fly, setFly] = useState<{ dx: number; dy: number } | null>(null);
  const [lockTurned, setLockTurned] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [wobble, setWobble] = useState(false);
  const [chip, setChip] = useState(false);
  const [lockWiggle, setLockWiggle] = useState(false);
  const keyRef = useRef<HTMLButtonElement | null>(null);
  const lockRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  const bouquetDrag = useDragMove((d, api) => {
    if (solved || doneRef.current || revealed) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      /* quick tap: gentle wobble + hint chip, no penalty */
      api.reset();
      sfx.click();
      setWobble(true);
      setChip(true);
      timers.current.push(setTimeout(() => setWobble(false), 600));
      timers.current.push(setTimeout(() => setChip(false), 1500));
      return;
    }
    api.reset();
    if (Math.hypot(d.x, d.y) > 60) {
      /* lifted far enough: the bouquet settles aside, key revealed */
      setRevealed(true);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 220));
      onProgress(0.5);
    }
    /* small drag: falls back to the start spot */
  });

  function tapDoor() {
    if (solved || doneRef.current) return;
    if (!revealed) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1300) return;
      lastWrongRef.current = now;
      sfx.fail();
      setLockWiggle(true);
      timers.current.push(setTimeout(() => setLockWiggle(false), 600));
      onMistake({
        fa: "در قفل است؛ اول کلید را پیدا کن!",
        en: "The door is locked; find the key first!",
      });
      return;
    }
    sfx.click();
  }

  function tapKey() {
    if (!revealed || solved || doneRef.current || fly) return;
    doneRef.current = true;
    onProgress(1);
    const k = keyRef.current;
    const l = lockRef.current;
    if (k && l) {
      const kr = k.getBoundingClientRect();
      const lr = l.getBoundingClientRect();
      setFly({ dx: lr.left + lr.width / 2 - (kr.left + kr.width / 2), dy: lr.top + lr.height / 2 - (kr.top + kr.height / 2) });
    } else {
      setFly({ dx: 280, dy: 20 });
    }
    timers.current.push(
      setTimeout(() => {
        setLockTurned(true);
        sfx.unlock();
      }, 850)
    );
    timers.current.push(
      setTimeout(() => {
        setDoorOpen(true);
        sfx.fanfare();
      }, 1200)
    );
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1700)
    );
  }

  const hlBouquet = hintPulse > 0 && !revealed && !done && !solved;
  const hlKey = hintPulse > 0 && revealed && !fly && !done && !solved;

  return (
    <Scene bg="#1A2329">
      <style>{`
        @keyframes l415-wobble { 0%,100% { transform: rotate(0); } 30% { transform: rotate(-4deg); } 65% { transform: rotate(4deg); } }
        @keyframes l415-settle { 0% { transform: scale(.9) rotate(-8deg); } 60% { transform: scale(1.05) rotate(-1deg); } 100% { transform: scale(1) rotate(-3deg); } }
        @keyframes l415-wiggle { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l415-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l415-dust { 0% { opacity: .9; transform: scale(.6) translateY(0); } 100% { opacity: 0; transform: scale(1.4) translateY(-20px); } }
        @keyframes l415-beam { 0% { opacity: 0; } 100% { opacity: 1; } }
      `}</style>

      {/* cozy hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#455A64" stroke="#141B21" strokeWidth="5" />
          <rect x="25" y="296" width="850" height="10" fill="#3E4F59" opacity="0.7" />
          <rect x="25" y="364" width="850" height="10" fill="#37474F" />
          <rect x="25" y="372" width="850" height="63" fill="#5D4037" />
          {[80, 190, 300, 410, 520, 630, 740, 830].map((x) => (
            <line key={x} x1={x} y1="376" x2={x} y2="432" stroke="#4E342E" strokeWidth="3" opacity="0.7" />
          ))}
          {/* rug in front of the door */}
          <ellipse cx="730" cy="410" rx="72" ry="15" fill="#F48FB1" opacity="0.4" />
          <ellipse cx="730" cy="410" rx="56" ry="10" fill="none" stroke="#FFF8E1" strokeWidth="3" opacity="0.5" />
          {/* plant pot decor far left */}
          <path d="M 58 254 Q 50 232 66 224 Q 62 244 70 254 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <path d="M 82 254 Q 92 230 82 214 Q 74 236 74 254 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <path d="M 92 254 Q 104 238 100 222 Q 86 238 86 254 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <rect x="46" y="308" width="52" height="12" rx="6" fill="#D9825B" stroke="#8D4A2E" strokeWidth="3" />
          <path d="M 50 318 L 94 318 L 88 370 L 56 370 Z" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="64" cy="338" r="2.4" fill="#8E4A2E" />
          <circle cx="80" cy="338" r="2.4" fill="#8E4A2E" />
          <path d="M 66 344 Q 72 349 78 344" stroke="#8E4A2E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          {/* the table */}
          <ellipse cx="205" cy="420" rx="26" ry="6" fill="rgba(0,0,0,.2)" />
          <ellipse cx="495" cy="420" rx="26" ry="6" fill="rgba(0,0,0,.2)" />
          <rect x="196" y="348" width="18" height="70" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3.5" />
          <rect x="486" y="348" width="18" height="70" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3.5" />
          <rect x="180" y="330" width="340" height="18" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4.5" />
          <rect x="186" y="344" width="328" height="4" fill="#7A5C50" opacity="0.6" />
          {/* book stack decor on the table */}
          <rect x="452" y="318" width="52" height="12" rx="3" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="2.5" />
          <rect x="458" y="306" width="40" height="12" rx="3" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
        </svg>
      </div>

      {/* light beam spilling from the opened secret room */}
      {doorOpen && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(600)}%`,
            top: `${pctY(316)}%`,
            width: "30%",
            height: "26%",
            zIndex: 9,
            background: "linear-gradient(90deg, rgba(255,209,84,0) 0%, rgba(255,209,84,.45) 100%)",
            clipPath: "polygon(100% 0, 0 42%, 0 100%, 100% 72%)",
            animation: "l415-beam 1s ease both",
          }}
          aria-hidden
        />
      )}

      {/* the secret room door (tap = mistake before the key is found) */}
      <div
        className="absolute"
        style={{ left: `${pctX(DOOR.x)}%`, top: `${pctY(DOOR.y)}%`, width: "13%", minWidth: 104, aspectRatio: "110 / 250", transform: "translate(-50%, -50%)", zIndex: 14, perspective: 500 }}
      >
        {doorOpen && (
          <div
            className="absolute inset-0"
            style={{ borderRadius: 12, background: "radial-gradient(circle at 50% 45%, #FFE082 0%, #FFB74D 55%, #F59E42 100%)", animation: "pop-in .5s ease both" }}
            aria-hidden
          />
        )}
        <button
          type="button"
          aria-label={fa ? "درِ اتاق مخفی" : "the secret room door"}
          onClick={tapDoor}
          disabled={solved || done}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer" }}
        >
          <div
            style={{
              transformOrigin: "left center",
              transformStyle: "preserve-3d",
              transform: doorOpen ? "rotateY(-76deg)" : undefined,
              transition: "transform .8s ease",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
            }}
          >
            <DoorArt />
          </div>
        </button>
      </div>

      {/* the gold lock plate (measure target for the flying key) */}
      <div
        className="absolute"
        style={{ left: `${pctX(LOCK.x)}%`, top: `${pctY(LOCK.y)}%`, width: "7%", minWidth: 54, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 17, pointerEvents: "none" }}
      >
        <div
          ref={lockRef}
          className="relative h-full w-full"
          style={{
            animation: lockWiggle ? "l415-wiggle .55s ease both" : undefined,
            transform: lockTurned ? "rotate(30deg)" : undefined,
            transition: "transform .4s ease, opacity .4s ease",
            opacity: doorOpen ? 0 : 1,
          }}
        >
          <svg viewBox="0 0 60 66" className="block h-full w-full" aria-hidden>
            <rect x="4" y="4" width="52" height="58" rx="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
            <circle cx="30" cy="26" r="8" fill="#5D4037" />
            <rect x="26.5" y="30" width="7" height="18" rx="3.4" fill="#5D4037" />
          </svg>
        </div>
      </div>

      {/* the bouquet (draggable before reveal, settled aside after) */}
      <div
        className="absolute"
        style={{
          left: `${pctX(revealed ? BOUQUET_SNAP.x : BOUQUET_START.x)}%`,
          top: `${pctY(revealed ? BOUQUET_SNAP.y : BOUQUET_START.y)}%`,
          width: "16%",
          minWidth: 132,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: revealed ? 10 : bouquetDrag.dragging ? 50 : 16,
        }}
      >
        <Pulse active={hlBouquet}>
          <button
            type="button"
            {...(solved || done || revealed ? {} : bouquetDrag.bind)}
            aria-label={fa ? "دسته‌گل روی میز" : "the bouquet on the table"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              transform: revealed ? undefined : `translate(${bouquetDrag.x}px, ${bouquetDrag.y}px)`,
              transition: bouquetDrag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: revealed ? "default" : bouquetDrag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.28))",
            }}
          >
            <div style={{ animation: wobble ? "l415-wobble .55s ease both" : revealed ? "l415-settle .5s ease both" : undefined, transform: revealed ? "rotate(-3deg)" : undefined }}>
              <BouquetArt />
            </div>
          </button>
        </Pulse>
      </div>

      {/* dust puffs at the reveal */}
      {revealed &&
        DUST.map((p, k) => (
          <div
            key={`dust${k}`}
            className="pointer-events-none absolute"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "2.4%", aspectRatio: "1 / 1", borderRadius: 999, background: "#E8D5B5", animation: `l415-dust .7s ${p.d}s ease both` }}
            aria-hidden
          />
        ))}

      {/* the revealed golden key — tap to fly it to the lock */}
      {revealed && (
        <div
          className="absolute"
          style={{ left: `${pctX(KEY_POS.x)}%`, top: `${pctY(KEY_POS.y)}%`, width: "13%", minWidth: 108, aspectRatio: "100 / 44", transform: "translate(-50%, -50%)", zIndex: fly ? 48 : 18 }}
        >
          <Pulse active={hlKey}>
            <button
              ref={keyRef}
              type="button"
              aria-label={fa ? "کلید طلایی" : "the golden key"}
              onClick={tapKey}
              disabled={solved || done || !!fly}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{
                transform: fly ? `translate(${fly.dx}px, ${fly.dy}px) rotate(${lockTurned ? 62 : 24}deg) scale(${lockTurned ? 1 : 0.92})` : undefined,
                transition: lockTurned ? "transform .45s ease" : fly ? "transform .85s cubic-bezier(.5,.05,.4,1)" : undefined,
                cursor: solved || done || fly ? "default" : "pointer",
                filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))",
              }}
            >
              <KeyArt />
            </button>
          </Pulse>
        </div>
      )}

      {/* sparkle stars at the reveal */}
      {revealed &&
        STARS.map((p, k) => (
          <svg
            key={`st${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l415-star 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* hint chip after tapping the bouquet */}
      {chip && (
        <div
          className="pointer-events-none absolute z-40"
          style={{ left: `${pctX(BOUQUET_START.x)}%`, top: `${pctY(178)}%`, transform: "translate(-50%, -50%)", background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 999, padding: "3px 12px", animation: "pop-in .3s ease both", whiteSpace: "nowrap" }}
          role="status"
        >
          <span className="text-xs font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "دسته‌گل را بکش!" : "Drag the bouquet!"}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "قفل باز شد! اتاق مخفی گشوده شد"
              : "Unlocked! The secret room is open"
            : doorOpen
              ? fa
                ? "در با نورِ گرم باز می‌شود…"
                : "The door swings open with warm light…"
            : fly
              ? fa
                ? "کلید به سمت قفل می‌رود…"
                : "The key flies to the lock…"
              : revealed
                ? fa
                  ? "کلید طلایی زیر گلدان بود! رویش ضربه بزن"
                  : "The golden key was under the vase! Tap it"
                : fa
                  ? "کلید اتاق مخفی گم شده! شاید زیر دسته‌گل روی میز باشد…"
                  : "The secret room's key is missing! Maybe under the bouquet on the table…"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#263238", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "اتاق مخفی باز شد! 🗝️✨" : "The secret room is open! 🗝️✨"}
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
