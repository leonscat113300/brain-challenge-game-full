"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 333 — The Broken Message. DOCX: پیام فضایی ناقص است. /        */
/* نماد گمشده را از روی الگوی تکرارشونده پیدا کن. (تشخیص الگو) A cute  */
/* radio screen plays a signal tape of alien glyphs repeating in a     */
/* star → triangle → circle loop. One cell near the end is blank       */
/* (glowing pulse). Below the screen are 4 candidate glyph buttons.    */
/* Tap the correct one → the glyph flies into the gap, the tape        */
/* completes and the message transmits → win. Wrong glyph = mistake +  */
/* shake. Differs from L311 (legend glyph decode) and L318 (count      */
/* code): pure repeating-visual-pattern completion with candidates.    */
/* ------------------------------------------------------------------ */

type Glyph = "star" | "triangle" | "circle" | "square";

const GLYPH_FA: Record<Glyph, string> = { star: "ستاره", triangle: "مثلث", circle: "دایره", square: "مربع" };

const SEQ: Glyph[] = ["star", "triangle", "circle", "star", "triangle", "circle", "star", "triangle", "circle"];
const BLANK_IDX = 7; // missing = triangle
const OPTIONS: Glyph[] = ["star", "triangle", "circle", "square"];

function GlyphIcon({ g, size = 40 }: { g: Glyph; size?: number }) {
  const s = size;
  if (g === "star")
    return (
      <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden>
        <path d="M12 1 L15 8.6 L23 9.4 L17 14.8 L18.9 22.6 L12 18.4 L5.1 22.6 L7 14.8 L1 9.4 L9 8.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  if (g === "triangle")
    return (
      <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden>
        <path d="M12 2 L22 20 L2 20 Z" fill="#F48FB1" stroke="#C24B78" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  if (g === "circle")
    return (
      <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden>
        <circle cx="12" cy="12" r="9" fill="#7FCB8F" stroke="#3E8E52" strokeWidth="1.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#90A4AE" stroke="#546E7A" strokeWidth="1.6" />
    </svg>
  );
}

export default function Level333({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<Glyph | null>(null);
  const [wrongPick, setWrongPick] = useState<Glyph | null>(null);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (g: Glyph) => {
    if (solved || doneRef.current || filled) return;
    if (g === "triangle") {
      doneRef.current = true;
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.unlock(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      setFilled(g);
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1500)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: "این نماد الگو را نشکست؛ به ترتیب تکرار نگاه کن!",
        en: "That glyph breaks the pattern; watch the repeating order!",
      });
      setWrongPick(g);
      setShake(true);
      timers.current.push(setTimeout(() => setWrongPick(null), 500));
      timers.current.push(setTimeout(() => setShake(false), 500));
    }
  };

  const hlBlank = hintPulse > 0 && !filled && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#17103A 0%,#2A1B4E 55%,#1B1233 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "8%" }, { l: "20%", t: "5%" }, { l: "41%", t: "9%" }, { l: "63%", t: "6%" },
        { l: "82%", t: "11%" }, { l: "92%", t: "6%" }, { l: "12%", t: "58%" }, { l: "88%", t: "52%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* radio screen with tape */}
      <div className="absolute" style={{ left: "6%", right: "6%", top: "5%", bottom: "34%" }}>
        <svg viewBox="0 0 900 340" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* screen frame */}
          <rect x="20" y="14" width="860" height="312" rx="30" fill="#241A4F" stroke="#7C5CBF" strokeWidth="8" />
          <rect x="44" y="38" width="812" height="264" rx="20" fill="#120C2B" />
          {/* antenna */}
          <line x1="60" y1="14" x2="20" y2="-40" stroke="#9B7BD4" strokeWidth="7" strokeLinecap="round" />
          <circle cx="18" cy="-44" r="11" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
        </svg>
        {/* tape of glyph cells */}
        <div className="absolute inset-x-[7%] top-[16%] bottom-[14%] flex items-center justify-center gap-[1.2%]">
          {SEQ.map((g, i) => {
            const isBlank = i === BLANK_IDX;
            const showFilled = isBlank && filled;
            return (
              <div
                key={i}
                className="relative flex items-center justify-center"
                style={{
                  width: "9.6%",
                  aspectRatio: "1 / 1",
                  background: showFilled ? "#1E3D2C" : "#1C1540",
                  border: isBlank ? (hlBlank || showFilled ? "3px solid #FFD154" : "3px dashed #B79BE8") : "3px solid #3A2B70",
                  borderRadius: 14,
                  animation: isBlank && !filled ? "breathe 1.4s ease-in-out infinite" : undefined,
                  filter: isBlank && hlBlank ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                }}
                aria-hidden={isBlank ? false : true}
              >
                {showFilled ? (
                  <div style={{ animation: "pop-in .4s ease both" }}>
                    <GlyphIcon g={g} />
                  </div>
                ) : isBlank ? (
                  <span className="font-black" style={{ color: "#B79BE8", fontSize: "1.4rem" }}>؟</span>
                ) : (
                  <GlyphIcon g={g} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* candidate glyph buttons */}
      <div className="absolute z-30" style={{ left: "10%", right: "10%", bottom: "9%", display: "flex", justifyContent: "center", gap: "4%" }}>
        {OPTIONS.map((g) => {
          const isWrong = wrongPick === g;
          return (
            <button
              key={g}
              onClick={() => pick(g)}
              disabled={!!filled || solved}
              className="flex items-center justify-center"
              style={{
                width: "16%",
                maxWidth: 92,
                aspectRatio: "1 / 1",
                background: isWrong ? "#5A2430" : "#2A1E55",
                border: isWrong ? "3px solid #EF5350" : "3px solid #7C5CBF",
                borderRadius: 18,
                boxShadow: "0 4px 0 #17103A",
                cursor: filled ? "default" : "pointer",
                animation: isWrong ? "shake-hard .45s ease-in-out" : undefined,
                transition: "transform .15s",
              }}
              aria-label={fa ? `نماد ${GLYPH_FA[g]}` : `${g} glyph`}
            >
              <GlyphIcon g={g} size={44} />
            </button>
          );
        })}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "پیام کامل شد و به کهکشان فرستاده شد!" : "The message is complete and beamed across the galaxy!"
            : filled
              ? fa ? "در حال ارسال…" : "Transmitting…"
              : fa ? "نماد گمشدهٔ الگو را از گزینه‌ها انتخاب کن." : "Pick the missing pattern glyph from the options."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پیام ارسال شد! 📡" : "Message sent! 📡"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#F48FB1", "#7FCB8F", "#B79BE8"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
