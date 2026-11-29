"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 260 — The Letter Delivery. DOCX: نامه باید به خانه شماره ۱۲    */
/* برسد / شماره خانه‌ها را دنبال کن و نامه را به صندوق درست بکش. (Drag)  */
/* Three houses numbered 3, 7 and 12 (Persian digits in fa mode). Drag  */
/* the envelope into house 12's mailbox slot → the letter drops in, the */
/* flag rises and a postman cheers → win. Wrong house = mistake with    */
/* its number named; the letter returns.                                */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const HOUSES = [3, 7, 12];

export default function Level260({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [delivered, setDelivered] = useState(false);
  const [done, setDone] = useState(false);
  const letterRef = useRef<HTMLDivElement | null>(null);
  const boxRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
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

  const drag = useDragMove((d, api) => {
    if (!d.everMoved || doneRef.current || delivered) {
      api.reset();
      return;
    }
    const letterEl = letterRef.current;
    let hitIdx = -1;
    if (letterEl) {
      hitIdx = boxRefs.current.findIndex((el) => el && overElement(letterEl, el, 14));
    }
    api.reset();
    if (hitIdx === -1) {
      sfx.tick();
      return;
    }
    if (HOUSES[hitIdx] === 12) {
      setDelivered(true);
      sfx.pop();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 350));
      timers.current.push(setTimeout(finish, 1600));
      return;
    }
    sfx.fail();
    onMistake({
      fa: `این خانه شمارهٔ ${fa ? FA_DIGITS[HOUSES[hitIdx]] : HOUSES[hitIdx]} است؛ دنبال خانهٔ ${fa ? FA_DIGITS[12] : 12} بگرد!`,
      en: `This is house number ${HOUSES[hitIdx]}; look for house 12!`,
    });
  });

  const highlightLetter = hintPulse > 0 && !solved && !delivered;
  const highlightBox12 = hintPulse > 0 && !solved && !delivered;

  return (
    <Scene bg="linear-gradient(180deg,#FFF8E1 0%,#F6ECD4 100%)">
      {/* street with three houses */}
      <div className="absolute" style={{ left: "4%", top: "10%", width: "92%", height: "62%" }} aria-hidden>
        <svg viewBox="0 0 460 240" className="block h-full w-full">
          {/* ground */}
          <rect x="0" y="200" width="460" height="40" rx="8" fill="#BCAAA4" stroke="#8D6E63" strokeWidth="3" />
          {/* houses */}
          {HOUSES.map((num, i) => {
            const x = 24 + i * 150;
            const h = num === 12 ? 120 : num === 7 ? 104 : 96;
            const colors = num === 3 ? "#FFB74D" : num === 7 ? "#A5D6A7" : "#EF9A9A";
            return (
              <g key={num}>
                {/* house body */}
                <rect x={x} y={200 - h} width="120" height={h} rx="8" fill={colors} stroke="#3B2E5A" strokeWidth="4.5" />
                {/* roof */}
                <path d={`M${x - 8} ${200 - h} L${x + 60} ${200 - h - 34} L${x + 128} ${200 - h} Z`} fill="#8D6E63" stroke="#3B2E5A" strokeWidth="4.5" />
                {/* door */}
                <rect x={x + 42} y={200 - 56} width="34" height="56" rx="5" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="3.5" />
                {/* mailbox beside door */}
                <rect x={x + 86} y={200 - 74} width="26" height="20" rx="5" fill={delivered && num === 12 ? "#7CFFB2" : "#90A4AE"} stroke="#263238" strokeWidth="3" />
                <rect x={x + 94} y={200 - 60} width="10" height="8" rx="2" fill="#263238" />
                {/* door number plate */}
                <rect x={x + 44} y={200 - 48} width="30" height="20" rx="5" fill="#FFF" stroke="#3B2E5A" strokeWidth="2.5" />
                <text x={x + 59} y={200 - 33} textAnchor="middle" fontSize="14" fontWeight="900" fill="#3B2E5A">
                  {fa ? FA_DIGITS[num] : num}
                </text>
                {/* window */}
                <rect x={x + 14} y={200 - h + 16} width="30" height="24" rx="5" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3" />
                {num === 12 && delivered && (
                  <g>
                    <line x1={x + 99} y1={200 - 74} x2={x + 99} y2={200 - 88} stroke="#2E7D32" strokeWidth="3.5" strokeLinecap="round" />
                    <path d={`M${x + 93} ${200 - 88} l6 -6 6 6`} fill="none" stroke="#2E7D32" strokeWidth="3.5" strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* mailbox drop zones (per house) */}
        {HOUSES.map((_, i) => {
          const x = 24 + i * 150;
          return (
            <div
              key={i}
              ref={(el) => {
                boxRefs.current[i] = el;
              }}
              className="absolute"
              style={{ left: `${((x + 78) / 460) * 100}%`, top: `${((200 - 84) / 240) * 100}%`, width: `${(42 / 460) * 100}%`, height: `${(40 / 240) * 100}%` }}
              aria-hidden
            />
          );
        })}
      </div>

      {/* envelope (draggable) */}
      {!delivered && (
        <div
          ref={letterRef}
          {...drag.bind}
          aria-label={fa ? "نامه" : "letter"}
          className="absolute cursor-grab"
          style={{ left: "10%", top: "76%", width: "13%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightLetter ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 70 50" className="block w-full">
            <rect x="2" y="2" width="66" height="46" rx="6" fill="#FFF" stroke="#3B2E5A" strokeWidth="4" />
            <path d="M4 6 L35 28 L66 6" fill="none" stroke="#EF6C00" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="56" cy="38" r="7" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.5" />
            <text x="56" y="41.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#FFF">
              {fa ? "۱۲" : "12"}
            </text>
          </svg>
        </div>
      )}

      {/* delivered letter in box 12 */}
      {delivered && (
        <div className="pointer-events-none absolute" style={{ left: "76.5%", top: "52%", width: "5%" }} aria-hidden>
          <svg viewBox="0 0 40 30" className="block w-full" style={{ animation: "pop-in .4s ease both" }}>
            <rect x="2" y="2" width="36" height="26" rx="4" fill="#FFF" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M4 4 L20 16 L36 4" fill="none" stroke="#EF6C00" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* postman figure */}
      <div className="pointer-events-none absolute" style={{ left: "24%", top: "72%", width: "10%" }} aria-hidden>
        <svg viewBox="0 0 70 100" className="block w-full" style={{ animation: delivered || done ? "bob .6s ease-in-out infinite" : "breathe 2s ease-in-out infinite" }}>
          <circle cx="35" cy="16" r="12" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M23 12 a12 12 0 0 1 24 0 l-24 0" fill="#00695C" opacity="0.9" />
          <circle cx="30" cy="18" r="1.8" fill="#3B2E5A" />
          <circle cx="40" cy="18" r="1.8" fill="#3B2E5A" />
          <path d={delivered || done ? "M29 25 q6 6 13 0" : "M30 26 q5 3 10 0"} stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <rect x="20" y="30" width="30" height="40" rx="10" fill="#00695C" stroke="#3B2E5A" strokeWidth="3.5" />
          <rect x="14" y="40" width="10" height="18" rx="4" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M26 70 l-5 22 M44 70 l5 22" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {delivered || done
            ? fa
              ? "نامه به خانهٔ ۱۲ رسید!"
              : "The letter reached house 12!"
            : fa
              ? "نامه را به صندوق خانهٔ شمارهٔ ۱۲ بکش."
              : "Drag the letter to house number 12's mailbox."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#00695C", color: "#fff", border: "3px solid #263238", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "نامه‌رسانی موفق بود!" : "Letter delivered!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#00695C", "#EF6C00", "#7CFFB2", "#FFD54F"][i]} stroke="#263238" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
