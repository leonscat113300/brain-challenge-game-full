"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 422 — The Stopped Elevator («آسانسور متوقف»). DOCX:            */
/* «کدام مظنون در زمان سرقت در محل نبوده؟» — «نوار حضور مظنون سوم به    */
/* ساعت ۹ نمی‌رسد؛ او موقع سرقت در ساختمان نبوده است.»                  */
/* Mechanic: Alibi Timeline Band Match (medium). TOP half: elevator    */
/* interior (shaft x248..652, y42..192) — two doors SLIGHTLY open with */
/* a warm light slit between them, ceiling light, cute face on the     */
/* left door; to the RIGHT a display panel (780,100) with big «۹:۰۰»   */
/* digits + red badge «توقف اضطراری»/"EMERGENCY STOP". BOTTOM half: a  */
/* chart board with a horizontal timeline (x150→750, y≈340), hour      */
/* ticks ۷..۱۲ (7..12 in en) and a RED vertical line at 9:00 labeled   */
/* «ساعت سرقت». Three suspect cards (250/450/650, y≈225, 15% wide      */
/* min 88px) sit just above the board; thin lines connect them to      */
/*   A (pink)  8:00→10:00  → covers 9:00  (wrong)                      */
/*   B (amber) 7:00→9:30   → covers 9:00  (wrong)                      */
/*   C (slate) 10:00→12:00 → misses 9:00  (CORRECT)                    */
/* INTERACTION: tap A → onMistake «نوار او ساعت ۹ را پوشش می‌دهد؛ او در*/
/* ساختمان بوده!» + card shake; tap B → «نوارش تا بعد از ۹ ادامه دارد؛ */
/* او هم بوده!»; tap C → the red line turns GREEN, a check badge pops  */
/* over C's card, sparkle burst, sfx.sparkle + fanfare → onSolved      */
/* ~1.4s (onProgress 1). First suspect tap also reports onProgress(.5).*/
/* Tapping the display → sfx.tick + blink (no penalty). hintPulse →    */
/* display pulses until the first suspect tap, then the 9:00 line +    */
/* suspect C.                                                          */
/* KEY SVG COORDS: timeline x150..750 y340 (1 hour = 120 units,        */
/* x(h)=150+(h-7)*120); red line x390; bands A 270..510, B 150..450,   */
/* C 510..750 (y331..349); cards (250,250)(450,250)(650,250); display  */
/* (735,105).                                                          */
/* DIFFERS from L403 (statement cross-check): pure spatial reading —   */
/* compare each band's span against the marked 9:00 line.              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const HOURS = ["۷", "۸", "۹", "۱۰", "۱۱", "۱۲"];
const HOURS_EN = ["7", "8", "9", "10", "11", "12"];
const CARD_POS = [
  { x: 250, y: 225 },
  { x: 450, y: 225 },
  { x: 650, y: 225 },
];
const CARD_COLORS = ["#F48FB1", "#FFB74D", "#90A4AE"];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];
const WIN_SPARKS = [
  { x: 600, y: 220, d: 0 },
  { x: 700, y: 225, d: 0.12 },
  { x: 640, y: 288, d: 0.24 },
  { x: 675, y: 255, d: 0.36 },
];

function CardArt({ i, name }: { i: number; name: string }) {
  const color = CARD_COLORS[i];
  return (
    <svg viewBox="0 0 120 104" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="114" height="98" rx="14" fill="#FFFDF5" stroke={color} strokeWidth="4" />
      <circle cx="60" cy="36" r="15" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
      {i === 0 && <path d="M 46 32 Q 48 20 60 20 Q 72 20 74 32 Q 66 27 60 28 Q 54 27 46 32 Z" fill="#5D4037" stroke="#4E342E" strokeWidth="1.8" />}
      {i === 1 && <path d="M 45 30 Q 45 19 60 19 Q 75 19 75 30 L 75 27 Q 60 23 45 27 Z" fill="#37474F" stroke="#263238" strokeWidth="1.8" />}
      {i === 2 && (
        <g fill="#8D6E63" stroke="#5D4037" strokeWidth="1.8">
          <circle cx="50" cy="25" r="7" />
          <circle cx="60" cy="21" r="8" />
          <circle cx="70" cy="25" r="7" />
        </g>
      )}
      <circle cx="55" cy="37" r="2" fill="#4E342E" />
      <circle cx="65" cy="37" r="2" fill="#4E342E" />
      <path d="M 56 42 Q 60 45 64 42" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M 44 62 Q 60 52 76 62 L 76 72 L 44 72 Z" fill={color} opacity="0.85" />
      <text x="60" y="90" textAnchor="middle" fill="#5D4037" fontSize="14" fontWeight={900}>
        {name}
      </text>
    </svg>
  );
}

export default function Level422({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [firstTap, setFirstTap] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [blinkK, setBlinkK] = useState(0);
  const doneRef = useRef(false);
  const firstTapRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (!firstTapRef.current) {
      firstTapRef.current = true;
      setFirstTap(true);
      onProgress(0.5);
    }
    if (i === 2) {
      doneRef.current = true;
      setPicked(2);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1400)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake(
      i === 0
        ? { fa: "نوار او ساعت ۹ را پوشش می‌دهد؛ او در ساختمان بوده!", en: "His band covers 9:00; he was in the building!" }
        : { fa: "نوارش تا بعد از ۹ ادامه دارد؛ او هم بوده!", en: "His band continues past 9:00; he was there too!" }
    );
  }

  function tapDisplay() {
    if (solved || doneRef.current) return;
    sfx.tick();
    setBlinkK((v) => v + 1);
  }

  const hlDisplay = hintPulse > 0 && !firstTap && !done && !solved;
  const hlLine = hintPulse > 0 && firstTap && picked !== 2 && !done && !solved;
  const hlC = hintPulse > 0 && firstTap && picked !== 2 && !done && !solved;

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l422-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l422-blink { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l422-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l422-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l422-linehint { 0%,100% { filter: drop-shadow(0 0 2px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 10px #FFD154); } }
      `}</style>

      {/* elevator + timeline scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#37474F" stroke="#1C2431" strokeWidth="5" />
          {/* elevator shaft */}
          <rect x="248" y="42" width="404" height="150" rx="14" fill="#455A64" stroke="#263238" strokeWidth="5" />
          <rect x="262" y="56" width="376" height="122" rx="8" fill="#37474F" />
          {/* ceiling light */}
          <rect x="436" y="58" width="28" height="8" rx="4" fill="#FFD154" />
          <ellipse cx="450" cy="72" rx="60" ry="12" fill="#FFD154" opacity="0.18" />
          {/* light slit between the slightly-open doors */}
          <rect x="441" y="96" width="18" height="76" fill="#FFB74D" opacity="0.9" />
          {/* doors (slightly open) */}
          <rect x="286" y="96" width="152" height="76" rx="6" fill="#78909C" stroke="#37474F" strokeWidth="4" />
          <rect x="462" y="96" width="152" height="76" rx="6" fill="#78909C" stroke="#37474F" strokeWidth="4" />
          {/* cute face on the left door */}
          <circle cx="352" cy="126" r="3" fill="#37474F" />
          <circle cx="378" cy="126" r="3" fill="#37474F" />
          <path d="M 358 134 Q 365 139 372 134" stroke="#37474F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="342" cy="133" r="4" fill="#F8BBD0" opacity="0.7" />
          <circle cx="388" cy="133" r="4" fill="#F8BBD0" opacity="0.7" />
          {/* door handles near the gap */}
          <rect x="430" y="122" width="5" height="20" rx="2.5" fill="#37474F" />
          <rect x="465" y="122" width="5" height="20" rx="2.5" fill="#37474F" />
          {/* elevator floor line */}
          <rect x="262" y="172" width="376" height="6" fill="#263238" />
          {/* timeline board */}
          <rect x="60" y="298" width="780" height="108" rx="14" fill="#52626E" stroke="#78909C" strokeWidth="3" />
          {/* presence lanes (Gantt style: one lane per suspect) */}
          <rect x="270" y="312" width="240" height="13" rx="6.5" fill="#F48FB1" />
          <rect x="150" y="329" width="300" height="13" rx="6.5" fill="#FFB74D" />
          <rect x="510" y="346" width="240" height="13" rx="6.5" fill="#90A4AE" />
          {/* hour ticks + labels */}
          {HOURS.map((h, k) => {
            const x = 150 + k * 120;
            const isNine = k === 2;
            return (
              <g key={`h${k}`}>
                <line x1={x} y1="368" x2={x} y2="378" stroke={isNine ? "#E57373" : "#B08968"} strokeWidth="3" strokeLinecap="round" />
                <text x={x} y="392" textAnchor="middle" fill={isNine ? "#E57373" : "#FFF8E1"} fontSize="13" fontWeight={900}>
                  {fa ? h : HOURS_EN[k]}
                </text>
              </g>
            );
          })}
          {/* main axis under the lanes */}
          <line x1="150" y1="365" x2="750" y2="365" stroke="#8D6E63" strokeWidth="4" strokeLinecap="round" />
          {/* the theft-time line — turns green when suspect C is caught */}
          <line x1="390" y1="300" x2="390" y2="380" stroke={done ? "#7CB56B" : "#E57373"} strokeWidth="5" strokeLinecap="round" style={hlLine && !done ? { animation: `l422-linehint 1.1s ease-in-out ${hintPulse}` } : undefined} />
          <text x="390" y="403" textAnchor="middle" fill={done ? "#7CB56B" : "#E57373"} fontSize="11" fontWeight={900}>
            {fa ? "ساعت سرقت" : "theft time"}
          </text>
        </svg>
      </div>

      {/* elevator display panel (no penalty tap) */}
      <button
        type="button"
        aria-label={fa ? "نمایشگر آسانسور" : "elevator display"}
        onClick={tapDisplay}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(780)}%`, top: `${pctY(100)}%`, width: "14%", minWidth: 104, height: "15%", transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer", animation: blinkK > 0 ? `l422-blink .45s ease-in-out ${blinkK}` : undefined }}
      >
        <div className="flex h-full w-full flex-col items-center justify-center" style={{ background: "#1C2431", border: "3px solid #263238", borderRadius: 12, gap: 1, animation: hlDisplay ? `l422-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <span style={{ fontFamily: "monospace", fontWeight: 900, fontSize: 19, color: "#FFD154", letterSpacing: 1, lineHeight: 1.05 }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "۹:۰۰" : "9:00"}
          </span>
          <span className="rounded-full px-2 py-0.5 text-[8px] font-black text-[#FFF8E1]" style={{ background: "#E57373", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "توقف اضطراری" : "EMERGENCY STOP"}
          </span>
        </div>
      </button>

      {/* the three suspect cards */}
      {CARD_POS.map((p, i) => (
        <div key={`cd${i}`} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "15%", minWidth: 88, transform: "translate(-50%, -50%)", zIndex: 18 }}>
          <button
            type="button"
            aria-label={fa ? `مظنون ${["اول", "دوم", "سوم"][i]}` : `suspect ${i + 1}`}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              style={{
                animation: shakeIdx === i ? "l422-no .55s ease both" : hlC && i === 2 ? `l422-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                borderRadius: 16,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))",
              }}
            >
              <CardArt i={i} name={fa ? `مظنون ${["اول", "دوم", "سوم"][i]}` : `Suspect ${i + 1}`} />
            </div>
          </button>
        </div>
      ))}

      {/* green check over suspect C on success */}
      {picked === 2 && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(650)}%`, top: `${pctY(192)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* sparkle burst over suspect C */}
      {picked === 2 &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l422-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "مظنون سوم موقع سرقت نبود!"
              : "Suspect 3 was absent during the theft!"
            : picked === 2
              ? fa
                ? "آفرین! نوار او به خط ساعت ۹ نمی‌رسید."
                : "Great! His band never reached the 9:00 line."
              : fa
                ? "نوار زمانی پایین را ببین؛ نوار کدام مظنون به خط قرمز ساعت ۹ نمی‌رسد؟"
                : "Check the timeline below; whose band does not reach the red 9:00 line?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#37474F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "تطبیق نوار زمانی درست بود! 🕘✨" : "The alibi timeline matched! 🕘✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
