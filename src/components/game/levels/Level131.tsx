"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 131 — The Firefly Lights (Lights Out on a 3×3 leaf board).    */
/* Tapping a leaf toggles it and its orthogonal neighbours. Start: the */
/* five lights of the X (corners + centre) glow; tapping the four      */
/* edge-centres (1, 3, 5, 7) in any order lights all nine fireflies.   */
/* No mistakes in this level — every tap is a valid move.              */
/* ------------------------------------------------------------------ */

const NEIGHBORS: Array<Array<number>> = [
  [1, 3],
  [0, 2, 4],
  [1, 5],
  [0, 4, 6],
  [1, 3, 5, 7],
  [2, 4, 8],
  [3, 7],
  [4, 6, 8],
  [5, 7],
];

const HINT_CELLS = [1, 3, 5, 7];

/* corners + centre lit: exactly the state from which tapping the four
   edge-centres (1,3,5,7) lights every firefly */
const START_LIT: Array<boolean> = [true, false, true, false, true, false, true, false, true];

function FireflySvg({ lit }: { lit: boolean }) {
  const body = lit ? "#FFD154" : "#8B84A3";
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      {/* antennae */}
      <path d="M34 14 L28 6 M46 14 L52 6" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="27" cy="5" r="2.4" fill={body} stroke="#3B2E5A" strokeWidth="1.6" />
      <circle cx="53" cy="5" r="2.4" fill={body} stroke="#3B2E5A" strokeWidth="1.6" />
      {/* wings (only when glowing) */}
      {lit && (
        <g>
          <ellipse cx="21" cy="36" rx="10" ry="17" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" opacity="0.9" transform="rotate(-28 21 36)" />
          <ellipse cx="59" cy="36" rx="10" ry="17" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" opacity="0.9" transform="rotate(28 59 36)" />
        </g>
      )}
      {/* head */}
      <circle cx="40" cy="24" r="12" fill={body} stroke="#3B2E5A" strokeWidth="4" />
      {/* body */}
      <ellipse cx="40" cy="52" rx="15" ry="19" fill={body} stroke="#3B2E5A" strokeWidth="4" />
      {/* body stripes */}
      <path d="M28 46 Q40 50 52 46 M28 56 Q40 60 52 56" fill="none" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.5" />
      {/* face */}
      {lit ? (
        <>
          <circle cx="35.5" cy="22" r="3" fill="#3B2E5A" />
          <circle cx="44.5" cy="22" r="3" fill="#3B2E5A" />
          <circle cx="36.6" cy="21" r="1.1" fill="#FAFAFA" />
          <circle cx="45.6" cy="21" r="1.1" fill="#FAFAFA" />
          <path d="M36 29 Q40 33 44 29" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M31 22 Q35 26 39 22" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M41 22 Q45 26 49 22" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level131({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [lit, setLit] = useState<Array<boolean>>([...START_LIT]);
  const [won, setWon] = useState(false);
  const litRef = useRef<Array<boolean>>([...START_LIT]);
  const wonRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = useCallback(
    (i: number) => {
      if (solved || wonRef.current) return;
      sfx.tick();
      const next = [...litRef.current];
      next[i] = !next[i];
      for (const n of NEIGHBORS[i]) next[n] = !next[n];
      litRef.current = next;
      setLit(next);
      const litCount = next.filter(Boolean).length;
      if (litCount === 9) {
        wonRef.current = true;
        setWon(true);
        sfx.fanfare();
        onProgress(1);
        timers.current.push(
          setTimeout(() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onSolved();
            }
          }, 1300)
        );
      } else {
        onProgress(litCount / 9);
      }
    },
    [solved, onProgress, onSolved]
  );

  const hintOn = hintPulse > 0 && !solved && !won;

  return (
    <Scene bg="linear-gradient(180deg,#1E1440 0%,#6C4AB6 100%)">
      {/* crescent moon */}
      <svg viewBox="0 0 90 90" className="absolute right-[5%] top-[3%] w-[16%]" aria-hidden>
        <circle cx="45" cy="45" r="30" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
        <circle cx="58" cy="38" r="24" fill="#1E1440" />
        <path d="M26 40 Q30 44 34 40" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 52 Q29 57 34 52" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      </svg>

      {/* twinkling stars */}
      {[
        { l: "12%", t: "8%" },
        { l: "26%", t: "16%" },
        { l: "40%", t: "6%" },
        { l: "56%", t: "13%" },
        { l: "74%", t: "24%" },
        { l: "88%", t: "10%" },
        { l: "8%", t: "26%" },
      ].map((p, i) => (
        <div
          key={i}
          className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-white"
          style={{ left: p.l, top: p.t, opacity: 0.8, animation: i % 3 === 0 ? "glow 2.4s ease-in-out infinite" : undefined }}
          aria-hidden
        />
      ))}

      {/* 3×3 leaf board */}
      <div dir="ltr" className="absolute left-1/2 top-[17%] grid w-[74%] -translate-x-1/2 grid-cols-3 gap-[10px]">
        {lit.map((isLit, i) => (
          <Pulse key={i} active={hintOn && HINT_CELLS[hintPulse % 4] === i}>
            <button
              type="button"
              onClick={() => tap(i)}
              disabled={solved || won}
              aria-label={lang === "fa" ? `برگ ${num(i + 1, lang)}` : `leaf ${i + 1}`}
              className="relative block aspect-square w-full overflow-hidden rounded-2xl border-[3px] border-[#3B2E5A] p-[8%]"
              style={{
                backgroundColor: isLit ? "#2E7D32" : "#1E4620",
                transition: "background-color .25s ease",
                filter: won && isLit ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
              }}
            >
              {/* soft glow behind the firefly */}
              <div
                className="pointer-events-none absolute inset-0 m-auto aspect-square w-[78%] rounded-full"
                style={{
                  background: "radial-gradient(circle, rgba(255,209,84,0.6) 0%, rgba(255,209,84,0) 68%)",
                  opacity: isLit ? 1 : 0,
                  transition: "opacity .25s ease",
                  animation: isLit ? "glow 1.6s ease-in-out infinite" : undefined,
                }}
              />
              <div className="relative h-full w-full">
                <FireflySvg lit={isLit} />
              </div>
            </button>
          </Pulse>
        ))}
      </div>

      {/* dark grass silhouette */}
      <svg viewBox="0 0 400 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[11%] w-full" aria-hidden>
        <path
          d="M0 48 L0 30 Q12 16 24 30 Q36 12 48 30 Q60 18 72 30 Q84 12 96 30 Q108 16 120 30 Q132 12 144 30 Q156 18 168 30 Q180 12 192 30 Q204 16 216 30 Q228 12 240 30 Q252 18 264 30 Q276 12 288 30 Q300 16 312 30 Q324 12 336 30 Q348 18 360 30 Q372 12 384 30 Q392 18 400 30 L400 48 Z"
          fill="#160D33"
        />
      </svg>

      {/* victory: little fireflies fly up into the night */}
      {won &&
        [
          { l: "14%", t: "58%", s: "w-5" },
          { l: "34%", t: "66%", s: "w-4" },
          { l: "62%", t: "60%", s: "w-6" },
          { l: "84%", t: "64%", s: "w-4" },
        ].map((p, i) => (
          <div key={i} className={`pointer-events-none absolute z-30 ${p.s}`} style={{ left: p.l, top: p.t, animation: `float-up 1.5s ${i * 0.18}s ease-out infinite` }} aria-hidden>
            <div
              className="h-full w-full rounded-full"
              style={{ background: "radial-gradient(circle, rgba(255,209,84,0.95) 0%, rgba(255,209,84,0) 70%)" }}
            />
          </div>
        ))}
    </Scene>
  );
}
