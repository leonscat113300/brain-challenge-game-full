"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 316 — The Spinning Ship. DOCX: سفینه در حال چرخیدن است؛ آن را   */
/* متوقف کن / موتورهای جانبی را در جهت مخالف چرخش فعال کن. (چرخاندن)    */
/* A ship spins about its center; arrows show the live spin direction.  */
/* Two side-thruster buttons (CW / CCW jets). Tap the jet OPPOSITE the  */
/* current spin → counter-puff, one RPM segment drops, spin slows AND   */
/* the gyro wobble REVERSES direction each round (watch the arrows!).   */
/* Wrong side → spin briefly speeds up + mistake. RPM zero → ship       */
/* levels out, engines idle → win.                                      */
/* Differs from L309 (one-shot nozzle orientation for linear launch):   */
/* repeated angular counter-thrust with a live RPM meter and reversing  */
/* spin direction.                                                      */
/* ------------------------------------------------------------------ */

const STAGES = [
  { spinDur: 1.2, need: "ccw" as const },
  { spinDur: 2.0, need: "cw" as const },
  { spinDur: 3.2, need: "ccw" as const },
];

export default function Level316({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stage, setStage] = useState(0);
  const [burning, setBurning] = useState<"cw" | "ccw" | null>(null);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [stable, setStable] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";
  const s = STAGES[Math.min(stage, STAGES.length - 1)];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fire = (side: "cw" | "ccw") => {
    if (doneRef.current || solved || stable) return;
    setBurning(side);
    timers.current.push(setTimeout(() => setBurning(null), 700));
    if (side === s.need) {
      sfx.whoosh();
      const ns = stage + 1;
      onProgress(0.3 + ns * 0.2);
      if (ns >= STAGES.length) {
        timers.current.push(setTimeout(() => {
          setStable(true);
          sfx.unlock();
        }, 500));
        timers.current.push(setTimeout(() => {
          onProgress(1);
          setDone(true);
          sfx.sparkle();
        }, 1600));
        timers.current.push(setTimeout(() => sfx.fanfare(), 2000));
        timers.current.push(setTimeout(() => onSolved(), 2600));
      } else {
        setStage(ns);
        sfx.tick();
      }
    } else {
      sfx.fail();
      setWrongFlash(true);
      timers.current.push(setTimeout(() => setWrongFlash(false), 600));
      onMistake({
        fa: "رانش باید مخالف جهت چرخش باشد؛ فلش‌ها را ببین!",
        en: "The thrust must oppose the spin; watch the arrows!",
      });
    }
  };

  const spinRunning = !stable && !done;
  const hl = (side: "cw" | "ccw") => hintPulse > 0 && !solved && !stable && side === s.need;

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 55%,#3A2B55 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "10%" }, { l: "24%", t: "18%" }, { l: "44%", t: "8%" }, { l: "62%", t: "20%" },
        { l: "80%", t: "12%" }, { l: "92%", t: "30%" }, { l: "10%", t: "72%" }, { l: "50%", t: "82%" }, { l: "86%", t: "76%" },
      ].map((st, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: st.l, top: st.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* spinning ship + spin arrows */}
      <div className="absolute" style={{ left: "28%", top: "16%", width: "44%", aspectRatio: "1 / 1" }}>
        {/* spin direction arrows */}
        {spinRunning && (
          <svg viewBox="0 0 200 200" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <g style={{ animation: `spin-${s.need === "cw" ? "cw" : "ccw"} ${s.spinDur * 2}s linear infinite`, transformOrigin: "100px 100px" }}>
              <path d="M100 12 L100 30" stroke="#FFD154" strokeWidth="7" strokeLinecap="round" />
              <path d="M100 12 L92 24 M100 12 L108 24" stroke="#FFD154" strokeWidth="7" strokeLinecap="round" fill="none" />
              <path d="M100 188 L100 170" stroke="#FFD154" strokeWidth="7" strokeLinecap="round" />
              <path d="M100 188 L92 176 M100 188 L108 176" stroke="#FFD154" strokeWidth="7" strokeLinecap="round" fill="none" />
            </g>
          </svg>
        )}
        {/* the ship itself */}
        <div
          className="absolute"
          style={{
            left: "25%",
            top: "25%",
            width: "50%",
            animation: spinRunning ? `spin-${s.need === "cw" ? "cw" : "ccw"} ${s.spinDur}s linear infinite` : undefined,
            filter: wrongFlash ? "drop-shadow(0 0 12px #EF5350)" : stable ? "drop-shadow(0 0 10px #66BB6A)" : undefined,
          }}
        >
          <svg viewBox="0 0 100 100" className="block w-full">
            <ellipse cx="50" cy="50" rx="44" ry="30" fill="#E8EAF0" stroke="#9E9E9E" strokeWidth="5" />
            <ellipse cx="50" cy="40" rx="14" ry="9" fill="#B3E5FC" stroke="#78909C" strokeWidth="3" />
            <circle cx="82" cy="56" r="5" fill="#EF5350" style={spinRunning ? { animation: "breathe .8s ease-in-out infinite" } : undefined} />
            <rect x="30" y="62" width="18" height="8" rx="4" fill="#78909C" />
            <rect x="54" y="62" width="18" height="8" rx="4" fill="#78909C" />
            {/* side thruster puffs */}
            {burning === "cw" && (
              <>
                <path d="M6 50 L18 44 M6 50 L18 56" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" style={{ animation: "pop-in .3s ease both" }} />
                <path d="M94 50 L82 44 M94 50 L82 56" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" style={{ animation: "pop-in .3s ease both" }} />
              </>
            )}
            {burning === "ccw" && (
              <>
                <path d="M10 42 L20 50 M10 58 L20 50" stroke="#B3E5FC" strokeWidth="6" strokeLinecap="round" style={{ animation: "pop-in .3s ease both" }} />
                <path d="M90 42 L80 50 M90 58 L80 50" stroke="#B3E5FC" strokeWidth="6" strokeLinecap="round" style={{ animation: "pop-in .3s ease both" }} />
              </>
            )}
            {stable && (
              <path d="M38 66 Q50 74 62 66" fill="none" stroke="#66BB6A" strokeWidth="4" strokeLinecap="round" />
            )}
          </svg>
        </div>
      </div>

      {/* RPM meter */}
      <div className="absolute flex items-center gap-2" style={{ left: "38%", top: "8%", width: "24%", height: "7%" }} aria-hidden>
        {STAGES.map((_, i) => (
          <div key={i} className="relative" style={{ flex: 1, height: "62%", background: "#1E1428", border: "2px solid #4E3A66", borderRadius: 8, overflow: "hidden" }}>
            <div
              style={{
                width: i < STAGES.length - 1 - stage ? "100%" : "0%",
                height: "100%",
                background: "#EF5350",
                transition: "width .6s ease",
              }}
            />
          </div>
        ))}
        <span className="absolute" style={{ left: "50%", bottom: "-58%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 900, color: "#B8A6D9", whiteSpace: "nowrap" }}>
          {fa ? "دور در دقیقه" : "RPM"}
        </span>
      </div>

      {/* thruster buttons */}
      <div className="absolute flex items-center justify-between" style={{ left: "20%", bottom: "12%", width: "60%" }}>
        <button
          onClick={() => fire("ccw")}
          disabled={solved || stable || done}
          aria-label={fa ? "رانشگر پادساعتگرد" : "counter-clockwise thruster"}
          className="relative block cursor-pointer border-none bg-transparent p-0"
          style={{ width: "18%", aspectRatio: "1 / 1", filter: hl("ccw") ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <circle cx="30" cy="30" r="26" fill="#B3E5FC" stroke="#5D8AA8" strokeWidth="4" />
            <path d="M30 16 A14 14 0 1 0 42 22" fill="none" stroke="#2E5A78" strokeWidth="5" strokeLinecap="round" />
            <path d="M42 22 L42 12 M42 22 L33 18" fill="none" stroke="#2E5A78" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="22" cy="20" rx="6" ry="4" fill="#FFF" opacity="0.5" />
          </svg>
        </button>
        <button
          onClick={() => fire("cw")}
          disabled={solved || stable || done}
          aria-label={fa ? "رانشگر ساعتگرد" : "clockwise thruster"}
          className="relative block cursor-pointer border-none bg-transparent p-0"
          style={{ width: "18%", aspectRatio: "1 / 1", filter: hl("cw") ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <circle cx="30" cy="30" r="26" fill="#F8BBD0" stroke="#B56576" strokeWidth="4" />
            <path d="M30 16 A14 14 0 1 1 18 22" fill="none" stroke="#8A3E4E" strokeWidth="5" strokeLinecap="round" />
            <path d="M18 22 L18 12 M18 22 L27 18" fill="none" stroke="#8A3E4E" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="38" cy="20" rx="6" ry="4" fill="#FFF" opacity="0.5" />
          </svg>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "چرخش متوقف شد!" : "Spin stopped!"
            : stable
              ? ""
              : fa ? "رانشگر مخالف فلش‌های چرخش را بزن." : "Tap the thruster opposite the spin arrows."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "سفینه آرام شد!" : "Ship stabilized!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#F8BBD0", "#FFD154", "#FFF59D"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
