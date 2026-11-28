"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 133 — Which Animal Is Bigger? A mouse, a cat and an elephant  */
/* are painted deceptively equal on the stage, but the back lamp casts */
/* their TRUE sizes on the wall: tiny mouse, medium cat, giant ele-    */
/* phant with trunk. Tap the elephant: real sizes pop in, the elephant */
/* grows huge and the level is solved.                                 */
/* ------------------------------------------------------------------ */

function MouseSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="52" cy="66" rx="30" ry="24" fill="#C9C2D8" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="36" cy="36" r="16" fill="#D8D2E4" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="34" cy="33" r="7" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="40" cy="46" r="2.8" fill="#3B2E5A" />
      <circle cx="52" cy="48" r="2.8" fill="#3B2E5A" />
      <path d="M46 56 Q51 60 56 55" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M82 70 Q94 62 90 50" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="76" cy="90" r="7" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function CatSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="50" cy="68" rx="32" ry="26" fill="#FF9E5E" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="34" cy="34" r="19" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="4.5" />
      <path d="M22 22 L26 6 L36 16 Z" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M46 16 L56 6 L58 22 Z" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M28 30 Q34 36 40 30" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="30" cy="44" r="2.8" fill="#3B2E5A" />
      <circle cx="42" cy="44" r="2.8" fill="#3B2E5A" />
      <path d="M72 78 Q88 72 84 56" fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="84" cy="52" r="6" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function ElephantSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="58" cy="62" rx="34" ry="27" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="30" cy="42" r="20" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="24" cy="40" rx="10" ry="13" fill="#C4BFDA" stroke="#3B2E5A" strokeWidth="3.5" />
      <path d="M16 56 Q14 72 24 80 Q30 84 34 80" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
      <path d="M14 56 Q13 70 22 78" fill="none" stroke="#A6A0C3" strokeWidth="7" strokeLinecap="round" />
      <circle cx="30" cy="38" r="3" fill="#3B2E5A" />
      <circle cx="42" cy="40" r="3" fill="#3B2E5A" />
      <rect x="44" y="80" width="12" height="16" rx="6" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="64" y="82" width="12" height="14" rx="6" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

