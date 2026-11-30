"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 320 — The Ice Planet. DOCX: سیاره یخی در حال ذوب شدن است /      */
/* دستگاه خنک‌کننده را روشن کن و دریچه گرما را ببند. (چندمرحله‌ای)       */
/* An ice planet melts: puddle grows, drips fall. Panel with three      */
/* controls: (1) heat valve wheel — tap to rotate shut (red→green),     */
/* (2) cooler switch — tap to flip on, (3) freeze hold-button — only    */
/* active when both done; press & hold fills the freeze meter (~1.6s).  */
/* Holding early = mistake nudge. Meter full → planet refreezes,        */
/* snowflakes → win. Valve & switch order is free; button is last.      */
/* Differs from L308 (find leak then its valve) and L305 (aim charge):  */
/* an order-agnostic two-prerequisite machine with a hold-to-fill step. */
/* ------------------------------------------------------------------ */

export default function Level320({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [valveClosed, setValveClosed] = useState(false);
  const [coolerOn, setCoolerOn] = useState(false);
  const [freeze, setFreeze] = useState(0);
  const [holding, setHolding] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [done, setDone] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const ready = valveClosed && coolerOn;

  const stopHold = () => {
    if (holdTimer.current) {
      clearInterval(holdTimer.current);
      holdTimer.current = null;
    }
    setHolding(false);
  };

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    if (holdTimer.current) clearInterval(holdTimer.current);
  }, []);

  const startHold = () => {
    if (doneRef.current || solved || frozen) return;
    if (!ready) {
      sfx.fail();
      onMistake({
        fa: "اول دریچهٔ گرما را ببند و خنک‌کننده را روشن کن!",
        en: "First close the heat valve and switch on the cooler!",
      });
      return;
    }
    setHolding(true);
    sfx.tick();
    holdTimer.current = setInterval(() => {
      setFreeze((f) => {
        const nf = Math.min(1, f + 0.06);
        if (nf >= 1 && !doneRef.current) {
          stopHold();
          doneRef.current = true;
          setFrozen(true);
          sfx.unlock();
          timers.current.push(setTimeout(() => sfx.sparkle(), 500));
          timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 1800)
          );
        }
        return nf;
      });
    }, 100);
  };

  const closeValve = () => {
    if (doneRef.current || solved || valveClosed || frozen) return;
    setValveClosed(true);
    sfx.unlock();
    onProgress(0.3);
  };

  const flipCooler = () => {
    if (doneRef.current || solved || coolerOn || frozen) return;
    setCoolerOn(true);
    sfx.click();
    onProgress(0.6);
  };

  const hl = (target: "valve" | "cool" | "hold") => {
    if (hintPulse <= 0 || solved || done || frozen) return false;
    if (target === "valve") return !valveClosed;
    if (target === "cool") return valveClosed && !coolerOn;
    return ready;
  };

  return (
    <Scene bg="linear-gradient(180deg,#12283A 0%,#1E3A50 55%,#12283A 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "8%" }, { l: "26%", t: "14%" }, { l: "48%", t: "9%" }, { l: "66%", t: "16%" }, { l: "88%", t: "10%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* melting → frozen planet */}
      <div className="absolute" style={{ left: "10%", top: "14%", width: "34%" }}>
        <svg viewBox="0 0 120 120" className="block w-full" style={done ? { animation: "breathe 1.6s ease-in-out infinite" } : undefined}>
          <circle cx="60" cy="60" r="46" fill={frozen ? "#A9DCF5" : "#7FB8D9"} stroke={frozen ? "#5A9BC4" : "#5A88A8"} strokeWidth="5" />
          <ellipse cx="44" cy="44" rx="18" ry="12" fill={frozen ? "#E2F4FF" : "#A9D4EA"} opacity="0.9" />
          {!frozen && <circle cx="74" cy="70" r="12" fill="#5A88A8" opacity="0.65" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />}
          {/* ice sparkles */}
          {[
            { x: 34, y: 62 }, { x: 84, y: 44 }, { x: 60, y: 84 },
          ].map((p, i) => (
            <path key={i} d={`M${p.x} ${p.y - 7} L${p.x + 2.2} ${p.y - 2.2} L${p.x + 7} ${p.y} L${p.x + 2.2} ${p.y + 2.2} L${p.x} ${p.y + 7} L${p.x - 2.2} ${p.y + 2.2} L${p.x - 7} ${p.y} L${p.x - 2.2} ${p.y - 2.2} Z`} fill={frozen ? "#FFF" : "#C7E6F7"} style={{ animation: `breathe ${1 + i * 0.25}s ${i * 0.2}s ease-in-out infinite`, transformOrigin: `${p.x}px ${p.y}px` }} />
          ))}
        </svg>
        {/* melt puddle + drips */}
        {!frozen && !done && (
          <>
            <div className="pointer-events-none absolute" style={{ left: "18%", right: "18%", bottom: "-8%", height: "9%", background: "#7FB8D9", borderRadius: "50%", opacity: 0.7, animation: "breathe 1.6s ease-in-out infinite" }} aria-hidden />
            {[0, 1, 2].map((i) => (
              <svg key={i} viewBox="0 0 10 14" className="pointer-events-none absolute" style={{ left: `${36 + i * 10}%`, bottom: "4%", width: "6%", animation: `confetti-fall ${1.2 + i * 0.3}s ${i * 0.4}s ease-in infinite` }} aria-hidden>
                <path d="M5 0 Q8 6 5 11 Q2 6 5 0" fill="#A9DCF5" />
              </svg>
            ))}
            {/* heat waves */}
            <div className="pointer-events-none absolute" style={{ left: "0%", right: "0%", top: "-12%", height: "12%" }} aria-hidden>
              <svg viewBox="0 0 120 20" className="h-full w-full">
                <path d="M6 16 Q16 4 26 16" fill="none" stroke="#EF5350" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
                <path d="M46 16 Q56 4 66 16" fill="none" stroke="#EF5350" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
                <path d="M86 16 Q96 4 106 16" fill="none" stroke="#EF5350" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
              </svg>
            </div>
          </>
        )}
        {frozen && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <svg key={i} viewBox="0 0 14 14" className="pointer-events-none absolute" style={{ left: `${-4 + i * 26}%`, top: "-14%", width: "8%", animation: `confetti-fall 1.6s ${i * 0.25}s ease-in forwards` }} aria-hidden>
                <path d="M7 0 L8.4 5.6 L14 7 L8.4 8.4 L7 14 L5.6 8.4 L0 7 L5.6 5.6 Z" fill="#FFF" />
              </svg>
            ))}
          </>
        )}
      </div>

      {/* control panel */}
      <div className="absolute" style={{ left: "52%", top: "18%", width: "42%", height: "64%", background: "#2B3A48", borderRadius: 16, border: "4px solid #78909C" }}>
        {/* heat valve */}
        <button
          onClick={closeValve}
          disabled={solved || valveClosed || frozen || done}
          aria-label={fa ? "دریچهٔ گرما" : "heat valve"}
          className="absolute block cursor-pointer border-none bg-transparent p-0"
          style={{ left: "7%", top: "8%", width: "26%", aspectRatio: "1 / 1", filter: hl("valve") ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <circle cx="30" cy="30" r="24" fill={valveClosed ? "#66BB6A" : "#EF5350"} stroke={valveClosed ? "#3E8E44" : "#B23B39"} strokeWidth="4" />
            <g style={{ transition: "transform .5s ease", transformOrigin: "30px 30px", transform: valveClosed ? "rotate(90deg)" : "rotate(0deg)" }}>
              <line x1="30" y1="10" x2="30" y2="50" stroke="#FFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="10" y1="30" x2="50" y2="30" stroke="#FFF" strokeWidth="5" strokeLinecap="round" />
            </g>
            <circle cx="30" cy="30" r="6" fill="#37474F" />
          </svg>
        </button>
        <span className="absolute" style={{ left: "4%", top: "38%", width: "32%", fontSize: 9, fontWeight: 900, color: "#B0BEC5", textAlign: "center" }} aria-hidden>
          {fa ? "دریچهٔ گرما" : "heat valve"}
        </span>

        {/* cooler switch */}
        <button
          onClick={flipCooler}
          disabled={solved || coolerOn || frozen || done}
          aria-label={fa ? "سوئیچ خنک‌کننده" : "cooler switch"}
          className="absolute block cursor-pointer border-none bg-transparent p-0"
          style={{ left: "58%", top: "8%", width: "26%", aspectRatio: "1 / 1", filter: hl("cool") ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <rect x="8" y="14" width="44" height="32" rx="10" fill={coolerOn ? "#66BB6A" : "#455A64"} stroke="#37474F" strokeWidth="4" />
            <circle cx={coolerOn ? 38 : 22} cy="30" r="11" fill={coolerOn ? "#FFF3D6" : "#B0BEC5"} style={{ transition: "cx .25s ease" }} />
            <text x={coolerOn ? 20 : 40} y="35" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFF" style={{ transition: "x .25s ease" }}>
              {coolerOn ? "❄" : "○"}
            </text>
          </svg>
        </button>
        <span className="absolute" style={{ left: "55%", top: "38%", width: "34%", fontSize: 9, fontWeight: 900, color: "#B0BEC5", textAlign: "center" }} aria-hidden>
          {fa ? "خنک‌کننده" : "cooler"}
        </span>

        {/* freeze meter */}
        <div className="absolute" style={{ left: "7%", top: "58%", width: "40%", height: "12%" }} aria-hidden>
          <div className="absolute inset-0" style={{ background: "#1E2A34", border: "2px solid #455A64", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ width: `${freeze * 100}%`, height: "100%", background: "linear-gradient(90deg,#7FCB8F,#B3E5FC)", transition: "width .1s linear" }} />
          </div>
          <span className="absolute" style={{ left: "50%", bottom: "-38%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 900, color: "#B0BEC5", whiteSpace: "nowrap" }}>
            {fa ? "یخ‌زدنی" : "freeze"}
          </span>
        </div>

        {/* freeze hold button */}
        <button
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          disabled={solved || frozen || done}
          aria-label={fa ? "دکمهٔ یخ‌زدنی، نگه دار" : "hold the freeze button"}
          className="absolute block cursor-pointer border-none bg-transparent p-0"
          style={{
            left: "56%", top: "52%", width: "30%", aspectRatio: "1 / 1",
            filter: hl("hold") ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            opacity: holding ? 0.8 : 1,
          }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <circle cx="30" cy="30" r="26" fill={ready ? "#7FCB8F" : "#607D8B"} stroke={ready ? "#3E7E50" : "#455A64"} strokeWidth="4" style={{ animation: holding ? "breathe .4s ease-in-out infinite" : undefined }} />
            <path d="M30 12 L33 22 L43 24 L35.5 31 L38 41 L30 35.5 L22 41 L24.5 31 L17 24 L27 22 Z" fill={ready ? "#FFF" : "#37474F"} />
          </svg>
        </button>
        <span className="absolute" style={{ left: "54%", top: "82%", width: "34%", fontSize: 9, fontWeight: 900, color: "#B0BEC5", textAlign: "center" }} aria-hidden>
          {fa ? "نگه دار" : "hold"}
        </span>
        <span className="absolute" style={{ left: "4%", top: "82%", width: "40%", fontSize: 9, fontWeight: 900, color: "#B0BEC5", textAlign: "center" }} aria-hidden>
          {fa ? "متر یخ" : "freeze meter"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سیاره دوباره یخ زد!" : "The planet refroze!"
            : frozen
              ? ""
              : fa ? "دریچه را ببند، خنک‌کننده را روشن کن، بعد دکمهٔ یخ را نگه دار." : "Close the valve, switch the cooler on, then hold the freeze button."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7FCB8F", color: "#1E4B2C", border: "3px solid #3E7E50", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "نجات یخی!" : "Icy rescue!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#A9DCF5", "#FFF", "#7FCB8F"][i]} stroke="#3E7E50" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
