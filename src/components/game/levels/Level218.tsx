"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useShake } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 218 — The Sleepy Flask. DOCX: محلول داخل شیشه تغییر رنگ        */
/* نمی‌دهد / ظرف واکنش‌دهنده را تکان بده و سپس قطره‌چکان را اضافه کن.    */
/* (تکان دادن)                                                         */
/* A round flask holds a sleepy lavender solution floating "z z z".     */
/* Shake the device (or tap the shake button) three times to wake it —  */
/* bubbles appear. Using the dropper too early = mistake. After waking, */
/* one dropper tap pours the reagent and the solution turns golden.     */
/* ------------------------------------------------------------------ */

export default function Level218({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakes, setShakes] = useState(0);
  const [awake, setAwake] = useState(false);
  const [golden, setGolden] = useState(false);
  const [done, setDone] = useState(false);
  const [wobbleFlask, setWobbleFlask] = useState(false);
  const shakesRef = useRef(0);
  const awakeRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const handleShake = () => {
    if (doneRef.current || awakeRef.current) return;
    shakesRef.current += 1;
    setShakes(shakesRef.current);
    setWobbleFlask(true);
    sfx.shake();
    timers.current.push(setTimeout(() => setWobbleFlask(false), 480));
    onProgress(Math.min(0.15 * shakesRef.current, 0.45));
    if (shakesRef.current >= 3) {
      awakeRef.current = true;
      setAwake(true);
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.chime(), 350));
    }
  };

  const { nudge, requestPermission } = useShake(handleShake, true);

  const tapDropper = () => {
    if (solved || doneRef.current || golden) return;
    if (!awakeRef.current) {
      sfx.fail();
      setWobbleFlask(true);
      timers.current.push(setTimeout(() => setWobbleFlask(false), 600));
      onMistake({
        fa: "شیشه خواب است! اول آن را تکان بده، بعد قطره بریز.",
        en: "The flask is asleep! Shake it first, then add the drop.",
      });
      return;
    }
    doneRef.current = true;
    setGolden(true);
    sfx.whoosh();
    onProgress(0.9);
    timers.current.push(setTimeout(() => sfx.sparkle(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2000)
    );
  };

  const shakeButton = () => {
    void requestPermission();
    if (!doneRef.current) nudge();
  };

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#E3DCF0 100%)">
      {/* the sleepy flask */}
      <div
        className="absolute"
        style={{
          left: "50%",
          top: "14%",
          width: "34%",
          transform: "translateX(-50%)",
          animation: wobbleFlask ? "wobble .5s ease both" : awake ? "breathe 2s ease-in-out infinite" : undefined,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 160 190" className="block w-full">
          {/* neck */}
          <rect x="64" y="8" width="32" height="52" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.6" />
          {/* body */}
          <circle cx="80" cy="122" r="58" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.6" />
          {/* liquid */}
          <path
            d="M30 122 a50 50 0 0 0 100 0 Z"
            fill={golden ? "#FFC107" : "#C5B8D9"}
            style={{ transition: "fill .8s ease" }}
          />
          {/* sleepy face on liquid */}
          {!awake && !golden && (
            <g stroke="#3B2E5A" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75">
              <path d="M60 130 q6 -6 12 0" />
              <path d="M88 130 q6 -6 12 0" />
              <path d="M74 148 q6 4 12 0" />
            </g>
          )}
          {/* happy face once awake */}
          {awake && !golden && (
            <g stroke="#3B2E5A" strokeWidth="3.2" fill="none" strokeLinecap="round">
              <path d="M58 128 q6 -8 12 0" />
              <path d="M90 128 q6 -8 12 0" />
              <path d="M72 144 q8 8 16 0" />
            </g>
          )}
          {/* golden sparkle face */}
          {golden && (
            <g stroke="#3B2E5A" strokeWidth="3.2" fill="none" strokeLinecap="round">
              <path d="M58 126 q6 -8 12 0" />
              <path d="M90 126 q6 -8 12 0" />
              <path d="M70 142 q10 10 20 0" />
            </g>
          )}
          {/* bubbles when awake */}
          {awake &&
            [
              { cx: 58, cy: 100, r: 5, d: 0 },
              { cx: 84, cy: 88, r: 7, d: 0.4 },
              { cx: 104, cy: 104, r: 4, d: 0.8 },
            ].map((b, i) => (
              <circle key={i} cx={b.cx} cy={b.cy} r={b.r} fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="1.8" opacity="0.8" style={{ animation: `bob 1.6s ${b.d}s ease-in-out infinite` }} />
            ))}
          {/* stars when golden */}
          {golden &&
            [0, 1, 2].map((i) => (
              <path key={i} d={`M${40 + i * 30} 78 l4 8 -8 0 Z`} fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="1.6" style={{ animation: `star-pop .5s ${i * 0.15}s ease both` }} />
            ))}
        </svg>
        {/* zzz while sleepy */}
        {!awake && (
          <span className="absolute right-0 top-2 text-lg font-black text-[#8E7BA6]" style={{ animation: "bob 2.4s ease-in-out infinite" }} aria-hidden>
            z z z
          </span>
        )}
      </div>

      {/* shake counter dots */}
      <div className="absolute flex gap-2" style={{ left: "50%", top: "7%", transform: "translateX(-50%)" }} aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="block h-3.5 w-3.5 rounded-full"
            style={{
              background: shakes > i ? "#EF6C00" : "#FFFFFF",
              border: "2.5px solid #3B2E5A",
              animation: shakes === i + 1 ? "star-pop .4s ease both" : undefined,
            }}
          />
        ))}
      </div>

      {/* dropper */}
      <button
        onClick={tapDropper}
        disabled={solved || golden}
        aria-label={fa ? "قطره‌چکان" : "dropper"}
        className="absolute block cursor-pointer"
        style={{
          right: "8%",
          top: "10%",
          width: "16%",
          animation: "bob 2.6s ease-in-out infinite",
          filter: hintPulse > 0 && !solved && awake ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 70 90" className="block w-full" aria-hidden>
          <ellipse cx="35" cy="12" rx="16" ry="11" fill="#F6B6C9" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="29" y="22" width="12" height="52" rx="6" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="32" y="44" width="6" height="22" rx="3" fill="#FFC107" />
          <path d="M29 74 L35 88 L41 74 Z" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
        </svg>
      </button>

      {/* shake button (desktop + iOS permission fallback) */}
      {!awake && (
        <button
          onClick={shakeButton}
          aria-label={fa ? "تکان بده" : "shake the flask"}
          className="absolute"
          style={{
            left: "8%",
            bottom: "12%",
            width: "24%",
            padding: "10px 6px",
            background: "#EF6C00",
            color: "#fff",
            border: "3.5px solid #3B2E5A",
            borderRadius: 999,
            boxShadow: "0 4px 0 #3B2E5A",
            cursor: "pointer",
            animation: hintPulse > 0 && !solved ? "bob 1.4s ease-in-out infinite" : undefined,
          }}
        >
          <span className="inline-flex items-center gap-1.5 text-sm font-black">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
              <path d="M4 12 q4 -6 8 0 q4 6 8 0" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            {fa ? `تکان بده (${num(3 - Math.min(shakes, 3), lang)} مانده)` : `Shake (${num(3 - Math.min(shakes, 3), lang)} left)`}
          </span>
        </button>
      )}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFE8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#FFC107", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "رنگ طلایی شد!" : "It turned golden!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${18 + i * 21}%`, top: "12%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFC107", "#EF5350", "#4DD0E1", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
