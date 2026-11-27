"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 123 — The Odd Apple: six apples in Mommy Rabbit's basket.     */
/* Five are identical; one hides a pink worm peeking out of a hole.    */
/* Tap the odd (wormy) apple: bottom row, second from the left.        */
/* ------------------------------------------------------------------ */

const WORMY = 4;

const POS: Array<{ left: number; top: number }> = [
  { left: 22, top: 13 },
  { left: 50, top: 11 },
  { left: 78, top: 13 },
  { left: 26, top: 47 },
  { left: 52, top: 45 },
  { left: 78, top: 47 },
];

function AppleSvg({ wormy, out }: { wormy: boolean; out: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* stem */}
      <path d="M50 16 Q48 8 54 4" fill="none" stroke="#8B5E3C" strokeWidth="5" strokeLinecap="round" />
      {/* leaf */}
      <path d="M54 12 Q68 2 78 12 Q66 20 54 12 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* body */}
      <path d="M50 22 Q22 22 20 52 Q19 80 50 92 Q81 80 80 52 Q78 22 50 22 Z" fill="#FF5A5F" stroke="#3B2E5A" strokeWidth="4" />
      {/* highlight */}
      <ellipse cx="36" cy="44" rx="8" ry="12" fill="#FAFAFA" opacity="0.35" transform="rotate(-18 36 44)" />
      {wormy && (
        <g>
          {/* hole in the apple */}
          <ellipse cx="64" cy="40" rx="9" ry="7" fill="#7A2E3A" stroke="#3B2E5A" strokeWidth="3" />
          {/* worm peeking out */}
          <g
            style={{
              transform: out ? "translateY(-13px)" : "translateY(0px)",
              transition: "transform .45s cubic-bezier(.34,1.56,.64,1)",
            }}
          >
            <g style={{ animation: "wobble 2.2s ease-in-out infinite", transformOrigin: "64px 42px" }}>
              <path d="M62 44 Q58 52 52 52" fill="none" stroke="#F48FB1" strokeWidth="7" strokeLinecap="round" />
              <circle cx="64" cy="34" r="10" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="3.5" />
              <circle cx="61" cy="32" r="2.1" fill="#3B2E5A" />
              <circle cx="67.5" cy="32" r="2.1" fill="#3B2E5A" />
              <path d="M61.5 38 Q64 41 66.5 38" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
              {/* antennae */}
              <path d="M60 25 L57 19" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M68 25 L71 19" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="56.5" cy="18" r="1.9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.4" />
              <circle cx="71.5" cy="18" r="1.9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.4" />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}

function BasketSvg() {
  return (
    <svg viewBox="0 0 320 150" className="block h-full w-full" aria-hidden>
      {/* basket body */}
      <path d="M40 42 L280 42 L256 132 Q250 142 238 142 L82 142 Q70 142 64 132 Z" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="5" />
      {/* weave lines */}
      <path d="M48 62 Q160 78 272 62" fill="none" stroke="#B97E42" strokeWidth="4" />
      <path d="M54 84 Q160 100 266 84" fill="none" stroke="#B97E42" strokeWidth="4" />
      <path d="M60 106 Q160 122 260 106" fill="none" stroke="#B97E42" strokeWidth="4" />
      <path d="M92 44 L104 140 M160 44 L160 140 M228 44 L216 140" stroke="#B97E42" strokeWidth="3.4" />
      {/* rim */}
      <rect x="30" y="28" width="260" height="22" rx="11" fill="#C68B59" stroke="#3B2E5A" strokeWidth="5" />
    </svg>
  );
}

function RabbitSvg() {
  return (
    <svg viewBox="0 0 130 150" className="block h-full w-full" aria-hidden>
      {/* ears */}
      <ellipse cx="46" cy="34" rx="12" ry="30" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="46" cy="36" rx="5.5" ry="20" fill="#FFB3C1" />
      <ellipse cx="84" cy="34" rx="12" ry="30" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="84" cy="36" rx="5.5" ry="20" fill="#FFB3C1" />
      {/* head */}
      <circle cx="65" cy="88" r="42" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* happy closed eyes */}
      <path d="M48 84 Q53 78 58 84" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M72 84 Q77 78 82 84" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      {/* nose + smile */}
      <path d="M65 96 L61 92 L69 92 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
      <path d="M65 99 Q65 106 58 106 M65 99 Q65 106 72 106" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      {/* blush */}
      <ellipse cx="42" cy="98" rx="7" ry="4.5" fill="#FFB3C1" opacity="0.8" />
      <ellipse cx="88" cy="98" rx="7" ry="4.5" fill="#FFB3C1" opacity="0.8" />
      {/* paws on the rim */}
      <ellipse cx="38" cy="132" rx="12" ry="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="92" cy="132" rx="12" ry="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

function StarSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2 L14.8 8.6 L22 9.3 L16.6 14 L18.3 21 L12 17.4 L5.7 21 L7.4 14 L2 9.3 L9.2 8.6 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
    </svg>
  );
}

export default function Level123({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [wormOut, setWormOut] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = useCallback(
    (i: number) => {
      if (solved || wormOut) return;
      if (i === WORMY) {
        setWormOut(true);
        sfx.pop();
        sfx.fanfare();
        onProgress(1);
        timers.current.push(
          setTimeout(() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onSolved();
            }
          }, 1400)
        );
      } else {
        sfx.fail();
        setWrongIdx(i);
        onMistake({
          fa: "این سیب سالم است؛ سیبِ ناجور کجاست؟",
          en: "This apple is fine; where is the odd one?",
        });
        timers.current.push(setTimeout(() => setWrongIdx(null), 550));
      }
    },
    [solved, wormOut, onMistake, onProgress, onSolved]
  );

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FFE9C2 100%)">
      {/* sun + clouds decoration */}
      <svg viewBox="0 0 90 90" className="absolute right-[4%] top-[3%] w-[15%]" aria-hidden>
        <g stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round">
          <path d="M45 6 V15 M45 75 V84 M6 45 H15 M75 45 H84 M17 17 L24 24 M66 66 L73 73 M73 17 L66 24 M24 66 L17 73" />
        </g>
        <circle cx="45" cy="45" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
        <circle cx="40" cy="42" r="2.4" fill="#3B2E5A" />
        <circle cx="50" cy="42" r="2.4" fill="#3B2E5A" />
        <path d="M40 50 Q45 54 50 50" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 120 60" className="absolute left-[5%] top-[6%] w-[20%] opacity-90" aria-hidden>
        <ellipse cx="40" cy="36" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="74" cy="28" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* mommy rabbit peeking behind the basket */}
      <div className="absolute bottom-[26%] left-[2%] z-0 w-[26%]">
        <RabbitSvg />
      </div>

      {/* ground shadow + basket */}
      <div className="absolute bottom-[4%] left-1/2 z-10 w-[86%] -translate-x-1/2">
        <BasketSvg />
      </div>

      {/* apples (interactive) */}
      {POS.map((p, i) => (
        <div
          key={i}
          className="absolute z-20"
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: "24%", transform: "translateX(-50%)" }}
        >
          <Pulse active={hintPulse > 0 && !solved && !wormOut && i === WORMY}>
            <button
              type="button"
              onClick={() => tap(i)}
              disabled={solved || wormOut}
              aria-label={lang === "fa" ? `سیب ${i + 1}` : `apple ${i + 1}`}
              className="relative block w-full cursor-pointer"
              style={{
                aspectRatio: "1 / 1",
                animation: wrongIdx === i ? "shake-hard .5s ease-in-out" : undefined,
                filter: i === WORMY && wormOut ? "drop-shadow(0 0 12px rgba(255,209,84,.9))" : undefined,
              }}
            >
              <AppleSvg wormy={i === WORMY} out={i === WORMY && wormOut} />
            </button>
          </Pulse>
        </div>
      ))}

      {/* success celebration: worm waves + hearts + stars */}
      {wormOut && (
        <>
          {[
            { l: "18%", t: "22%" },
            { l: "48%", t: "10%" },
            { l: "76%", t: "26%" },
          ].map((p, i) => (
            <div
              key={`h${i}`}
              className="pointer-events-none absolute z-30"
              style={{ left: p.l, top: p.t, animation: `float-up 1.4s ${i * 0.2}s ease-out infinite` }}
              aria-hidden
            >
              <HeartSvg className="w-6" />
            </div>
          ))}
          {[
            { l: "34%", t: "34%" },
            { l: "62%", t: "40%" },
          ].map((p, i) => (
            <div
              key={`s${i}`}
              className="pointer-events-none absolute z-30"
              style={{ left: p.l, top: p.t, animation: `star-pop .6s ${0.15 + i * 0.15}s ease-out both` }}
              aria-hidden
            >
              <StarSvg className="w-7" />
            </div>
          ))}
        </>
      )}
    </Scene>
  );
}
