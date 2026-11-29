"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 254 — The Right Taxi. DOCX: کدام تاکسی مسافر را به مقصد        */
/* می‌رساند؟ / تاکسی‌ای را انتخاب کن که مسیرش با نشانی روی نقشه          */
/* هماهنگ است. (مشاهده نقشه) An address card shows the destination      */
/* (library = book icon). Three taxis each carry a mini route card      */
/* whose polyline ends at a different landmark: hospital, school,       */
/* library. Tapping the taxi whose route ends at the library sends it   */
/* off with the passenger → win; wrong taxis get teaching mistakes.     */
/* ------------------------------------------------------------------ */

const LANDMARKS = ["hospital", "school", "library"] as const;
type Landmark = (typeof LANDMARKS)[number];

const FA_NAME: Record<Landmark, string> = { hospital: "بیمارستان", school: "مدرسه", library: "کتابخانه" };
const EN_NAME: Record<Landmark, string> = { hospital: "hospital", school: "school", library: "library" };

/** each taxi's route ends at this landmark */
const TAXI_ROUTES: Landmark[] = ["hospital", "library", "school"];
const CORRECT = TAXI_ROUTES.indexOf("library");

export default function Level254({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [leaving, setLeaving] = useState<number | null>(null);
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

  const pick = (i: number) => () => {
    if (solved || doneRef.current || leaving !== null) return;
    if (TAXI_ROUTES[i] === "library") {
      setLeaving(i);
      sfx.whoosh();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 800));
      timers.current.push(setTimeout(finish, 1700));
      return;
    }
    sfx.fail();
    onMistake({
      fa: `مسیر این تاکسی به ${FA_NAME[TAXI_ROUTES[i]]} می‌رسد، نه کتابخانه!`,
      en: `This taxi's route ends at the ${EN_NAME[TAXI_ROUTES[i]]}, not the library!`,
    });
  };

  const highlightTaxi = hintPulse > 0 && !solved && !done ? CORRECT : -1;

  /* module-level style helper: landmark icon */
  const LandmarkIcon = ({ kind, x, y }: { kind: Landmark; x: number; y: number }) => {
    if (kind === "hospital") {
      return (
        <g transform={`translate(${x - 14} ${y - 14})`}>
          <rect x="0" y="0" width="28" height="28" rx="6" fill="#E8F5E9" stroke="#2E7D32" strokeWidth="3" />
          <rect x="11" y="6" width="6" height="16" fill="#EF5350" />
          <rect x="6" y="11" width="16" height="6" fill="#EF5350" />
        </g>
      );
    }
    if (kind === "school") {
      return (
        <g transform={`translate(${x - 15} ${y - 14})`}>
          <rect x="0" y="8" width="30" height="20" rx="4" fill="#FFF3DC" stroke="#B8860B" strokeWidth="3" />
          <path d="M0 8 L15 0 L30 8" fill="none" stroke="#B8860B" strokeWidth="3" />
          <rect x="12" y="16" width="6" height="12" fill="#8D6E63" />
        </g>
      );
    }
    return (
      <g transform={`translate(${x - 14} ${y - 15})`}>
        <rect x="0" y="0" width="28" height="30" rx="4" fill="#F3E5F5" stroke="#6A1B9A" strokeWidth="3" />
        <rect x="5" y="6" width="18" height="3.6" rx="2" fill="#6A1B9A" />
        <rect x="5" y="13" width="18" height="3.6" rx="2" fill="#9575CD" />
        <rect x="5" y="20" width="12" height="3.6" rx="2" fill="#9575CD" />
      </g>
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF8E1 0%,#F6E9C8 100%)">
      {/* address card */}
      <div className="absolute" style={{ left: "22%", top: "7%", width: "56%" }} aria-hidden>
        <svg viewBox="0 0 220 84" className="block w-full">
          <rect x="4" y="4" width="212" height="76" rx="16" fill="#FFF" stroke="#EF6C00" strokeWidth="4.5" />
          <circle cx="44" cy="42" r="26" fill="#FFF3E0" stroke="#EF6C00" strokeWidth="3.5" />
          <g transform="translate(30 24)">
            <rect x="0" y="4" width="28" height="34" rx="4" fill="#F3E5F5" stroke="#6A1B9A" strokeWidth="3" />
            <rect x="4" y="10" width="20" height="4" rx="2" fill="#6A1B9A" />
            <rect x="4" y="18" width="20" height="4" rx="2" fill="#9575CD" />
            <rect x="4" y="26" width="14" height="4" rx="2" fill="#9575CD" />
          </g>
          <text x="142" y="38" textAnchor="middle" fontSize="15" fontWeight="900" fill="#E65100">
            {fa ? "مقصد: کتابخانه" : "Destination: Library"}
          </text>
          <text x="142" y="60" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8D6E63">
            {fa ? "کارت هر تاکسی را مطابق کن" : "match each taxi's route card"}
          </text>
        </svg>
      </div>

      {/* taxis + route cards */}
      <div className="absolute" style={{ left: "5%", top: "30%", width: "90%", height: "46%" }} aria-hidden>
        <svg viewBox="0 0 440 210" className="block h-full w-full">
          {[0, 1, 2].map((i) => {
            const cx = 76 + i * 144;
            return (
              <g key={i}>
                {/* route card */}
                <rect x={cx - 58} y="6" width="116" height="92" rx="12" fill="#FFF" stroke="#B0BEC5" strokeWidth="3.5" />
                {/* mini streets */}
                <line x1={cx - 44} y1="30" x2={cx + 44} y2="30" stroke="#E0E0E0" strokeWidth="5" />
                <line x1={cx - 44} y1="60" x2={cx + 44} y2="60" stroke="#E0E0E0" strokeWidth="5" />
                <line x1={cx - 22} y1="16" x2={cx - 22} y2="88" stroke="#E0E0E0" strokeWidth="5" />
                <line x1={cx + 22} y1="16" x2={cx + 22} y2="88" stroke="#E0E0E0" strokeWidth="5" />
                {/* route polyline: from bottom-left corner to its landmark */}
                {TAXI_ROUTES[i] === "hospital" && (
                  <>
                    <path d={`M${cx - 36} 84 L${cx - 36} 60 L${cx - 10} 60`} fill="none" stroke="#E57373" strokeWidth="5" strokeLinecap="round" />
                    <LandmarkIcon kind="hospital" x={cx + 4} y={60} />
                  </>
                )}
                {TAXI_ROUTES[i] === "library" && (
                  <>
                    <path d={`M${cx - 36} 84 L${cx - 36} 30 L${cx - 4} 30 L${cx - 4} 18`} fill="none" stroke="#7E57C2" strokeWidth="5" strokeLinecap="round" />
                    <LandmarkIcon kind="library" x={cx + 10} y={18} />
                  </>
                )}
                {TAXI_ROUTES[i] === "school" && (
                  <>
                    <path d={`M${cx - 36} 84 L${cx + 22} 84 L${cx + 22} 60`} fill="none" stroke="#F2A33C" strokeWidth="5" strokeLinecap="round" />
                    <LandmarkIcon kind="school" x={cx + 22} y={44} />
                  </>
                )}
                {/* start dot */}
                <circle cx={cx - 36} cy={84} r="5" fill="#37474F" />
                {/* taxi body */}
                <g transform={`translate(${cx - 44} ${118})`}>
                  <rect x="0" y="14" width="88" height="34" rx="12" fill={leaving === i ? "#FFD54F" : "#FFCA28"} stroke="#263238" strokeWidth="4.5" />
                  <path d="M18 14 l12 -14 h28 l12 14 Z" fill="#FFE082" stroke="#263238" strokeWidth="4" />
                  <rect x="30" y="0" width="16" height="8" rx="3" fill="#37474F" />
                  <circle cx="20" cy="50" r="11" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
                  <circle cx="68" cy="50" r="11" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
                  <text x="44" y="37" textAnchor="middle" fontSize="13" fontWeight="900" fill="#37474F">
                    {i + 1}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* taxi tap zones */}
        {[0, 1, 2].map((i) => {
          const cx = 76 + i * 144;
          return (
            <button
              key={i}
              onClick={pick(i)}
              disabled={solved || done || leaving !== null}
              aria-label={fa ? `تاکسی ${i + 1}` : `taxi ${i + 1}`}
              className="absolute cursor-pointer rounded-2xl"
              style={{
                left: `${((cx - 50) / 440) * 100}%`,
                top: `${(110 / 210) * 100}%`,
                width: `${(100 / 440) * 100}%`,
                height: `${(92 / 210) * 100}%`,
                background: "transparent",
                border: "none",
                filter: highlightTaxi === i ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            />
          );
        })}
      </div>

      {/* leaving animation for the correct taxi */}
      {leaving !== null && (
        <div className="pointer-events-none absolute" style={{ left: `${7 + leaving * 33}%`, top: "62%", width: "24%" }} aria-hidden>
          <svg viewBox="0 0 100 62" className="block w-full" style={{ animation: "walk-out 1.2s ease-in forwards" }}>
            <rect x="0" y="14" width="88" height="34" rx="12" fill="#FFD54F" stroke="#263238" strokeWidth="4.5" />
            <path d="M18 14 l12 -14 h28 l12 14 Z" fill="#FFE082" stroke="#263238" strokeWidth="4" />
            <circle cx="20" cy="50" r="11" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
            <circle cx="68" cy="50" r="11" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {fa ? "کارت هر تاکسی را با نشانی کتابخانه مطابق کن." : "Match each taxi's route card with the library address."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFCA28", color: "#3B2E5A", border: "3px solid #E65100", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مسیر درست؛ مسافر رسید!" : "Right route — passenger delivered!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFCA28", "#7E57C2", "#66BB6A", "#EF5350"][i]} stroke="#E65100" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
