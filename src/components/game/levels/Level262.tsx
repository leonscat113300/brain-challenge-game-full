"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 262 — The Metro Route. DOCX: کدام مسیر به ایستگاه مترو می‌رسد؟  */
/* / مسیر روی نقشه را از خیابان اصلی تا ورودی مترو دنبال کن. (منطق)     */
/* A transit map: three colored winding routes start at the main-square */
/* marker; two of them hit a red "no entry" cross mid-route, only the   */
/* green one reaches an M metro entrance cleanly. Tap that entrance →   */
/* the metro train arrives with the crowd cheering → win. Wrong         */
/* entrance = mistake naming the blocked route. Differs from other      */
/* trace/observation levels: three crossing lines with blockage marks.  */
/* ------------------------------------------------------------------ */

type Entrance = 1 | 2 | 3;
const CORRECT: Entrance = 2;
/** which entrance each route reaches: route A→1 (blocked), route B→2 (clean), route C→3 (blocked) */
const ROUTE_TO: Record<1 | 2 | 3, Entrance> = { 1: 1, 2: 2, 3: 3 };
const BLOCKED: Entrance[] = [1, 3];

export default function Level262({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [arrived, setArrived] = useState(false);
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

  const pick = (e: Entrance) => () => {
    if (solved || doneRef.current || arrived) return;
    if (e === CORRECT) {
      setArrived(true);
      sfx.whoosh();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 900));
      timers.current.push(setTimeout(finish, 1900));
      return;
    }
    sfx.fail();
    onMistake({
      fa: "مسیر این ورودی با علامت «توقف ممنوع» روبه‌رو می‌شود؛ خط دیگر را دنبال کن!",
      en: "This entrance's route hits a “no entry” cross; follow the other line!",
    });
  };

  const highlightEntrance = hintPulse > 0 && !solved && !done ? CORRECT : -1;

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#E0D8EE 100%)">
      {/* map card */}
      <div className="absolute" style={{ left: "8%", top: "10%", width: "84%", height: "58%" }} aria-hidden>
        <svg viewBox="0 0 420 260" className="block h-full w-full">
          {/* paper */}
          <rect x="4" y="4" width="412" height="252" rx="18" fill="#FFFDF7" stroke="#6D4C41" strokeWidth="4.5" />
          {/* streets (light gray grid) */}
          <line x1="20" y1="70" x2="400" y2="70" stroke="#E0DCD4" strokeWidth="8" />
          <line x1="20" y1="130" x2="400" y2="130" stroke="#E0DCD4" strokeWidth="8" />
          <line x1="20" y1="190" x2="400" y2="190" stroke="#E0DCD4" strokeWidth="8" />
          <line x1="110" y1="14" x2="110" y2="246" stroke="#E0DCD4" strokeWidth="8" />
          <line x1="210" y1="14" x2="210" y2="246" stroke="#E0DCD4" strokeWidth="8" />
          <line x1="310" y1="14" x2="310" y2="246" stroke="#E0DCD4" strokeWidth="8" />

          {/* route A (red): main square → top → entrance 1; blocked */}
          <path d="M40 216 q-10 -80 70 -146 q60 -46 120 0 q30 24 84 24" fill="none" stroke="#EF5350" strokeWidth="9" strokeLinecap="round" />
          {/* route B (green): main square → zigzag → entrance 2; clean */}
          <path d="M40 216 q90 40 150 -10 q54 -44 160 -44 q30 0 56 24" fill="none" stroke="#66BB6A" strokeWidth="9" strokeLinecap="round" />
          {/* route C (orange): main square → bottom → entrance 3; blocked */}
          <path d="M40 216 q40 34 100 26 q80 -12 130 6 q50 18 96 -6" fill="none" stroke="#F2A33C" strokeWidth="9" strokeLinecap="round" />

          {/* main square marker */}
          <circle cx="40" cy="216" r="14" fill="#37474F" stroke="#263238" strokeWidth="4" />
          <circle cx="40" cy="216" r="6" fill="#FFF" />
          <text x="40" y="246" textAnchor="middle" fontSize="12" fontWeight="900" fill="#37474F">
            {fa ? "میدان اصلی" : "main sq."}
          </text>

          {/* no-entry crosses */}
          <g>
            <g transform="translate(292 92)">
              <circle cx="0" cy="0" r="16" fill="#FFF" stroke="#D32F2F" strokeWidth="4" />
              <line x1="-9" y1="-9" x2="9" y2="9" stroke="#D32F2F" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="9" y1="-9" x2="-9" y2="9" stroke="#D32F2F" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <text x="292" y="128" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#D32F2F">
              {fa ? "توقف ممنوع" : "no entry"}
            </text>
            <g transform="translate(232 236)">
              <circle cx="0" cy="0" r="16" fill="#FFF" stroke="#D32F2F" strokeWidth="4" />
              <line x1="-9" y1="-9" x2="9" y2="9" stroke="#D32F2F" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="9" y1="-9" x2="-9" y2="9" stroke="#D32F2F" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <text x="232" y="258" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#D32F2F">
              {fa ? "توقف ممنوع" : "no entry"}
            </text>
          </g>

          {/* metro entrances */}
          {([1, 2, 3] as Entrance[]).map((e, i) => {
            const x = 372;
            const y = 96 + i * 62;
            return (
              <g key={e}>
                <rect x={x - 22} y={y - 22} width="44" height="44" rx="10" fill={e === CORRECT && (arrived || done) ? "#C8F7DC" : "#455A64"} stroke="#263238" strokeWidth="4" />
                <text x={x} y={y + 8} textAnchor="middle" fontSize="22" fontWeight="900" fill="#FFF">
                  M
                </text>
                <text x={x} y={y + 36} textAnchor="middle" fontSize="11" fontWeight="900" fill="#546E7A">
                  {fa ? ["ورودی ۱", "ورودی ۲", "ورودی ۳"][i] : `entrance ${e}`}
                </text>
              </g>
            );
          })}

          {/* arriving train strip */}
          {arrived && !done && (
            <g style={{ animation: "slide-up .6s ease both" }}>
              <rect x="120" y="112" width="120" height="36" rx="12" fill="#66BB6A" stroke="#263238" strokeWidth="4" />
              <rect x="132" y="120" width="22" height="18" rx="4" fill="#E8F5E9" />
              <rect x="160" y="120" width="22" height="18" rx="4" fill="#E8F5E9" />
              <circle cx="142" cy="152" r="7" fill="#37474F" />
              <circle cx="216" cy="152" r="7" fill="#37474F" />
            </g>
          )}
        </svg>

        {/* entrance tap zones */}
        {([1, 2, 3] as Entrance[]).map((e, i) => (
          <button
            key={e}
            onClick={pick(e)}
            disabled={solved || done || arrived}
            aria-label={fa ? `ورودی مترو ${fa ? ["۱", "۲", "۳"][i] : e}` : `metro entrance ${e}`}
            className="absolute cursor-pointer rounded-2xl"
            style={{
              left: `${((372 - 30) / 420) * 100}%`,
              top: `${((96 + i * 62 - 26) / 260) * 100}%`,
              width: `${(60 / 420) * 100}%`,
              height: `${(52 / 260) * 100}%`,
              background: "transparent",
              border: "none",
              filter: highlightEntrance === e ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          />
        ))}
      </div>

      {/* waiting crowd */}
      <div className="absolute" style={{ left: "12%", top: "74%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 110 60" className="block w-full" style={{ animation: "breathe 1.8s ease-in-out infinite" }}>
          <circle cx="26" cy="26" r="12" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="14" y="40" width="24" height="18" rx="7" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="70" cy="30" r="11" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="58" y="42" width="24" height="16" rx="7" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A3B52]">
          {arrived || done
            ? fa
              ? "مسیر درست به ورودی ۲ رسید؛ مترو ایستاد!"
              : "The clean route reached entrance 2 — metro arrived!"
            : fa
              ? "خط‌ها را از میدان اصلی دنبال کن؛ «توقف ممنوع»ها را دور بزن."
              : "Trace the lines from the main square; avoid the “no entry” marks."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #2E7D32", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "به مترو رسیدند!" : "They reached the metro!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#66BB6A", "#F2A33C", "#EF5350", "#7E57C2"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
