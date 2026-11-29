"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 229 — The Big Bubble. DOCX: حباب بزرگ جلوی دستگاه را گرفته     */
/* است / شیر خروجی را باز کن تا فشار کم شود و حباب از بین برود.         */
/* (لمس)                                                               */
/* A shiny bubble covers the machine's panel. Tapping the bubble itself */
/* = mistake ("it needs less pressure!"). Tapping the side valve wheel  */
/* hisses, the bubble shrinks, pops, and the happy panel is revealed.   */
/* ------------------------------------------------------------------ */

export default function Level229({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [bubble, setBubble] = useState<"big" | "shrinking" | "popped">("big");
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const openValve = () => {
    if (solved || doneRef.current || bubble !== "big") return;
    doneRef.current = true;
    sfx.whoosh();
    setBubble("shrinking");
    onProgress(0.7);
    timers.current.push(
      setTimeout(() => {
        setBubble("popped");
        sfx.pop();
        sfx.sparkle();
        onProgress(0.95);
      }, 900)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2000)
    );
  };

  const tapBubble = () => {
    if (solved || doneRef.current || bubble !== "big") return;
    sfx.fail();
    sfx.boing();
    onMistake({
      fa: "تا وقتی فشار هست، حباب نمی‌ترکد! شیر کناری را باز کن.",
      en: "While there is pressure the bubble won't pop! Open the side valve.",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#E0F2F1 0%,#D5E9E4 100%)">
      {/* machine */}
      <div className="absolute" style={{ left: "24%", top: "18%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 300 210" className="block w-full">
          {/* body */}
          <rect x="30" y="40" width="240" height="140" rx="22" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
          {/* panel (revealed after pop) */}
          <rect x="80" y="70" width="140" height="80" rx="14" fill={bubble === "popped" ? "#263238" : "#37474F"} stroke="#3B2E5A" strokeWidth="3.4" />
          {bubble === "popped" ? (
            <g>
              <circle cx="150" cy="108" r="22" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M140 108 l7 8 14 -16" fill="none" stroke="#FFF8F0" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="118" cy="96" r="3.4" fill="#8BC34A" />
              <circle cx="184" cy="122" r="3.4" fill="#8BC34A" />
            </g>
          ) : (
            <text x="150" y="116" textAnchor="middle" fontSize="20" fontWeight="900" fill="#78909C">? ? ?</text>
          )}
          {/* valve wheel on the left side */}
          <g style={{ filter: hintPulse > 0 && !solved && bubble === "big" ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <rect x="10" y="92" width="24" height="20" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="26" cy="102" r="20" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3.6" />
            <path d="M10 102 h32 M26 86 v32 M15 91 l22 22 M37 91 l-22 22" stroke="#FFF8F0" strokeWidth="2.8" strokeLinecap="round" />
          </g>
          {/* pressure hiss lines */}
          {bubble === "shrinking" &&
            [0, 1, 2].map((i) => (
              <path key={i} d={`M${34 + i * 10} 70 q-8 -8 0 -16`} stroke="#B0BEC5" strokeWidth="3" fill="none" strokeLinecap="round" style={{ animation: `breathe .8s ${i * 0.12}s ease-in-out infinite` }} />
            ))}
          {/* feet */}
          <rect x="56" y="180" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="214" y="180" width="30" height="14" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {/* valve tap zone */}
        <button
          onClick={openValve}
          disabled={solved || done}
          aria-label={fa ? "شیر خروجی" : "outlet valve"}
          className="absolute cursor-pointer"
          style={{ left: "-8%", top: "38%", width: "26%", aspectRatio: "1", background: "transparent", border: "none" }}
        />
        {/* bubble tap zone */}
        {bubble !== "popped" && (
          <button
            onClick={tapBubble}
            disabled={solved || done}
            aria-label={fa ? "حباب" : "bubble"}
            className="absolute cursor-pointer"
            style={{ left: "24%", top: "22%", width: "52%", aspectRatio: "1.3", background: "transparent", border: "none" }}
          />
        )}
      </div>

      {/* the bubble itself */}
      {bubble !== "popped" && (
        <div
          className="pointer-events-none absolute z-20"
          style={{
            left: "36%",
            top: "22%",
            width: "28%",
            aspectRatio: "1",
            transform: bubble === "shrinking" ? "scale(0.25)" : "scale(1)",
            opacity: bubble === "shrinking" ? 0.7 : 1,
            transition: "transform .9s ease-in, opacity .9s ease-in",
          }}
          aria-hidden
        >
          <svg viewBox="0 0 120 120" className="block w-full" style={{ animation: "breathe 2.2s ease-in-out infinite" }}>
            <circle cx="60" cy="60" r="52" fill="#B3E5FC" opacity="0.55" stroke="#81B9D8" strokeWidth="3" />
            <ellipse cx="42" cy="38" rx="14" ry="9" fill="#FFF8F0" opacity="0.85" transform="rotate(-28 42 38)" />
            <circle cx="80" cy="82" r="6" fill="#FFF8F0" opacity="0.6" />
          </svg>
        </div>
      )}
      {bubble === "shrinking" &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-20 w-[2.8%]" style={{ left: `${47 + (i % 2) * 8}%`, top: `${30 + Math.floor(i / 2) * 10}%`, animation: `star-pop .5s ${i * 0.12}s ease both` }} aria-hidden>
            <path d="M8 1 l2.2 5 5.3 0.6 -4 3.6 1.2 5.2 -4.7 -2.7 -4.7 2.7 1.2 -5.2 -4 -3.6 5.3 -0.6 Z" fill="#B3E5FC" stroke="#3B2E5A" strokeWidth="1.4" />
          </svg>
        ))}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "حباب ترکید؛ دستگاه آزاد شد!" : "Bubble popped — device is free!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#FFD154", "#8BC34A", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
