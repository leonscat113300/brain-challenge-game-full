"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 107 — The Bear's Footprint (Pattern)                          */
/* Three footprint cards: bird (small, 3 toes), wolf (medium, 4 toes), */
/* bear (biggest, 5 toes). Tapping the bear's print makes it glow and  */
/* a friendly bear walks in from the right edge.                       */
/* ------------------------------------------------------------------ */

function BirdPrintSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <ellipse cx="50" cy="88" rx="26" ry="5" fill="#3B2E5A" opacity="0.12" />
      {/* palm pad */}
      <ellipse cx="50" cy="56" rx="11" ry="14" fill="#3B2E5A" />
      {/* three thin toes */}
      <g stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" fill="none">
        <path d="M45 48 L32 26" />
        <path d="M50 46 L50 22" />
        <path d="M55 48 L68 26" />
      </g>
      <circle cx="32" cy="24" r="6" fill="#3B2E5A" />
      <circle cx="50" cy="20" r="6" fill="#3B2E5A" />
      <circle cx="68" cy="24" r="6" fill="#3B2E5A" />
      {/* back toe */}
      <path d="M50 68 L50 80" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
      <circle cx="50" cy="82" r="5" fill="#3B2E5A" />
    </svg>
  );
}

function WolfPrintSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <ellipse cx="50" cy="90" rx="30" ry="5" fill="#3B2E5A" opacity="0.12" />
      {/* four toe pads */}
      <circle cx="27" cy="34" r="8.5" fill="#3B2E5A" />
      <circle cx="42" cy="25" r="8.5" fill="#3B2E5A" />
      <circle cx="58" cy="25" r="8.5" fill="#3B2E5A" />
      <circle cx="73" cy="34" r="8.5" fill="#3B2E5A" />
      {/* palm pad */}
      <path d="M50 42 Q66 44 68 58 Q70 76 50 80 Q30 76 32 58 Q34 44 50 42 Z" fill="#3B2E5A" />
    </svg>
  );
}

function BearPrintSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <ellipse cx="50" cy="92" rx="34" ry="5" fill="#3B2E5A" opacity="0.12" />
      {/* five big toe pads */}
      <circle cx="18" cy="36" r="10" fill="#3B2E5A" />
      <circle cx="32" cy="23" r="10" fill="#3B2E5A" />
      <circle cx="50" cy="19" r="10" fill="#3B2E5A" />
      <circle cx="68" cy="23" r="10" fill="#3B2E5A" />
      <circle cx="82" cy="36" r="10" fill="#3B2E5A" />
      {/* claws */}
      <circle cx="18" cy="42" r="2.6" fill="#FAF3E0" />
      <circle cx="32" cy="30" r="2.6" fill="#FAF3E0" />
      <circle cx="50" cy="26" r="2.6" fill="#FAF3E0" />
      <circle cx="68" cy="30" r="2.6" fill="#FAF3E0" />
      <circle cx="82" cy="42" r="2.6" fill="#FAF3E0" />
      {/* big round palm pad */}
      <ellipse cx="50" cy="62" rx="24" ry="26" fill="#3B2E5A" />
    </svg>
  );
}

function BearSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 150" className={className} aria-hidden>
      {/* feet */}
      <ellipse cx="56" cy="140" rx="21" ry="9" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="118" cy="140" rx="21" ry="9" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* body */}
      <ellipse cx="88" cy="106" rx="54" ry="42" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* belly */}
      <ellipse cx="82" cy="114" rx="30" ry="26" fill="#C99B6C" />
      {/* waving arm + paw */}
      <path d="M116 96 Q132 88 136 70" fill="none" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" />
      <path d="M116 96 Q132 88 136 70" fill="none" stroke="#A9714B" strokeWidth="8" strokeLinecap="round" />
      <circle cx="137" cy="63" r="11" fill="#A9714B" stroke="#3B2E5A" strokeWidth="3.6" />
      {/* head facing left */}
      <circle cx="58" cy="54" r="36" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* round ears */}
      <circle cx="30" cy="26" r="14" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="30" cy="26" r="6.5" fill="#C99B6C" />
      <circle cx="84" cy="24" r="14" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="84" cy="24" r="6.5" fill="#C99B6C" />
      {/* muzzle */}
      <ellipse cx="46" cy="66" rx="19" ry="14" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="40" cy="61" rx="5.5" ry="4.2" fill="#3B2E5A" />
      <path d="M42 72 Q50 78 58 72" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* happy closed eyes */}
      <path d="M34 44 Q40 38 46 44" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M62 42 Q68 36 74 42" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      {/* blush */}
      <circle cx="30" cy="56" r="4.5" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

