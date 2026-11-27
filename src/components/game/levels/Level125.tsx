"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 125 — The Golden Moment. An orange circle keeps shrinking     */
/* (150% → 34% of the square container, 1.6s loop). Tap exactly when   */
/* it matches the fixed golden dashed ring (±9px). Too early / too     */
/* late = mistake with a wobble; a hit freezes, gilds and glows.       */
/* ------------------------------------------------------------------ */

function StarSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2 L14.8 8.6 L22 9.3 L16.6 14 L18.3 21 L12 17.4 L5.7 21 L7.4 14 L2 9.3 L9.2 8.6 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function CloudSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden>
      <ellipse cx="40" cy="38" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="76" cy="30" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
    </svg>
  );
}

function SnailSvg() {
  return (
    <svg viewBox="0 0 100 70" className="block h-auto w-full" aria-hidden>
      {/* body */}
      <path
        d="M12 62 Q8 46 22 42 Q32 39 36 48 L86 48 Q94 50 94 58 L94 62 Z"
        fill="#8BC34A"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* shell */}
      <circle cx="60" cy="34" r="20" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" />
      <path
        d="M60 34 Q70 26 70 36 Q70 46 60 46 Q51 46 51 37 Q51 30 59 30"
        fill="none"
        stroke="#3B2E5A"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* eye stalks */}
      <line x1="20" y1="44" x2="15" y2="28" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="26" y1="43" x2="30" y2="26" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="15" cy="25" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="30" cy="23" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="15" cy="25.6" r="1.7" fill="#3B2E5A" />
      <circle cx="30" cy="23.6" r="1.7" fill="#3B2E5A" />
      {/* smile */}
      <path d="M18 50 Q23 54 28 51" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Level125({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [won, setWon] = useState(false);
  const [wobble, setWobble] = useState(false);
  const wonRef = useRef(false);
  const doneRef = useRef(false);
  const lastTapRef = useRef(0);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const circleRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const judge = useCallback(() => {
    if (solved || wonRef.current) return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) return;
    lastTapRef.current = now;
    const ringEl = ringRef.current;
    const circleEl = circleRef.current;
    if (!ringEl || !circleEl) return;
    const diff = circleEl.getBoundingClientRect().width - ringEl.getBoundingClientRect().width;
    if (Math.abs(diff) <= 9) {
      /* perfect hit: freeze the loop at the measured instant */
      circleEl.style.animationPlayState = "paused";
      wonRef.current = true;
      setWon(true);
      sfx.fanfare();
      onProgress(1);
      timers.current.push(setTimeout(finish, 1000));
    } else {
      sfx.fail();
      setWobble(true);
      onMistake(
        diff > 9
          ? { fa: "هنوز بزرگ‌تر از حلقه است! زود بود.", en: "Still bigger than the ring! Too early." }
          : { fa: "از حلقه کوچک‌تر شد! دیر بود.", en: "It got smaller than the ring! Too late." }
      );
      timers.current.push(setTimeout(() => setWobble(false), 550));
    }
  }, [solved, onMistake, onProgress, finish]);

  const hintOn = hintPulse > 0 && !solved && !won;

  return (
    <Scene bg="linear-gradient(180deg,#E9F6DB,#DFF3E1)">
      {/* level-specific keyframes */}
      <style>{`@keyframes l125-shrink { from { width: 150%; } to { width: 34%; } }`}</style>

      {/* clouds */}
      <CloudSvg className="pointer-events-none absolute left-[7%] top-[5%] w-[18%] opacity-90" />
      <CloudSvg className="pointer-events-none absolute right-[7%] top-[9%] w-[14%] opacity-80" />

      {/* referee snail */}
      <div className="pointer-events-none absolute bottom-[2%] left-[4%] w-[20%]" aria-hidden>
        <SnailSvg />
      </div>

      {/* game container */}
      <div className="absolute left-1/2 top-1/2 w-[66%] -translate-x-1/2 -translate-y-1/2">
        <Pulse active={hintOn} className="w-full">
          <div className="relative aspect-square w-full">
            {/* fixed golden dashed ring */}
            <div
              ref={ringRef}
              className="absolute inset-0 m-auto aspect-square w-full rounded-full"
              style={{ border: "6px dashed #E8A81C", animation: wobble ? "wobble .45s ease-in-out" : undefined }}
            />
            {/* shrinking orange circle, kept perfectly concentric */}
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <div
                ref={circleRef}
                className="relative aspect-square"
                style={{
                  animation: "l125-shrink 1.6s linear infinite",
                  animationPlayState: won ? "paused" : "running",
                }}
              >
                <div
                  className="h-full w-full rounded-full border-[5px] border-[#3B2E5A]"
                  style={{
                    background: won ? "#FFD154" : "#FF8C42",
                    transition: "background .25s ease",
                    animation: won ? "glow 1.2s ease-in-out" : undefined,
                  }}
                />
              </div>
            </div>
            {/* one big invisible tap target */}
            <button
              type="button"
              onClick={judge}
              disabled={solved}
              aria-label={lang === "fa" ? "لمس کن!" : "Tap!"}
              className="absolute inset-0 z-20 cursor-pointer rounded-full"
            />
            {/* success sparkles */}
            {won &&
              [
                { l: "4%", t: "2%" },
                { l: "84%", t: "-4%" },
                { l: "92%", t: "62%" },
                { l: "0%", t: "58%" },
              ].map((p, i) => (
                <div
                  key={i}
                  className="pointer-events-none absolute z-30"
                  style={{ left: p.l, top: p.t, animation: `star-pop .7s ${i * 0.12}s ease-out both` }}
                  aria-hidden
                >
                  <StarSvg className="w-6" />
                </div>
              ))}
          </div>
        </Pulse>
      </div>
    </Scene>
  );
}
