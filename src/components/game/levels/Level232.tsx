"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 232 — The Toolbox. DOCX: مادهٔ گمشدهٔ آزمایش کجاست؟ /            */
/* جعبه ابزار را باز کن؛ ماده داخل ظرف کوچک پشت ابزارهاست.               */
/* (Hidden Object)                                                     */
/* A closed toolbox sits on the bench. Tap the lid to open it; inside,  */
/* a big wrench hides a small jar. Tap the wrench to swing it aside,    */
/* then tap the jar to win. Tapping the jar too early = mistake.        */
/* ------------------------------------------------------------------ */

export default function Level232({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState(false);
  const [wrenchAside, setWrenchAside] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const openLid = () => {
    if (solved || doneRef.current || open) return;
    setOpen(true);
    sfx.click();
    sfx.creak?.();
    onProgress(0.35);
  };

  const moveWrench = () => {
    if (solved || doneRef.current || !open || wrenchAside) return;
    setWrenchAside(true);
    sfx.whoosh();
    onProgress(0.7);
  };

  const tapJar = () => {
    if (solved || doneRef.current || !open) return;
    if (!wrenchAside) {
      sfx.fail();
      onMistake({
        fa: "شیشه پشت ابزارها پنهان است! اول آچار را کنار بزن.",
        en: "The jar hides behind the tools! Move the wrench aside first.",
      });
      return;
    }
    doneRef.current = true;
    sfx.unlock();
    onProgress(0.95);
    timers.current.push(setTimeout(() => sfx.sparkle(), 600));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E7DDD6 100%)">
      {/* workbench backdrop */}
      <div className="absolute" style={{ left: "10%", top: "10%", width: "80%", height: "3px" }} aria-hidden />

      {/* toolbox */}
      <div className="absolute" style={{ left: "50%", top: "12%", width: "62%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 300 220" className="block w-full">
          {/* lid */}
          <g transform={open ? "rotate(-22 42 112)" : undefined} style={{ transformBox: "view-box", transition: "transform .45s ease", transformOrigin: "42px 112px" }}>
            <rect x="42" y="74" width="220" height="38" rx="10" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="4" />
            <rect x="130" y="80" width="44" height="26" rx="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          {/* box base */}
          <rect x="42" y="112" width="220" height="72" rx="12" fill="#EF8A42" stroke="#3B2E5A" strokeWidth="4" />
          {/* interior (visible when open) */}
          {open && (
            <g>
              <rect x="52" y="116" width="200" height="30" rx="8" fill="#5D4037" />
              {/* screwdriver flavor (left) */}
              <g transform="translate(66 120) rotate(18)">
                <rect x="0" y="8" width="44" height="8" rx="4" fill="#EF5350" stroke="#3B2E5A" strokeWidth="2.4" />
                <rect x="44" y="10" width="20" height="4" rx="2" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="2" />
              </g>
              {/* hammer flavor (right) */}
              <g transform="translate(212 118) rotate(-14)">
                <rect x="0" y="10" width="8" height="40" rx="4" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="2.4" />
                <rect x="-8" y="0" width="30" height="14" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.4" />
              </g>
              {/* the hidden jar */}
              <g style={{ filter: wrenchAside ? "drop-shadow(0 0 8px #FFD154)" : undefined }}>
                <rect x="128" y="112" width="34" height="34" rx="8" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="3" />
                <rect x="132" y="124" width="26" height="18" rx="5" fill="#F48FB1" />
                <rect x="134" y="106" width="22" height="8" rx="3" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="2.4" />
                {wrenchAside && <text x="145" y="158" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2E7D32">{fa ? "پیداست!" : "found!"}</text>}
              </g>
              {/* glint while hidden */}
              {!wrenchAside && <path d="M170 100 l4 8 -9 0 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />}
              {/* the big wrench (front) */}
              <g
                transform={wrenchAside ? "translate(64 -8) rotate(-38 150 140)" : undefined}
                style={{ transition: "transform .4s ease" }}
              >
                <rect x="96" y="128" width="108" height="18" rx="9" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.2" />
                <circle cx="210" cy="137" r="17" fill="none" stroke="#B0BEC5" strokeWidth="9" />
                <circle cx="210" cy="137" r="17" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeDasharray="80 20" strokeDashoffset="-14" />
                <rect x="88" y="128" width="16" height="18" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
              </g>
            </g>
          )}
          {/* latch */}
          <rect x="138" y="106" width="24" height="10" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          {/* handle */}
          <path d="M120 74 q30 -22 60 0" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
        </svg>

        {/* tap zones (jar first so the wrench zone sits on top where they overlap) */}
        {!open && (
          <button
            onClick={openLid}
            disabled={solved}
            aria-label={fa ? "جعبهٔ ابزار" : "toolbox"}
            className="absolute cursor-pointer"
            style={{ left: "8%", top: "28%", width: "84%", height: "64%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
        )}
        {open && (
          <button
            onClick={tapJar}
            disabled={solved || done}
            aria-label={fa ? "شیشهٔ کوچک" : "small jar"}
            className="absolute cursor-pointer"
            style={{ left: "38%", top: "46%", width: "26%", height: "22%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved && wrenchAside ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
        )}
        {open && !wrenchAside && (
          <button
            onClick={moveWrench}
            disabled={solved}
            aria-label={fa ? "آچار بزرگ" : "big wrench"}
            className="absolute cursor-pointer"
            style={{ left: "28%", top: "54%", width: "48%", height: "20%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
        )}
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#F48FB1", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مادهٔ گمشده پیدا شد!" : "Found the missing substance!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#FFD154", "#8BC34A", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
