"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 120 — The Spinning Picture: a 2×2 picture puzzle where each   */
/* tile is rotated a few quarter-turns. Tap tiles to rotate them back  */
/* until the little mountain scene lines up with the goal thumbnail.   */
/* ------------------------------------------------------------------ */

/** Full scene drawn once in global 200×200 coordinates. */
function SceneArt() {
  return (
    <g>
      {/* sky */}
      <rect x="0" y="0" width="200" height="200" fill="#BFE7F5" />
      {/* sun with 8 short rays */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line
          key={a}
          x1="150"
          y1="18"
          x2="150"
          y2="10"
          stroke="#FFD154"
          strokeWidth="4"
          strokeLinecap="round"
          transform={`rotate(${a} 150 42)`}
        />
      ))}
      <circle cx="150" cy="42" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="145" cy="39" r="2" fill="#3B2E5A" />
      <circle cx="155" cy="39" r="2" fill="#3B2E5A" />
      <path d="M145 46 Q150 50 155 46" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* little teal bird */}
      <path d="M36 36 L27 31 L30 40 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="45" cy="38" r="9" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="42" cy="40" rx="4.6" ry="3.2" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-16 42 40)" />
      <path d="M53 36 L61 39 L53 42 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="48" cy="35" r="1.9" fill="#3B2E5A" />
      <circle cx="48.7" cy="34.3" r="0.7" fill="#FAFAFA" />
      {/* rainbow: 3 concentric arcs crossing the top two tiles */}
      <path d="M38 122 A62 62 0 0 1 162 122" fill="none" stroke="#FF6B81" strokeWidth="6" strokeLinecap="round" />
      <path d="M45 122 A55 55 0 0 1 155 122" fill="none" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" />
      <path d="M52 122 A48 48 0 0 1 148 122" fill="none" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
      {/* mountains */}
      <path d="M0 150 L48 96 L98 150 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M48 96 L37 110 L43 106 L48 112 L53 106 L59 110 Z" fill="#FAFAFA" />
      <path d="M104 150 L152 104 L200 150 Z" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M152 104 L143 115 L148 112 L152 117 L156 112 L161 115 Z" fill="#FAFAFA" />
      {/* ground */}
      <rect x="0" y="150" width="200" height="50" fill="#8FCF84" />
      {/* small tree bottom-right */}
      <rect x="166" y="134" width="11" height="18" rx="4" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="171.5" cy="124" r="14" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="167" cy="119" r="2.4" fill="#FAFAFA" opacity="0.75" />
    </g>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z"
        fill="#FF6B81"
        stroke="#3B2E5A"
        strokeWidth="2"
      />
    </svg>
  );
}

const TILES: Array<{ row: number; col: number }> = [
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
];

export default function Level120({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [rots, setRots] = useState<number[]>([2, 1, 1, 3]);
  const [won, setWon] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapTile = useCallback(
    (i: number) => {
      if (solved || won) return;
      const next = [...rots];
      next[i] = (next[i] + 1) % 4;
      setRots(next);
      sfx.click();
      const correct = next.filter((v) => v === 0).length;
      onProgress((correct / 4) * 0.95);
      /* win check */
      if (correct === 4) {
        setWon(true);
        sfx.fanfare();
        timers.current.push(setTimeout(finish, 900));
      }
    },
    [solved, won, rots, onProgress, finish]
  );

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FAFAFA 100%)">
      {/* goal thumbnail */}
      <div className="pointer-events-none absolute end-[3%] top-[3%] z-30 w-[18%] rounded-xl border-[3px] border-[#3B2E5A] bg-white p-1">
        <svg viewBox="0 0 200 200" className="block w-full rounded-lg">
          <SceneArt />
        </svg>
        <div className="py-0.5 text-center text-[10px] font-black text-[#3B2E5A]">{lang === "fa" ? "نقشه" : "Goal"}</div>
      </div>

      {/* 2×2 tile grid */}
      <div
        className="absolute inset-0 z-10 flex items-center justify-center"
        style={{ animation: won ? "wobble .6s ease-in-out" : undefined }}
      >
        {/* dir=ltr: tile DOM order must match the SVG coordinate space in RTL too,
            otherwise the assembled picture is horizontally mirrored vs the reference */}
        <div dir="ltr" className="grid w-[min(88%,320px)] grid-cols-2 gap-3">
          {TILES.map(({ row, col }, i) => (
            <Pulse key={i} active={hintPulse > 0 && !solved && !won && rots[i] !== 0}>
              <button
                type="button"
                onClick={() => tapTile(i)}
                aria-label={lang === "fa" ? `قطعهٔ ${num(i + 1, lang)}` : `tile ${i + 1}`}
                className="block w-full cursor-pointer overflow-hidden rounded-2xl border-4 border-[#3B2E5A] bg-white transition-transform active:scale-[0.97]"
                style={{ animation: won ? "glow .9s ease-in-out" : undefined }}
              >
                <div
                  className="aspect-square w-full"
                  style={{ transform: `rotate(${rots[i] * 90}deg)`, transition: "transform .35s ease" }}
                >
                  <svg viewBox="0 0 100 100" className="block h-full w-full">
                    <g transform={`translate(${-col * 100},${-row * 100})`}>
                      <SceneArt />
                    </g>
                  </svg>
                </div>
              </button>
            </Pulse>
          ))}
        </div>
      </div>

      {/* celebration hearts */}
      {won &&
        [
          { l: "38%", b: "58%" },
          { l: "52%", b: "66%" },
          { l: "46%", b: "74%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-40"
            style={{ left: p.l, bottom: p.b, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
