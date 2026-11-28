"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 166 — The Stuck Eraser. DOCX: پاک‌کن روی سقف کلاس گیر کرده؛   */
/* آن را پایین بیاور. / خط‌کش را به سمت پاک‌کن بکش تا آن را پایین       */
/* بیندازد. Drag the long ruler upward until its top knocks the        */
/* eraser stuck between the ceiling planks; the eraser drops down,     */
/* bounces on the floor and the level is solved. Tapping the eraser    */
/* directly is a mistake (too high to reach).                          */
/* ------------------------------------------------------------------ */

export default function Level166({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rulerY, setRulerY] = useState<number | null>(null); // px offset while dragging
  const [knocked, setKnocked] = useState(false);
  const [eraserDown, setEraserDown] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const eraserRef = useRef<HTMLDivElement | null>(null);
  const startY = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onRulerDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || knocked) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    startY.current = e.clientY;
    setRulerY(0);
    sfx.pop();
  };
  const onRulerMove = (e: React.PointerEvent) => {
    if (rulerY === null || knocked) return;
    const dy = Math.min(0, e.clientY - startY.current); // only upward
    setRulerY(dy);
    /* knock check: ruler top vs eraser bottom */
    const r = rulerRef.current?.getBoundingClientRect();
    const er = eraserRef.current?.getBoundingClientRect();
    if (r && er && r.top <= er.bottom + 6) {
      knock();
    }
  };
  const onRulerUp = () => {
    if (knocked) return;
    setRulerY(null);
  };

  const knock = () => {
    if (doneRef.current || knocked) return;
    setKnocked(true);
    setRulerY(null);
    sfx.boing();
    onProgress(0.6);
    timers.current.push(setTimeout(() => setEraserDown(true), 220));
    timers.current.push(setTimeout(() => sfx.pop(), 950));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1700));
    timers.current.push(
      setTimeout(() => {
        doneRef.current = true;
        setDone(true);
        onProgress(1);
        onSolved();
      }, 2400)
    );
  };

  const tapEraser = () => {
    if (solved || doneRef.current || knocked) return;
    sfx.pop();
    onMistake(lang === "fa" ? { fa: "دستت به آن نمی‌رسد! وسیله‌ای پیدا کن.", en: "You can't reach it! Find a tool." } : undefined);
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3F0FA 0%,#E4DEF2 100%)">
      {/* ceiling planks */}
      <svg viewBox="0 0 400 46" preserveAspectRatio="none" className="absolute inset-x-0 top-0 w-full" style={{ height: "9%" }} aria-hidden>
        <rect width="400" height="46" fill="#CFC5B8" />
        <path d="M0 2 h400 M0 22 h400 M0 42 h400" stroke="#3B2E5A" strokeWidth="2.6" opacity="0.35" />
      </svg>

      {/* floor */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "11%" }} aria-hidden>
        <rect width="400" height="50" fill="#D9CFC4" />
        <path d="M0 3 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* blackboard decoration (left) */}
      <div className="absolute rounded-xl border-4 border-[#8C5A2B] bg-[#2E5E4E]" style={{ left: "6%", top: "26%", width: "30%", height: "26%" }}>
        <svg viewBox="0 0 100 60" className="block h-full w-full" aria-hidden>
          <path d="M14 16 q10 -5 20 0 M14 32 h30 M14 44 h22" stroke="#FAFAFA" strokeWidth="3" strokeLinecap="round" opacity="0.75" fill="none" />
        </svg>
      </div>

      {/* eraser stuck on the ceiling */}
      <div
        ref={eraserRef}
        className="absolute cursor-pointer"
        style={{
          left: "56%",
          top: "8.5%",
          width: "17%",
          zIndex: 20,
          filter: hintPulse > 0 && !solved && !knocked ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
        onClick={tapEraser}
        role="button"
        aria-label={lang === "fa" ? "پاک‌کن گیر کرده" : "stuck eraser"}
      >
        <svg viewBox="0 0 80 44" className="block w-full" style={{ animation: !knocked ? "breathe 1.8s ease-in-out infinite" : undefined }}>
          <rect x="4" y="10" width="72" height="26" rx="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="4" y="10" width="72" height="10" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          {/* squeezed between planks */}
          <path d="M2 4 h76 M2 42 h76" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
        </svg>
      </div>

      {/* falling eraser (after the knock) */}
      {knocked && (
        <div className="pointer-events-none absolute" style={{ left: "56%", top: "8.5%", width: "17%", zIndex: 25 }}>
          <svg
            viewBox="0 0 80 44"
            className="block w-full"
            style={{
              animation: eraserDown ? "drop-fall .8s cubic-bezier(.4,0,.7,1.4) forwards" : undefined,
            }}
          >
            <rect x="4" y="10" width="72" height="26" rx="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(18 40 22)" />
            <rect x="4" y="10" width="72" height="10" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" transform="rotate(18 40 22)" />
          </svg>
        </div>
      )}
      {/* eraser landed on the floor */}
      {eraserDown && (
        <div className="pointer-events-none absolute" style={{ left: "58%", bottom: "8%", width: "17%", zIndex: 25 }}>
          <svg viewBox="0 0 80 44" className="block w-full" style={{ animation: "pop-in .35s ease both" }}>
            <rect x="4" y="14" width="72" height="26" rx="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(-8 40 26)" />
            <rect x="4" y="14" width="72" height="10" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-8 40 26)" />
          </svg>
        </div>
      )}

      {/* draggable ruler */}
      <div
        ref={rulerRef}
        role="button"
        aria-label={lang === "fa" ? "خط‌کش بلند" : "long ruler"}
        onPointerDown={onRulerDown}
        onPointerMove={onRulerMove}
        onPointerUp={onRulerUp}
        onPointerCancel={onRulerUp}
        className="absolute cursor-grab"
        style={{
          left: "38%",
          bottom: "9%",
          width: "11%",
          height: "52%",
          touchAction: "none",
          zIndex: 30,
          transform: rulerY !== null ? `translateY(${rulerY}px)` : undefined,
          transition: rulerY === null && !knocked ? "transform .2s ease" : undefined,
          filter: hintPulse > 0 && !solved && !knocked ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          animation: knocked ? "wobble .5s ease-in-out" : undefined,
        }}
      >
        <svg viewBox="0 0 44 210" className="block h-full w-full drop-shadow-[0_4px_0_rgba(59,46,90,0.25)]">
          <rect x="6" y="4" width="32" height="202" rx="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
          {[24, 48, 72, 96, 120, 144, 168, 192].map((y) => (
            <path key={y} d={`M10 ${y} h14`} stroke="#B97E0A" strokeWidth="3" strokeLinecap="round" />
          ))}
        </svg>
      </div>

      {/* sparkle burst when the eraser lands */}
      {eraserDown && (
        <svg viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ left: "62%", bottom: "18%", width: "9%", zIndex: 26, animation: "pop-in .4s ease both" }} aria-hidden>
          <path d="M30 6 L34 22 L50 18 L38 30 L50 42 L34 38 L30 54 L26 38 L10 42 L22 30 L10 18 L26 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
        </svg>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "پاک‌کن آزاد شد!" : "Eraser is free!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "24%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
