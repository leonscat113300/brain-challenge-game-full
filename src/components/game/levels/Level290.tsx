"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 290 — Road to the Hospital. DOCX: کدام مسیر به بیمارستان       */
/* می‌رسد؟ / مسیر دارای علامت صلیب را از روی نقشه دنبال کن. (مشاهده)    */
/* A paper map: three winding streets leave the square. Street ends:   */
/* a house (left), a park tree (middle), a hospital with a red-cross   */
/* signpost along the way (right). Only the street with the cross sign */
/* reaches the hospital → tap it → the ambulance drives over → win.    */
/* Wrong roads = mistake naming where they lead.                       */
/* Differs from L285 (shadow lengths) and L286 (rotation): tracing a   */
/* signposted route on a map.                                          */
/* ------------------------------------------------------------------ */

export default function Level290({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number>(-1);
  const [ambulance, setAmbulance] = useState(false);
  const [ambGo, setAmbGo] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (i: number) => {
    if (solved || doneRef.current) return;
    if (i === 2) {
      setPicked(2);
      sfx.cheer();
      onProgress(0.7);
      timers.current.push(
        setTimeout(() => {
          setAmbulance(true);
          sfx.tick();
        }, 400)
      );
      timers.current.push(
        setTimeout(() => {
          setAmbGo(true);
          sfx.whoosh();
        }, 480)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 1700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2100));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2800)
      );
      return;
    }
    sfx.fail();
    onMistake(
      i === 0
        ? {
            fa: "این خیابان به خانه می‌رسد؛ تابلوی صلیب را دنبال کن.",
            en: "This street reaches a house; follow the cross sign.",
          }
        : {
            fa: "این خیابان به پارک می‌رسد؛ تابلوی صلیب را دنبال کن.",
            en: "This street reaches the park; follow the cross sign.",
          }
    );
  };

  const hlRoad = hintPulse > 0 && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#FFF7E8 0%,#F6EEDA 100%)">
      {/* map paper frame */}
      <div className="absolute inset-0" style={{ border: "10px solid #C9A06B", borderRadius: 18 }} aria-hidden />

      {/* compass rose */}
      <svg viewBox="0 0 80 80" className="absolute" style={{ left: "4%", top: "4%", width: "14%" }} aria-hidden>
        <circle cx="40" cy="40" r="26" fill="none" stroke="#C9A06B" strokeWidth="4" />
        <path d="M40 12 l8 24 -8 -6 -8 6 z" fill="#E2574C" />
        <path d="M40 68 l8 -24 -8 6 -8 -6 z" fill="#8A9B6E" />
        <text x="40" y="46" textAnchor="middle" fontSize="12" fontWeight="900" fill="#8A6D3B">N</text>
      </svg>

      {/* roads SVG layer */}
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
        {/* left street → house */}
        <path d="M200 262 C 170 240 120 232 96 196 C 78 170 84 130 70 96" fill="none" stroke="#C9B896" strokeWidth="26" strokeLinecap="round" />
        <path d="M200 262 C 170 240 120 232 96 196 C 78 170 84 130 70 96" fill="none" stroke="#FFFDF4" strokeWidth="4" strokeDasharray="14 12" />
        {/* middle street → park */}
        <path d="M200 262 C 196 220 170 200 186 160 C 198 130 180 96 186 58" fill="none" stroke="#C9B896" strokeWidth="26" strokeLinecap="round" />
        <path d="M200 262 C 196 220 170 200 186 160 C 198 130 180 96 186 58" fill="none" stroke="#FFFDF4" strokeWidth="4" strokeDasharray="14 12" />
        {/* right street → hospital (with cross sign midway) */}
        <path d="M200 262 C 236 236 268 226 292 186 C 312 154 312 110 322 70" fill="none" stroke={hlRoad || picked === 2 ? "#F2B8A0" : "#C9B896"} strokeWidth="26" strokeLinecap="round" />
        <path d="M200 262 C 236 236 268 226 292 186 C 312 154 312 110 322 70" fill="none" stroke="#FFFDF4" strokeWidth="4" strokeDasharray="14 12" />
        {/* square in the middle bottom */}
        <circle cx="200" cy="262" r="26" fill="#E8D9A8" stroke="#C9A06B" strokeWidth="5" />
        <circle cx="200" cy="262" r="9" fill="#7FD4F0" stroke="#3E92B5" strokeWidth="3" />
      </svg>

      {/* end markers: house (left), park (middle), hospital (right) */}
      {/* house */}
      <button
        onClick={() => pick(0)}
        disabled={solved || done}
        aria-label={fa ? "خیابان خانه" : "the house street"}
        className="absolute block cursor-pointer border-none bg-transparent p-0"
        style={{ left: "8%", top: "16%", width: "20%" }}
      >
        <svg viewBox="0 0 100 90" className="block w-full">
          <rect x="26" y="40" width="48" height="38" rx="5" fill="#FFB74D" stroke="#B26A00" strokeWidth="4" />
          <path d="M18 44 L50 14 L82 44 Z" fill="#E2574C" stroke="#8C3229" strokeWidth="4" />
          <rect x="44" y="56" width="14" height="22" rx="3" fill="#8A4B23" />
          <rect x="32" y="46" width="12" height="12" rx="2.5" fill="#FFF7E8" stroke="#B26A00" strokeWidth="3" />
        </svg>
      </button>

      {/* park */}
      <button
        onClick={() => pick(1)}
        disabled={solved || done}
        aria-label={fa ? "خیابان پارک" : "the park street"}
        className="absolute block cursor-pointer border-none bg-transparent p-0"
        style={{ left: "40%", top: "6%", width: "20%" }}
      >
        <svg viewBox="0 0 100 90" className="block w-full">
          <rect x="44" y="52" width="12" height="28" rx="5" fill="#7C5A2E" />
          <circle cx="50" cy="36" r="26" fill="#81C784" stroke="#2E7D32" strokeWidth="4" />
          <circle cx="34" cy="46" r="16" fill="#66BB6A" stroke="#2E7D32" strokeWidth="4" />
          <circle cx="66" cy="46" r="16" fill="#66BB6A" stroke="#2E7D32" strokeWidth="4" />
        </svg>
      </button>

      {/* hospital + cross signpost (correct) */}
      <button
        onClick={() => pick(2)}
        disabled={solved || done}
        aria-label={fa ? "خیابان بیمارستان" : "the hospital street"}
        className="absolute block cursor-pointer border-none bg-transparent p-0"
        style={{ left: "66%", top: "6%", width: "26%", filter: hlRoad ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
      >
        <svg viewBox="0 0 130 100" className="block w-full">
          {/* cross signpost midway */}
          <rect x="6" y="46" width="7" height="34" rx="3" fill="#8A6D3B" />
          <rect x="0" y="26" width="26" height="26" rx="5" fill="#FFFDF4" stroke="#E2574C" strokeWidth="4" />
          <path d="M13 31 v16 M5 39 h16" stroke="#E2574C" strokeWidth="6" strokeLinecap="round" />
          {/* hospital building */}
          <rect x="42" y="36" width="74" height="52" rx="8" fill="#FFFDF4" stroke="#9C8A66" strokeWidth="4.5" />
          <rect x="52" y="48" width="12" height="12" rx="2.5" fill="#FFE3B3" stroke="#9C8A66" strokeWidth="3" />
          <rect x="72" y="48" width="12" height="12" rx="2.5" fill="#FFE3B3" stroke="#9C8A66" strokeWidth="3" />
          <rect x="92" y="48" width="12" height="12" rx="2.5" fill="#FFE3B3" stroke="#9C8A66" strokeWidth="3" />
          <rect x="60" y="66" width="20" height="22" rx="3" fill="#B0BEC5" stroke="#9C8A66" strokeWidth="3" />
          <rect x="66" y="18" width="26" height="26" rx="6" fill="#E2574C" stroke="#8C3229" strokeWidth="4" />
          <path d="M79 23 v16 M71 31 h16" stroke="#FFFDF4" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </button>

      {/* ambulance driving along the right street on win */}
      {ambulance && (
        <div
          className="absolute"
          style={{
            left: "38%",
            top: "62%",
            width: "17%",
            transform: ambGo ? "translate(120%, -120%) rotate(8deg)" : "translate(0, 0)",
            transition: "transform 1.4s ease-in-out",
          }}
          aria-hidden
        >
          <svg viewBox="0 0 120 70" className="block w-full" style={{ animation: "breathe .6s ease-in-out infinite" }}>
            <rect x="4" y="18" width="112" height="40" rx="9" fill="#FFFDF4" stroke="#9C8A66" strokeWidth="4" />
            <rect x="60" y="8" width="34" height="20" rx="6" fill="#FFFDF4" stroke="#9C8A66" strokeWidth="3.5" />
            <rect x="22" y="30" width="18" height="16" rx="4" fill="#E2574C" />
            <path d="M31 32 v12 M25 38 h12" stroke="#FFFDF4" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="28" cy="60" r="10" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="92" cy="60" r="10" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="28" cy="60" r="4" fill="#B0BEC5" />
            <circle cx="92" cy="60" r="4" fill="#B0BEC5" />
            <circle cx="8" cy="26" r="5" fill="#FFD154" style={{ animation: "breathe .4s ease-in-out infinite alternate" }} />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "آمبولانس راه افتاد!"
              : "The ambulance is on its way!"
            : ambulance
              ? fa
                ? "مسیر درست بود؛ آمبولانس در حرکت است..."
                : "Right road; the ambulance is moving..."
              : fa
                ? "تابلوی صلیب را پیدا کن و همان خیابان را بزن."
                : "Find the cross sign and tap that street."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#E2574C", color: "#fff", border: "3px solid #8C3229", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "راه بیمارستان!" : "Road to the hospital!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#E2574C", "#FFD54F", "#66BB6A", "#FFFDF4"][i]} stroke="#8C3229" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
