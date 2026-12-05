"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 212 — The Broken Machine. DOCX: دستگاه آزمایشگاه از کار       */
/* افتاده است / اهرم را جا بزن و دکمهٔ شروع را بزن / Drag. A chunky    */
/* lab machine waits with an empty lever slot; the lever lies on the   */
/* bench. Drag the lever into its slot (±20px) → it snaps in; then     */
/* tap the green START button → gears spin, a box rides the belt,      */
/* celebration. Pressing START before the lever is a mistake.          */
/* ------------------------------------------------------------------ */

function GearSvg({ spin }: { spin: boolean }) {
  return (
    <svg viewBox="0 0 80 80" width="80" height="80" className="block" aria-hidden>
      <g style={spin ? { animation: "spin 2.4s linear infinite", transformOrigin: "40px 40px" } : undefined}>
        {/* 8 uniform teeth, drawn under the body so the joints stay clean */}
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x="36"
            y="5"
            width="8"
            height="15"
            rx="3"
            fill="#FFD154"
            stroke="#3B2E5A"
            strokeWidth="2.6"
            transform={`rotate(${i * 45} 40 40)`}
          />
        ))}
        <circle cx="40" cy="40" r="26" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
        <circle cx="40" cy="40" r="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="2.8" />
        <circle cx="40" cy="40" r="3.2" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
      </g>
    </svg>
  );
}

export default function Level212({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [leverIn, setLeverIn] = useState(false);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [startShake, setStartShake] = useState(false);
  const leverRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const pressStart = () => {
    if (solved || doneRef.current || running) return;
    if (!leverIn) {
      sfx.fail();
      setStartShake(true);
      timers.current.push(setTimeout(() => setStartShake(false), 600));
      onMistake({ fa: "دستگاه اهرم ندارد! اول اهرم را جا بزن.", en: "The machine has no lever! Slot it in first." });
      return;
    }
    doneRef.current = true;
    setRunning(true);
    sfx.unlock();
    onProgress(0.6);
    timers.current.push(setTimeout(() => sfx.chime(), 900));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2300)
    );
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || leverIn) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const l = leverRef.current?.getBoundingClientRect();
    const s = slotRef.current?.getBoundingClientRect();
    const hit = l && s && l.left + l.width / 2 >= s.left - 20 && l.left + l.width / 2 <= s.right + 20 && l.top + l.height / 2 >= s.top - 20 && l.top + l.height / 2 <= s.bottom + 20;
    setDrag(null);
    if (hit) {
      setLeverIn(true);
      sfx.unlock();
      onProgress(0.4);
    } else {
      sfx.fail();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#DCEDE9 100%)">
      {/* the big machine */}
      <div className="absolute" style={{ left: "8%", top: "6%", width: "56%" }} aria-hidden>
        <svg viewBox="0 0 300 220" className="block w-full">
          {/* body */}
          <rect x="8" y="10" width="284" height="200" rx="22" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="24" y="26" width="252" height="168" rx="16" fill="#FFE0B2" stroke="#3B2E5A" strokeWidth="2.8" />
          {/* screen */}
          <rect x="40" y="44" width="130" height="52" rx="10" fill={running ? "#C8E6C9" : "#FFCDD2"} stroke="#3B2E5A" strokeWidth="3" style={{ transition: "fill .5s ease" }} />
          <text x="105" y="80" textAnchor="middle" fontSize="22" fontWeight="900" fill={running ? "#2E7D32" : "#C62828"}>
            {running ? (fa ? "کار می‌کند!" : "RUNNING!") : fa ? "خاموش" : "OFF"}
          </text>
          {/* gears */}
          <g transform="translate(196 40) scale(0.62)"><GearSvg spin={running} /></g>
          <g transform="translate(232 74) scale(0.5)"><GearSvg spin={running} /></g>
          {/* conveyor belt */}
          <rect x="40" y="150" width="220" height="18" rx="9" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={56 + i * 36} y1="152" x2={56 + i * 36} y2="166" stroke="#607D8B" strokeWidth="3" style={running ? { animation: `spin 1.6s linear infinite`, transformOrigin: `${56 + i * 36}px 159px` } : undefined} />
          ))}
          {/* the little box riding the belt */}
          <rect x="86" y="122" width="34" height="28" rx="7" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="2.8" style={running ? { animation: "walk-out 2.6s .3s ease-in forwards" } : undefined} />
          {/* lever slot */}
          <rect x="196" y="110" width="30" height="16" rx="8" fill={leverIn ? "#4CAF50" : "#546E7A"} stroke="#3B2E5A" strokeWidth="2.8" />
          {/* lever once slotted */}
          {leverIn && (
            <g style={{ animation: "pop-in .35s ease both", transformOrigin: "211px 118px" }}>
              <rect x="207" y="86" width="8" height="30" rx="4" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.6" style={running ? { animation: "wobble 1s ease-in-out infinite", transformOrigin: "211px 116px" } : undefined} />
              <circle cx="211" cy="84" r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            </g>
          )}
        </svg>
        {/* slot drop zone */}
        <div ref={slotRef} className="absolute" style={{ left: "62%", top: "50%", width: "17%", height: "12%" }} aria-hidden />
      </div>

      {/* START button */}
      <button
        onClick={pressStart}
        disabled={solved || done || running}
        aria-label={fa ? "دکمهٔ شروع" : "start button"}
        className="absolute cursor-pointer"
        style={{
          right: "6%",
          bottom: "14%",
          width: "17%",
          animation: startShake ? "shake-hard .5s ease" : undefined,
          filter: !leverIn && hintPulse > 0 && !solved ? undefined : leverIn && hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
          <circle cx="40" cy="40" r="36" fill={running ? "#66BB6A" : "#4CAF50"} stroke="#3B2E5A" strokeWidth="3.2" style={{ animation: running ? "breathe 1s ease-in-out infinite" : undefined }} />
          <text x="40" y="47" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFF8F0">
            {fa ? "شروع" : "START"}
          </text>
        </svg>
        {!leverIn && (
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
            {fa ? "اهرم؟" : "lever?"}
          </span>
        )}
      </button>

      {/* loose lever on the bench */}
      {!leverIn && (
        <div
          ref={leverRef}
          role="button"
          aria-label={fa ? "اهرم جداشده" : "detached lever"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            right: "30%",
            bottom: "8%",
            width: "15%",
            touchAction: "none",
            zIndex: drag ? 50 : 30,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px) rotate(-8deg)` : "rotate(-8deg)",
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "bob 2.4s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 90 60" className="block w-full" aria-hidden>
            <rect x="10" y="34" width="70" height="12" rx="6" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="76" cy="26" r="14" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="4" y="30" width="14" height="20" rx="7" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.8" />
          </svg>
        </div>
      )}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "5%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دستگاه روشن شد!" : "The machine runs!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
