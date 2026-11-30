"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 305 — The Uncharged Robot. DOCX: ربات فضایی شارژ ندارد /       */
/* پنل خورشیدی را به سمت خورشید بچرخان تا باتری شارژ شود.               */
/* (چرخاندن) A sun glows top-left; a robot with an empty 4-segment     */
/* battery waits bottom-right; a solar panel on a stand sits mid-scene. */
/* Tapping the rotate button turns the panel 45° counterclockwise       */
/* (start: 90°, sun-facing: -45°). When aimed at the sun the panel      */
/* charges: battery segments fill one by one; leaving the aim resets    */
/* charge. Full battery → robot lights up happy → win.                  */
/* Differs from L227/L247/L286 rotations: aim-at-source with a          */
/* charge-progress meter and interruptible charging.                    */
/* ------------------------------------------------------------------ */

const START_ANGLE = 90;
const TARGET_NORM = 315; // -45° normalized

export default function Level305({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angle, setAngle] = useState(START_ANGLE);
  const [seg, setSeg] = useState(0);
  const [done, setDone] = useState(false);
  const segRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
  }, []);

  const aimed = (angle + 360) % 360 === TARGET_NORM;

  useEffect(() => {
    if (!aimed || doneRef.current || solved) return;
    const iv = setInterval(() => {
      if (segRef.current >= 4) return;
      const next = segRef.current + 1;
      segRef.current = next;
      setSeg(next);
      sfx.coin();
      onProgress(0.35 + next * 0.14);
    }, 480);
    return () => clearInterval(iv);
  }, [aimed, solved, onProgress]);

  useEffect(() => {
    if (seg >= 4 && !doneRef.current) {
      doneRef.current = true;
      timers.current.push(setTimeout(() => setDone(true), 300));
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
      timers.current.push(setTimeout(() => onSolved(), 1700));
    }
  }, [seg, onSolved]);

  const rotate = () => {
    if (doneRef.current || solved) return;
    const next = angle - 45;
    setAngle(next);
    sfx.tick();
    if ((next + 360) % 360 !== TARGET_NORM) {
      segRef.current = 0;
      setSeg(0);
    }
  };

  const tapRobot = () => {
    if (doneRef.current || solved) return;
    sfx.fail();
    onMistake({
      fa: "باتری من خالی است؛ پنل را رو به خورشید بچرخان!",
      en: "My battery is empty; turn the panel toward the sun!",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#241C38 0%,#3A2B55 60%,#45315E 100%)">
      {/* stars */}
      {[
        { l: "12%", t: "30%" }, { l: "26%", t: "14%" }, { l: "55%", t: "10%" }, { l: "70%", t: "26%" },
        { l: "90%", t: "14%" }, { l: "44%", t: "40%" }, { l: "82%", t: "58%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* sun top-left */}
      <div className="pointer-events-none absolute" style={{ left: "6%", top: "6%", width: "20%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full" style={{ animation: "breathe 1.6s ease-in-out infinite" }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4;
            const x1 = 50 + Math.cos(a) * 40;
            const y1 = 50 + Math.sin(a) * 40;
            const x2 = 50 + Math.cos(a) * 49;
            const y2 = 50 + Math.sin(a) * 49;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFD154" strokeWidth="5" strokeLinecap="round" />;
          })}
          <circle cx="50" cy="50" r="30" fill="#FFE28A" stroke="#E6B84C" strokeWidth="4" />
          <circle cx="42" cy="44" r="6" fill="#FFF8E6" opacity="0.85" />
          <path d="M40 56 q10 8 20 0" fill="none" stroke="#B9861E" strokeWidth="3" strokeLinecap="round" />
          <circle cx="38" cy="46" r="2.4" fill="#B9861E" />
          <circle cx="52" cy="46" r="2.4" fill="#B9861E" />
        </svg>
      </div>

      {/* light rays toward panel when aimed */}
      {aimed && !done && (
        <div className="pointer-events-none absolute" style={{ left: "12%", top: "16%", width: "40%", height: "40%" }} aria-hidden>
          <svg viewBox="0 0 100 100" className="block h-full w-full" preserveAspectRatio="none">
            {[0, 1, 2].map((i) => (
              <line key={i} x1="6" y1={12 + i * 10} x2="92" y2={70 + i * 8} stroke="#FFE28A" strokeWidth={2 - i * 0.4} strokeDasharray="6 8" opacity={0.7 - i * 0.15} style={{ animation: `breathe ${0.9 + i * 0.2}s ease-in-out infinite` }} />
            ))}
          </svg>
        </div>
      )}

      {/* solar panel on stand (center) */}
      <div className="absolute" style={{ left: "34%", top: "26%", width: "30%" }}>
        <div style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50% 82%", transition: "transform .45s cubic-bezier(.34,1.3,.64,1)", filter: hintPulse > 0 && aimed && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
          <svg viewBox="0 0 120 100" className="block w-full">
            {/* panel body */}
            <rect x="12" y="6" width="96" height="58" rx="8" fill="#4A3660" stroke="#2B2150" strokeWidth="4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect key={`${r}-${c}`} x={17 + c * 23} y={11 + r * 18} width="19" height="14" rx="3" fill={aimed ? "#7FCB8F" : "#5E6BAA"} stroke="#2B2150" strokeWidth="2" style={aimed ? { animation: `breathe ${0.8 + ((r + c) % 3) * 0.2}s ease-in-out infinite` } : undefined} />
              ))
            )}
            {/* stand */}
            <rect x="56" y="64" width="8" height="30" rx="3" fill="#9E9E9E" stroke="#6E6E6E" strokeWidth="3" />
            <rect x="42" y="92" width="36" height="6" rx="3" fill="#78909C" />
          </svg>
        </div>
        {/* rotate button */}
        <div style={{ marginTop: "4%", textAlign: "center" }}>
          <button
            onClick={rotate}
            disabled={solved || done}
            aria-label={fa ? "چرخاندن پنل" : "rotate panel"}
            className="inline-block cursor-pointer border-none bg-transparent p-0"
            style={{ filter: hintPulse > 0 && !aimed && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 60 60" className="block w-[46px]">
              <circle cx="30" cy="30" r="26" fill="#FFF8E6" stroke="#8A6D1C" strokeWidth="4" />
              <path d="M18 26 a14 14 0 1 1 4 16" fill="none" stroke="#5E4370" strokeWidth="5" strokeLinecap="round" />
              <path d="M14 16 L18 27 L28 22 Z" fill="#5E4370" />
            </svg>
          </button>
        </div>
      </div>

      {/* robot bottom-right */}
      <div className="absolute" style={{ right: "6%", bottom: "14%", width: "24%" }}>
        <button
          onClick={tapRobot}
          disabled={solved || done}
          aria-label={fa ? "ربات فضایی" : "space robot"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hintPulse > 0 && done ? "drop-shadow(0 0 16px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 100 120" className="block w-full" style={done ? { animation: "bob 1s ease-in-out infinite alternate" } : undefined}>
            {/* antenna */}
            <line x1="50" y1="8" x2="50" y2="22" stroke="#9E9E9E" strokeWidth="4" />
            <circle cx="50" cy="6" r="6" fill={done ? "#66BB6A" : "#B0BEC5"} style={done ? { animation: "breathe .8s ease-in-out infinite" } : undefined} />
            {/* head */}
            <rect x="28" y="22" width="44" height="34" rx="10" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="4" />
            <circle cx="41" cy="39" r="5" fill={done ? "#37474F" : "#78909C"} />
            <circle cx="59" cy="39" r="5" fill={done ? "#37474F" : "#78909C"} />
            <path d={done ? "M43 48 q7 6 14 0" : "M43 49 q7 -4 14 0"} fill="none" stroke={done ? "#37474F" : "#78909C"} strokeWidth="3" strokeLinecap="round" />
            {/* body */}
            <rect x="22" y="60" width="56" height="46" rx="12" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="4" />
            {/* battery meter */}
            <rect x="32" y="70" width="36" height="24" rx="5" fill="#FFF" stroke="#78909C" strokeWidth="3" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={35 + i * 8.4} y="73" width="6.5" height="18" rx="2" fill={i < seg ? "#66BB6A" : "#E0E0E0"} style={i === seg - 1 && !done ? { animation: "breathe .5s ease-in-out infinite" } : undefined} />
            ))}
            {/* legs */}
            <rect x="32" y="106" width="12" height="12" rx="4" fill="#90A4AE" />
            <rect x="56" y="106" width="12" height="12" rx="4" fill="#90A4AE" />
          </svg>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "ربات شارژ شد!" : "The robot is fully charged!"
            : aimed
              ? fa ? "در حال شارژ شدن..." : "Charging..."
              : fa ? "پنل را رو به خورشید بچرخان!" : "Turn the panel toward the sun!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "انرژی خورشیدی!" : "Solar power!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFE28A", "#7FCB8F", "#FFF59D", "#F7B2CC"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
