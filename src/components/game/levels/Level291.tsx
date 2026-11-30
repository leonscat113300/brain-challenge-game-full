"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 291 — The Brick Wall. DOCX: ساختمان در حال ساخت است؛ کارگر به  */
/* آجر نیاز دارد / آجرها را از پایین به بالا روی دیوار قرار بده. (Drag) */
/* A wall frame has three dashed rows. Three loose bricks wait by the  */
/* pile. Rows only accept in order: bottom → middle → top. Dropping on */
/* an upper row early = mistake (walls cannot float); filled row =     */
/* mistake. Complete all three → the worker celebrates → win.          */
/* Differs from L288 (numeric coin sums) and L281 (shape patches):     */
/* a strict bottom-up placement order on level-gated slots.            */
/* ------------------------------------------------------------------ */

export default function Level291({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<boolean[]>([false, false, false]);
  const [placed, setPlaced] = useState(0);
  const [done, setDone] = useState(false);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const filledRef = useRef<boolean[]>([false, false, false]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const currentRow = filled.findIndex((f) => !f);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.cheer(), 500));
    timers.current.push(setTimeout(() => sfx.sparkle(), 950));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2200)
    );
  };

  const placeBrick = (api: { reset: () => void }, brickRef: React.RefObject<HTMLElement | null>) => {
    /* find which row the brick was dropped on */
    let target = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(brickRef, { current: rowRefs.current[i] }, 16)) {
        target = i;
        break;
      }
    }
    if (target < 0) {
      api.reset();
      return;
    }
    const cur = filledRef.current.findIndex((f) => !f);
    if (target < cur) {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "این ردیف پر شده است؛ ردیفِ خالیِ بالایی را پر کن.",
        en: "That row is already filled; fill the next empty row.",
      });
      return;
    }
    if (target > cur) {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "دیوار از پایین به بالا ساخته می‌شود؛ اول ردیف پایین!",
        en: "The wall builds from the bottom up; the bottom row first!",
      });
      return;
    }
    api.reset();
    filledRef.current = filledRef.current.map((f, k) => (k === target ? true : f));
    setFilled(filledRef.current);
    sfx.pop();
    const n = filledRef.current.filter(Boolean).length;
    setPlaced(n);
    onProgress((n / 3) * 0.9);
    if (n === 3) {
      timers.current.push(setTimeout(finish, 400));
    } else {
      timers.current.push(setTimeout(() => sfx.tick(), 300));
    }
  };

  /* three identical loose bricks */
  const Brick = ({ idx }: { idx: number }) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const frozen = solved || done;
    const drag = useDragMove((d, api) => {
      if (frozen) return;
      placeBrick(api, ref);
    });
    /* if not yet placed, stay in the pile */
    return (
      <div
        ref={ref}
        {...drag.bind}
        className="absolute cursor-grab touch-none"
        style={{
          left: `${5 + idx * 15.5}%`,
          top: "74%",
          width: "13%",
          transform: `translate(${drag.x}px, ${drag.y}px)`,
          filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          zIndex: 8,
        }}
        aria-label={fa ? "آجر" : "brick"}
      >
        <svg viewBox="0 0 90 50" className="block w-full">
          <rect x="4" y="6" width="82" height="38" rx="7" fill="#C9563C" stroke="#7E2E1C" strokeWidth="5" />
          <line x1="16" y1="6" x2="16" y2="44" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
          <line x1="45" y1="6" x2="45" y2="44" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
          <line x1="74" y1="6" x2="74" y2="44" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
        </svg>
      </div>
    );
  };

  const hlRow = hintPulse > 0 && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#FFE3B3 0%,#FFF3DC 50%,#D9C9A8 100%)">
      {/* crane */}
      <svg viewBox="0 0 400 90" className="absolute inset-x-0" style={{ top: 0, width: "100%" }} aria-hidden>
        <rect x="20" y="8" width="10" height="82" fill="#8A9B6E" stroke="#5E6B45" strokeWidth="3" />
        <line x1="25" y1="10" x2="330" y2="34" stroke="#5E6B45" strokeWidth="6" />
        <line x1="25" y1="10" x2="330" y2="12" stroke="#5E6B45" strokeWidth="6" />
        <line x1="290" y1="14" x2="290" y2="52" stroke="#5E6B45" strokeWidth="4" />
        <rect x="274" y="52" width="32" height="24" rx="4" fill="#FFB300" stroke="#8D5B00" strokeWidth="3" />
        {[60, 120, 180, 240].map((x) => (
          <line key={x} x1={x} y1="12" x2={x - 10} y2="30" stroke="#5E6B45" strokeWidth="3" />
        ))}
      </svg>

      {/* worker (left) */}
      <div className="absolute" style={{ left: "6%", top: "40%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 100 140" className="block w-full" style={done ? { animation: "bob .5s ease-in-out infinite alternate" } : undefined}>
          <path d="M18 138 q4 -48 32 -48 q28 0 32 48 z" fill="#FFB300" stroke="#8D5B00" strokeWidth="4" />
          <circle cx="50" cy="52" r="28" fill="#FFE0B2" stroke="#8A4B23" strokeWidth="4" />
          {/* hard hat */}
          <path d="M22 46 q28 -26 56 0 l0 -6 q-28 -20 -56 0 z" fill="#FFD154" stroke="#8D5B00" strokeWidth="3.5" />
          <rect x="42" y="16" width="16" height="10" rx="4" fill="#FFD154" stroke="#8D5B00" strokeWidth="3" />
          <circle cx="41" cy="56" r="4" fill="#3B2E2A" />
          <circle cx="59" cy="56" r="4" fill="#3B2E2A" />
          {done ? (
            <>
              <circle cx="41" cy="66" r="4.5" fill="#3B2E2A" />
              <circle cx="59" cy="66" r="4.5" fill="#3B2E2A" />
              <path d="M44 72 q6 8 12 0" fill="none" stroke="#8A4B23" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <path d="M44 70 q6 -5 12 0" fill="none" stroke="#8A4B23" strokeWidth="3.5" strokeLinecap="round" />
          )}
        </svg>
      </div>

      {/* wall frame with three rows (bottom → top) */}
      <div className="absolute" style={{ left: "58%", top: "26%", width: "32%", height: "56%" }} aria-hidden>
        {[0, 1, 2].map((r) => {
          const isFilled = filled[r];
          const isNext = r === currentRow && !done;
          return (
            <div
              key={r}
              ref={(el) => {
                rowRefs.current[r] = el;
              }}
              className="absolute"
              style={{ left: 0, bottom: `${r * 34}%`, width: "100%", height: "30%" }}
            >
              <svg viewBox="0 0 120 40" className="block h-full w-full">
                <rect
                  x="3"
                  y="3"
                  width="114"
                  height="34"
                  rx="6"
                  fill={isFilled ? "#C9563C" : "#FFF7E8"}
                  stroke={isNext && hlRow ? "#E8A100" : isFilled ? "#7E2E1C" : "#9C8A66"}
                  strokeWidth="4"
                  strokeDasharray={isFilled ? undefined : "10 7"}
                />
                {isFilled && (
                  <>
                    <line x1="30" y1="3" x2="30" y2="37" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
                    <line x1="60" y1="3" x2="60" y2="37" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
                    <line x1="90" y1="3" x2="90" y2="37" stroke="#7E2E1C" strokeWidth="3.5" opacity="0.55" />
                  </>
                )}
                {!isFilled && isNext && (
                  <text x="60" y="26" textAnchor="middle" fontSize="15" fontWeight="900" fill="#B98A4E">
                    {fa ? "اول اینجا" : "here first"}
                  </text>
                )}
              </svg>
            </div>
          );
        })}
      </div>

      {/* scaffold hint row numbers */}
      <div className="absolute" style={{ left: "92%", top: "26%", width: "8%", height: "56%" }} aria-hidden>
        {[0, 1, 2].map((r) => (
          <div key={r} className="absolute w-full text-center text-[10px] font-black" style={{ bottom: `${r * 34 + 10}%`, color: "#8A6D3B" }}>
            {fa ? ["۱", "۲", "۳"][r] : [1, 2, 3][r]}
          </div>
        ))}
      </div>

      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[12%]" style={{ background: "#C9B896", borderTop: "6px solid #9C8A66" }} aria-hidden />

      {/* brick pile */}
      {[0, 1, 2].slice(placed).map((i) => (
        <Brick key={i} idx={i} />
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5E4A2E]">
          {done
            ? fa
              ? "دیوار کامل شد!"
              : "The wall is complete!"
            : `${fa ? "آجر را روی ردیف خالی بگذار؛" : "Drop a brick on the empty row;"} ${currentRow === 0 ? (fa ? "اول از پایین." : "bottom first.") : currentRow === 1 ? (fa ? "حالا وسط." : "now the middle.") : (fa ? "حالا ردیف بالا." : "now the top row.")}`}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#8D5B00", color: "#fff", border: "3px solid #5E3C00", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دیوار ساخت!" : "Wall built!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#C9563C", "#FFD54F", "#FFB300", "#66BB6A"][i]} stroke="#5E3C00" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
