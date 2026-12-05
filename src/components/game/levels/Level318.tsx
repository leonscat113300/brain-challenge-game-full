"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 318 — The Wall Code. DOCX: ربات فضایی نمی‌تواند در را باز کند    */
/* / رمز سه‌رقمی را از تعداد ستاره‌ها، سیارات و ماه‌های روی دیوار پیدا    */
/* کن. (شمارش) A mural on the station wall is painted with 5 stars,     */
/* 3 planets and 4 moons of varying sizes (a couple are tiny!). A door  */
/* keypad has three icon-labeled rows (star / planet / moon), each      */
/* with digit buttons 1–6. Setting a slot fills it; all three set →     */
/* auto-check: correct opens the door, wrong shakes + mistake + reset.  */
/* Differs from L220 (single 7-gear count on one keypad) and L312       */
/* (color order buttons): three-category visual search counting with    */
/* per-category digit rows.                                             */
/* ------------------------------------------------------------------ */

const CODE = [5, 3, 4];
const DIGITS = [1, 2, 3, 4, 5, 6];

/* wall mural shapes (percent space 0..100) — types: s star, p planet, m moon
   exact counts: 5 stars, 3 planets, 4 moons → code 5-3-4 */
const MURAL: Array<{ t: "s" | "p" | "m"; l: number; tp: number; w: number }> = [
  { t: "s", l: 8, tp: 18, w: 7 },
  { t: "p", l: 24, tp: 14, w: 9 },
  { t: "m", l: 40, tp: 20, w: 6 },
  { t: "s", l: 55, tp: 12, w: 5 },
  { t: "p", l: 68, tp: 22, w: 8 },
  { t: "m", l: 84, tp: 14, w: 5.5 },
  { t: "s", l: 14, tp: 40, w: 5.5 },
  { t: "s", l: 47, tp: 38, w: 6 },
  { t: "p", l: 80, tp: 40, w: 7.5 },
  { t: "m", l: 90, tp: 52, w: 4.5 },
  { t: "m", l: 52, tp: 72, w: 6 },
  { t: "s", l: 66, tp: 64, w: 6.5 },
];

const MuralShape = ({ t }: { t: "s" | "p" | "m" }) => {
  if (t === "s")
    return (
      <svg viewBox="0 0 24 24" className="block w-full">
        <path d="M12 0 L14.5 9 L24 12 L14.5 15 L12 24 L9.5 15 L0 12 L9.5 9 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 6 L13.2 10.8 L18 12 L13.2 13.2 L12 18 L10.8 13.2 L6 12 L10.8 10.8 Z" fill="#FFF3D6" opacity="0.75" />
      </svg>
    );
  if (t === "p")
    return (
      <svg viewBox="0 0 24 24" className="block w-full">
        <circle cx="12" cy="12" r="8" fill="#7FCB8F" stroke="#3E7E50" strokeWidth="1.8" />
        <path d="M6.5 9 Q12 12.5 17.5 9 M6.5 15 Q12 11.5 17.5 15" fill="none" stroke="#3E7E50" strokeWidth="1" opacity="0.5" />
        <ellipse cx="12" cy="12" rx="11" ry="3.4" fill="none" stroke="#F0A45C" strokeWidth="2" transform="rotate(-14 12 12)" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="block w-full">
      <circle cx="12" cy="12" r="9" fill="#ECEFF1" stroke="#78909C" strokeWidth="1.8" />
      <circle cx="9" cy="10" r="2.2" fill="#B9B9C9" stroke="#90A4AE" strokeWidth="0.8" />
      <circle cx="15" cy="14" r="1.7" fill="#B9B9C9" stroke="#90A4AE" strokeWidth="0.8" />
      <circle cx="14" cy="8" r="1.2" fill="#CFD4DB" />
    </svg>
  );
};

