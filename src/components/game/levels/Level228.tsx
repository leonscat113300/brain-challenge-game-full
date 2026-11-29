"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 228 — The Robot's Memory. DOCX: ربات حافظه‌اش را از دست داده    */
/* است / سه نماد نمایش‌داده‌شده را به همان ترتیب لمس کن. (حافظه)         */
/* The robot's chest panel flashes three symbols in order (star,        */
/* triangle, circle). The child repeats the order on three buttons.     */
/* Wrong tap = mistake + the robot replays the sequence. Complete run   */
/* = the robot remembers and celebrates.                                */
/* ------------------------------------------------------------------ */

type Sym = "star" | "triangle" | "circle";
const SEQ: Sym[] = ["star", "triangle", "circle"];
const BUTTON_ORDER: Sym[] = ["circle", "star", "triangle"]; // shuffled row

function SymIcon({ sym, active, size = 44 }: { sym: Sym; active: boolean; size?: number }) {
  const stroke = "#3B2E5A";
  return (
    <svg viewBox="0 0 60 60" style={{ width: size, height: size }} aria-hidden>
      {sym === "star" && (
        <path
          d="M30 6 l7.6 16 17.4 2.4 -12.6 12 3.2 17.6 -15.6 -8.4 -15.6 8.4 3.2 -17.6 -12.6 -12 17.4 -2.4 Z"
          fill={active ? "#FFD154" : "#E8DFC8"}
          stroke={stroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {sym === "triangle" && (
        <path d="M30 8 L54 50 H6 Z" fill={active ? "#FF8A65" : "#E8DFC8"} stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
      )}
      {sym === "circle" && <circle cx="30" cy="30" r="21" fill={active ? "#4DD0E1" : "#E8DFC8"} stroke={stroke} strokeWidth="3.2" />}
    </svg>
  );
}

export default function Level228({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState<"showing" | "input">("showing");
  const [active, setActive] = useState<Sym | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [done, setDone] = useState(false);
  const inputRef = useRef(0);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const playSequence = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("showing");
    inputRef.current = 0;
    setInputIdx(0);
    SEQ.forEach((sym, i) => {
      timers.current.push(
        setTimeout(() => {
          setActive(sym);
          sfx.tick();
        }, 500 + i * 850)
      );
      timers.current.push(setTimeout(() => setActive(null), 500 + i * 850 + 560));
    });
    timers.current.push(
      setTimeout(() => {
        setPhase("input");
        sfx.pop();
      }, 500 + SEQ.length * 850)
    );
  };

  useEffect(() => {
    const start = setTimeout(() => playSequence(), 400);
    return () => {
      clearTimeout(start);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const tapSym = (sym: Sym) => {
    if (solved || doneRef.current || phase !== "input") return;
    if (sym === SEQ[inputRef.current]) {
      const nextIdx = inputRef.current + 1;
      inputRef.current = nextIdx;
      setInputIdx(nextIdx);
      sfx.chime();
      setActive(sym);
      timers.current.push(setTimeout(() => setActive(null), 320));
      onProgress(0.3 + nextIdx * 0.2);
      if (nextIdx === SEQ.length) {
        doneRef.current = true;
        setPhase("showing");
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.sparkle(), 600));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
        timers.current.push(setTimeout(() => sfx.cheer(), 1700));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 2100)
        );
      }
    } else {
      sfx.fail();
      onMistake({
        fa: "ترتیب اشتباه شد! ربات دوباره نشان می‌دهد.",
        en: "Wrong order! The robot will show it again.",
      });
      timers.current.push(setTimeout(() => playSequence(), 1100));
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FCE4EC 0%,#F6D8E5 100%)">
      {/* the robot */}
      <div className="absolute" style={{ left: "50%", top: "5%", width: "40%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 220 230" className="block w-full">
          <line x1="110" y1="14" x2="110" y2="34" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          <circle cx="110" cy="10" r="8" fill={done ? "#8BC34A" : "#FFD154"} stroke="#3B2E5A" strokeWidth="3" />
          {/* head */}
          <rect x="36" y="34" width="148" height="86" rx="22" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
          {done ? (
            <g stroke="#3B2E5A" strokeWidth="4.4" fill="none" strokeLinecap="round">
              <path d="M64 74 q9 -11 18 0" />
              <path d="M138 74 q9 -11 18 0" />
              <path d="M92 96 q18 12 36 0" />
            </g>
          ) : (
            <g>
              <circle cx="73" cy="76" r="7" fill="#3B2E5A" />
              <circle cx="147" cy="76" r="7" fill="#3B2E5A" />
              <rect x="98" y="94" width="24" height="5" rx="2.5" fill="#3B2E5A" />
            </g>
          )}
          {/* chest panel with three indicator windows */}
          <rect x="52" y="126" width="116" height="72" rx="16" fill="#37474F" stroke="#3B2E5A" strokeWidth="4" />
          {SEQ.map((sym, i) => (
            <g key={sym}>
              <rect x={62 + i * 36} y="136" width="30" height="30" rx="8" fill={active === sym ? "#FFF8F0" : "#263238"} stroke="#3B2E5A" strokeWidth="2.6" style={{ transition: "fill .2s ease" }} />
              <g transform={`translate(${62 + i * 36 + 1} 138) scale(0.47)`}>
                <SymIcon sym={sym} active={false} size={60} />
              </g>
            </g>
          ))}
          <rect x="62" y="176" width="96" height="12" rx="6" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="2.6" />
          {/* progress pips */}
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={74 + i * 18} cy="182" r="4" fill={inputIdx > i ? "#8BC34A" : "#546E7A"} />
          ))}
        </svg>
      </div>

      {/* instruction bubble */}
      <div
        className="pointer-events-none absolute z-30 w-fit px-3 py-1"
        style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#FFF8F0", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
        role="status"
      >
        <span className="text-xs font-black text-[#3B2E5A]">
          {phase === "showing" ? (fa ? "خوب نگاه کن..." : "Watch closely...") : fa ? "حالا به همان ترتیب لمس کن!" : "Now repeat the order!"}
        </span>
      </div>

      {/* symbol buttons */}
      <div className="absolute" style={{ left: "50%", bottom: "12%", width: "80%", transform: "translateX(-50%)" }}>
        <div className="flex justify-between" dir="ltr">
          {BUTTON_ORDER.map((sym) => {
            const dim = phase !== "input" || done || solved;
            return (
              <button
                key={sym}
                onClick={() => tapSym(sym)}
                disabled={dim}
                aria-label={fa ? `نماد ${sym === "star" ? "ستاره" : sym === "triangle" ? "مثلث" : "دایره"}` : `${sym} symbol`}
                className="card-chunky flex items-center justify-center"
                style={{
                  width: "27%",
                  padding: "8px 0",
                  background: "#FFF8F0",
                  cursor: dim ? "default" : "pointer",
                  opacity: dim ? 0.55 : 1,
                  filter: hintPulse > 0 && !solved && phase === "input" ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                }}
              >
                <SymIcon sym={sym} active={false} />
              </button>
            );
          })}
        </div>
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "12%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "حافظهٔ ربات برگشت!" : "The robot remembers!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FF8A65", "#4DD0E1", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
