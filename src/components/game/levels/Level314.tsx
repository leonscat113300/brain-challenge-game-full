"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 314 — The Closest Planet. DOCX: کدام سیاره به خورشید             */
/* نزدیک‌تر است؟ / عطارد را انتخاب کن. (Knowledge Pick) The sun sits on  */
/* the left; four named planets float SCRAMBLED — Neptune is drawn      */
/* nearest the sun while Mercury is drawn farthest. The kid must trust  */
/* knowledge, not screen distance, and tap the planet labeled           */
/* «عطارد / Mercury». Wrong tap = shake + knowledge nudge.              */
/* Differs from L303 (measure diameters then compare) and L310 (ring    */
/* spotting): a name-knowledge pick where visual placement lies.        */
/* ------------------------------------------------------------------ */

const PLANETS = [
  { key: "neptune", fa: "نپتون", en: "Neptune", left: "16%", top: "30%", size: "17%", base: "#4FC3F7", dark: "#1E88B5", lite: "#9BE0F5" },
  { key: "venus", fa: "زهره", en: "Venus", left: "38%", top: "58%", size: "15%", base: "#F0A45C", dark: "#C47B2E", lite: "#F8CC9C" },
  { key: "mercury", fa: "عطارد", en: "Mercury", left: "66%", top: "26%", size: "11%", base: "#B0B0B8", dark: "#7E7E88", lite: "#D6D6DC" },
  { key: "mars", fa: "مریخ", en: "Mars", left: "76%", top: "62%", size: "14%", base: "#EF7A5C", dark: "#BF4E33", lite: "#F8A98F" },
];
const ANSWER = "mercury";

export default function Level314({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapPlanet = (key: string) => {
    if (doneRef.current || solved || selected) return;
    if (key === ANSWER) {
      setSelected(key);
      sfx.chime();
      onProgress(1);
      doneRef.current = true;
      timers.current.push(setTimeout(() => setDone(true), 400));
      timers.current.push(setTimeout(() => sfx.sparkle(), 900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
      timers.current.push(setTimeout(() => onSolved(), 1900));
    } else {
      setShakeKey(key);
      sfx.fail();
      timers.current.push(setTimeout(() => setShakeKey(null), 600));
      onMistake({
        fa: "به اسم‌ها دقت کن؛ نزدیک‌ترین سیاره به خورشید عطارد است!",
        en: "Check the names; Mercury is the closest planet to the sun!",
      });
    }
  };

  const hl = (key: string) => hintPulse > 0 && !solved && !selected && key === ANSWER;

  return (
    <Scene bg="linear-gradient(180deg,#241C38 0%,#3A2B55 55%,#2B2150 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "8%" }, { l: "26%", t: "14%" }, { l: "48%", t: "8%" }, { l: "66%", t: "15%" },
        { l: "88%", t: "9%" }, { l: "14%", t: "74%" }, { l: "44%", t: "80%" }, { l: "72%", t: "78%" }, { l: "92%", t: "68%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* sun on the left */}
      <div className="pointer-events-none absolute" style={{ left: "-6%", top: "26%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full">
          <circle cx="50" cy="50" r="46" fill="#FFD154" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
          <circle cx="50" cy="50" r="38" fill="#FFC24D" />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x="48" y="2" width="4" height="12" rx="2" fill="#FFB84D" transform={`rotate(${i * 45} 50 50)`} />
          ))}
          <ellipse cx="40" cy="42" rx="10" ry="7" fill="#FFE28A" opacity="0.8" />
        </svg>
      </div>

      {/* planets — scrambled placement, named */}
      {PLANETS.map((p) => (
        <div key={p.key} className="absolute" style={{ left: p.left, top: p.top, width: p.size, animation: `bob ${2.2 + p.size.length * 0.3}s ease-in-out infinite alternate` }}>
          <button
            onClick={() => tapPlanet(p.key)}
            disabled={solved || done || selected !== null}
            aria-label={fa ? `سیارهٔ ${p.fa}` : `planet ${p.en}`}
            className={`relative block w-full cursor-pointer border-none bg-transparent p-0 ${shakeKey === p.key ? "animate-shake-hard" : ""}`}
            style={{ filter: hl(p.key) ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 100 100" className="block w-full">
              <circle cx="50" cy="50" r="44" fill={p.dark} />
              <circle cx="50" cy="50" r="44" fill={p.base} />
              <ellipse cx="38" cy="36" rx="18" ry="12" fill={p.lite} opacity="0.85" />
              <circle cx="64" cy="62" r="8" fill={p.dark} opacity="0.5" />
              {p.key === "mercury" && (
                <circle cx="50" cy="50" r="44" fill="none" stroke="#FFF3D6" strokeWidth="3" strokeDasharray="6 8" opacity={selected === p.key ? 1 : 0.35} />
              )}
              {selected === p.key && (
                <circle cx="50" cy="50" r="44" fill="none" stroke="#FFD154" strokeWidth="6" strokeDasharray="10 8" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
              )}
            </svg>
            {/* name tag */}
            <div className="pointer-events-none absolute" style={{ left: "50%", bottom: "-26%", transform: "translateX(-50%)" }} aria-hidden>
              <span className="inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black" style={{ background: "#FFF8E6", color: "#4A3660", border: "2px solid #E6B84C" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? p.fa : p.en}
              </span>
            </div>
            {/* check badge */}
            {selected === p.key && (
              <div className="pointer-events-none absolute" style={{ right: "-8%", top: "-12%", width: "32%", animation: "pop-in .4s ease both" }} aria-hidden>
                <svg viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="18" fill="#66BB6A" stroke="#3E8E44" strokeWidth="3" />
                  <path d="M12 21 L18 27 L29 14" fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "4%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "عطارد نزدیک‌ترین سیاره به خورشید است!" : "Mercury is the closest planet to the sun!"
            : selected
              ? ""
              : fa ? "جای سیاره‌ها گول‌زننده است؛ اسم‌ها را بخوان!" : "The placement lies; read the name tags!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#B0B0B8", color: "#3A2B55", border: "3px solid #7E7E88", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "انتخاب هوشمندانه!" : "Smart pick!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#9BE0F5", "#F8A98F", "#FFF59D"][i]} stroke="#7E7E88" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
