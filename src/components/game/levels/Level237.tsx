"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 237 — The Mechanical Arm. DOCX: ربات باید یک جعبهٔ سنگین را    */
/* بلند کند. / بازوی مکانیکی را به محل اتصال روی جعبه وصل کن.           */
/* (Drag — Mount)                                                      */
/* A heavy box sits on the floor with two spots: a red screw (decoy)   */
/* and a yellow ring mount (correct). The mechanical arm hangs on the  */
/* wall bracket. Drag the arm; dropping on the ring → arm attaches,    */
/* lifts the box, robot cheers → win. Dropping on the screw or floor   */
/* → mistake, arm returns.                                             */
/* ------------------------------------------------------------------ */

export default function Level237({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [attached, setAttached] = useState(false);
  const [lifting, setLifting] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const armRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const screwRef = useRef<HTMLDivElement | null>(null);
  const arm = useDragMove();

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  };

  const onUp = () => {
    if (!arm.dragging) return;
    if (armRef.current) {
      if (overElement(armRef, ringRef, 16)) {
        setAttached(true);
        sfx.pop();
        onProgress(0.6);
        arm.reset();
        timers.current.push(setTimeout(() => sfx.whoosh(), 350));
        timers.current.push(setTimeout(() => setLifting(true), 600));
        timers.current.push(setTimeout(finish, 1700));
        return;
      }
      if (overElement(armRef, screwRef, 14)) {
        sfx.fail();
        onMistake({
          fa: "این پیچ قرمز جایش بازو نیست! بازو را روی حلقهٔ زرد بگذار.",
          en: "The red screw is not the spot! Drop the arm on the yellow ring.",
        });
        arm.reset();
        return;
      }
      if (arm.everMoved) {
        sfx.fail();
        onMistake({
          fa: "بازو را به محل اتصال روی جعبه وصل کن!",
          en: "Attach the arm to the mount on the box!",
        });
      }
    }
    arm.reset();
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* wall bracket */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute" style={{ left: 0, top: "10%", width: "100%", height: "5%" }} aria-hidden>
        <rect x="20" width="90" height="18" y="6" rx="8" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* arm (hangs on bracket; draggable) */}
      {!attached && (
        <div
          ref={armRef}
          {...arm.bind}
          onPointerUp={onUp}
          className="absolute cursor-grab touch-none"
          style={{
            left: "5%",
            top: "12%",
            width: "26%",
            transform: `translate(${arm.x}px, ${arm.y}px) rotate(${arm.dragging ? 8 : 0}deg)`,
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 30,
          }}
          role="button"
          aria-label={fa ? "بازوی مکانیکی" : "mechanical arm"}
        >
          <svg viewBox="0 0 120 110" className="block w-full">
            <rect x="38" y="0" width="44" height="16" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="50" y="14" width="20" height="18" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="18" y="30" width="84" height="20" rx="9" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="3.4" />
            <rect x="60" y="46" width="22" height="34" rx="8" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(18 71 46)" />
            {/* claw */}
            <g transform="translate(80 78) rotate(18)">
              <path d="M0 0 q-12 12 -2 22" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
              <path d="M14 0 q12 12 2 22" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      )}

      {/* heavy box */}
      <div
        className="absolute"
        style={{ left: "38%", top: lifting ? "26%" : "52%", width: "34%", transition: "top 1s ease-in-out" }}
        aria-hidden
      >
        <svg viewBox="0 0 160 130" className="block w-full">
          <rect x="10" y="20" width="140" height="100" rx="10" fill="#C8A27C" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M10 60 h140 M80 20 v100" stroke="#3B2E5A" strokeWidth="3" opacity="0.55" />
          {/* red screw decoy */}
          <circle cx="42" cy="40" r="9" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M36 40 h12 M42 34 v12" stroke="#3B2E5A" strokeWidth="2.4" />
          {/* yellow ring mount (correct) */}
          <circle cx="104" cy="40" r="12" fill={attached ? "#B0BEC5" : "#FFD154"} stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="104" cy="40" r="5" fill="#FFF8E1" />
        </svg>
        {/* hit zones inside the box container so they track the visuals */}
        {!attached && (
          <>
            <div ref={ringRef} className="absolute" style={{ left: "56%", top: "14%", width: "28%", height: "32%" }} aria-hidden />
            <div ref={screwRef} className="absolute" style={{ left: "12%", top: "14%", width: "28%", height: "32%" }} aria-hidden />
          </>
        )}
        <div className="absolute inset-x-0" style={{ top: attached ? "-56%" : "-16%", height: "60%" }} aria-hidden>
          {!attached && (
            <p className="text-center text-[11px] font-black text-[#3B2E5A]">
              {fa ? "دو نقطه روی جعبه!" : "two spots on the box!"}
            </p>
          )}
        </div>
      </div>

      {/* attached arm: grabs the ring and lifts */}
      {attached && (
        <div className="absolute" style={{ left: "52%", top: lifting ? "2%" : "30%", width: "30%", transition: "top 1s ease-in-out" }} aria-hidden>
          <svg viewBox="0 0 150 130" className="block w-full">
            <rect x="104" y="18" width="20" height="16" rx="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="60" y="26" width="52" height="16" rx="8" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="3.4" />
            <path d="M64 42 q-18 14 -10 40" fill="none" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
            <path d="M64 42 q-18 14 -10 40" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 5" />
            <path d="M100 34 q6 -14 4 -18" fill="none" stroke="#78909C" strokeWidth="8" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* robot cheering */}
      <div className="absolute" style={{ left: "6%", bottom: "2%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 90 100" className="block w-full">
          <line x1="45" y1="10" x2="45" y2="24" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="45" cy="8" r="5" fill={lifting || done ? "#4CAF50" : "#B0BEC5"} stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="20" y="24" width="50" height="38" rx="12" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="36" cy="42" r="5.6" fill="#3B2E5A" />
          <circle cx="54" cy="42" r="5.6" fill="#3B2E5A" />
          <path d="M35 53 q10 7 20 0" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          {/* arms up when lifting */}
          <rect x={lifting || done ? "6" : "12"} y={lifting || done ? "14" : "30"} width="9" height="24" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" transform={lifting || done ? "rotate(-30 12 40)" : undefined} />
          <rect x={lifting || done ? "74" : "69"} y={lifting || done ? "14" : "30"} width="9" height="24" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" transform={lifting || done ? "rotate(30 78 40)" : undefined} />
          <rect x="28" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="50" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {lifting && !done && (
          <div className="pointer-events-none absolute -top-8 right-0 w-fit px-2 py-0.5" style={{ background: "#fff", border: "2.5px solid #3B2E5A", borderRadius: 10, animation: "pop-in .3s ease both" }}>
            <span className="text-[11px] font-black text-[#3B2E5A]">{fa ? "هوف! سنگین است!" : "heave!"}</span>
          </div>
        )}
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#C4B1D6" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#FFB74D", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "جعبه بلند شد!" : "The box is lifted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8E24AA", "#FFD154", "#4CAF50", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
