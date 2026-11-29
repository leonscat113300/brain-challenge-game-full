"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 275 — The Bus Departs. DOCX: اتوبوس باید از ایستگاه خارج شود / */
/* خودروی جلوی ایستگاه را به فضای خالی منتقل کن. (جابه‌جایی) One car     */
/* parks in front of the stopped bus; a marked free bay waits up the   */
/* street. Drag the car into the free bay → it docks, the bus honks    */
/* and drives away → win. Dropping the car anywhere else = snap back   */
/* + mistake.                                                          */
/* Differs from L251 (slide-puzzle grid for the ambulance): a single   */
/* drag-relocation to one marked bay, no grid shifting.                */
/* ------------------------------------------------------------------ */

export default function Level275({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [parked, setParked] = useState(false);
  const [departing, setDeparting] = useState(false);
  const [gone, setGone] = useState(false);
  const [done, setDone] = useState(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const bayRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const drag = useDragMove((d, api) => {
    if (parked || doneRef.current) return;
    if (overElement(dragRef, bayRef, 34)) {
      api.reset();
      setParked(true);
      sfx.unlock();
      onProgress(0.55);
      timers.current.push(setTimeout(() => sfx.boing(), 500));
      timers.current.push(
        setTimeout(() => {
          setDeparting(true);
          sfx.whoosh();
          onProgress(0.95);
        }, 1400)
      );
      timers.current.push(
        setTimeout(() => {
          setGone(true);
          sfx.cheer();
          timers.current.push(setTimeout(() => sfx.chime(), 600));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 1200)
          );
        }, 3400)
      );
    } else {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "اینجا جای پارک نیست؛ ماشین را در جای خالی بگذار.",
        en: "That is not a parking spot; park the car in the free bay.",
      });
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlCar = hintPulse > 0 && !solved && !parked;

  return (
    <Scene bg="linear-gradient(180deg,#FFE7C4 0%,#FFF5E0 42%,#EAD9B8 100%)">
      {/* skyline hint */}
      <svg viewBox="0 0 400 60" className="absolute" style={{ left: 0, top: "6%", width: "100%" }} aria-hidden>
        <rect x="30" y="18" width="46" height="40" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
        <rect x="90" y="6" width="60" height="52" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
        <rect x="170" y="24" width="40" height="34" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
        <rect x="300" y="12" width="52" height="46" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
      </svg>

      {/* road */}
      <div className="absolute inset-x-0" style={{ bottom: "18%", height: "30%", background: "#8D9B6A", borderTop: "6px solid #6B7A4E", borderBottom: "6px solid #6B7A4E" }} aria-hidden>
        <div className="absolute inset-x-0" style={{ top: "46%", borderBottom: "6px dashed #FFF7E8" }} />
      </div>
      {/* sidewalk */}
      <div className="absolute inset-x-0 bottom-0 h-[18%]" style={{ background: "#C9B896", borderTop: "6px solid #9C8A66" }} aria-hidden />

      {/* free parking bay (P) */}
      <div ref={bayRef} className="absolute" style={{ left: "66%", top: "64%", width: "22%", height: "26%" }} aria-hidden>
        <svg viewBox="0 0 150 90" className="block h-full w-full">
          <rect x="4" y="4" width="142" height="82" rx="10" fill="none" stroke="#FFF7E8" strokeWidth="5" strokeDasharray="12 9" />
          <text x="26" y="58" fontSize="42" fontWeight="900" fill="#FFF7E8" opacity="0.95">P</text>
        </svg>
      </div>

      {/* bus */}
      <div
        className="absolute"
        style={{
          left: "8%",
          top: "56%",
          width: "34%",
          transform: departing ? "translateX(260%)" : "translateX(0)",
          transition: departing ? "transform 2s ease-in-out" : undefined,
          opacity: gone ? 0 : 1,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 220 110" className="block w-full">
          <rect x="4" y="10" width="212" height="78" rx="16" fill="#E2574C" stroke="#8C3229" strokeWidth="5" />
          <rect x="16" y="22" width="52" height="28" rx="6" fill="#FFF7E8" stroke="#8C3229" strokeWidth="3.5" />
          <rect x="80" y="22" width="52" height="28" rx="6" fill="#FFF7E8" stroke="#8C3229" strokeWidth="3.5" />
          <rect x="144" y="22" width="52" height="28" rx="6" fill="#FFF7E8" stroke="#8C3229" strokeWidth="3.5" />
          <rect x="16" y="58" width="150" height="16" rx="6" fill="#FFF3D6" opacity="0.75" />
          <circle cx="46" cy="92" r="13" fill="#5D4037" stroke="#3B2E2A" strokeWidth="3" />
          <circle cx="176" cy="92" r="13" fill="#5D4037" stroke="#3B2E2A" strokeWidth="3" />
          <circle cx="46" cy="92" r="5" fill="#B0BEC5" />
          <circle cx="176" cy="92" r="5" fill="#B0BEC5" />
          {/* bus stop sign on the bus roofline */}
          <rect x="96" y="-26" width="10" height="26" fill="#6B4A1F" />
          <circle cx="101" cy="-32" r="12" fill="#FFD154" stroke="#6B4A1F" strokeWidth="3" />
        </svg>
      </div>

      {/* blocking car (draggable) → parked in bay */}
      {!parked ? (
        <div
          ref={dragRef}
          {...drag.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "36%",
            top: "62%",
            width: "24%",
            touchAction: "none",
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            filter: hlCar ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
        >
          <svg viewBox="0 0 160 80" className="block w-full">
            <path d="M10 58 q4 -26 34 -28 l16 -14 q30 -6 58 0 l14 14 q26 4 28 26 l0 8 q-2 6 -8 6 l-124 0 q-8 0 -10 -6 z" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="60" y="20" width="42" height="16" rx="6" fill="#FFF7E8" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="38" cy="62" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="122" cy="62" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="38" cy="62" r="4.5" fill="#B0BEC5" />
            <circle cx="122" cy="62" r="4.5" fill="#B0BEC5" />
            <rect x="142" y="38" width="12" height="8" rx="3" fill="#FFD154" />
          </svg>
        </div>
      ) : (
        <div className="absolute" style={{ left: "68.5%", top: "65%", width: "17%", zIndex: 6, transition: "left .5s ease-in-out" }} aria-hidden>
          <svg viewBox="0 0 160 80" className="block w-full">
            <path d="M10 58 q4 -26 34 -28 l16 -14 q30 -6 58 0 l14 14 q26 4 28 26 l0 8 q-2 6 -8 6 l-124 0 q-8 0 -10 -6 z" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="60" y="20" width="42" height="16" rx="6" fill="#FFF7E8" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="38" cy="62" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="122" cy="62" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="38" cy="62" r="4.5" fill="#B0BEC5" />
            <circle cx="122" cy="62" r="4.5" fill="#B0BEC5" />
            <rect x="142" y="38" width="12" height="8" rx="3" fill="#FFD154" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "اتوبوس راه افتاد!"
              : "The bus is on its way!"
            : departing
              ? fa
                ? "اتوبوس دارد می‌رود..."
                : "The bus is departing..."
              : parked
                ? fa
                  ? "جاده آزاد شد؛ اتوبوس حرکت می‌کند!"
                  : "The road is clear — the bus is moving!"
                : fa
                  ? "خودروی جلوی اتوبوس را بکش و در جای خالی پارکش کن."
                  : "Drag the car blocking the bus into the free bay."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7E57C2", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ایستگاه آزاد شد!" : "Stop cleared!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7E57C2", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
