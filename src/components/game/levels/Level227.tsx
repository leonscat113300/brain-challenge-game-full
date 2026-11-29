"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 227 — Pipe Connection. DOCX: سه لوله باید به هم متصل شوند /    */
/* قطعات لوله را بچرخان تا مسیر پیوسته‌ای از مخزن تا خروجی ساخته شود.    */
/* (چرخاندن)                                                           */
/* A tank on the left, an outlet on the right, and three pipe pieces    */
/* between them. Each tap spins a piece a quarter turn; the path is     */
/* complete when all three lie horizontal. Opening the valve too early  */
/* = leaking drips + mistake. All aligned + valve = water flows!        */
/* ------------------------------------------------------------------ */

const START: number[] = [1, 3, 1]; // vertical orientations

function PipePiece({ angle }: { angle: number }) {
  return (
    <svg viewBox="0 0 100 100" className="block w-full" aria-hidden>
      <g transform={`rotate(${angle * 90} 50 50)`} style={{ transition: "transform .3s ease" }}>
        <rect x="10" y="41" width="80" height="18" rx="9" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="6" y="36" width="12" height="28" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        <rect x="82" y="36" width="12" height="28" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        <line x1="30" y1="46" x2="70" y2="46" stroke="#ECEFF1" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
    </svg>
  );
}

export default function Level227({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angles, setAngles] = useState<number[]>(START);
  const [flow, setFlow] = useState(false);
  const [done, setDone] = useState(false);
  const [leak, setLeak] = useState(false);
  const doneRef = useRef(false);
  const anglesRef = useRef<number[]>(START);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const allAligned = (a: number[]) => a.every((x) => x % 2 === 0);

  const tapPiece = (i: number) => {
    if (solved || doneRef.current || flow) return;
    const next = [...anglesRef.current];
    next[i] = (next[i] + 1) % 4;
    anglesRef.current = next;
    setAngles(next);
    sfx.tick();
    if (allAligned(next)) {
      sfx.chime();
      onProgress(0.7);
    }
  };

  const openValve = () => {
    if (solved || doneRef.current || flow) return;
    if (allAligned(anglesRef.current)) {
      doneRef.current = true;
      setFlow(true);
      sfx.whoosh();
      onProgress(0.95);
      timers.current.push(setTimeout(() => sfx.sparkle(), 900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2200)
      );
    } else {
      sfx.fail();
      setLeak(true);
      onMistake({
        fa: "مسیر ناقص است و آب چکه می‌کند! قطعه‌ها را افقی کن.",
        en: "The path is incomplete and water drips out! Turn the pieces horizontal.",
      });
      timers.current.push(setTimeout(() => setLeak(false), 1200));
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E0F2F1 0%,#D5E9E4 100%)">
      {/* plumbing scene */}
      <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* tank */}
        <rect x="14" y="86" width="72" height="78" rx="14" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.6" />
        <rect x="22" y="112" width="56" height="44" rx="8" fill="#4DD0E1" opacity="0.85" />
        <text x="50" y="80" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
          {fa ? "مخزن" : "tank"}
        </text>
        {/* tank stub */}
        <rect x="86" y="116" width="14" height="18" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        {/* outlet box */}
        <rect x="314" y="86" width="72" height="78" rx="14" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.6" />
        <rect x="322" y="112" width="56" height="44" rx="8" fill={done ? "#4DD0E1" : "#E0E0E0"} style={{ transition: "fill .8s ease" }} />
        <text x="350" y="80" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
          {fa ? "خروجی" : "outlet"}
        </text>
        {/* outlet stub */}
        <rect x="300" y="116" width="14" height="18" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
        {/* ghost dashed pipe when aligned */}
        {allAligned(angles) && !done && (
          <path d="M100 125 h200" stroke="#4DD0E1" strokeWidth="8" strokeLinecap="round" strokeDasharray="10 8" opacity="0.5" />
        )}
        {/* water flow on win */}
        {flow && <path d="M86 125 h228" stroke="#4DD0E1" strokeWidth="12" strokeLinecap="round" opacity="0.9" style={{ animation: "breathe 1s ease-in-out infinite" }} />}
        {/* leak drips */}
        {leak &&
          [0, 1, 2].map((i) => (
            <circle key={i} cx={130 + i * 70} cy="150" r="4" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="1.6" style={{ animation: `drop-fall .8s ${i * 0.15}s ease-in both` }} />
          ))}
      </svg>

      {/* three rotating pieces */}
      {[125, 200, 275].map((cx, i) => (
        <div key={cx} className="absolute" style={{ left: `${cx / 4 - 6}%`, top: "36%", width: "15%" }} aria-hidden>
          <PipePiece angle={angles[i]} />
        </div>
      ))}
      {/* piece tap zones */}
      {[125, 200, 275].map((cx, i) => (
        <button
          key={`z${cx}`}
          onClick={() => tapPiece(i)}
          disabled={solved || flow}
          aria-label={fa ? `قطعهٔ لولهٔ ${["یک", "دو", "سه"][i]}` : `pipe piece ${i + 1}`}
          className="absolute"
          style={{
            left: `${cx / 4 - 7}%`,
            top: "34%",
            width: "17%",
            height: "30%",
            filter: hintPulse > 0 && !solved && !allAligned(angles) ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          }}
        />
      ))}

      {/* valve button */}
      <button
        onClick={openValve}
        disabled={solved || flow}
        aria-label={fa ? "شیر آب" : "water valve"}
        className="absolute"
        style={{
          right: "5%",
          bottom: "12%",
          width: "24%",
          padding: "10px 6px",
          background: allAligned(angles) ? "#4DD0E1" : "#B0BEC5",
          color: "#fff",
          border: "3.5px solid #3B2E5A",
          borderRadius: 999,
          boxShadow: "0 4px 0 #3B2E5A",
          cursor: "pointer",
          filter: hintPulse > 0 && !solved && allAligned(angles) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <span className="text-sm font-black">{fa ? "شیر آب!" : "Valve!"}</span>
      </button>

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4DD0E1", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مسیر آب وصل شد!" : "The water path is connected!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DD0E1", "#FFD154", "#8BC34A", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
