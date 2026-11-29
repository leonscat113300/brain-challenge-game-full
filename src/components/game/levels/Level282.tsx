"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 282 — More Fuel. DOCX: کدام ماشین سوخت بیشتری دارد؟ /          */
/* سطح بنزین نمایشگر هر ماشین را مقایسه کن و بیشترین را انتخاب کن.      */
/* (مشاهده) Three cars at the station each show a fuel gauge (E–F      */
/* dial): red ≈ quarter, yellow ≈ half, green ≈ seven-eighths. Tap     */
/* the fullest car (green) → win. Tapping a lower car = mistake        */
/* telling to compare needles.                                         */
/* Differs from L210 (thermometers on lamps) and L258 (heights):       */
/* reading needle dials (E..F) and ranking three tanks.                */
/* ------------------------------------------------------------------ */

type CarDef = { body: string; dark: string; level: number; label: { fa: string; en: string } };

const CARS: CarDef[] = [
  { body: "#E2574C", dark: "#8C3229", level: 0.25, label: { fa: "قرمز", en: "Red" } },
  { body: "#FFB300", dark: "#8D5B00", level: 0.5, label: { fa: "زرد", en: "Yellow" } },
  { body: "#66BB6A", dark: "#2E7D32", level: 0.87, label: { fa: "سبز", en: "Green" } },
];

export default function Level282({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
  const [pumped, setPumped] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const tapCar = (i: number) => {
    if (solved || doneRef.current || done) return;
    if (CARS[i].level === Math.max(...CARS.map((c) => c.level))) {
      setPumped(true);
      sfx.cheer();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.coin(), 500));
      timers.current.push(setTimeout(finish, 1200));
      return;
    }
    sfx.fail();
    onMistake({
      fa: `عقربهٔ ماشین ${CARS[i].label.fa} پایین‌تر است؛ نمایشگرها را مقایسه کن.`,
      en: `The ${CARS[i].label.en} car's needle is lower; compare the gauges.`,
    });
  };

  const needleAngle = (level: number) => -60 + level * 120;

  return (
    <Scene bg="linear-gradient(180deg,#FFE3B3 0%,#FFF3DC 44%,#CFD8C2 100%)">
      {/* canopy */}
      <div className="absolute inset-x-0" style={{ top: "4%", height: "10%" }} aria-hidden>
        <svg viewBox="0 0 400 40" className="block h-full w-full">
          <rect x="10" y="4" width="380" height="26" rx="10" fill="#EC407A" stroke="#96405D" strokeWidth="4" />
          {[50, 150, 250, 350].map((x) => (
            <line key={x} x1={x} y1="6" x2={x} y2="28" stroke="#FCE4EC" strokeWidth="7" />
          ))}
          <rect x="52" y="30" width="12" height="10" fill="#96405D" />
          <rect x="192" y="30" width="12" height="10" fill="#96405D" />
          <rect x="332" y="30" width="12" height="10" fill="#96405D" />
        </svg>
      </div>

      {/* three cars with gauges */}
      <div className="absolute inset-x-0" style={{ top: "20%", display: "flex", justifyContent: "center", gap: "4%", padding: "0 5%" }}>
        {CARS.map((c, i) => (
          <button
            key={i}
            onClick={() => tapCar(i)}
            disabled={solved || done}
            aria-label={fa ? `ماشین ${c.label.fa}` : `${c.label.en} car`}
            className="block cursor-pointer"
            style={{
              width: "28%",
              border: "none",
              background: "transparent",
              padding: 0,
              filter: hintPulse > 0 && !solved && c.level === Math.max(...CARS.map((x) => x.level)) ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            }}
          >
            {/* fuel gauge */}
            <svg viewBox="0 0 120 74" className="block w-full">
              <rect x="4" y="4" width="112" height="66" rx="12" fill="#FFF7E8" stroke="#546E7A" strokeWidth="5" />
              <path d="M22 58 a38 38 0 0 1 76 0" fill="none" stroke="#B0BEC5" strokeWidth="8" strokeLinecap="round" />
              <path d="M22 58 a38 38 0 0 1 76 0" fill="none" stroke="#4CAF50" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c.level * 120} 200`} />
              <text x="16" y="70" fontSize="13" fontWeight="900" fill="#E2574C">E</text>
              <text x="96" y="70" fontSize="13" fontWeight="900" fill="#2E7D32">F</text>
              {/* needle */}
              <g transform={`rotate(${needleAngle(c.level)} 60 58)`}>
                <line x1="60" y1="58" x2="60" y2="26" stroke="#263238" strokeWidth="4.5" strokeLinecap="round" />
              </g>
              <circle cx="60" cy="58" r="6.5" fill="#546E7A" stroke="#263238" strokeWidth="3" />
            </svg>
            {/* car */}
            <svg viewBox="0 0 150 84" className="block w-full" style={{ marginTop: "2%" }}>
              <path d="M10 62 q4 -28 36 -30 l17 -15 q32 -6 62 0 l15 15 q28 4 30 28 l0 8 q-2 6 -8 6 l-130 0 q-9 0 -11 -6 z" fill={c.body} stroke={c.dark} strokeWidth="4.5" />
              <rect x="62" y="21" width="46" height="17" rx="7" fill="#FFF7E8" stroke={c.dark} strokeWidth="3" />
              <circle cx="40" cy="66" r="13" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
              <circle cx="112" cy="66" r="13" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
              <circle cx="40" cy="66" r="5" fill="#B0BEC5" />
              <circle cx="112" cy="66" r="5" fill="#B0BEC5" />
              <rect x="138" y="42" width="10" height="8" rx="3" fill="#FFD154" />
              {pumped && i === 2 && <circle cx="16" cy="46" r="6" fill="#FFF7E8" style={{ animation: "breathe 1s ease-in-out infinite" }} />}
            </svg>
          </button>
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5A32]">
          {done
            ? fa
              ? "این ماشین بیشترین بنزین را دارد!"
              : "This car has the most fuel!"
            : pumped
              ? ""
              : fa
                ? "عقربهٔ نمایشگر هر ماشین را با هم مقایسه کن."
                : "Compare the needles on each car's gauge."}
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
            <span className="text-sm font-black">{fa ? "باک پرتر!" : "Fullest tank!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#2E7D32", "#FFD54F", "#EC407A", "#FFB300"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
