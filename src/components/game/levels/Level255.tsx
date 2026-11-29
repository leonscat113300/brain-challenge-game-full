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
            <ellipse cx="40" cy="34" rx="30" ry="36" fill="#EF5350" stroke="#3B2E5A" strokeWidth="4.5" />
            <ellipse cx="30" cy="22" rx="9" ry="12" fill="#FF8A80" opacity="0.8" />
            <path d="M36 70 l4 8 l-8 0 Z" fill="#C62828" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M40 78 q-8 14 0 26 q8 12 0 22" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* seated balloon near child hands */}
      {seated && (
        <div className="pointer-events-none absolute" style={{ left: "56%", top: "44%", width: "16%" }} aria-hidden>
          <svg viewBox="0 0 80 130" className="block w-full" style={{ animation: "bob 1.6s ease-in-out infinite" }}>
            <ellipse cx="40" cy="34" rx="30" ry="36" fill="#EF5350" stroke="#3B2E5A" strokeWidth="4.5" />
            <ellipse cx="30" cy="22" rx="9" ry="12" fill="#FF8A80" opacity="0.8" />
            <path d="M40 78 q-8 14 0 26" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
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
            <circle cx="17" cy="28" r="8" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="73" cy="28" r="8" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          <circle cx="45" cy="66" r="16" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="39" cy="63" r="2.4" fill="#3B2E5A" />
          <circle cx="51" cy="63" r="2.4" fill="#3B2E5A" />
          <path d={seated || done ? "M38 72 q7 7 14 0" : "M39 73 q6 3 12 0"} stroke="#3B2E5A" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="32" y="82" width="26" height="34" rx="10" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M38 116 l-4 10 M52 116 l4 10" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
        </svg>
        {/* hands drop zone */}
        <div ref={handsRef} className="absolute" style={{ left: "-30%", top: "-32%", width: "160%", height: "55%" }} aria-hidden />
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]">
          {seated
            ? fa
              ? "کودک بادکنکش را گرفت!"
              : "The child caught his balloon!"
            : fa
              ? "بادکنک را بگیر و تا دست‌های کودک پایین بکش."
              : "Grab the balloon and pull it down to the child's hands."}
        </p>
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
