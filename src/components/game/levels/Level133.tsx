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
      {/* outlined tail */}
      <path d="M76 72 Q92 66 90 46" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 72 Q90 66 88 48" fill="none" stroke="#FFB3C1" strokeWidth="2.2" strokeLinecap="round" />
      {/* ears (behind head) */}
      <circle cx="22" cy="28" r="9" fill="#D8D2E4" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="42" cy="26" r="9" fill="#D8D2E4" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="22" cy="28" r="4" fill="#FFB3C1" />
      <circle cx="42" cy="26" r="4" fill="#FFB3C1" />
      {/* body + belly */}
      <ellipse cx="52" cy="64" rx="27" ry="21" fill="#C9C2D8" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="55" cy="68" rx="14" ry="10" fill="#DCDCE6" />
      {/* head */}
      <circle cx="32" cy="42" r="15" fill="#D8D2E4" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* feet */}
      <ellipse cx="44" cy="87" rx="7" ry="4" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="62" cy="87" rx="7" ry="4" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="3" />
      {/* face */}
      <circle cx="27" cy="42" r="2.8" fill="#3B2E5A" />
      <circle cx="38" cy="42" r="2.8" fill="#3B2E5A" />
      <circle cx="20" cy="47" r="2.6" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.6" />
      <path d="M24 52 Q28 55 33 52" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M22 50 L12 48 M22 54 L13 56" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 50 L50 48 M40 54 L49 56" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CatSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* outlined tail with white tip */}
      <path d="M80 74 Q98 68 92 46" fill="none" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
      <path d="M80 74 Q95 68 90 48" fill="none" stroke="#FF9E5E" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="91" cy="45" r="4.5" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="2.6" />
      {/* ears (behind head) */}
      <path d="M24 28 L20 8 L40 18 Z" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M44 16 L54 6 L58 24 Z" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M26 22 L25 13 L34 18 Z" fill="#FF6B81" opacity="0.55" />
      <path d="M46 17 L52 11 L53 20 Z" fill="#FF6B81" opacity="0.55" />
      {/* body + belly */}
      <ellipse cx="54" cy="66" rx="28" ry="22" fill="#FF9E5E" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="54" cy="72" rx="16" ry="12" fill="#FFC494" />
      {/* head */}
      <circle cx="36" cy="36" r="17" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* paws */}
      <ellipse cx="44" cy="88" rx="7" ry="4" fill="#FFC494" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="64" cy="88" rx="7" ry="4" fill="#FFC494" stroke="#3B2E5A" strokeWidth="3" />
      {/* face */}
      <circle cx="30" cy="36" r="2.8" fill="#3B2E5A" />
      <circle cx="43" cy="36" r="2.8" fill="#3B2E5A" />
      <path d="M34 42 L40 42 L37 46 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M32 48 Q34.5 51 37 48 Q39.5 51 42 48" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M20 42 L10 40 M20 47 L11 48" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M52 42 L62 40 M52 47 L61 48" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function ElephantSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* tail with tuft */}
      <path d="M88 50 Q96 58 93 70" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="93" cy="72" r="2.6" fill="#3B2E5A" />
      {/* legs (behind body) */}
      <rect x="40" y="72" width="13" height="21" rx="6" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="56" y="75" width="13" height="18" rx="6" fill="#918BB1" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="72" y="72" width="13" height="21" rx="6" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
      {/* body + subtle belly shading */}
      <ellipse cx="61" cy="56" rx="31" ry="25" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="66" cy="62" rx="17" ry="11" fill="#B5B0CF" />
      {/* head */}
      <circle cx="31" cy="37" r="19" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ear */}
      <ellipse cx="43" cy="37" rx="10" ry="13" fill="#C4BFDA" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* outlined trunk */}
      <path d="M19 46 Q11 60 17 76 Q21 86 31 84" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M19 46 Q13 60 18 75 Q22 84 30 83" fill="none" stroke="#A6A0C3" strokeWidth="4.5" strokeLinecap="round" />
      {/* face */}
      <circle cx="27" cy="33" r="3" fill="#3B2E5A" />
      <circle cx="28" cy="32" r="1.1" fill="#FAFAFA" />
      <path d="M28 44 Q33 48 38 45" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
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
