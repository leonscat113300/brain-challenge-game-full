"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 214 — Pipe Paths. DOCX: کدام ظرف زودتر پر می‌شود؟ /            */
/* مسیر لوله‌ها را دنبال کن و ظرفی را انتخاب کن که ورودی آن مسدود       */
/* نیست. (مشاهده)                                                      */
/* A jug pours water into three pipes. The left pipe has a shut valve, */
/* the middle pipe's inlet is capped; only the right pipe runs clean   */
/* into its container. Tapping a blocked container = mistake + wiggle  */
/* at the block. Tapping the clear one = water flows and it fills.     */
/* ------------------------------------------------------------------ */

export default function Level214({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [win, setWin] = useState(false);
  const [wiggle, setWiggle] = useState<"valve" | "cap" | null>(null);
  const [hintBlock, setHintBlock] = useState<"valve" | "cap" | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const tapContainer = (which: "left" | "mid" | "right") => {
    if (solved || doneRef.current || win) return;
    if (which === "right") {
      doneRef.current = true;
      sfx.whoosh();
      onProgress(0.6);
      timers.current.push(setTimeout(() => sfx.sparkle(), 900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setWin(true);
          onSolved();
        }, 2100)
      );
    } else {
      sfx.fail();
      const mark = which === "left" ? "valve" : "cap";
      setWiggle(mark);
      setHintBlock(mark);
      timers.current.push(setTimeout(() => setWiggle(null), 650));
      onMistake({
        fa: mark === "valve" ? "شیرِ این لوله بسته است؛ آب رد نمی‌شود!" : "ورودی این ظرف با درپوش بسته شده!",
        en: mark === "valve" ? "This pipe's valve is shut — no water passes!" : "This container's inlet is capped shut!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E0F2F1 0%,#CDE9E4 100%)">
      {/* full-scene plumbing diagram */}
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* jug */}
        <rect x="168" y="8" width="64" height="40" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" />
        <path d="M180 44 q20 12 40 0" fill="#4DD0E1" opacity="0.85" />
        <text x="200" y="32" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
          {fa ? "آب" : "water"}
        </text>
        {/* distributor pipes */}
        <path d="M200 48 v22" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
        <path d="M62 70 h276" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
        {/* left pipe (valve blocks) */}
        <path d="M62 70 v150" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
        {/* middle pipe (cap blocks) */}
        <path d="M200 70 v112" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
        {/* right pipe (clear) */}
        <path d="M338 70 v150" stroke={win ? "#4DD0E1" : "#90A4AE"} strokeWidth="10" strokeLinecap="round" style={{ transition: "stroke .5s ease" }} />
        {/* valve (left, closed) */}
        <g style={wiggle === "valve" ? { animation: "wobble .55s ease both", transformBox: "fill-box", transformOrigin: "center" } : undefined}>
          <circle cx="62" cy="150" r="15" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M50 138 l24 24 M74 138 l-24 24" stroke="#FFF8F0" strokeWidth="5" strokeLinecap="round" />
        </g>
        {hintBlock === "valve" && (
          <text x="62" y="122" textAnchor="middle" fontSize="14" fontWeight="900" fill="#D84315" style={{ animation: "pop-in .3s ease both" }}>
            {fa ? "بسته!" : "shut!"}
          </text>
        )}
        {/* cap (middle) */}
        <g style={wiggle === "cap" ? { animation: "wobble .55s ease both", transformBox: "fill-box", transformOrigin: "center" } : undefined}>
          <rect x="187" y="176" width="26" height="14" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <line x1="200" y1="176" x2="200" y2="168" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
        </g>
        {hintBlock === "cap" && (
          <text x="200" y="160" textAnchor="middle" fontSize="14" fontWeight="900" fill="#D84315" style={{ animation: "pop-in .3s ease both" }}>
            {fa ? "بسته!" : "capped!"}
          </text>
        )}
        {/* containers */}
        {[62, 200, 338].map((cx, i) => (
          <g key={cx}>
            {/* fill liquid (only right one rises on win) */}
            <rect
              x={cx - 24}
              y={228}
              width="48"
              height="52"
              fill="#4DD0E1"
              style={{
                transformBox: "fill-box",
                transformOrigin: "bottom center",
                transform: win && i === 2 ? "scaleY(1)" : "scaleY(0)",
                transition: "transform 1.2s ease-out .4s",
              }}
            />
            <path d={`M${cx - 28} 222 h56 v44 q0 14 -12 14 h-32 q-12 0 -12 -14 Z`} fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          </g>
        ))}
        {/* tiny labels */}
        <text x="62" y="292" textAnchor="middle" fontSize="11" fontWeight="900" fill="#546E7A">{fa ? "۱" : "1"}</text>
        <text x="200" y="292" textAnchor="middle" fontSize="11" fontWeight="900" fill="#546E7A">{fa ? "۲" : "2"}</text>
        <text x="338" y="292" textAnchor="middle" fontSize="11" fontWeight="900" fill="#546E7A">{fa ? "۳" : "3"}</text>
      </svg>

      {/* water drops along the right pipe on win */}
      {win &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-10 w-[2.6%]" style={{ left: "81%", top: "22%", animation: `drop-fall .7s ${i * 0.18}s ease-in both` }} aria-hidden>
            <path d="M8 1 q5 7 0 13 q-5 -6 0 -13 Z" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="1.4" />
          </svg>
        ))}

      {/* invisible tap targets over the three containers */}
      {(["left", "mid", "right"] as const).map((which, i) => (
        <button
          key={which}
          onClick={() => tapContainer(which)}
          disabled={solved || win}
          aria-label={
            fa
              ? `ظرف ${["یک", "دو", "سه"][i]}`
              : `container ${["one", "two", "three"][i]}`
          }
          className="absolute"
          style={{
            left: `${[7.5, 42.5, 77.5][i]}%`,
            top: "72%",
            width: "17%",
            height: "24%",
            filter: hintPulse > 0 && !solved && which === "right" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        />
      ))}

      {/* celebration */}
      {win && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4DD0E1", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ظرف شمارهٔ ۳ زودتر پر شد!" : "Container 3 fills first!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "12%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DD0E1", "#FFD154", "#EF5350", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
