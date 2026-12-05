"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 255 — The Rooftop Balloon. DOCX: بادکنک کودک به بالای ساختمان  */
/* رفته است / نخ بادکنک را با انگشت بگیر و به سمت کودک بکش. (Drag)      */
/* The balloon is stuck at the roof edge with its string hanging down.  */
/* Grab the balloon and drag it DOWN to the child's raised hands; the   */
/* balloon wobbles while pulled. Releasing early lets it float back up  */
/* (gentle mistake). Reaching the child's hands → hug + hearts → win.   */
/* Unlike other drag levels the motion is a vertical rescue pull with   */
/* buoyancy reset.                                                      */
/* ------------------------------------------------------------------ */

export default function Level255({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [seated, setSeated] = useState(false);
  const [done, setDone] = useState(false);
  const balloonRef = useRef<HTMLDivElement | null>(null);
  const handsRef = useRef<HTMLDivElement | null>(null);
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
      }, 1800)
    );
  };

  const drag = useDragMove((d, api) => {
    if (doneRef.current || seated) return;
    const hit = d.everMoved && balloonRef.current && handsRef.current && overElement(balloonRef, handsRef, 20);
    const moved = d.everMoved;
    api.reset();
    if (hit) {
      setSeated(true);
      sfx.pop();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 350));
      timers.current.push(setTimeout(finish, 1500));
      return;
    }
    if (moved) {
      sfx.fail();
      onMistake({
        fa: "بادکنک فرار کرد! محکم بکش تا به دست‌های کودک برسد.",
        en: "The balloon floated away! Pull it all the way to the child's hands.",
      });
    }
  });

  const highlightBalloon = hintPulse > 0 && !solved && !seated;

  return (
    <Scene bg="linear-gradient(180deg,#FFF3E0 0%,#FFE0B2 100%)">
      {/* building with roof */}
      <div className="absolute" style={{ left: "4%", top: "12%", width: "46%" }} aria-hidden>
        <svg viewBox="0 0 200 240" className="block w-full">
          <rect x="20" y="40" width="150" height="200" rx="10" fill="#BCAAA4" stroke="#3B2E5A" strokeWidth="5" />
          <rect x="10" y="26" width="170" height="20" rx="8" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="5" />
          {/* windows */}
          {[0, 1, 2].map((r) =>
            [0, 1].map((c) => (
              <rect key={`${r}${c}`} x={44 + c * 62} y={62 + r * 50} width="36" height="34" rx="6" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3.5" />
            ))
          )}
          {/* door */}
          <rect x="80" y="200" width="34" height="40" rx="6" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="3.5" />
        </svg>
      </div>

      {/* balloon (draggable) */}
      {!seated && (
        <div
          ref={balloonRef}
          {...drag.bind}
          aria-label={fa ? "بادکنک" : "balloon"}
          className="absolute cursor-grab"
          style={{ left: "36%", top: "13%", width: "16%", transform: `translate(${drag.x}px, ${drag.y}px) ${drag.dragging ? "rotate(-6deg)" : ""}`, touchAction: "none", filter: highlightBalloon ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 80 130" className="block w-full">
            {/* teardrop balloon body */}
            <path d="M40 1 C56 1 69 14 69 31 C69 51 55 63 45 69 L35 69 C25 63 11 51 11 31 C11 14 24 1 40 1 Z" fill="#EF5350" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
            {/* glossy highlights */}
            <ellipse cx="28" cy="19" rx="8" ry="12" fill="#FF8A80" opacity="0.85" transform="rotate(-18 28 19)" />
            <circle cx="52" cy="15" r="3.4" fill="#FFFFFF" opacity="0.55" />
            {/* knot */}
            <path d="M33 69 h14 l-7 9 Z" fill="#C62828" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
            {/* wavy string */}
            <path d="M40 78 C35 88 46 94 40 104 C34 113 45 118 40 126" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* seated balloon near child hands */}
      {seated && (
        <div className="pointer-events-none absolute" style={{ left: "56%", top: "44%", width: "16%" }} aria-hidden>
          <svg viewBox="0 0 80 130" className="block w-full" style={{ animation: "bob 1.6s ease-in-out infinite" }}>
            <path d="M40 1 C56 1 69 14 69 31 C69 51 55 63 45 69 L35 69 C25 63 11 51 11 31 C11 14 24 1 40 1 Z" fill="#EF5350" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
            <ellipse cx="28" cy="19" rx="8" ry="12" fill="#FF8A80" opacity="0.85" transform="rotate(-18 28 19)" />
            <circle cx="52" cy="15" r="3.4" fill="#FFFFFF" opacity="0.55" />
            <path d="M33 69 h14 l-7 9 Z" fill="#C62828" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
            <path d="M40 78 C36 88 44 94 40 102" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* child with raised arms */}
      <div className="absolute" style={{ left: "55%", top: "58%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 90 130" className="block w-full">
          {/* raised arms (hands zone) */}
          <g>
            <path d="M22 62 q-10 -18 -4 -30" stroke="#FFCC80" strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M68 62 q10 -18 4 -30" stroke="#FFCC80" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* shirt sleeves at the shoulders */}
            <circle cx="23" cy="61" r="6.5" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="67" cy="61" r="6.5" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="17" cy="28" r="8" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="73" cy="28" r="8" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          {/* neck + head with hair */}
          <rect x="41" y="76" width="8" height="8" rx="3" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="2.4" />
          <circle cx="45" cy="66" r="16" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M29 62 Q30 47 45 47 Q60 47 61 62 Q56 52 45 52 Q34 52 29 62 Z" fill="#8D5A2B" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="36" cy="70" r="3" fill="#FF9FB2" opacity="0.7" />
          <circle cx="54" cy="70" r="3" fill="#FF9FB2" opacity="0.7" />
          <circle cx="39" cy="63" r="2.4" fill="#3B2E5A" />
          <circle cx="51" cy="63" r="2.4" fill="#3B2E5A" />
          <path d="M35.5 58.5 q3.5 -2.5 7 -0.5 M47.5 58 q3.5 -2 7 0.5" stroke="#3B2E5A" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d={seated || done ? "M38 72 q7 7 14 0" : "M39 73 q6 3 12 0"} stroke="#3B2E5A" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* shirt with collar + hem */}
          <rect x="32" y="82" width="26" height="34" rx="10" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M41 82 L45 88 L49 82" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M33 106 h24" stroke="#3B2E5A" strokeWidth="2" opacity="0.5" />
          {/* legs + shoes */}
          <path d="M38 116 l-4 10 M52 116 l4 10" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="33.5" cy="127.5" rx="5" ry="2.6" fill="#3B2E5A" />
          <ellipse cx="56.5" cy="127.5" rx="5" ry="2.6" fill="#3B2E5A" />
        </svg>
        {/* hands drop zone */}
        <div ref={handsRef} className="absolute" style={{ left: "-30%", top: "-32%", width: "160%", height: "55%" }} aria-hidden />
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#EF5350", color: "#fff", border: "3px solid #B71C1C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "بادکنک به خانه برگشت!" : "The balloon came home!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#4DB6AC", "#FFF59D"][i]} stroke="#B71C1C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
