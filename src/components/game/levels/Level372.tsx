"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 372 — The Wandering Stars. DOCX: «جادوگر باید ستاره‌ها را     */
/* جمع کند.» / راه‌حل: «عصا را حرکت بده و ستاره‌ها را به سمت صندوق      */
/* هدایت کن.» (Drag) Night meadow by the castle: five sleepy gold     */
/* stars scattered in the sky over the grass, a magic wand resting on */
/* the grass at bottom-left and an open treasure chest glowing at the */
/* right. The WAND is the only draggable element — a magnet: any star */
/* within its aura (120 field units of the tip) starts drifting after */
/* the tip; guide each star until it dips into the chest opening      */
/* (pop + sparkle, counter ticks n/5). Tapping a star directly makes  */
/* it DODGE away + rate-limited mistake («ستاره‌ها را با عصا هدایت     */
/* کن، نه با دست!»). After the 5th star the lid claps shut, a halo of */
/* stars orbits the chest → win. Motion runs in ONE rAF loop with a   */
/* proper cleanup; stars are mirrored refs→state each changed frame.  */
/* Differs from every drag level before: herding via magnet follower  */
/* instead of drop-on-target placement.                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

const CHEST = { x: 762, y: 318 };
const ATTRACT_R = 120;
const COLLECT_R = 46;
const STARS0 = [
  { x: 180, y: 110 },
  { x: 350, y: 75 },
  { x: 520, y: 150 },
  { x: 430, y: 285 },
  { x: 630, y: 80 },
];

type Star = { x: number; y: number; collected: boolean };

export default function Level372({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stars, setStars] = useState<Star[]>(STARS0.map((s) => ({ ...s, collected: false })));
  const [wand, setWand] = useState({ x: 130, y: 365 });
  const [wandDragging, setWandDragging] = useState(false);
  const [collected, setCollected] = useState(0);
  const [chestClosed, setChestClosed] = useState(false);
  const [halo, setHalo] = useState(false);
  const [done, setDone] = useState(false);
  const [puff, setPuff] = useState<{ x: number; y: number; t: number } | null>(null);

  const fieldRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<Star[]>(STARS0.map((s) => ({ ...s, collected: false })));
  const wandRef = useRef({ x: 130, y: 365 });
  const wandDragRef = useRef(false);
  const countRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const propsRef = useRef({ onSolved, onProgress });
  const fa = lang === "fa";

  useEffect(() => {
    propsRef.current = { onSolved, onProgress };
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlWand = hintPulse > 0 && collected === 0 && !done && !solved;
  const hlChest = hintPulse > 0 && collected > 0 && collected < 5 && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    propsRef.current.onProgress(1);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        setChestClosed(true);
        sfx.pop();
      }, 350)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 600));
    timers.current.push(
      setTimeout(() => {
        setHalo(true);
        sfx.chime();
      }, 850)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        propsRef.current.onSolved();
      }, 1550)
    );
  }

  function collectStar(i: number) {
    const s = starsRef.current[i];
    if (s.collected || doneRef.current) return;
    s.collected = true;
    setStars(starsRef.current.map((v) => ({ ...v })));
    const n = ++countRef.current;
    setCollected(n);
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.sparkle(), 120));
    propsRef.current.onProgress(n / 5);
    if (n >= 5) winSeq();
  }

  /* one requestAnimationFrame loop drives the magnet herding */
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (!doneRef.current) {
        const tip = wandRef.current;
        let changed = false;
        starsRef.current.forEach((s, i) => {
          if (s.collected) return;
          const dx = tip.x - s.x;
          const dy = tip.y - s.y;
          const d = Math.hypot(dx, dy);
          if (d < ATTRACT_R && d > 1) {
            const sp = 0.085;
            s.x += dx * sp;
            s.y += dy * sp;
            changed = true;
          }
          if (Math.hypot(CHEST.x - s.x, CHEST.y - s.y) < COLLECT_R) {
            collectStar(i);
            changed = true;
          }
        });
        if (changed) setStars(starsRef.current.map((v) => ({ ...v })));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function updateWandFromPointer(e: React.PointerEvent) {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const fx = ((e.clientX - rect.left) / rect.width) * 900;
    const fy = ((e.clientY - rect.top) / rect.height) * 460;
    const x = Math.max(40, Math.min(860, fx));
    const y = Math.max(50, Math.min(420, fy));
    wandRef.current = { x, y };
    setWand({ x, y });
  }

  function onWandDown(e: React.PointerEvent) {
    if (solved || doneRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    wandDragRef.current = true;
    setWandDragging(true);
    updateWandFromPointer(e);
    sfx.click();
  }
  function onWandMove(e: React.PointerEvent) {
    if (!wandDragRef.current) return;
    updateWandFromPointer(e);
  }
  function onWandUp() {
    if (!wandDragRef.current) return;
    wandDragRef.current = false;
    setWandDragging(false);
    sfx.click();
  }

  /* tapping a star directly = it dodges away (mistake path) */
  function dodgeStar(i: number) {
    if (solved || doneRef.current || starsRef.current[i].collected) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 700) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "ستاره‌ها را با عصا هدایت کن، نه با دست!",
      en: "Herd the stars with the wand, not with your finger!",
    });
    const s = starsRef.current[i];
    setPuff({ x: s.x, y: s.y, t: now });
    let nx = s.x + (Math.random() * 2 - 1) * 170;
    let ny = s.y + (Math.random() * 2 - 1) * 120;
    nx = Math.max(70, Math.min(700, nx));
    ny = Math.max(60, Math.min(280, ny));
    if (Math.hypot(nx - CHEST.x, ny - CHEST.y) < COLLECT_R + 30) {
      nx = Math.max(70, CHEST.x - COLLECT_R - 60);
    }
    s.x = nx;
    s.y = ny;
    setStars(starsRef.current.map((v) => ({ ...v })));
  }

  const inRange = (s: Star) =>
    !s.collected && !doneRef.current && Math.hypot(wand.x - s.x, wand.y - s.y) < ATTRACT_R;

  return (
    <Scene bg="linear-gradient(180deg,#241E4E 0%,#33295B 55%,#433467 100%)">
      {/* night field */}
      <div ref={fieldRef} className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="l372-moon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF3C4" />
              <stop offset="70%" stopColor="#FFE082" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.25" />
            </radialGradient>
          </defs>

          {/* moon */}
          <g transform="translate(810 68)">
            <circle r="46" fill="url(#l372-moon)" opacity="0.9" />
            <circle r="28" fill="#FFF3C4" />
            <circle cx="-9" cy="-6" r="5" fill="#F5E1A4" />
            <circle cx="8" cy="9" r="4" fill="#F5E1A4" />
            <circle cx="12" cy="-10" r="3" fill="#F5E1A4" />
          </g>

          {/* distant castle silhouette */}
          <g opacity="0.85">
            <rect x="30" y="120" width="52" height="130" fill="#1C1738" />
            <rect x="82" y="150" width="40" height="100" fill="#1C1738" />
            <path d="M 30 120 L 56 88 L 82 120 Z" fill="#241E4E" />
            <path d="M 82 150 L 102 126 L 122 150 Z" fill="#241E4E" />
            <rect x="48" y="150" width="12" height="18" rx="5" fill="#FFD154" opacity="0.8" />
            <rect x="94" y="172" width="10" height="16" rx="5" fill="#FFD154" opacity="0.55" />
          </g>

          {/* meadow ground */}
          <path d="M 0 372 Q 225 348 450 366 Q 675 384 900 362 L 900 460 L 0 460 Z" fill="#2E2A4A" />
          <path d="M 0 372 Q 225 348 450 366 Q 675 384 900 362" fill="none" stroke="#3A3560" strokeWidth="6" />
          {[70, 210, 380, 560, 690, 850].map((x, i) => (
            <path key={i} d={`M ${x} 400 q 6 -16 12 0 M ${x + 16} 402 q 6 -12 12 0`} stroke="#4A4472" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
          ))}

          {/* treasure chest */}
          <g transform="translate(762 330)">
            <ellipse cx="0" cy="46" rx="72" ry="12" fill="#191441" opacity="0.6" />
            {/* glow from inside */}
            <ellipse cx="0" cy="8" rx="52" ry="16" fill="#FFD154" opacity={chestClosed ? 0 : 0.45} style={{ transition: "opacity .4s ease" }} />
            {/* body */}
            <path d="M -62 6 L -62 44 Q 0 58 62 44 L 62 6 Z" fill="#8A5A2B" stroke="#5D3A18" strokeWidth="5" />
            <path d="M -62 6 Q 0 -6 62 6 L 62 14 Q 0 2 -62 14 Z" fill="#A86B33" stroke="#5D3A18" strokeWidth="4" />
            {/* lid */}
            <g style={{ transform: chestClosed ? "rotate(0deg)" : "rotate(-58deg)", transformOrigin: "-62px 6px", transition: "transform .45s cubic-bezier(.3,1.4,.5,1)" }}>
              <path d="M -62 6 Q -62 -26 0 -30 Q 62 -26 62 6 Q 0 -6 -62 6 Z" fill="#A86B33" stroke="#5D3A18" strokeWidth="5" />
              <path d="M -34 -22 Q 0 -30 34 -22" fill="none" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
            </g>
            {/* bands + lock */}
            <rect x="-14" y="4" width="28" height="44" rx="6" fill="#C9A227" stroke="#8A6D1B" strokeWidth="3" />
            <circle cx="0" cy="22" r="7" fill="#5D3A18" />
            {/* cute face on the chest */}
            <circle cx="-30" cy="30" r="3.4" fill="#3E2A12" />
            <circle cx="30" cy="30" r="3.4" fill="#3E2A12" />
            <path d="M -8 38 q 8 7 16 0" fill="none" stroke="#3E2A12" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* star counter above the chest */}
          <g transform="translate(762 236)">
            {STARS0.map((_, i) => (
              <g key={i} transform={`translate(${(i - 2) * 26} 0)`}>
                <path
                  d="M 0 -10 L 3 -3.6 L 10 -3 L 5 1.6 L 6.6 8.6 L 0 5 L -6.6 8.6 L -5 1.6 L -10 -3 L -3 -3.6 Z"
                  fill={collected > i ? "#FFD154" : "#4A4472"}
                  stroke={collected > i ? "#C9A227" : "#5A5486"}
                  strokeWidth="2.4"
                  style={{ transition: "fill .3s ease" }}
                />
              </g>
            ))}
          </g>

          {/* win halo of orbiting stars */}
          {halo && (
            <g transform="translate(762 300)">
              <g style={{ animation: "spin 6s linear infinite", transformOrigin: "0px 0px" }}>
                {STARS0.map((_, i) => (
                  <path
                    key={i}
                    d="M 0 -9 L 2.7 -3.2 L 9 -2.7 L 4.5 1.4 L 6 7.7 L 0 4.5 L -6 7.7 L -4.5 1.4 L -9 -2.7 L -2.7 -3.2 Z"
                    fill="#FFE082"
                    stroke="#C9A227"
                    strokeWidth="2"
                    transform={`rotate(${(360 / 5) * i}) translate(0 -46)`}
                  />
                ))}
              </g>
            </g>
          )}

          {/* collection puff when a star dodges */}
          {puff && (
            <g key={puff.t} transform={`translate(${puff.x} ${puff.y})`} style={{ animation: "float-up .6s ease-out both" }}>
              <circle r="16" fill="#B0BEC5" opacity="0.5" />
              <circle cx="-14" cy="-8" r="8" fill="#CFD8DC" opacity="0.45" />
              <circle cx="13" cy="-6" r="7" fill="#CFD8DC" opacity="0.45" />
            </g>
          )}
        </svg>

        {/* fireflies */}
        {[
          { x: 120, y: 210 },
          { x: 300, y: 330 },
          { x: 480, y: 90 },
          { x: 620, y: 250 },
          { x: 770, y: 120 },
        ].map((s, i) => (
          <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.4}s ${i * 0.3}s ease-in-out infinite` }} aria-hidden>
            <circle cx="6" cy="6" r="4" fill="#FFE9A8" />
          </svg>
        ))}

        {/* stars (interactive — tap makes them dodge) */}
        {stars.map((s, i) =>
          s.collected ? null : (
            <div key={i} className="absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "4.6%", transform: "translate(-50%, -50%)" }}>
              <button
                type="button"
                aria-label={fa ? "ستاره" : "star"}
                disabled={solved || done}
                onClick={() => dodgeStar(i)}
                className="block w-full rounded-full border-none bg-transparent p-0"
                style={{ cursor: "pointer", filter: inRange(s) ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
              >
                <svg viewBox="0 0 60 60" className="block w-full" style={{ animation: "bob 2.1s ease-in-out infinite alternate" }} aria-hidden>
                  <g transform="translate(30 30)">
                    <path d="M 0 -26 L 7.8 -9 L 26 -7.5 L 12.5 4 L 16.5 22 L 0 12.5 L -16.5 22 L -12.5 4 L -26 -7.5 L -7.8 -9 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.4" strokeLinejoin="round" />
                    <circle cx="-6" cy="-2" r="2.8" fill="#4A3660" />
                    <circle cx="6" cy="-2" r="2.8" fill="#4A3660" />
                    <path d="M -3 6 q 3 3.4 6 0" fill="none" stroke="#4A3660" strokeWidth="2.6" strokeLinecap="round" />
                    <circle cx="-14" cy="-14" r="3" fill="#FFF7E0" opacity="0.9" />
                  </g>
                </svg>
              </button>
            </div>
          )
        )}

        {/* magnet aura while dragging */}
        {wandDragging && !done && !solved && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(wand.x)}%`,
              top: `${pctY(wand.y)}%`,
              width: `${(ATTRACT_R * 2 / 900) * 96}%`,
              aspectRatio: "900 / 460",
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,209,84,0.28) 0%, rgba(255,209,84,0.10) 55%, rgba(255,209,84,0) 75%)",
              border: "2px dashed rgba(255,209,84,0.5)",
            }}
            aria-hidden
          />
        )}

        {/* the magic wand (the only draggable element) */}
        <div
          {...(solved || done ? {} : { onPointerDown: onWandDown, onPointerMove: onWandMove, onPointerUp: onWandUp, onPointerCancel: onWandUp, style: { touchAction: "none" as const } })}
          className="absolute"
          style={{
            left: `${pctX(wand.x)}%`,
            top: `${pctY(wand.y)}%`,
            width: "9.5%",
            minWidth: 56,
            transform: "translate(-50%, -50%)",
            zIndex: 30,
            cursor: wandDragging ? "grabbing" : "grab",
            filter: hlWand ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
          role="button"
          aria-label={fa ? "عصای جادویی" : "magic wand"}
        >
          <svg viewBox="0 0 90 90" className="block w-full" aria-hidden>
            <g transform="translate(45 40)">
              {/* stick angled down-left from the star tip */}
              <line x1="0" y1="0" x2="-30" y2="34" stroke="#8A5A2B" strokeWidth="7" strokeLinecap="round" />
              <line x1="0" y1="0" x2="-30" y2="34" stroke="#A86B33" strokeWidth="3.4" strokeLinecap="round" />
              {/* star tip (the magnet point sits at the element center) */}
              <path d="M 0 -18 L 5.4 -6.5 L 18 -5.2 L 8.7 3 L 11.5 15.5 L 0 8.7 L -11.5 15.5 L -8.7 3 L -18 -5.2 L -5.4 -6.5 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
              <circle cx="-3.6" cy="-2" r="1.9" fill="#4A3660" />
              <circle cx="3.6" cy="-2" r="1.9" fill="#4A3660" />
              <path d="M -1.8 3.4 q 1.8 2 3.6 0" fill="none" stroke="#4A3660" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "همهٔ ستاره‌ها جمع شد!" : "All stars gathered!"
            : collected === 0
              ? fa ? "عصای جادویی را بگیر و ستاره‌ها را تا صندوق هدایت کن!" : "Grab the magic wand and herd the stars into the chest!"
              : fa ? "عالی! بقیهٔ ستاره‌ها را هم به صندوق برسان." : "Great! Bring the rest of the stars to the chest."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "همهٔ ستاره‌ها جمع شد! ⭐✨" : "All stars gathered! ⭐✨"}</span>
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
