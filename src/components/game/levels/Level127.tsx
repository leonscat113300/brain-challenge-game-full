"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 127 — Garden of Hidden Stars: three golden stars hide in the  */
/* garden — behind the tulips, behind the watering can, and tucked     */
/* inside the bush. Only a golden tip peeks out of each hiding spot.   */
/* Tap the tips to pop the stars out; decoy objects just wobble.       */
/* ------------------------------------------------------------------ */

type ObjId = "sun" | "tulips" | "can" | "bush" | "snail";

function StarSvg({ className = "", slot = false, tilt }: { className?: string; slot?: boolean; tilt?: number }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <g transform={tilt ? `rotate(${tilt} 24 24)` : undefined}>
        <path
          d="M24 3 L29.9 15.6 L43.6 17.5 L33.6 27.1 L36.3 40.7 L24 34 L11.7 40.7 L14.4 27.1 L4.4 17.5 L18.1 15.6 Z"
          fill={slot ? "#FAFAFA" : "#FFD154"}
          stroke="#3B2E5A"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

function SunSvg() {
  return (
    <svg viewBox="0 0 90 90" className="block h-auto w-full" aria-hidden>
      <g stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round">
        <path d="M45 6 V15 M45 75 V84 M6 45 H15 M75 45 H84 M17 17 L24 24 M66 66 L73 73 M73 17 L66 24 M24 66 L17 73" />
      </g>
      <circle cx="45" cy="45" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="38" cy="42" r="2.4" fill="#3B2E5A" />
      <circle cx="52" cy="42" r="2.4" fill="#3B2E5A" />
      <path d="M38 50 Q45 56 52 50" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="33" cy="49" r="3.4" fill="#FF6B81" opacity="0.7" />
      <circle cx="57" cy="49" r="3.4" fill="#FF6B81" opacity="0.7" />
    </svg>
  );
}

function FenceSvg() {
  return (
    <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      <rect x="0" y="16" width="400" height="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <rect x="0" y="33" width="400" height="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          d={`M${14 + i * 39} 48 L${14 + i * 39} 14 L${24 + i * 39} 5 L${34 + i * 39} 14 L${34 + i * 39} 48 Z`}
          fill="#FAFAFA"
          stroke="#3B2E5A"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function TulipHead({ x, color }: { x: number; color: string }) {
  return (
    <g transform={`translate(${x - 60} 0)`}>
      <path
        d="M32 10 Q22 34 28 56 Q34 84 60 92 Q86 84 92 56 Q98 34 88 10 Q76 24 72 30 Q62 40 60 20 Q58 40 48 30 Q44 24 32 10 Z"
        fill={color}
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M60 36 L60 86" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.3" strokeLinecap="round" />
    </g>
  );
}

function TulipsSvg() {
  return (
    <svg viewBox="0 0 300 360" className="block h-auto w-full" aria-hidden>
      {/* stems */}
      {[60, 150, 240].map((x) => (
        <g key={x}>
          <path d={`M${x} 92 L${x} 348`} stroke="#3B2E5A" strokeWidth="11" strokeLinecap="round" />
          <path d={`M${x} 92 L${x} 348`} stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
        </g>
      ))}
      {/* leaves */}
      <path d="M60 220 Q28 200 22 168 Q58 178 60 220 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M150 260 Q182 240 188 208 Q152 218 150 260 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M240 220 Q208 200 202 168 Q238 178 240 220 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M60 300 Q92 280 98 248 Q62 258 60 300 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {/* heads */}
      <TulipHead x={60} color="#FF5A5F" />
      <TulipHead x={150} color="#FF8C42" />
      <TulipHead x={240} color="#FF6B81" />
    </svg>
  );
}

function CanSvg() {
  return (
    <svg viewBox="0 0 220 170" className="block h-auto w-full" aria-hidden>
      {/* spout */}
      <path d="M70 62 L20 96 Q12 103 20 111 L38 118 L76 88 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <ellipse cx="22" cy="106" rx="9" ry="7" fill="#17A5AE" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* handle */}
      <path d="M192 50 Q220 58 215 92 Q210 116 190 114" fill="none" stroke="#3B2E5A" strokeWidth="10" strokeLinecap="round" />
      <path d="M192 50 Q217 58 212 90 Q207 112 190 110" fill="none" stroke="#1EC8CF" strokeWidth="5" strokeLinecap="round" />
      {/* body */}
      <path d="M64 28 L64 140 Q64 156 82 156 L178 156 Q196 156 196 140 L196 28 Q196 12 178 12 L82 12 Q64 12 64 28 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      {/* rim */}
      <ellipse cx="130" cy="14" rx="66" ry="9" fill="#17A5AE" stroke="#3B2E5A" strokeWidth="4" />
      {/* details */}
      <ellipse cx="92" cy="66" rx="8" ry="18" fill="#FAFAFA" opacity="0.35" transform="rotate(-12 92 66)" />
      <path d="M130 62 C130 62 118 80 118 91 A12 12 0 0 0 142 91 C142 80 130 62 130 62 Z" fill="#FAFAFA" opacity="0.85" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function BushSvg() {
  return (
    <svg viewBox="0 0 340 220" className="block h-auto w-full" aria-hidden>
      {/* fuller foliage: one clean silhouette outline */}
      <path
        d="M30 206 Q4 186 14 150 Q18 112 54 98 Q54 52 100 44 Q118 8 166 16 Q214 4 246 36 Q300 30 312 76 Q330 108 314 144 Q322 184 282 198 Q240 214 192 206 Q140 216 96 208 Q56 214 30 206 Z"
        fill="#4CAF50"
        stroke="#3B2E5A"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* shaded leaf clusters for depth */}
      <circle cx="106" cy="120" r="46" fill="#2E7D32" />
      <circle cx="242" cy="122" r="44" fill="#2E7D32" />
      <circle cx="170" cy="92" r="38" fill="#57B257" />
      <circle cx="60" cy="150" r="34" fill="#57B257" />
      <circle cx="280" cy="150" r="32" fill="#57B257" />
      {/* leaf veining */}
      <path
        d="M62 152 Q86 134 112 140 M206 168 Q232 148 258 154 M148 122 Q168 106 190 112"
        fill="none"
        stroke="#2E7D32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* leaves flanking the star's peeking gap */}
      <ellipse cx="96" cy="40" rx="24" ry="10" fill="#2E7D32" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-24 96 40)" />
      <ellipse cx="206" cy="36" rx="24" ry="10" fill="#2E7D32" stroke="#3B2E5A" strokeWidth="3" transform="rotate(22 206 36)" />
      {/* berries */}
      <circle cx="120" cy="150" r="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="230" cy="92" r="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="70" cy="98" r="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="285" cy="170" r="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
    </svg>
  );
}

function SnailSvg() {
  return (
    <svg viewBox="0 0 116 96" className="block h-auto w-full" aria-hidden>
      {/* eye stalks with rounded tips */}
      <path d="M30 34 Q26 22 22 16" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <path d="M42 32 Q46 20 50 14" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="21" cy="13" r="6.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="51" cy="11" r="6.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="21" cy="13" r="2.4" fill="#3B2E5A" />
      <circle cx="51" cy="11" r="2.4" fill="#3B2E5A" />
      {/* body: neck, head and foot in one smooth shape */}
      <path
        d="M14 88 Q10 88 10 80 Q10 72 18 70 L22 70 Q20 56 22 46 Q24 32 34 30 Q46 28 46 40 Q46 50 38 56 Q44 62 54 64 L92 66 Q104 66 104 76 Q104 88 92 88 Z"
        fill="#FFB3C1"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* face */}
      <path d="M26 48 Q31 52 36 48" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="44" r="2.6" fill="#FF9FB2" opacity="0.9" />
      {/* complete spiral shell */}
      <circle cx="74" cy="50" r="30" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="4.5" />
      <path
        d="M100 50 C98 64 86 72 72 70 C58 68 52 56 56 46 C60 36 72 34 80 40 C86 44 86 52 80 55"
        fill="none"
        stroke="#3B2E5A"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TuftSvg({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden>
      <svg viewBox="0 0 60 36" className="block h-auto w-full">
        <path d="M12 34 Q16 20 12 10 M28 34 Q32 16 28 6 M44 34 Q48 20 44 12" fill="none" stroke="#57B257" strokeWidth="4.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

/* Hidden star positions: each peeks out above the covering object's box. */
const STARS: Array<{ left: string; top: string; tilt?: number }> = [
  { left: "10%", top: "36.5%" },
  { left: "27%", top: "57%" },
  { left: "70%", top: "38%", tilt: 20 },
];

export default function Level127({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<boolean[]>([false, false, false]);
  const [won, setWon] = useState(false);
  const [wobbled, setWobbled] = useState<ObjId | null>(null);
  const wobbleSeq = useRef(0);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapStar = useCallback(
    (i: number) => {
      if (solved || won || found[i]) return;
      const nf = [...found];
      nf[i] = true;
      setFound(nf);
      sfx.sparkle();
      const cnt = nf.filter(Boolean).length;
      onProgress(cnt / 3);
      if (cnt === 3) {
        setWon(true);
        sfx.fanfare();
        timers.current.push(setTimeout(finish, 1300));
      }
    },
    [solved, won, found, onProgress, finish]
  );

  const tapDecoy = useCallback(
    (id: ObjId) => {
      if (solved || won) return;
      sfx.click();
      const seq = ++wobbleSeq.current;
      setWobbled(id);
      timers.current.push(
        setTimeout(() => {
          if (wobbleSeq.current === seq) setWobbled(null);
        }, 550)
      );
    },
    [solved, won]
  );

  const hintOn = hintPulse > 0 && !solved && !won;
  const firstHidden = found.findIndex((f) => !f);

  return (
    <Scene bg="linear-gradient(180deg,#DFF3FB 0%,#E9F6DB 55%,#E9F6DB 100%)">
      {/* grass ground */}
      <div className="absolute inset-x-0 bottom-0 z-0 h-[45%] bg-[#8BC34A]" />
      {/* white picket fence behind */}
      <div className="absolute inset-x-0 top-[46%] z-0 h-[10%]" aria-hidden>
        <FenceSvg />
      </div>
      {/* cloud */}
      <svg viewBox="0 0 120 60" className="absolute left-[5%] top-[4%] z-0 w-[20%] opacity-95" aria-hidden>
        <ellipse cx="40" cy="38" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="74" cy="28" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      {/* star counter row (top-right) */}
      <div className="absolute right-[3%] top-[1.5%] z-30 flex gap-1" dir="ltr" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-6" style={{ animation: found[i] ? "star-pop .4s ease-out both" : undefined }}>
            <StarSvg slot={!found[i]} className="block h-auto w-full" />
          </div>
        ))}
      </div>

      {/* sun decoy */}
      <button
        type="button"
        onClick={() => tapDecoy("sun")}
        disabled={solved || won}
        aria-label={lang === "fa" ? "خورشید" : "sun"}
        className="absolute z-[5] block cursor-pointer"
        style={{ right: "5%", top: "9%", width: "15%", animation: wobbled === "sun" ? "wobble .5s ease-in-out" : undefined }}
      >
        <SunSvg />
      </button>

      {/* hidden golden stars (z-10, under the covering objects at z-20) */}
      {STARS.map((s, i) => (
        <div key={i} className="absolute" style={{ left: s.left, top: s.top, width: "12%", zIndex: found[i] ? 40 : 10 }}>
          <Pulse active={hintOn && i === firstHidden}>
            <button
              type="button"
              onClick={() => tapStar(i)}
              disabled={solved || won || found[i]}
              aria-label={lang === "fa" ? `ستارهٔ پنهان ${num(i + 1, lang)}` : `hidden star ${i + 1}`}
              className="block w-full cursor-pointer"
              style={{ aspectRatio: "1 / 1", animation: found[i] ? "pop-in .5s cubic-bezier(.34,1.56,.64,1) both" : undefined }}
            >
              <div
                className="h-full w-full"
                style={{
                  filter: found[i] && !won ? "drop-shadow(0 0 10px rgba(255,209,84,.9))" : undefined,
                  animation: won ? "glow 1.2s ease-in-out infinite" : undefined,
                }}
              >
                <StarSvg tilt={s.tilt} className="block h-full w-full" />
              </div>
            </button>
          </Pulse>
        </div>
      ))}

      {/* covering decoy objects (z-20) */}
      <button
        type="button"
        onClick={() => tapDecoy("tulips")}
        disabled={solved || won}
        aria-label={lang === "fa" ? "خوشهٔ لاله‌ها" : "tulip cluster"}
        className="absolute z-20 block cursor-pointer"
        style={{ left: "2%", top: "42%", width: "24%", animation: wobbled === "tulips" ? "wobble .5s ease-in-out" : undefined }}
      >
        <TulipsSvg />
      </button>
      <button
        type="button"
        onClick={() => tapDecoy("can")}
        disabled={solved || won}
        aria-label={lang === "fa" ? "قوطی آب" : "watering can"}
        className="absolute z-20 block cursor-pointer"
        style={{ left: "8%", top: "62%", width: "30%", animation: wobbled === "can" ? "wobble .5s ease-in-out" : undefined }}
      >
        <CanSvg />
      </button>
      <button
        type="button"
        onClick={() => tapDecoy("bush")}
        disabled={solved || won}
        aria-label={lang === "fa" ? "بوته" : "bush"}
        className="absolute z-20 block cursor-pointer"
        style={{ left: "64%", top: "43.5%", width: "34%", animation: wobbled === "bush" ? "wobble .5s ease-in-out" : undefined }}
      >
        <BushSvg />
      </button>
      <button
        type="button"
        onClick={() => tapDecoy("snail")}
        disabled={solved || won}
        aria-label={lang === "fa" ? "حلزون" : "snail"}
        className="absolute z-20 block cursor-pointer"
        style={{ left: "82%", bottom: "3%", width: "14%", animation: wobbled === "snail" ? "wobble .5s ease-in-out" : undefined }}
      >
        <SnailSvg />
      </button>

      {/* grass tufts */}
      <TuftSvg className="bottom-[2%] left-[2%] w-[10%]" />
      <TuftSvg className="bottom-[2%] left-[44%] w-[9%]" />
      <TuftSvg className="bottom-[6%] right-[1%] w-[9%]" />

      {/* win celebration: hearts float up */}
      {won &&
        [
          { left: "18%", top: "30%" },
          { left: "46%", top: "18%" },
          { left: "72%", top: "28%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-50"
            style={{ left: p.left, top: p.top, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
