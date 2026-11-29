"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 278 — No Elevator Here. DOCX: کدام ساختمان آسانسور ندارد؟ /    */
/* ساختمانی را انتخاب کن که هیچ نشانه‌ای از آسانسور یا درِ آن ندارد.     */
/* (Observe) Four buildings; three have a twin metal elevator door     */
/* with an ▲▼ call panel beside the entrance, the fourth has only a    */
/* wooden door and windows. Tap the elevator-less building → win.      */
/* Tapping a building with an elevator = mistake naming the clue.      */
/* Differs from L272 (operate a stuck elevator) and L274 (shop state): */
/* scanning four facades for the ABSENCE of a fixture.                 */
/* ------------------------------------------------------------------ */

type Bld = { wall: string; dark: string; hasElevator: boolean; floors: number };

const BUILDINGS: Bld[] = [
  { wall: "#F2B279", dark: "#8C5A2B", hasElevator: true, floors: 3 },
  { wall: "#9CCC65", dark: "#4E7A2E", hasElevator: true, floors: 3 },
  { wall: "#EC9BB4", dark: "#96405D", hasElevator: true, floors: 3 },
  { wall: "#E8C89A", dark: "#8C5A2B", hasElevator: false, floors: 3 },
];

export default function Level278({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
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

  const tapBuilding = (i: number) => {
    if (solved || doneRef.current || done) return;
    if (!BUILDINGS[i].hasElevator) {
      sfx.cheer();
      onProgress(0.9);
      timers.current.push(setTimeout(finish, 1000));
      return;
    }
    sfx.fail();
    onMistake({
      fa: "این ساختمان درِ فلزی دوقلو و فلش‌های آسانسور دارد.",
      en: "This building has the twin metal door and elevator arrows.",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFE7C4 0%,#FFF5E0 50%,#E0D0AC 100%)">
      {/* pavement */}
      <div className="absolute inset-x-0 bottom-0 h-[12%]" style={{ background: "#B7A98C", borderTop: "6px solid #8C7B5A" }} aria-hidden />

      {/* four buildings */}
      <div className="absolute inset-x-0" style={{ top: "7%", display: "flex", justifyContent: "center", gap: "3%", padding: "0 3%" }}>
        {BUILDINGS.map((b, i) => (
          <button
            key={i}
            onClick={() => tapBuilding(i)}
            disabled={solved || done}
            aria-label={fa ? `ساختمان ${i + 1}` : `building ${i + 1}`}
            className="block cursor-pointer"
            style={{
              width: "23%",
              border: "none",
              background: "transparent",
              padding: 0,
              filter: hintPulse > 0 && !solved && !b.hasElevator ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            }}
          >
            <svg viewBox="0 0 120 210" className="block w-full">
              {/* facade */}
              <rect x="4" y="10" width="112" height="192" rx="8" fill={b.wall} stroke={b.dark} strokeWidth="5" />
              {/* roof band */}
              <rect x="0" y="4" width="120" height="14" rx="6" fill={b.dark} />
              {/* windows per floor */}
              {[0, 1].map((f) =>
                [0, 1].map((c) => (
                  <rect key={`${f}-${c}`} x={14 + c * 50} y={30 + f * 42} width="34" height="30" rx="5" fill={f === 1 && c === 1 ? "#FFE9A8" : "#FFF7E8"} stroke={b.dark} strokeWidth="3.5" />
                ))
              )}
              {/* elevator door + panel */}
              {b.hasElevator ? (
                <g>
                  <rect x="66" y="118" width="44" height="60" rx="5" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
                  <line x1="88" y1="118" x2="88" y2="178" stroke="#546E7A" strokeWidth="4" />
                  <rect x="72" y="128" width="32" height="40" fill="none" stroke="#78909C" strokeWidth="2" />
                  {/* call panel with up/down arrows */}
                  <rect x="52" y="128" width="11" height="18" rx="3" fill="#FFB300" stroke="#8D5B00" strokeWidth="2.5" />
                  <polygon points="55,138 57.5,133 60,138" fill="#5D4037" />
                  <polygon points="55,142 57.5,147 60,142" fill="#5D4037" />
                </g>
              ) : (
                <g>
                  {/* regular wooden door only */}
                  <rect x="66" y="126" width="40" height="56" rx="6" fill="#8C5A2B" stroke="#5D3A17" strokeWidth="4" />
                  <circle cx="98" cy="156" r="3.4" fill="#FFD154" />
                  <rect x="12" y="126" width="34" height="30" rx="5" fill="#FFF7E8" stroke={b.dark} strokeWidth="3.5" />
                </g>
              )}
              {/* ground line */}
              <rect x="4" y="192" width="112" height="10" fill={b.dark} opacity="0.5" />
            </svg>
          </button>
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "این ساختمان آسانسور ندارد!"
              : "This building has no elevator!"
            : fa
              ? "به درهای فلزی دوقلو و فلش‌های بالای آن‌ها نگاه کن."
              : "Look for the twin metal doors and the arrow panels."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#EC407A", color: "#fff", border: "3px solid #96405D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "درست است!" : "Correct!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EC407A", "#FFD54F", "#9CCC65", "#D95F43"][i]} stroke="#96405D" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
