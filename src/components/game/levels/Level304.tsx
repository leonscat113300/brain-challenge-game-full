"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 304 — The Hidden Star. DOCX: ستاره گمشده را پیدا کن /          */
/* تصویر را بزرگ کن؛ ستاره پشت سیاره کوچک پنهان شده است.                */
/* (زوم و مشاهده) A small planet floats in the sky. At 1x the star is  */
/* fully covered behind the planet; tapping the magnifier scales the   */
/* scene 2.4x with a far transform-origin, so the star (offset toward  */
/* the planet's edge) peeks out. Tap the revealed star → win. Tapping  */
/* the planet unzoomed = gentle mistake nudge.                         */
/* New mechanic: zoom-and-observe, not used by any earlier level.      */
/* ------------------------------------------------------------------ */

export default function Level304({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [zoomed, setZoomed] = useState(false);
  const [found, setFound] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toggleZoom = () => {
    if (doneRef.current || solved || found) return;
    setZoomed((z) => !z);
    sfx.whoosh();
    if (!zoomed) onProgress(0.4);
  };

  const tapStar = () => {
    if (doneRef.current || solved) return;
    setFound(true);
    sfx.chime();
    onProgress(1);
    doneRef.current = true;
    timers.current.push(setTimeout(() => setDone(true), 500));
    timers.current.push(setTimeout(() => sfx.sparkle(), 900));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(setTimeout(() => onSolved(), 1900));
  };

  const tapPlanet = () => {
    if (doneRef.current || solved || found) return;
    sfx.fail();
    onMistake({
      fa: "شاید چیزی پشت سیاره پنهان شده؛ صحنه را بزرگ کن!",
      en: "Something may hide behind the planet; zoom the scene in!",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 60%,#3A2B55 100%)">
      {/* zoomable scene layer */}
      <div className="absolute inset-0" style={{ transform: zoomed ? "scale(2.4)" : "scale(1)", transformOrigin: "69% 46%", transition: "transform .7s cubic-bezier(.34,1.4,.64,1)" }}>
        {/* decorative stars (inside zoom layer) */}
        {[
          { l: "8%", t: "10%" }, { l: "22%", t: "24%" }, { l: "36%", t: "9%" }, { l: "48%", t: "28%" },
          { l: "90%", t: "12%" }, { l: "82%", t: "70%" }, { l: "12%", t: "62%" },
        ].map((s, i) => (
          <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.25}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
            <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
          </svg>
        ))}

        {/* planet + hidden star behind it */}
        <div className="absolute" style={{ left: "56%", top: "32%", width: "27%" }}>
          {/* hidden star: sits behind the planet; slides out past the edge when zoomed */}
          <button
            onClick={tapStar}
            disabled={!zoomed || found || solved || done}
            aria-label={fa ? "ستارهٔ پنهان" : "hidden star"}
            className="absolute block border-none bg-transparent p-0"
            style={{ left: "20%", top: "12%", width: "36%", transform: zoomed ? "translate(-32%,-38%)" : "translate(0,0)", transition: "transform .7s ease .15s", cursor: zoomed && !found ? "pointer" : "default", pointerEvents: zoomed && !found ? "auto" : "none", filter: hintPulse > 0 && zoomed && !solved ? "drop-shadow(0 0 16px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 20 20" className="block w-full">
              <path d="M10 0 L12.2 7.8 L20 10 L12.2 12.2 L10 20 L7.8 12.2 L0 10 L7.8 7.8 Z" fill="#FFE28A" stroke="#E6B84C" strokeWidth="1.4" style={{ animation: "breathe 1s ease-in-out infinite" }} />
            </svg>
          </button>
          {/* planet drawn above the star */}
          <button
            onClick={tapPlanet}
            disabled={solved || found || done}
            aria-label={fa ? "سیارهٔ کوچک" : "small planet"}
            className="relative block w-full cursor-pointer border-none bg-transparent p-0"
            style={{ filter: hintPulse > 0 && !zoomed && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 100 100" className="block w-full">
              <circle cx="50" cy="50" r="47" fill="#C56B9E" />
              <circle cx="50" cy="50" r="47" fill="#E087B8" />
              <ellipse cx="36" cy="34" rx="18" ry="12" fill="#F3A9CF" opacity="0.9" />
              <circle cx="68" cy="64" r="10" fill="#B25A88" opacity="0.55" />
              <circle cx="34" cy="70" r="6" fill="#B25A88" opacity="0.5" />
              <circle cx="58" cy="22" r="5" fill="#B25A88" opacity="0.45" />
            </svg>
          </button>
        </div>
      </div>

      {/* magnifier toggle (outside zoom layer) */}
      <div className="absolute" style={{ left: "5%", bottom: "10%" }}>
        <button
          onClick={toggleZoom}
          disabled={found || solved || done}
          aria-label={fa ? (zoomed ? "کوچک‌نمایی" : "بزرگ‌نمایی") : zoomed ? "zoom out" : "zoom in"}
          className="block cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hintPulse > 0 && !zoomed && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 70 70" className="block w-[64px]">
            <circle cx="30" cy="30" r="22" fill="#FFF8E6" stroke="#8A6D1C" strokeWidth="5" />
            <line x1="46" y1="46" x2="62" y2="62" stroke="#8A6D1C" strokeWidth="8" strokeLinecap="round" />
            {zoomed ? (
              <>
                <line x1="22" y1="30" x2="38" y2="30" stroke="#5E4370" strokeWidth="4" strokeLinecap="round" />
                <line x1="30" y1="22" x2="30" y2="38" stroke="#5E4370" strokeWidth="4" strokeLinecap="round" />
                <line x1="22" y1="30" x2="38" y2="30" stroke="#FFF8E6" strokeWidth="2" strokeLinecap="round" />
                <line x1="30" y1="22" x2="30" y2="38" stroke="#FFF8E6" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="22" y1="30" x2="38" y2="30" stroke="#5E4370" strokeWidth="4" strokeLinecap="round" />
                <line x1="30" y1="22" x2="30" y2="38" stroke="#5E4370" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* zoom hint chip */}
      {zoomed && !found && (
        <div className="pointer-events-none absolute" style={{ right: "6%", top: "4%", animation: "pop-in .4s ease both" }} aria-hidden>
          <span className="inline-block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFF8E6", color: "#4A3660" }}>
            {fa ? "×۲.۴ بزرگ‌نمایی" : "Zoomed ×2.4"}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "ستاره پشت سیاره پیدا شد!" : "The star was found behind the planet!"
            : found
              ? ""
              : zoomed
                ? fa ? "پشت سیاره را ببین!" : "Look behind the planet!"
                : fa ? "ذره‌بین را بزن تا صحنه بزرگ شود." : "Tap the magnifier to zoom the scene."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#E6B84C", color: "#4A3660", border: "3px solid #B9861E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "ستارهٔ گمشده پیدا شد!" : "Missing star found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFE28A", "#E087B8", "#FFF59D", "#8FDCD3"][i]} stroke="#B9861E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
