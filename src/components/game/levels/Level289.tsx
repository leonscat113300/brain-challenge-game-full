"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 289 — The Lost Dog. DOCX: سگ در پارک گم شده است / قلاده‌اش را  */
/* پیدا کن و به صاحبش نزدیک کن تا سگ را صدا بزند. (جست‌وجو) The leash   */
/* hides behind a bush: drag the bush aside → the leash appears; drag  */
/* the leash to the owner's hand → he whistles, the dog runs across    */
/* the park → win. Tapping the dog or owner early = mistake.           */
/* Differs from L280 (tap shop + gift cone): a hidden-object reveal    */
/* phase first, then the gift drag.                                    */
/* ------------------------------------------------------------------ */

export default function Level289({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [bushAside, setBushAside] = useState(false);
  const [leashGiven, setLeashGiven] = useState(false);
  const [dogArrived, setDogArrived] = useState(false);
  const [done, setDone] = useState(false);
  const bushRef = useRef<HTMLDivElement | null>(null);
  const leashRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const bushDrag = useDragMove((d, api) => {
    if (bushAside || solved || doneRef.current) return;
    if (d.everMoved && Math.abs(d.x) > 30) {
      api.reset();
      setBushAside(true);
      sfx.pop();
      onProgress(0.45);
      timers.current.push(setTimeout(() => sfx.tick(), 350));
    } else {
      api.reset();
    }
  });

  const leashDrag = useDragMove((d, api) => {
    if (!bushAside || leashGiven || solved || doneRef.current) return;
    if (overElement(leashRef, handRef, 26)) {
      api.reset();
      setLeashGiven(true);
      sfx.unlock();
      onProgress(0.8);
      /* owner whistles, dog runs over */
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(setTimeout(() => sfx.lion(), 900));
      timers.current.push(
        setTimeout(() => {
          setDogArrived(true);
          sfx.cheer();
        }, 2100)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 2700));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 3200)
      );
    } else {
      api.reset();
    }
  });

  const tapDog = () => {
    if (solved || doneRef.current || leashGiven) return;
    sfx.fail();
    onMistake({
      fa: "سگ صاحبش را می‌شناسد؛ اول قلاده را پیدا کن.",
      en: "The dog knows its owner; find the leash first.",
    });
  };

  const tapOwner = () => {
    if (solved || doneRef.current || bushAside) return;
    sfx.fail();
    onMistake({
      fa: "قلاده‌اش گم شده؛ شاید پشت درختچه باشد.",
      en: "His leash is missing; maybe it is behind the bush.",
    });
  };

  const hlBush = hintPulse > 0 && !solved && !bushAside;
  const hlLeash = hintPulse > 0 && !solved && bushAside && !leashGiven;

  return (
    <Scene bg="linear-gradient(180deg,#C8E6C9 0%,#E8F5E9 45%,#9CCC65 100%)">
      {/* trees in background */}
      <svg viewBox="0 0 400 80" className="absolute inset-x-0" style={{ top: "3%", width: "100%" }} aria-hidden>
        {[
          [60, 26],
          [150, 20],
          [250, 24],
          [340, 22],
        ].map(([x, r], k) => (
          <g key={k}>
            <rect x={x - 4} y="30" width="9" height="30" rx="4" fill="#7C5A2E" />
            <circle cx={x} cy={r} r="20" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
          </g>
        ))}
      </svg>

      {/* path */}
      <div className="absolute" style={{ left: 0, right: 0, top: "58%", height: "12%", background: "#E8D9A8", borderTop: "5px solid #C9B878", borderBottom: "5px solid #C9B878" }} aria-hidden />

      {/* owner (left) */}
      <div className="absolute" style={{ left: "10%", top: "38%", width: "20%" }}>
        <button onClick={tapOwner} disabled={solved || done} aria-label={fa ? "صاحب سگ" : "the dog owner"} className="block cursor-pointer border-none bg-transparent p-0">
          <svg viewBox="0 0 110 150" className="block w-full">
            {/* body */}
            <path d="M22 148 q4 -52 33 -52 q29 0 33 52 z" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="4" />
            {/* arm that holds the leash */}
            <circle cx="86" cy="96" r="10" fill="#FFE0B2" stroke="#8A4B23" strokeWidth="3.5" />
            {/* head */}
            <circle cx="55" cy="58" r="30" fill="#FFE0B2" stroke="#8A4B23" strokeWidth="4" />
            <path d="M27 50 q28 -22 56 0 l0 -8 q-28 -20 -56 0 z" fill="#5D4037" />
            {/* cap */}
            <path d="M25 44 q30 -20 60 0 l4 6 q-34 -14 -68 0 z" fill="#E2574C" stroke="#8C3229" strokeWidth="3" />
            <circle cx={leashGiven ? 45 : 45} cy="60" r="4" fill="#3B2E2A" />
            <circle cx="65" cy="60" r="4" fill="#3B2E2A" />
            {leashGiven ? (
              <>
                <circle cx="45" cy="70" r="5" fill="#3B2E2A" />
                <circle cx="65" cy="70" r="5" />
                <path d="M46 74 q9 10 18 0" fill="none" stroke="#8A4B23" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : (
              <path d="M46 72 q9 -6 18 0" fill="none" stroke="#8A4B23" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {/* whistle burst */}
            {leashGiven && !dogArrived && (
              <g>
                {[0, 1, 2].map((k) => (
                  <path key={k} d={`M94 ${78 - k * 10} q8 -4 14 0`} fill="none" stroke="#E8A100" strokeWidth="3.5" strokeLinecap="round" style={{ animation: `breathe 1s ${k * 0.2}s ease-in-out infinite` }} />
                ))}
              </g>
            )}
          </svg>
        </button>
        {/* invisible drop zone over the owner's hand */}
        <div ref={handRef} className="absolute" style={{ left: "62%", top: "56%", width: "34%", height: "16%" }} aria-hidden />
        {/* given leash rests in hand */}
        {leashGiven && (
          <div className="absolute" style={{ left: "58%", top: "36%", width: "34%" }} aria-hidden>
            <svg viewBox="0 0 40 60" className="block w-full">
              <circle cx="20" cy="16" r="12" fill="none" stroke="#8A4B23" strokeWidth="6" />
              <line x1="20" y1="28" x2="20" y2="52" stroke="#8A4B23" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
        )}
      </div>

      {/* dog (right) */}
      <div
        className="absolute"
        style={{
          left: "70%",
          top: "44%",
          width: "24%",
          transform: dogArrived ? "translateX(-190%)" : "translateX(0)",
          transition: dogArrived ? "transform 1.5s ease-in-out" : undefined,
        }}
      >
        <button onClick={tapDog} disabled={solved || done} aria-label={fa ? "سگ" : "the dog"} className="block w-full cursor-pointer border-none bg-transparent p-0">
          <svg viewBox="0 0 130 100" className="block w-full">
            {/* body */}
            <ellipse cx="62" cy="66" rx="40" ry="24" fill="#C98A4B" stroke="#7C4A21" strokeWidth="4.5" />
            {/* tail wagging */}
            <path d="M100 58 q16 -8 14 -24" fill="none" stroke="#7C4A21" strokeWidth="8" strokeLinecap="round" style={{ animation: "bob .5s ease-in-out infinite alternate", transformOrigin: "100px 58px" }} />
            {/* head */}
            <circle cx="30" cy="46" r="22" fill="#C98A4B" stroke="#7C4A21" strokeWidth="4.5" />
            {/* ears */}
            <ellipse cx="16" cy="30" rx="9" ry="14" fill="#7C4A21" transform="rotate(-24 16 30)" />
            <ellipse cx="44" cy="30" rx="9" ry="14" fill="#7C4A21" transform="rotate(24 44 30)" />
            {/* face */}
            <circle cx="24" cy="44" r="4" fill="#3B2E2A" />
            <circle cx="40" cy="44" r="4" fill="#3B2E2A" />
            <circle cx="30" cy="56" r="6" fill="#3B2E2A" />
            <path d="M22 64 q8 6 16 0" fill="none" stroke="#3B2E2A" strokeWidth="3" strokeLinecap="round" />
            {/* collar after arrival */}
            {dogArrived && (
              <g>
                <path d="M14 54 q-4 8 2 12" fill="none" stroke="#E2574C" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </svg>
        </button>
        {dogArrived && (
          <div className="absolute" style={{ left: "30%", top: "-30%", width: "40%" }} aria-hidden>
            <svg viewBox="0 0 60 50" className="block w-full" style={{ animation: "breathe 1.4s ease-in-out infinite" }}>
              <path d="M30 44 C10 30 6 14 18 10 C26 8 30 16 30 20 C30 16 34 8 42 10 C54 14 50 30 30 44 Z" fill="#EC407A" stroke="#96405D" strokeWidth="3" />
            </svg>
          </div>
        )}
      </div>

      {/* hidden leash under the bush spot */}
      <div className="absolute" style={{ left: "38%", top: "52%", width: "16%" }} aria-hidden>
        <div
          style={{
            opacity: bushAside ? 1 : 0,
            transform: bushAside ? "scale(1)" : "scale(0.5)",
            transition: "opacity .4s ease, transform .4s ease",
          }}
        >
          {!leashGiven && (
            <div
              ref={leashRef}
              {...leashDrag.bind}
              className="cursor-grab touch-none"
              style={{
                transform: `translate(${leashDrag.x}px, ${leashDrag.y}px)`,
                filter: hlLeash ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
              aria-label={fa ? "قلاده" : "leash"}
            >
              <svg viewBox="0 0 80 70" className="block w-full">
                <circle cx="28" cy="22" r="14" fill="none" stroke="#8A4B23" strokeWidth="7" />
                <path d="M28 36 q24 8 34 26" fill="none" stroke="#8A4B23" strokeWidth="7" strokeLinecap="round" />
                <rect x="58" y="56" width="16" height="10" rx="4" fill="#E8A100" stroke="#8A4B23" strokeWidth="3" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* bush (draggable aside) */}
      <div
        ref={bushRef}
        {...bushDrag.bind}
        className="absolute cursor-grab touch-none"
        style={{
          left: "34%",
          top: "42%",
          width: "24%",
          transform: bushAside ? "translate(-170%, 22%)" : `translate(${bushDrag.x}px, ${bushDrag.y}px)`,
          transition: bushAside ? "transform .5s ease" : undefined,
          filter: hlBush ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          zIndex: bushAside ? 3 : 6,
        }}
        aria-label={fa ? "درختچه" : "bush"}
      >
        <svg viewBox="0 0 140 100" className="block w-full">
          <ellipse cx="46" cy="62" rx="42" ry="30" fill="#66BB6A" stroke="#2E7D32" strokeWidth="5" />
          <ellipse cx="94" cy="66" rx="36" ry="26" fill="#81C784" stroke="#2E7D32" strokeWidth="5" />
          <circle cx="60" cy="44" r="6" fill="#EF5350" />
          <circle cx="88" cy="52" r="6" fill="#FFD154" />
          <circle cx="38" cy="58" r="5" fill="#FFD154" />
        </svg>
      </div>

      {/* grass tufts */}
      <svg viewBox="0 0 400 40" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "8%" }} aria-hidden>
        {[30, 110, 200, 290, 370].map((x) => (
          <path key={x} d={`M${x} 38 q3 -12 6 0 q3 -10 6 0`} fill="none" stroke="#7CB342" strokeWidth="4" strokeLinecap="round" />
        ))}
      </svg>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3E5A32]">
          {done
            ? fa
              ? "سگ دوباره کنار صاحبش است!"
              : "The dog is back with its owner!"
            : dogArrived
              ? fa
                ? "سگ دارد می‌دود..."
                : "The dog is running over..."
            : leashGiven
              ? fa
                ? "صاحب سگ را صدا می‌زند!"
                : "The owner is calling!"
            : bushAside
              ? fa
                ? "قلاده را بکش و به دست صاحب بده."
                : "Drag the leash to the owner's hand."
              : fa
                ? "درختچه را کنار بکش؛ چیزی زیرش پنهان است."
                : "Drag the bush aside; something hides underneath."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E7D32", color: "#fff", border: "3px solid #1B5E20", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "سگ پیدا شد!" : "Dog found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#2E7D32", "#FFD54F", "#EC407A", "#7E57C2"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