export default function Level318({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [slots, setSlots] = useState<number[]>([0, 0, 0]);
  const [checked, setChecked] = useState<"idle" | "wrong" | "right">("idle");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setDigit = (row: number, d: number) => {
    if (doneRef.current || solved || open) return;
    const ns = [...slots];
    ns[row] = d;
    setSlots(ns);
    sfx.tick();
    setChecked("idle");
    if (ns.every((v) => v > 0)) {
      timers.current.push(
        setTimeout(() => {
          if (ns.every((v, i) => v === CODE[i])) {
            setChecked("right");
            setOpen(true);
            sfx.unlock();
            onProgress(1);
            timers.current.push(setTimeout(() => sfx.chime(), 500));
            timers.current.push(setTimeout(() => sfx.sparkle(), 1200));
            timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
            timers.current.push(
              setTimeout(() => {
                setDone(true);
                onSolved();
              }, 2300)
            );
          } else {
            setChecked("wrong");
            sfx.fail();
            onMistake({
              fa: "شمارش‌ها درست نیست؛ دوباره بشمار!",
              en: "Those counts are off; count again!",
            });
            timers.current.push(
              setTimeout(() => {
                setChecked("idle");
                setSlots([0, 0, 0]);
              }, 700)
            );
          }
        }, 350)
      );
    } else {
      onProgress(0.2 + ns.filter((v) => v > 0).length * 0.15);
    }
  };

  const iconRow = (i: number) => {
    const ring = checked === "wrong" ? "animate-shake-hard" : "";
    if (i === 0) return <div className={ring} style={{ width: "42%", margin: "0 auto" }}><MuralShape t="s" /></div>;
    if (i === 1) return <div className={ring} style={{ width: "42%", margin: "0 auto" }}><MuralShape t="p" /></div>;
    return <div className={ring} style={{ width: "42%", margin: "0 auto" }}><MuralShape t="m" /></div>;
  };

  const rowLabel = (i: number) =>
    fa ? (i === 0 ? "ستاره‌ها" : i === 1 ? "سیاره‌ها" : "ماه‌ها") : i === 0 ? "stars" : i === 1 ? "planets" : "moons";

  const hlRow = (i: number) => hintPulse > 0 && !solved && !done && slots[i] === 0;

  return (
    <Scene bg="linear-gradient(180deg,#28313D 0%,#3A4656 55%,#28313D 100%)">
      {/* interior wall grid */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 36px, transparent 36px 72px)" }} aria-hidden />

      {/* mural wall */}
      <div className="absolute" style={{ left: "3%", top: "8%", width: "56%", height: "78%", background: "#455262", borderRadius: 16, border: "4px solid #78909C", boxShadow: "inset 0 0 0 6px #3D4956, inset 0 0 40px rgba(0,0,0,0.25)" }} aria-hidden>
        {MURAL.map((m, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: `${m.l}%`, top: `${m.tp}%`, width: `${m.w}%`, filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.35))" }}>
            <MuralShape t={m.t} />
          </div>
        ))}
        <div className="absolute" style={{ left: "50%", bottom: "4%", transform: "translateX(-50%)" }}>
          <span className="whitespace-nowrap text-[10px] font-black" style={{ color: "#B0BEC5" }}>
            {fa ? "دیوار ایستگاه" : "station wall"}
          </span>
        </div>
      </div>

      {/* robot beside the door */}
      <div className="pointer-events-none absolute" style={{ left: "30%", top: "58%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 80 100" className="block w-full">
          <path d="M40 8 L40 2" stroke="#78909C" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="2" r="3" fill="#EF5350" stroke="#78909C" strokeWidth="1.6" />
          <rect x="18" y="26" width="44" height="52" rx="12" fill="#B0BEC5" stroke="#5D7482" strokeWidth="4" />
          <rect x="26" y="8" width="28" height="22" rx="9" fill="#CFD8DC" stroke="#5D7482" strokeWidth="4" />
          <circle cx="34" cy="18" r="4" fill="#1E6B66" />
          <circle cx="46" cy="18" r="4" fill="#1E6B66" />
          <circle cx="35.4" cy="16.6" r="1.3" fill="#FAFAFA" />
          <circle cx="47.4" cy="16.6" r="1.3" fill="#FAFAFA" />
          <rect x="30" y="40" width="20" height="10" rx="3" fill="#37474F" />
          <path d="M26 56 h28 M26 72 h28" stroke="#78909C" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <circle cx="35" cy="62" r="4" fill="#EF5350" stroke="#37474F" strokeWidth="1.6" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          <circle cx="45" cy="62" r="4" fill="#FFD154" stroke="#37474F" strokeWidth="1.6" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
          <rect x="24" y="80" width="10" height="14" rx="4" fill="#78909C" stroke="#5D7482" strokeWidth="2" />
          <rect x="46" y="80" width="10" height="14" rx="4" fill="#78909C" stroke="#5D7482" strokeWidth="2" />
        </svg>
      </div>

      {/* door + keypad */}
      <div className="absolute" style={{ left: "63%", top: "8%", width: "34%", height: "84%" }}>
        {/* door */}
        <div className="absolute inset-x-0" style={{ top: "0%", height: open ? "100%" : "100%", background: "#1C262B", borderRadius: 14, border: "4px solid #78909C", overflow: "hidden" }} aria-hidden>
          <div style={{ height: "100%", background: "#4A5A78", borderRadius: 10, border: "3px solid #37475F", transition: "transform 1s ease-in-out", transform: open ? "translateY(-94%)" : "translateY(0)" }}>
            <div className="absolute" style={{ left: "36%", top: "18%", width: "28%", height: "20%", background: "#B3E5FC", borderRadius: 999, opacity: 0.7, border: "2px solid rgba(255,255,255,0.45)" }} />
            <div className="absolute" style={{ right: "10%", top: "52%", width: "9%", aspectRatio: "1 / 1", background: "#FFD154", borderRadius: 999, border: "2px solid #C9A227" }} />
            <div className="absolute" style={{ left: "12%", right: "12%", top: "76%", height: "5%", background: "repeating-linear-gradient(45deg, #FFD154 0 8px, #37475F 8px 16px)", borderRadius: 4, opacity: 0.85 }} />
          </div>
          {open && <div className="absolute inset-x-[10%] inset-y-[10%]" style={{ background: "radial-gradient(circle, #FFF3D6 0%, rgba(255,243,214,0.25) 60%, transparent 100%)", animation: "pop-in .6s ease both" }} />}
        </div>
        {/* keypad panel */}
        <div
          className="absolute"
          style={{
            left: "-18%",
            top: "14%",
            width: "56%",
            height: "72%",
            background: "#37474F",
            borderRadius: 14,
            border: `4px solid ${checked === "wrong" ? "#EF5350" : open ? "#66BB6A" : "#1E6B66"}`,
            boxShadow: open ? "0 0 16px #66BB6A" : undefined,
            animation: checked === "wrong" ? "shake-hard .5s ease" : undefined,
          }}
        >
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="absolute"
              style={{ left: "6%", width: "88%", top: `${4 + row * 32}%`, height: "29%", filter: hlRow(row) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
            >
              {/* icon + label */}
              <div className="absolute" style={{ left: "0%", top: "8%", width: "26%", height: "84%" }} aria-hidden>
                {iconRow(row)}
                <span className="absolute whitespace-nowrap" style={{ left: "50%", bottom: "-14%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 900, color: "#B0BEC5" }}>
                  {rowLabel(row)}
                </span>
              </div>
              {/* digit buttons */}
              <div className="absolute grid grid-cols-6 gap-1" style={{ left: "30%", right: "0%", top: "14%", bottom: "14%" }}>
                {DIGITS.map((d) => {
                  const active = slots[row] === d;
                  return (
                    <button
                      key={d}
                      onClick={() => setDigit(row, d)}
                      disabled={solved || open || done}
                      aria-label={fa ? `${rowLabel(row)}: ${d}` : `${rowLabel(row)}: ${d}`}
                      className="block cursor-pointer border-none p-0"
                      style={{
                        aspectRatio: "1 / 1",
                        borderRadius: 8,
                        background: active ? "#FFD154" : "#22303A",
                        color: active ? "#4A3660" : "#B0BEC5",
                        border: `2px solid ${active ? "#C9A227" : "#455A64"}`,
                        fontSize: 12,
                        fontWeight: 900,
                      }}
                    >
                      {d.toLocaleString("fa-IR")}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "رمز درست بود!" : "Code accepted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#7FCB8F", "#B3E5FC", "#FFF59D"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
