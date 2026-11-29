"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 263 — The Courier's Package. DOCX: پیک موتوری نمی‌تواند بسته   */
/* را تحویل دهد / مانع جلوی ساختمان را کنار بزن و بسته را به در ورودی   */
/* بکش. (Drag) Two ordered drags: (1) drag the blocking crate onto the  */
/* dashed sidewalk spot to clear the entrance; (2) drag the package     */
/* from the bike rack onto the entrance door → courier rides off → win. */
/* Dragging the package before clearing = mistake (crate blocks way).   */
/* Differs from L255 (pull-down balloon) & L260 (single letter):        */
/* obstacle-clearing first, then a delivery onto a door target.         */
/* ------------------------------------------------------------------ */

export default function Level263({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [cleared, setCleared] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [done, setDone] = useState(false);
  const crateRef = useRef<HTMLDivElement | null>(null);
  const crateSpotRef = useRef<HTMLDivElement | null>(null);
  const pkgRef = useRef<HTMLDivElement | null>(null);
  const doorRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2000)
    );
  };

  /* crate drag → sidewalk spot */
  const crateDrag = useDragMove((d, api) => {
    api.reset();
    if (doneRef.current || cleared || delivering) return;
    if (!d.everMoved) return;
    if (crateRef.current && crateSpotRef.current && overElement(crateRef, crateSpotRef, 24)) {
      setCleared(true);
      sfx.click();
      onProgress(0.45);
      timers.current.push(setTimeout(() => sfx.sparkle(), 250));
      return;
    }
    sfx.tick();
    onMistake({
      fa: "جعبه را روی جای خالی پیاده‌رو بکش و رها کن!",
      en: "Drag the crate onto the empty sidewalk spot and release!",
    });
  });

  /* package drag → entrance door */
  const pkgDrag = useDragMove((d, api) => {
    api.reset();
    if (doneRef.current || !cleared || delivering) return;
    if (!d.everMoved) return;
    if (pkgRef.current && doorRef.current && overElement(pkgRef, doorRef, 22)) {
      setDelivering(true);
      sfx.whoosh();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.chime(), 700));
      timers.current.push(setTimeout(finish, 1700));
      return;
    }
    sfx.tick();
    onMistake({
      fa: "بسته را بکش و روی در ورودی ساختمان رها کن!",
      en: "Drag the package onto the building's entrance door!",
    });
  });

  const tapPackage = () => {
    if (solved || doneRef.current || delivering || !cleared) {
      if (solved || doneRef.current || delivering) return;
      sfx.fail();
      onMistake({
        fa: "راه هنوز بسته است؛ اول جعبهٔ بزرگ را کنار بکش!",
        en: "The way is still blocked; move the big crate aside first!",
      });
    }
  };

  const highlightCrate = hintPulse > 0 && !solved && !cleared && !delivering;
  const highlightPackage = hintPulse > 0 && !solved && cleared && !delivering;

  return (
    <Scene bg="linear-gradient(180deg,#FFF8E1 0%,#FFE9C8 62%,#E0D8C3 100%)">
      {/* building */}
      <div className="absolute" style={{ left: "44%", top: "8%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 260 300" className="block w-full">
          <rect x="10" y="20" width="240" height="280" rx="10" fill="#8D6E63" stroke="#4E342E" strokeWidth="5" />
          {/* windows */}
          <rect x="34" y="44" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          <rect x="110" y="44" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          <rect x="186" y="44" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          <rect x="34" y="108" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          <rect x="110" y="108" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          <rect x="186" y="108" width="52" height="46" rx="6" fill="#FFF3C4" stroke="#4E342E" strokeWidth="4" />
          {/* awning strip */}
          <rect x="10" y="180" width="240" height="14" fill="#4CAF50" stroke="#2E7D32" strokeWidth="3" />
          {/* entrance door */}
          <rect x="96" y="212" width="76" height="88" rx="8" fill={delivering || done ? "#7CB342" : "#5D4037"} stroke="#3E2723" strokeWidth="4.5" />
          <circle cx="160" cy="258" r="5" fill="#FFD54F" stroke="#3E2723" strokeWidth="2" />
        </svg>
        {/* door drop zone */}
        <div ref={doorRef} className="absolute" style={{ left: "34%", top: "66%", width: "34%", height: "32%" }} aria-hidden />
      </div>

      {/* sidewalk empty spot (crate target) */}
      <div
        ref={crateSpotRef}
        aria-hidden
        className="absolute"
        style={{ left: "18%", top: "78%", width: "18%", height: "16%" }}
      >
        <svg viewBox="0 0 100 60" className="block w-full">
          <rect x="4" y="6" width="92" height="48" rx="10" fill="none" stroke={cleared ? "#4CAF50" : "#A1887F"} strokeWidth="4" strokeDasharray="9 8" />
          {cleared && <text x="50" y="38" textAnchor="middle" fontSize="26" fill="#4CAF50" fontWeight="900">✓</text>}
        </svg>
      </div>

      {/* bike courier */}
      <div className="absolute" style={{ left: "2%", top: "34%", width: "44%" }} aria-hidden>
        <svg viewBox="0 0 220 170" className="block w-full">
          {/* wheels */}
          <circle cx="56" cy="126" r="34" fill="none" stroke="#37474F" strokeWidth="7" />
          <circle cx="56" cy="126" r="34" fill="none" stroke="#90A4AE" strokeWidth="2.5" strokeDasharray="4 10" />
          <circle cx="170" cy="126" r="34" fill="none" stroke="#37474F" strokeWidth="7" />
          <circle cx="170" cy="126" r="34" fill="none" stroke="#90A4AE" strokeWidth="2.5" strokeDasharray="4 10" />
          {/* frame */}
          <path d="M56 126 L100 84 L170 126 L128 126 Z" fill="none" stroke="#E53935" strokeWidth="7" strokeLinecap="round" />
          <path d="M100 84 L94 60" stroke="#E53935" strokeWidth="6" strokeLinecap="round" />
          <path d="M76 56 q18 -10 34 4" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
          {/* courier */}
          <circle cx="92" cy="26" r="13" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M82 22 a13 13 0 0 1 20 -2" fill="#5D4037" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="88" cy="26" r="1.8" fill="#3B2E5A" />
          <circle cx="97" cy="26" r="1.8" fill="#3B2E5A" />
          <path d={cleared || delivering || done ? "M86 33 q6 6 13 0" : "M87 34 q5 3 10 0"} stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <rect x="78" y="40" width="28" height="36" rx="11" fill="#E53935" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M80 74 l-8 44 M104 74 l6 44" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
          {/* back rack with package */}
          <rect x="20" y="66" width="42" height="10" rx="4" fill="#455A64" stroke="#263238" strokeWidth="3" />
          {!delivering && !done && (
            <g style={{ animation: "bob 2.4s ease-in-out infinite" }}>
              <rect x="26" y="40" width="30" height="26" rx="4" fill="#FFB300" stroke="#8D6E00" strokeWidth="3" />
              <line x1="26" y1="53" x2="56" y2="53" stroke="#8D6E00" strokeWidth="2.5" />
              <line x1="41" y1="40" x2="41" y2="66" stroke="#8D6E00" strokeWidth="2.5" />
            </g>
          )}
          {done && <text x="120" y="30" fontSize="24" fontWeight="900" fill="#2E7D32">✓</text>}
        </svg>
        {/* package drop source */}
        {!delivering && !done && (
          <div
            ref={pkgRef}
            {...pkgDrag.bind}
            onClick={tapPackage}
            aria-label={fa ? "بسته" : "package"}
            className="absolute cursor-grab"
            style={{ left: "9%", top: "18%", width: "18%", transform: `translate(${pkgDrag.x}px, ${pkgDrag.y}px)`, touchAction: "none", filter: highlightPackage ? "drop-shadow(0 0 12px #FFD154)" : undefined, zIndex: 2 }}
          >
            <svg viewBox="0 0 60 52" className="block w-full">
              <rect x="3" y="8" width="54" height="40" rx="6" fill="#FFB300" stroke="#8D6E00" strokeWidth="3.5" />
              <line x1="3" y1="28" x2="57" y2="28" stroke="#8D6E00" strokeWidth="3" />
              <line x1="30" y1="8" x2="30" y2="48" stroke="#8D6E00" strokeWidth="3" />
            </svg>
          </div>
        )}
      </div>

      {/* blocking crate */}
      {!cleared && (
        <div
          ref={crateRef}
          {...crateDrag.bind}
          aria-label={fa ? "جعبهٔ مانع" : "blocking crate"}
          className="absolute cursor-grab"
          style={{ left: "56%", top: "58%", width: "16%", transform: `translate(${crateDrag.x}px, ${crateDrag.y}px)`, touchAction: "none", filter: highlightCrate ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 80 76" className="block w-full">
            <rect x="4" y="8" width="72" height="62" rx="7" fill="#A1887F" stroke="#5D4037" strokeWidth="4.5" />
            <line x1="4" y1="39" x2="76" y2="39" stroke="#5D4037" strokeWidth="3.5" />
            <line x1="40" y1="8" x2="40" y2="70" stroke="#5D4037" strokeWidth="3.5" />
            <text x="40" y="26" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFF8E1">!</text>
          </svg>
        </div>
      )}
      {/* crate parked on sidewalk spot after clearing */}
      {cleared && !done && (
        <div className="absolute" style={{ left: "18%", top: "76%", width: "14%" }} aria-hidden>
          <svg viewBox="0 0 80 76" className="block w-full" style={{ opacity: 0.92 }}>
            <rect x="4" y="8" width="72" height="62" rx="7" fill="#A1887F" stroke="#5D4037" strokeWidth="4.5" />
            <line x1="4" y1="39" x2="76" y2="39" stroke="#5D4037" strokeWidth="3.5" />
            <line x1="40" y1="8" x2="40" y2="70" stroke="#5D4037" strokeWidth="3.5" />
          </svg>
        </div>
      )}

      {/* delivery flash on door */}
      {delivering && !done && (
        <div className="pointer-events-none absolute" style={{ left: "58%", top: "62%" }} aria-hidden>
          <div className="rounded-full" style={{ width: 26, height: 26, background: "#7CFFB2", border: "3px solid #1B5E20", animation: "pop-in .4s ease both" }} />
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {done
            ? fa
              ? "بسته تحویل شد؛ پیک خوشحال است!"
              : "Package delivered — the courier is happy!"
            : delivering
              ? fa
                ? "بسته به در ورودی رسید!"
                : "The package reached the door!"
              : cleared
                ? fa
                  ? "حالا بسته را روی در ورودی بگذار."
                  : "Now place the package on the entrance door."
                : fa
                  ? "جعبهٔ مانع را روی جای پیاده‌رو بکش."
                  : "Drag the blocking crate onto the sidewalk spot."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#8D6E63", color: "#fff", border: "3px solid #4E342E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "تحویل موفق!" : "Delivered!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#E53935", "#FFB300", "#7CFFB2", "#8D6E63"][i]} stroke="#4E342E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