export default function Level107({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [win, setWin] = useState(false);
  const [birdShake, setBirdShake] = useState(false);
  const [wolfShake, setWolfShake] = useState(false);
  const solvedRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapBird = useCallback(() => {
    if (solved || win) return;
    sfx.fail();
    setBirdShake(true);
    timers.current.push(setTimeout(() => setBirdShake(false), 600));
    onMistake({
      fa: "این ردپا خیلی کوچک است؛ متعلق به پرنده است!",
      en: "This print is tiny; it belongs to a bird!",
    });
  }, [solved, win, onMistake]);

  const tapWolf = useCallback(() => {
    if (solved || win) return;
    sfx.fail();
    setWolfShake(true);
    timers.current.push(setTimeout(() => setWolfShake(false), 600));
    onMistake({
      fa: "این ردپا چهار انگشت دارد؛ متعلق به گرگ است!",
      en: "This print has four toes; it belongs to a wolf!",
    });
  }, [solved, win, onMistake]);

  const tapBear = useCallback(() => {
    if (solved || win) return;
    solvedRef.current = true;
    setWin(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.cheer(), 1700));
    timers.current.push(setTimeout(onSolved, 2200));
  }, [solved, win, onProgress, onSolved]);

  const trail = [
    { l: "47%", t: "62%" },
    { l: "53%", t: "68%" },
    { l: "59%", t: "62%" },
    { l: "65%", t: "68%" },
  ];

  return (
    <Scene bg="linear-gradient(180deg,#E8F6E8 0%,#CDEBC4 100%)">
      {/* background trees */}
      <div className="pointer-events-none absolute left-[1%] top-[2%] w-[18%]" aria-hidden>
        <svg viewBox="0 0 120 110" className="h-auto w-full">
          <rect x="52" y="60" width="14" height="46" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="60" cy="38" rx="44" ry="30" fill="#57B257" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="34" cy="52" r="16" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="86" cy="52" r="16" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[1%] top-[3%] w-[15%]" aria-hidden>
        <svg viewBox="0 0 120 110" className="h-auto w-full">
          <rect x="52" y="60" width="14" height="46" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="60" cy="40" rx="42" ry="28" fill="#57B257" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="32" cy="54" r="15" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="88" cy="54" r="15" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
        </svg>
      </div>

      {/* question sign */}
      <div className="pointer-events-none absolute left-[43%] top-[4%] w-[13%]" aria-hidden>
        <svg viewBox="0 0 100 120" className="h-auto w-full">
          <rect x="42" y="52" width="16" height="62" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
          <rect x="10" y="8" width="80" height="52" rx="12" fill="#FAF3E0" stroke="#3B2E5A" strokeWidth="4" />
          <text x="50" y="44" textAnchor="middle" fontSize="34" fontWeight="800" fill="#3B2E5A">
            ؟
          </text>
        </svg>
      </div>

      {/* grass tuft */}
      <div className="pointer-events-none absolute bottom-[5%] left-[43%] w-[12%]" aria-hidden>
        <svg viewBox="0 0 80 40" className="h-auto w-full">
          <path d="M14 38 Q10 24 18 14 M30 38 Q30 20 40 10 M48 38 Q52 24 62 16" fill="none" stroke="#4CAF50" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>

      {/* card 1 — bird (small, 3 toes) */}
      <div className="absolute left-[3%] top-[25%] w-[27%]">
        <button
          type="button"
          onClick={tapBird}
          aria-label={lang === "fa" ? "ردپای پرنده" : "bird footprint"}
          className="block w-full cursor-pointer rounded-3xl"
          style={{ background: "#FDF6E9", border: "4px solid #3B2E5A", boxShadow: "0 8px 0 rgba(59,46,90,0.25)", padding: "9% 6%" }}
        >
          <div style={{ animation: birdShake ? "shake-hard 0.5s ease-in-out" : undefined }}>
            <BirdPrintSvg className="mx-auto h-auto w-[55%]" />
          </div>
        </button>
      </div>

      {/* card 2 — wolf (medium, 4 toes) */}
      <div className="absolute left-[36.5%] top-[24%] w-[26%]">
        <button
          type="button"
          onClick={tapWolf}
          aria-label={lang === "fa" ? "ردپای گرگ" : "wolf footprint"}
          className="block w-full cursor-pointer rounded-3xl"
          style={{ background: "#FDF6E9", border: "4px solid #3B2E5A", boxShadow: "0 8px 0 rgba(59,46,90,0.25)", padding: "9% 6%" }}
        >
          <div style={{ animation: wolfShake ? "shake-hard 0.5s ease-in-out" : undefined }}>
            <WolfPrintSvg className="mx-auto h-auto w-[75%]" />
          </div>
        </button>
      </div>

      {/* card 3 — bear (biggest, 5 toes) — correct */}
      <div className="absolute right-[3%] top-[23%] w-[29%]">
        <Pulse active={hintPulse > 0 && !solved}>
          <button
            type="button"
            onClick={tapBear}
            aria-label={lang === "fa" ? "ردپای خرس" : "bear footprint"}
            className="block w-full cursor-pointer rounded-3xl"
            style={{
              background: "#FDF6E9",
              border: "4px solid #3B2E5A",
              boxShadow: "0 8px 0 rgba(59,46,90,0.25)",
              padding: "9% 5%",
              animation: win ? "glow 1.2s ease-in-out infinite" : undefined,
            }}
          >
            <div style={{ animation: win ? "breathe 1.2s ease-in-out infinite" : undefined }}>
              <BearPrintSvg className="mx-auto h-auto w-[95%]" />
            </div>
          </button>
        </Pulse>
        {win && (
          <div
            className="pointer-events-none absolute -inset-2 z-20"
            style={{ border: "4px dashed #FFD154", borderRadius: "1.8rem", animation: "pulse-ring 1.4s ease-in-out infinite" }}
            aria-hidden
          />
        )}
      </div>

      {/* paw-print trail appearing toward the edge */}
      {win &&
        trail.map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, width: "7%", animation: `pop-in 0.4s ${0.15 * i}s ease-out both` }} aria-hidden>
            <BearPrintSvg className="h-auto w-full" />
          </div>
        ))}

      {/* friendly bear walks in from the right */}
      <div
        className="absolute bottom-[3%] right-[2%] w-[27%]"
        style={{
          transform: win ? "translateX(0%)" : "translateX(150%)",
          transition: "transform 1.6s cubic-bezier(0.22,1,0.36,1)",
        }}
        aria-hidden
      >
        <div style={{ animation: win ? "bob 0.7s ease-in-out infinite" : undefined }}>
          <BearSvg className="h-auto w-full" />
        </div>
      </div>

      {/* success hearts */}
      {win &&
        [
          { l: "64%", t: "24%" },
          { l: "50%", t: "34%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, animation: `float-up 1.5s ${0.9 + i * 0.3}s ease-out infinite` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
    </Scene>
  );
}
