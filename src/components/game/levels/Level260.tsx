"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 260 — The Letter Delivery. DOCX: نامه باید به خانه شماره ۱۲    */
/* برسد / شماره خانه‌ها را دنبال کن و نامه را به صندوق درست بکش. (Drag)  */
/* Four houses numbered 3, 12, 21 and 7 in jumbled order (Persian digits */
/* in fa mode; 21 is the near-miss distractor for 12). Drag the envelope */
/* into house 12's mailbox slot → the letter drops in, the flag rises    */
/* and a postman cheers → win. Wrong house = mistake with its number     */
/* named; the letter returns. Mailbox drop zones live in SVG space so    */
/* they stay glued to the mailboxes on any screen aspect.                */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const HOUSES = [3, 12, 21, 7];

export default function Level260({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [delivered, setDelivered] = useState(false);
  const [done, setDone] = useState(false);
  const letterRef = useRef<HTMLDivElement | null>(null);
  const boxRefs = useRef<Array<SVGGElement | null>>([null, null, null, null]);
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
      hitIdx = boxRefs.current.findIndex((el) => el && overElement(letterEl, el as unknown as HTMLElement, 14));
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
      {/* street with four houses */}
      <div className="absolute" style={{ left: "4%", top: "10%", width: "92%", height: "62%" }} aria-hidden>
        <svg viewBox="0 0 460 240" className="block h-full w-full">
          {/* ground */}
          <rect x="0" y="200" width="460" height="40" rx="8" fill="#BCAAA4" stroke="#8D6E63" strokeWidth="3" />
          {/* houses */}
          {HOUSES.map((num, i) => {
            const x = 14 + i * 110;
            const h = num === 12 ? 120 : num === 21 ? 104 : num === 3 ? 96 : 88;
            const colors = num === 3 ? "#FFB74D" : num === 12 ? "#EF9A9A" : num === 21 ? "#A5D6A7" : "#B3E5FC";
            return (
              <g key={num}>
                {/* house body */}
                <rect x={x} y={200 - h} width="100" height={h} rx="8" fill={colors} stroke="#3B2E5A" strokeWidth="4.5" />
                {/* roof */}
                <path d={`M${x - 8} ${200 - h} L${x + 50} ${200 - h - 30} L${x + 108} ${200 - h} Z`} fill="#8D6E63" stroke="#3B2E5A" strokeWidth="4.5" />
                {/* window */}
                <rect x={x + 8} y={200 - h + 16} width="26" height="24" rx="5" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3" />
                {/* door */}
                <rect x={x + 34} y={144} width="32" height="56" rx="5" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="3.5" />
                {/* door number plate */}
                <rect x={x + 36} y={152} width="28" height="20" rx="5" fill="#FFF" stroke="#3B2E5A" strokeWidth="2.5" />
                <text x={x + 50} y={167} textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
                  {fa ? FA_DIGITS[num] : num}
                </text>
                {/* mailbox beside door */}
                <rect x={x + 70} y={126} width="24" height="20" rx="5" fill={delivered && num === 12 ? "#7CFFB2" : "#90A4AE"} stroke="#263238" strokeWidth="3" />
                <rect x={x + 79} y={140} width="8" height="8" rx="2" fill="#263238" />
                {num === 12 && delivered && (
                  <g>
                    <line x1={x + 82} y1={126} x2={x + 82} y2={112} stroke="#2E7D32" strokeWidth="3.5" strokeLinecap="round" />
                    <path d={`M${x + 76} 112 l6 -6 6 6`} fill="none" stroke="#2E7D32" strokeWidth="3.5" strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })}

          {/* mailbox drop zones — in SVG space so they track the map on any screen aspect */}
          {HOUSES.map((num, i) => {
            const x = 14 + i * 110;
            return (
              <g
                key={`zone-${num}`}
                ref={(el) => {
                  boxRefs.current[i] = el;
                }}
              >
                <rect x={x + 60} y={112} width="46" height="48" fill="transparent" />
              </g>
            );
          })}
        </svg>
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
        <div className="pointer-events-none absolute" style={{ left: "42.6%", top: "42.5%", width: "5%" }} aria-hidden>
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
