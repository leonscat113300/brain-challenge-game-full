"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 241 — The Purple Solution. DOCX: محلول بنفش ساخته نمی‌شود. /   */
/* رنگ قرمز و آبی را با نسبت مشخص‌شده در دفتر آزمایش ترکیب کن.          */
/* (Mix — Ratio)                                                       */
/* An open lab notebook shows the recipe: 2 red + 1 blue. Tap the red  */
/* and blue drop buttons; each tap sends a drop into the flask and     */
/* raises the level (color tints by mix). With exactly 3 drops the MIX */
/* button becomes active: 2 red + 1 blue → purple swirl → win. Any     */
/* other ratio when mixing = mistake + flask resets. Taps are blocked  */
/* after 3 drops (flask full).                                         */
/* ------------------------------------------------------------------ */

export default function Level241({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [red, setRed] = useState(0);
  const [blue, setBlue] = useState(0);
  const [done, setDone] = useState(false);
  const [mixing, setMixing] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const total = red + blue;
  const ready = total === 3;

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
      }, 1900)
    );
  };

  const addDrop = (color: "red" | "blue") => () => {
    if (solved || doneRef.current || mixing) return;
    if (total >= 3) {
      sfx.fail();
      onMistake({
        fa: "فلاسک پر است! حالا دکمهٔ ترکیب را فشار بده.",
        en: "The flask is full! Press the mix button now.",
      });
      return;
    }
    if (color === "red") setRed((v) => v + 1);
    else setBlue((v) => v + 1);
    sfx.pop();
    onProgress(0.25 + 0.15 * (total + 1));
  };

  const doMix = () => {
    if (solved || doneRef.current || mixing) return;
    if (total === 3 && red === 2 && blue === 1) {
      setMixing(true);
      sfx.whoosh();
      timers.current.push(setTimeout(() => sfx.chime(), 500));
      timers.current.push(setTimeout(() => finish(), 1100));
      return;
    }
    sfx.fail();
    onMistake({
      fa: total === 0 ? "فلاسک خالی است! اول قطره‌ها را بریز." : total === 3 ? "نسبت درست نیست! دفتر می‌گوید ۲ قرمز + ۱ آبی." : "فلاسک هنوز سه قطره ندارد! دو قرمز و یک آبی بریز.",
      en: total === 0 ? "The flask is empty! Drop the colors in first." : total === 3 ? "Wrong ratio! The notebook says 2 red + 1 blue." : "The flask doesn't hold three drops yet! Add two red and one blue.",
    });
    setRed(0);
    setBlue(0);
  };

  const liquidColor = mixing ? "#8E44AD" : total === 0 ? "transparent" : red > 0 && blue > 0 ? "#A56ABF" : red > 0 ? "#E57373" : "#5C93D8";
  const levelPct = Math.min(100, (total / 3) * 62 + (mixing ? 6 : 0));

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* open lab notebook */}
      <div className="absolute" style={{ left: "4%", top: "8%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 180 120" className="block w-full">
          <rect x="6" y="8" width="168" height="104" rx="10" fill="#FFFDF5" stroke="#3B2E5A" strokeWidth="3.6" />
          <path d="M90 8 v104" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.5" />
          <path d="M18 24 h58 M18 34 h50 M112 24 h50 M112 34 h44" stroke="#B39DDB" strokeWidth="2.4" opacity="0.6" />
          <text x="60" y="62" textAnchor="middle" fontSize="15" fontWeight="900" fill="#3B2E5A">
            {fa ? "نسخه:" : "recipe:"}
          </text>
          {/* 2 red drops + 1 blue drop */}
          <g transform="translate(30 74)">
            <circle cx="8" cy="12" r="8" fill="#EF5350" stroke="#3B2E5A" strokeWidth="2.2" />
            <circle cx="30" cy="12" r="8" fill="#EF5350" stroke="#3B2E5A" strokeWidth="2.2" />
            <circle cx="52" cy="12" r="8" fill="#4FA3E3" stroke="#3B2E5A" strokeWidth="2.2" />
          </g>
          <text x="140" y="92" textAnchor="middle" fontSize="13" fontWeight="900" fill="#8E24AA">
            {fa ? "۲ + ۱" : "2 + 1"}
          </text>
          <path d="M20 100 h60 M112 100 h48" stroke="#B39DDB" strokeWidth="2.4" opacity="0.6" />
        </svg>
      </div>

      {/* flask */}
      <div className="absolute" style={{ left: "50%", top: "26%", width: "26%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 100 140" className="block w-full">
          <rect x="38" y="2" width="24" height="10" rx="4" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="42" y="10" width="16" height="30" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M42 40 L14 112 a12 12 0 0 0 11 20 h50 a12 12 0 0 0 11 -20 L58 40" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
          {/* liquid */}
          <clipPath id="f241">
            <path d="M36 66 L20 112 a8 8 0 0 0 7 12 h46 a8 8 0 0 0 7 -12 L64 66 Z" />
          </clipPath>
          <g clipPath="url(#f241)">
            <rect x="10" y={116 - levelPct * 0.58} width="80" height="70" fill={liquidColor} style={{ transition: "y .4s ease, fill .4s ease", animation: mixing ? "breathe 0.8s ease-in-out infinite" : undefined }} />
          </g>
          {/* tick marks */}
          <path d="M28 84 h10 M62 84 h10 M24 100 h8 M68 100 h8" stroke="#3B2E5A" strokeWidth="2" opacity="0.4" />
          {mixing && (
            <g style={{ animation: "pop-in .4s ease both" }}>
              <path d="M50 76 l3 8 8 1 -6 6 2 9 -7 -5 -7 5 2 -9 -6 -6 8 -1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
            </g>
          )}
        </svg>
        {/* drop counter chips */}
        <div className="absolute flex justify-center gap-1" style={{ left: "-15%", bottom: "-8%", width: "130%" }} aria-hidden>
          <span className="px-1.5 py-0.5 text-[11px] font-black" style={{ background: "#EF5350", color: "#fff", border: "2px solid #3B2E5A", borderRadius: 999, opacity: red > 0 ? 1 : 0.5 }}>
            {fa ? `قرمز ${red === 1 ? "۱" : red === 2 ? "۲" : red === 3 ? "۳" : "۰"}` : `red ${red}`}
          </span>
          <span className="px-1.5 py-0.5 text-[11px] font-black" style={{ background: "#4FA3E3", color: "#fff", border: "2px solid #3B2E5A", borderRadius: 999, opacity: blue > 0 ? 1 : 0.5 }}>
            {fa ? `آبی ${blue === 1 ? "۱" : blue === 2 ? "۲" : blue === 3 ? "۳" : "۰"}` : `blue ${blue}`}
          </span>
        </div>
      </div>

      {/* drop buttons */}
      <div className="absolute flex justify-center gap-[8%]" style={{ left: "18%", bottom: "16%", width: "40%" }}>
        <button
          onClick={addDrop("red")}
          disabled={solved || done || mixing || total >= 3}
          aria-label={fa ? "قطرهٔ قرمز" : "red drop"}
          className="cursor-pointer"
          style={{ width: "36%", filter: hintPulse > 0 && !solved && red < 2 ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <path d="M30 6 Q44 24 44 36 a14 14 0 0 1 -28 0 Q16 24 30 6 Z" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="24" cy="34" r="4" fill="#FFCDD2" opacity="0.8" />
          </svg>
        </button>
        <button
          onClick={addDrop("blue")}
          disabled={solved || done || mixing || total >= 3}
          aria-label={fa ? "قطرهٔ آبی" : "blue drop"}
          className="cursor-pointer"
          style={{ width: "36%", filter: hintPulse > 0 && !solved && red >= 2 && blue < 1 ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <path d="M30 6 Q44 24 44 36 a14 14 0 0 1 -28 0 Q16 24 30 6 Z" fill="#4FA3E3" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="24" cy="34" r="4" fill="#BBDEFB" opacity="0.8" />
          </svg>
        </button>
      </div>

      {/* mix button */}
      <div className="absolute" style={{ left: "62%", bottom: "14%", width: "30%" }}>
        <button
          onClick={doMix}
          disabled={solved || done || mixing}
          aria-label={fa ? "دکمهٔ ترکیب" : "mix button"}
          className="btn-chunky relative w-full cursor-pointer px-2 py-2"
          style={{
            background: ready ? "#8E24AA" : "#BDB6C7",
            color: "#fff",
            border: "3px solid #3B2E5A",
            borderRadius: 14,
            filter: hintPulse > 0 && !solved && ready ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <span className="text-sm font-black">{fa ? "ترکیب!" : "Mix!"}</span>
        </button>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8E24AA", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "محلول بنفش ساخته شد!" : "Purple solution made!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#4FA3E3", "#8E24AA", "#FFD154"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
