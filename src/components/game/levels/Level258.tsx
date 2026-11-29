"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 258 — The Taller Building. DOCX: کدام ساختمان بلندتر است؟ /     */
/* ساختمان‌ها را از روی خط پایه مقایسه کن؛ ارتفاع پشت‌بام را معیار قرار  */
/* بده. (مقایسه) Three buildings on screen; the middle one sits on a    */
/* LOWER ledge so its raw screen position looks tallest, but measured   */
/* from the shared street baseline (dashed line) the FIRST building is  */
/* the tallest. Tap the truly-tallest → win; traps = mistakes.          */
/* Differs from L226 (clocks) / L238 (volume): spatial baseline trick.  */
/* ------------------------------------------------------------------ */

/* baseline y in viewBox units; roof heights measured from baseline */
const BASELINE = 210;
const BUILDINGS = [
  { id: 0, roofY: 60, baseY: BASELINE, x: 30, w: 88, color: "#EF6C00", antenna: false }, // rooftop 150 above baseline → TALLEST
  { id: 1, roofY: 76, baseY: BASELINE, x: 140, w: 88, color: "#66BB6A", antenna: true }, // rooftop 134 + tall antenna = visual trap
  { id: 2, roofY: 120, baseY: BASELINE, x: 250, w: 88, color: "#4DB6AC", antenna: false }, // rooftop 90 → clearly shorter
];

export default function Level258({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  const pick = (id: number) => () => {
    if (solved || doneRef.current) return;
    if (id === 0) {
      sfx.chime();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.coin(), 350));
      timers.current.push(setTimeout(finish, 1400));
      return;
    }
    sfx.fail();
    onMistake(
      id === 1
        ? {
            fa: "این ساختمان روی تپهٔ پایین‌تر است؛ پایه‌اش از خط خیابان پایین‌تر است!",
            en: "This building stands on a lower ledge; its base is below the street line!",
          }
        : {
            fa: "پشت‌بام این ساختمان به خط خیابان نزدیک‌تر است؛ کوتاه‌تر است.",
            en: "This roof sits closer to the street line; it is shorter.",
          }
    );
  };

  const highlightBuilding = hintPulse > 0 && !solved && !done ? 0 : -1;

  return (
    <Scene bg="linear-gradient(180deg,#FFF8E1 0%,#F7ECD0 100%)">
      <div className="absolute" style={{ left: "8%", top: "8%", width: "84%", height: "70%" }} aria-hidden>
        <svg viewBox="0 0 380 300" className="block h-full w-full">
          {/* sky labels */}
          <text x="300" y="26" textAnchor="middle" fontSize="14" fontWeight="900" fill="#8D6E63">
            {fa ? "از خط پایه مقایسه کن!" : "Compare from the baseline!"}
          </text>

          {/* buildings */}
          {BUILDINGS.map((b) => {
            const h = BASELINE - b.roofY;
            return (
              <g key={b.id}>
                {/* antenna on the trap building (does NOT count as rooftop) */}
                {b.antenna && (
                  <g>
                    <line x1={b.x + b.w / 2} y1={b.roofY - 12} x2={b.x + b.w / 2} y2={b.roofY - 62} stroke="#37474F" strokeWidth="5" strokeLinecap="round" />
                    <circle cx={b.x + b.w / 2} cy={b.roofY - 64} r="6" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" style={{ animation: "breathe 1.2s ease-in-out infinite", transformOrigin: `${b.x + b.w / 2}px ${b.roofY - 64}px` }} />
                  </g>
                )}
                {/* building body */}
                <rect x={b.x} y={b.roofY} width={b.w} height={b.baseY - b.roofY} rx="8" fill={b.color} stroke="#3B2E5A" strokeWidth="4.5" />
                {/* rooftop */}
                <rect x={b.x - 6} y={b.roofY - 12} width={b.w + 12} height="14" rx="6" fill="#37474F" stroke="#3B2E5A" strokeWidth="4" />
                {/* windows */}
                {[0, 1].map((c) =>
                  [0, 1, 2].map((r) => {
                    const wy = b.roofY + 18 + r * 42;
                    if (wy + 24 > b.baseY - 6) return null;
                    return <rect key={`${c}${r}`} x={b.x + 12 + c * (b.w / 2 + 2)} y={wy} width={b.w / 2 - 22} height="26" rx="5" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3" opacity="0.9" />;
                  })
                )}
              </g>
            );
          })}

          {/* street baseline (dashed) */}
          <line x1="8" y1={BASELINE} x2="372" y2={BASELINE} stroke="#D84315" strokeWidth="4" strokeDasharray="14 10" />
          <text x="8" y={BASELINE - 10} fontSize="13" fontWeight="900" fill="#D84315">
            {fa ? "خط خیابان" : "street line"}
          </text>

          {/* roof height measurement for winner when solved */}
          {done && (
            <g>
              <line x1="74" y1={BUILDINGS[0].roofY} x2="74" y2={BASELINE} stroke="#2E7D32" strokeWidth="4" />
              <path d={`M66 ${BUILDINGS[0].roofY + 8} l8 -8 8 8`} fill="none" stroke="#2E7D32" strokeWidth="4" strokeLinecap="round" />
              <text x="86" y={BASELINE - 8} fontSize="14" fontWeight="900" fill="#2E7D32">
                {fa ? "بلندترین!" : "tallest!"}
              </text>
            </g>
          )}
        </svg>

        {/* building tap zones */}
        {BUILDINGS.map((b) => (
          <button
            key={b.id}
            onClick={pick(b.id)}
            disabled={solved || done}
            aria-label={fa ? `ساختمان ${b.id + 1}` : `building ${b.id + 1}`}
            className="absolute cursor-pointer rounded-2xl"
            style={{
              left: `${(b.x / 380) * 100}%`,
              top: `${((b.roofY - 14) / 300) * 100}%`,
              width: `${(b.w / 380) * 100}%`,
              height: `${((b.baseY - b.roofY + 14) / 300) * 100}%`,
              background: "transparent",
              border: "none",
              filter: highlightBuilding === b.id ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          />
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {fa ? "پشت‌بامِ کدام ساختمان از خط خیابان بالاتر است؟" : "Which rooftop rises highest above the street line?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#EF6C00", color: "#fff", border: "3px solid #BF360C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مقایسه درست؛ ساختمان اول بلندتر است!" : "Correct — the first building is tallest!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF6C00", "#FFD54F", "#66BB6A", "#4DB6AC"][i]} stroke="#BF360C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