/** silhouette shadow of each animal (true size) */
function ShadowSvg({ kind }: { kind: "mouse" | "cat" | "elephant" }) {
  const fill = "#3B2E5A";
  if (kind === "mouse")
    return (
      <svg viewBox="0 0 60 40" className="block h-full w-full" aria-hidden>
        <ellipse cx="30" cy="28" rx="16" ry="10" fill={fill} />
        <circle cx="16" cy="20" r="8" fill={fill} />
        <path d="M46 30 Q56 26 52 18" fill="none" stroke={fill} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  if (kind === "cat")
    return (
      <svg viewBox="0 0 80 60" className="block h-full w-full" aria-hidden>
        <ellipse cx="42" cy="42" rx="24" ry="16" fill={fill} />
        <circle cx="22" cy="24" r="12" fill={fill} />
        <path d="M14 14 L18 4 L25 12 Z M30 10 L37 4 L38 15 Z" fill={fill} />
        <path d="M66 50 Q78 44 74 32" fill="none" stroke={fill} strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 160 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="92" cy="72" rx="52" ry="24" fill={fill} />
      <circle cx="42" cy="42" r="24" fill={fill} />
      <ellipse cx="34" cy="38" rx="12" ry="16" fill={fill} />
      <path d="M26 62 Q24 82 38 92 Q46 96 52 92" fill="none" stroke={fill} strokeWidth="8" strokeLinecap="round" />
      <path d="M20 58 Q18 78 32 90" fill="none" stroke={fill} strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

function LampSvg() {
  return (
    <svg viewBox="0 0 80 120" className="block h-full w-full" aria-hidden>
      <path d="M40 6 L66 44 L14 44 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <rect x="34" y="44" width="12" height="60" rx="6" fill="#C9C2D8" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="40" cy="110" rx="22" ry="8" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

export default function Level133({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [reveal, setReveal] = useState(false);
  const [shake, setShake] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const wrongPick = useCallback(() => {
    if (solved || reveal) return;
    sfx.boing();
    setShake(true);
    onMistake({
      fa: "اندازهٔ ظاهری فریب می‌دهد؛ به سایه‌ها نگاه کن!",
      en: "Looks can deceive; compare the shadows!",
    });
    timers.current.push(setTimeout(() => setShake(false), 480));
  }, [solved, reveal, onMistake]);

  const pickElephant = useCallback(() => {
    if (solved || reveal || doneRef.current) return;
    doneRef.current = true;
    sfx.fanfare();
    setReveal(true);
    onProgress(1);
    timers.current.push(setTimeout(() => onSolved(), 1500));
  }, [solved, reveal, onProgress, onSolved]);

  const shadowW = (kind: "mouse" | "cat" | "elephant") =>
    kind === "elephant" ? (reveal ? "46%" : "42%") : kind === "cat" ? (reveal ? "20%" : "24%") : reveal ? "10%" : "16%";

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FDEEDC 100%)">
      {/* back wall = shadow screen */}
      <div dir="ltr" className="absolute inset-x-[4%] top-[6%] h-[46%] rounded-2xl border-[3px] border-[#3B2E5A] bg-[#FFFBEF]">
        {/* light rays from the lamp */}
        <svg viewBox="0 0 300 140" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M300 10 L10 130 L300 130 Z" fill="#FFD154" opacity="0.22" />
        </svg>

        {/* the three true-size shadows */}
        <div className="absolute bottom-[8%] left-[8%] h-[26%]" style={{ width: shadowW("mouse"), transition: "width .8s ease" }}>
          <Pulse active={hintPulse > 0 && !solved && !reveal} className="h-full w-full">
            <ShadowSvg kind="mouse" />
          </Pulse>
        </div>
        <div className="absolute bottom-[8%] left-[33%] h-[38%]" style={{ width: shadowW("cat"), transition: "width .8s ease" }}>
          <ShadowSvg kind="cat" />
        </div>
        <div className="absolute bottom-[8%] left-[58%] h-[80%]" style={{ width: shadowW("elephant"), transition: "width .8s ease" }}>
          <Pulse active={hintPulse > 0 && !solved && !reveal} className="h-full w-full">
            <ShadowSvg kind="elephant" />
          </Pulse>
        </div>
      </div>

      {/* lamp on the right, shining at the wall */}
      <div className="absolute right-[2%] top-[4%] w-[13%]" style={{ animation: "breathe 3s ease-in-out infinite" }}>
        <LampSvg />
      </div>

      {/* stage floor */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[22%] w-full" aria-hidden>
        <rect x="0" y="12" width="400" height="48" fill="#E8B96B" />
        <rect x="0" y="12" width="400" height="10" rx="5" fill="#D9A05B" />
        <rect x="0" y="12" width="400" height="10" rx="5" fill="none" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>

      {/* the three animals — drawn deceptively equal */}
      <button
        type="button"
        onClick={wrongPick}
        disabled={solved || reveal}
        aria-label={lang === "fa" ? "موش" : "mouse"}
        className="absolute bottom-[10%] left-[7%] w-[22%]"
        style={{ animation: shake ? "shake-hard .45s ease-in-out" : undefined, transform: reveal ? "scale(.5)" : undefined, transition: "transform .8s ease" }}
      >
        <MouseSvg />
      </button>
      <button
        type="button"
        onClick={wrongPick}
        disabled={solved || reveal}
        aria-label={lang === "fa" ? "گربه" : "cat"}
        className="absolute bottom-[9%] left-[36%] w-[24%]"
        style={{ animation: shake ? "shake-hard .45s ease-in-out" : undefined, transform: reveal ? "scale(.55)" : undefined, transition: "transform .8s ease" }}
      >
        <CatSvg />
      </button>
      <button
        type="button"
        onClick={pickElephant}
        disabled={solved || reveal}
        aria-label={lang === "fa" ? "فیل" : "elephant"}
        className="absolute bottom-[8%] left-[68%] w-[26%]"
        style={{
          animation: reveal ? "breathe 1.2s ease-in-out infinite" : undefined,
          transform: reveal ? "scale(1.65) translateY(6%)" : undefined,
          transition: "transform .8s cubic-bezier(.34,1.56,.64,1)",
          transformOrigin: "bottom center",
        }}
      >
        <ElephantSvg />
      </button>

      {/* celebration stars */}
      {reveal &&
        [
          { l: "30%", t: "58%" },
          { l: "62%", t: "30%" },
          { l: "80%", t: "62%" },
        ].map((p, i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[6%]" style={{ left: p.l, top: p.t, animation: `star-pop .7s ${i * 0.18}s ease-out both` }} aria-hidden>
            <path d="M12 2 L14.6 8.6 L21.5 9.2 L16.2 13.8 L17.9 20.6 L12 17 L6.1 20.6 L7.8 13.8 L2.5 9.2 L9.4 8.6 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
