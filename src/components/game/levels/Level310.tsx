"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 310 — The Ringed Planet. DOCX: کدام سیاره حلقه دارد؟ /         */
/* زحل را انتخاب کن؛ حلقه‌های آن نشانه اصلی است. (مشاهده) Four planets   */
/* drift in the sky; only Saturn carries a glowing ring disc. Tap       */
/* Saturn → badge check + ring sparkle → win. Tap another planet →     */
/* shake + "no rings here" mistake. Pure observation choice.           */
/* Differs from L303 (numeric diameter compare) and L230 (shadow        */
/* match): feature-spotting on a crowded sky.                           */
/* ------------------------------------------------------------------ */

interface PlanetTapProps {
  i: number;
  left: string;
  top: string;
  w: string;
  label: string;
  picked: boolean;
  shakeIdx: number;
  hintPulse: number;
  solved: boolean;
  onTap: (i: number) => void;
  children: React.ReactNode;
}

function PlanetTap({ i, left, top, w, label, picked, shakeIdx, hintPulse, solved, onTap, children }: PlanetTapProps) {
  return (
    <div className="absolute" style={{ left, top, width: w, animation: `bob ${2.2 + i * 0.35}s ease-in-out infinite alternate` }}>
      <button
        onClick={() => onTap(i)}
        disabled={solved || picked}
        aria-label={label}
        className={`relative block w-full cursor-pointer border-none bg-transparent p-0 ${shakeIdx === i ? "animate-shake-hard" : ""}`}
        style={{ filter: i === 3 && hintPulse > 0 && !solved ? "drop-shadow(0 0 16px #FFD154)" : undefined }}
      >
        {children}
        {i === 3 && picked && (
          <div className="pointer-events-none absolute" style={{ right: "-8%", top: "-14%", width: "30%", animation: "pop-in .4s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="18" fill="#66BB6A" stroke="#3E8E44" strokeWidth="3" />
              <path d="M12 21 L18 27 L29 14" fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </button>
    </div>
  );
}

export default function Level310({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState(false);
  const [shakeIdx, setShakeIdx] = useState(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapPlanet = (i: number) => {
    if (doneRef.current || solved || picked) return;
    if (i === 3) {
      setPicked(true);
      sfx.chime();
      onProgress(0.6);
      timers.current.push(setTimeout(() => sfx.sparkle(), 700));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        sfx.fanfare();
      }, 1200));
      timers.current.push(setTimeout(() => onSolved(), 1900));
    } else {
      setShakeIdx(i);
      sfx.fail();
      timers.current.push(setTimeout(() => setShakeIdx(-1), 600));
      onMistake({
        fa: "این سیاره حلقه ندارد؛ دنبال قرص دور سیاره بگرد!",
        en: "This planet has no rings; look for a disc around one!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 60%,#3A2B55 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "10%" }, { l: "18%", t: "22%" }, { l: "32%", t: "8%" }, { l: "46%", t: "20%" },
        { l: "60%", t: "10%" }, { l: "88%", t: "18%" }, { l: "10%", t: "76%" }, { l: "34%", t: "80%" },
        { l: "58%", t: "74%" }, { l: "84%", t: "80%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* rocky gray planet */}
      <PlanetTap i={0} left="3%" top="38%" w="18%" label={fa ? "سیارهٔ خاکی" : "rocky planet"} picked={picked} shakeIdx={shakeIdx} hintPulse={hintPulse} solved={solved} onTap={tapPlanet}>
        <svg viewBox="0 0 100 100" className="block w-full">
          <circle cx="50" cy="50" r="44" fill="#A89880" />
          <circle cx="50" cy="50" r="44" fill="#B7AFA5" />
          <circle cx="36" cy="38" r="10" fill="#8D8478" />
          <circle cx="62" cy="58" r="8" fill="#8D8478" />
          <circle cx="42" cy="66" r="5" fill="#CFC7BC" />
        </svg>
      </PlanetTap>

      {/* smooth peach planet */}
      <PlanetTap i={1} left="26%" top="34%" w="20%" label={fa ? "سیارهٔ هموار" : "smooth planet"} picked={picked} shakeIdx={shakeIdx} hintPulse={hintPulse} solved={solved} onTap={tapPlanet}>
        <svg viewBox="0 0 100 100" className="block w-full">
          <circle cx="50" cy="50" r="45" fill="#F2C48D" />
          <ellipse cx="38" cy="36" rx="18" ry="11" fill="#F9DCB4" opacity="0.9" />
          <path d="M30 64 q18 10 40 0" fill="none" stroke="#D9A468" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
        </svg>
      </PlanetTap>

      {/* teal-green planet */}
      <PlanetTap i={2} left="51%" top="30%" w="21%" label={fa ? "سیارهٔ سبز" : "green planet"} picked={picked} shakeIdx={shakeIdx} hintPulse={hintPulse} solved={solved} onTap={tapPlanet}>
        <svg viewBox="0 0 100 100" className="block w-full">
          <circle cx="50" cy="50" r="45" fill="#4FB3A9" />
          <path d="M20 44 Q36 30 52 42 Q68 54 82 42 L82 50 Q66 62 50 52 Q34 42 20 52 Z" fill="#7FCB8F" opacity="0.9" />
          <ellipse cx="40" cy="70" rx="12" ry="7" fill="#7FCB8F" opacity="0.7" />
        </svg>
      </PlanetTap>

      {/* Saturn with rings */}
      <PlanetTap i={3} left="72%" top="24%" w="27%" label={fa ? "سیارهٔ حلقه‌دار" : "ringed planet"} picked={picked} shakeIdx={shakeIdx} hintPulse={hintPulse} solved={solved} onTap={tapPlanet}>
        <svg viewBox="0 0 120 100" className="block w-full">
          <ellipse cx="60" cy="52" rx="56" ry="18" fill="none" stroke="#E6B84C" strokeWidth="7" opacity="0.35" />
          <circle cx="60" cy="50" r="34" fill="#E6B84C" />
          <path d="M30 40 Q60 30 90 40 L90 48 Q60 40 30 48 Z" fill="#D9A83C" opacity="0.75" />
          <path d="M32 58 Q60 68 88 58 L88 64 Q60 74 32 64 Z" fill="#D9A83C" opacity="0.6" />
          <ellipse cx="60" cy="52" rx="56" ry="18" fill="none" stroke="#FFE28A" strokeWidth="4" strokeDasharray="14 8" style={{ animation: picked ? "breathe .8s ease-in-out infinite" : undefined }} />
        </svg>
      </PlanetTap>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "زحل! حلقه‌هایش را ببین!" : "Saturn! Look at its rings!"
            : picked
              ? ""
              : fa ? "کدام سیاره حلقه دارد؟" : "Which planet has rings?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#E6B84C", color: "#4A3660", border: "3px solid #B9861E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "زحل پیدا شد!" : "Saturn found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFE28A", "#B7AFA5", "#7FCB8F", "#F9DCB4"][i]} stroke="#B9861E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
