"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 222 — The Overheated Machine. DOCX: دستگاه بیش از حد گرم       */
/* شده است / فن را روشن کن و دریچه‌های مسدود را باز کن. (چندمرحله‌ای)    */
/* A hot machine sweats and steams: two vents are covered by crates     */
/* and the cooling fan is off. Open both vents (tap the crates) and     */
/* flip the fan switch — any order. Each step removes a heat wave.      */
/* All three done → breeze flows, the machine cools down, solved.       */
/* ------------------------------------------------------------------ */

export default function Level222({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [vents, setVents] = useState({ top: false, side: false });
  const [fanOn, setFanOn] = useState(false);
  const [done, setDone] = useState(false);
  const ventsRef = useRef({ top: false, side: false });
  const fanRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const heatLevel = (vents.top ? 0 : 1) + (vents.side ? 0 : 1) + (fanOn ? 0 : 1); // 3..0

  const checkWin = () => {
    if (doneRef.current) return;
    if (ventsRef.current.top && ventsRef.current.side && fanRef.current) {
      doneRef.current = true;
      sfx.unlock();
      onProgress(0.95);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(setTimeout(() => sfx.cheer(), 1700));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
    }
  };

  const openVent = (which: "top" | "side") => {
    if (solved || doneRef.current || ventsRef.current[which]) return;
    ventsRef.current = { ...ventsRef.current, [which]: true };
    setVents(ventsRef.current);
    sfx.click();
    onProgress(heatLevel === 3 ? 0.3 : 0.6);
    checkWin();
  };

  const toggleFan = () => {
    if (solved || doneRef.current || fanRef.current) return;
    fanRef.current = true;
    setFanOn(true);
    sfx.whoosh();
    onProgress(ventsRef.current.top && ventsRef.current.side ? 0.95 : 0.6);
    checkWin();
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3E0 0%,#FDE3C8 100%)">
      {/* the hot machine */}
      <div className="absolute" style={{ left: "16%", top: "12%", width: "46%" }} aria-hidden>
        <svg viewBox="0 0 240 190" className="block w-full">
          {/* heat waves — one fades per step */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${70 + i * 40} ${30 - i * 2} q6 -8 12 0 q6 8 12 0`}
              stroke={done ? "#B0BEC5" : "#EF5350"}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              opacity={done ? 0.3 : Math.max(0, heatLevel - i) * 0.4}
              style={{ transition: "opacity .8s ease, stroke .8s ease", animation: done ? undefined : "breathe 1.8s ease-in-out infinite" }}
            />
          ))}
          {/* body */}
          <rect x="30" y="44" width="180" height="112" rx="20" fill={done ? "#E8F5E9" : "#FFE9E2"} stroke={done ? "#43A047" : "#E05545"} strokeWidth="4" style={{ transition: "fill .8s ease, stroke .8s ease" }} />
          {/* face panel */}
          <circle cx="86" cy="86" r="10" fill={done ? "#66BB6A" : "#EF5350"} stroke="#3B2E5A" strokeWidth="3" style={{ transition: "fill .8s ease" }} />
          <rect x="120" y="80" width="52" height="12" rx="6" fill={done ? "#A5D6A7" : "#FFAB91"} stroke="#3B2E5A" strokeWidth="3" style={{ transition: "fill .8s ease" }} />
          {/* sweat drops while hot */}
          {!done && heatLevel > 0 && (
            <g fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2">
              <path d="M70 60 q4 7 0 12 q-4 -5 0 -12" style={{ animation: "drop-fall 1.2s 0s ease-in infinite" }} />
              <path d="M164 60 q4 7 0 12 q-4 -5 0 -12" style={{ animation: "drop-fall 1.2s .4s ease-in infinite" }} />
            </g>
          )}
          {/* left vent */}
          <g>
            <rect x="52" y="118" width="44" height="26" rx="7" fill="#37474F" stroke="#3B2E5A" strokeWidth="3" />
            {[0, 1, 2].map((i) => (
              <line key={i} x1="57" y1={124 + i * 7} x2="91" y2={124 + i * 7} stroke="#90A4AE" strokeWidth="3" strokeLinecap="round" />
            ))}
            {/* crate cover */}
            <g
              style={{
                transform: vents.top ? "translateX(34px) rotate(10deg)" : undefined,
                opacity: vents.top ? 0 : 1,
                transition: "transform .45s ease, opacity .45s ease",
                transformBox: "fill-box",
                transformOrigin: "center",
              }}
            >
              <rect x="48" y="114" width="52" height="34" rx="7" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="3.2" />
              <path d="M48 114 l52 34 M100 114 l-52 34" stroke="#3B2E5A" strokeWidth="3" opacity="0.6" />
            </g>
          </g>
          {/* right vent */}
          <g>
            <rect x="146" y="118" width="44" height="26" rx="7" fill="#37474F" stroke="#3B2E5A" strokeWidth="3" />
            {[0, 1, 2].map((i) => (
              <line key={i} x1="151" y1={124 + i * 7} x2="185" y2={124 + i * 7} stroke="#90A4AE" strokeWidth="3" strokeLinecap="round" />
            ))}
            <g
              style={{
                transform: vents.side ? "translateX(34px) rotate(-10deg)" : undefined,
                opacity: vents.side ? 0 : 1,
                transition: "transform .45s ease, opacity .45s ease",
                transformBox: "fill-box",
                transformOrigin: "center",
              }}
            >
              <rect x="142" y="114" width="52" height="34" rx="7" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="3.2" />
              <path d="M142 114 l52 34 M194 114 l-52 34" stroke="#3B2E5A" strokeWidth="3" opacity="0.6" />
            </g>
          </g>
          {/* feet */}
          <rect x="52" y="156" width="26" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="164" y="156" width="26" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          {/* cold puffs when done */}
          {done &&
            [0, 1].map((i) => (
              <path key={i} d={`M${110 + i * 26} 36 q-8 -8 0 -14 q8 -6 0 -12`} stroke="#4DD0E1" strokeWidth="3.4" fill="none" strokeLinecap="round" style={{ animation: `bob 1.8s ${i * 0.3}s ease-in-out infinite` }} />
            ))}
        </svg>
        {/* vent hit zones (top-left and top-right vents of the machine) */}
        <div
          onClick={() => openVent("top")}
          role="button"
          aria-label={fa ? "دریچهٔ اول" : "first vent"}
          className="absolute cursor-pointer"
          style={{ left: "16%", top: "56%", width: "28%", height: "26%", filter: hintPulse > 0 && !solved && !vents.top ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
        <div
          onClick={() => openVent("side")}
          role="button"
          aria-label={fa ? "دریچهٔ دوم" : "second vent"}
          className="absolute cursor-pointer"
          style={{ left: "56%", top: "56%", width: "28%", height: "26%", filter: hintPulse > 0 && !solved && !vents.side ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* breeze lines from the fan */}
      {fanOn && (
        <svg viewBox="0 0 120 80" className="pointer-events-none absolute" style={{ left: "58%", top: "40%", width: "14%" }} aria-hidden>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M8 ${20 + i * 20} h96`} stroke="#4DD0E1" strokeWidth="4" strokeLinecap="round" strokeDasharray="12 10" opacity="0.75" style={{ animation: `breathe 1.1s ${i * 0.15}s ease-in-out infinite` }} />
          ))}
        </svg>
      )}

      {/* cooling fan + switch */}
      <div className="absolute" style={{ right: "4%", top: "30%", width: "24%" }}>
        <div className="relative" aria-hidden>
          <svg viewBox="0 0 110 110" className="block w-full">
            <circle cx="55" cy="52" r="42" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
            <g style={fanOn ? { animation: "wobble .35s linear infinite", transformBox: "fill-box", transformOrigin: "center" } : undefined}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx="55" cy="30" rx="9" ry="17" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.6" transform={`rotate(${a} 55 52)`} />
              ))}
            </g>
            <circle cx="55" cy="52" r="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
            <circle cx="55" cy="52" r="30" fill="none" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.35" strokeDasharray="6 6" />
          </svg>
          {/* fan switch */}
          <button
            onClick={toggleFan}
            disabled={solved || fanOn}
            aria-label={fa ? "کلید فن" : "fan switch"}
            className="absolute left-1/2 -translate-x-1/2"
            style={{
              bottom: "-14%",
              width: "64%",
              padding: "7px 4px",
              background: fanOn ? "#66BB6A" : "#B0BEC5",
              color: "#fff",
              border: "3px solid #3B2E5A",
              borderRadius: 999,
              boxShadow: "0 3px 0 #3B2E5A",
              cursor: "pointer",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <span className="text-xs font-black">{fanOn ? (fa ? "فن روشن" : "fan on") : fa ? "کلید فن" : "fan switch"}</span>
          </button>
        </div>
        {/* steps counter */}
        <div className="mt-6 text-center text-xs font-black text-[#3B2E5A]" aria-hidden>
          {fa
            ? `کارهای مانده: ${num(heatLevel, lang)}`
            : `Tasks left: ${heatLevel}`}
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4DD0E1", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دستگاه خنک شد!" : "The machine cooled down!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DD0E1", "#FFD154", "#8BC34A", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
