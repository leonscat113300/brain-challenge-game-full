"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 287 — The Metro Train. DOCX: قطار مترو نمی‌تواند حرکت کند /    */
/* مانع روی ریل را بردار و درهای واگن را ببند. (چندمرحله‌ای) Three      */
/* steps: 1) drag the worker's crate off the rail, 2) slide the door   */
/* handle left to shut the wagon doors, 3) press the depart button.    */
/* Pressing depart early = mistake naming the missing step; both done  */
/* → the train pulls away → win.                                       */
/* Differs from L279 (clear + aim camera) and L272 (hold elevator):    */
/* crate relocation + a horizontal door slider + depart gate.          */
/* ------------------------------------------------------------------ */

export default function Level287({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [cleared, setCleared] = useState(false);
  const [closed, setClosed] = useState(false);
  const [slide, setSlide] = useState(0); /* door slider 0..1 */
  const [departed, setDeparted] = useState(false);
  const [done, setDone] = useState(false);
  const crateRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const slideStart = useRef({ px: 0, v: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const crateDrag = useDragMove((d, api) => {
    if (cleared || solved || doneRef.current) return;
    if (!overElement(crateRef, railRef, 6) && d.everMoved) {
      setCleared(true);
      sfx.pop();
      onProgress(0.35);
    } else {
      api.reset();
    }
  });

  const doorDown = (e: React.PointerEvent) => {
    if (closed || solved || doneRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    slideStart.current = { px: e.clientX, v: slide };
  };

  const doorMove = (e: React.PointerEvent) => {
    if (closed || solved || doneRef.current) return;
    if (e.buttons === 0) return;
    const track = slideStart.current.px - e.clientX;
    const v = Math.max(0, Math.min(1, slideStart.current.v + track / 110));
    setSlide(v);
    if (v >= 0.97) {
      setClosed(true);
      sfx.whoosh();
      onProgress(0.7);
    }
  };

  const doorUp = () => {
    if (closed) return;
    setSlide((v) => (v > 0.5 ? 0.97 : 0));
    if (slide > 0.5) {
      setClosed(true);
      sfx.whoosh();
      onProgress(0.7);
    }
  };

  const depart = () => {
    if (solved || doneRef.current || departed) return;
    if (!cleared) {
      sfx.fail();
      onMistake({
        fa: "جعبهٔ کارگری هنوز روی ریل است!",
        en: "The worker's crate is still on the rail!",
      });
      return;
    }
    if (!closed) {
      sfx.fail();
      onMistake({
        fa: "درهای واگن هنوز بازند؛ دستگیره را بکش.",
        en: "The wagon doors are still open; slide the handle.",
      });
      return;
    }
    setDeparted(true);
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.cheer(), 900));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1300));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2000)
    );
  };

  const hlCrate = hintPulse > 0 && !solved && !cleared;
  const hlDoor = hintPulse > 0 && !solved && cleared && !closed;
  const hlBtn = hintPulse > 0 && !solved && cleared && closed;

  return (
    <Scene bg="linear-gradient(180deg,#B0B7A8 0%,#D6D9C8 38%,#8B8E7A 100%)">
      {/* tunnel arch */}
      <svg viewBox="0 0 400 90" className="absolute inset-x-0" style={{ top: 0, width: "100%" }} aria-hidden>
        <rect x="0" y="0" width="400" height="90" fill="#5B5F52" />
        <path d="M60 90 v-40 q60 -34 120 0 v40" fill="#3E4238" />
        <path d="M260 90 v-36 q50 -28 100 0 v36" fill="#3E4238" />
        <circle cx="345" cy="18" r="9" fill="#FFD154" opacity="0.8" />
      </svg>

      {/* rail */}
      <div
        ref={railRef}
        className="absolute inset-x-0"
        style={{ bottom: "26%", height: "9%" }}
        aria-hidden
      >
        <div className="absolute inset-x-0" style={{ top: "40%", height: "26%", background: "#6B6E5E", borderTop: "5px solid #525548", borderBottom: "5px solid #525548" }} />
        {[10, 22, 34, 46, 58, 70, 82, 94].map((x) => (
          <div key={x} className="absolute" style={{ left: `${x}%`, top: "18%", width: "3%", height: "80%", background: "#525548", borderRadius: 3 }} />
        ))}
      </div>

      {/* platform */}
      <div className="absolute inset-x-0 bottom-0 h-[22%]" style={{ background: "#C9B896", borderTop: "6px solid #9C8A66" }} aria-hidden>
        <div className="absolute" style={{ left: "8%", top: "18%", width: "84%", height: "34%", background: "#FFF7E8", border: "4px solid #9C8A66", borderRadius: 10 }} />
      </div>

      {/* train (2 cars) */}
      <div
        className="absolute"
        style={{
          left: "4%",
          top: "30%",
          width: "58%",
          transform: departed ? "translateX(200%)" : "translateX(0)",
          transition: departed ? "transform 1.8s ease-in" : undefined,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 340 120" className="block w-full">
          {/* car body */}
          <rect x="4" y="18" width="330" height="74" rx="14" fill="#EC407A" stroke="#96405D" strokeWidth="5" />
          <rect x="4" y="52" width="330" height="10" fill="#96405D" opacity="0.5" />
          {/* windows */}
          <rect x="20" y="30" width="52" height="26" rx="6" fill="#FFF7E8" stroke="#96405D" strokeWidth="3" />
          <rect x="84" y="30" width="52" height="26" rx="6" fill="#FFF7E8" stroke="#96405D" strokeWidth="3" />
          <rect x="230" y="30" width="52" height="26" rx="6" fill="#FFF7E8" stroke="#96405D" strokeWidth="3" />
          <rect x="294" y="30" width="30" height="26" rx="6" fill="#FFF7E8" stroke="#96405D" strokeWidth="3" />
          {/* doors (front-right of car): two sliding panels */}
          <g>
            <rect x="146" y="26" width="40" height="58" rx="4" fill="#F8BBD0" stroke="#96405D" strokeWidth="3.5" transform={`translate(${-slide * 38} 0)`} style={{ transition: closed ? "transform .25s ease" : undefined }} />
            <rect x="190" y="26" width="40" height="58" rx="4" fill="#F8BBD0" stroke="#96405D" strokeWidth="3.5" transform={`translate(${slide * 38} 0)`} style={{ transition: closed ? "transform .25s ease" : undefined }} />
            {!closed && <rect x="184" y="26" width="10" height="58" fill="#2E2A26" opacity="0.28" />}
          </g>
          {/* headlight + windows band */}
          <rect x="324" y="42" width="10" height="12" rx="3" fill="#FFD154" />
          {/* wheels */}
          <circle cx="56" cy="94" r="15" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
          <circle cx="112" cy="94" r="15" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
          <circle cx="246" cy="94" r="15" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
          <circle cx="302" cy="94" r="15" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
          <circle cx="56" cy="94" r="5.5" fill="#B0BEC5" />
          <circle cx="112" cy="94" r="5.5" fill="#B0BEC5" />
          <circle cx="246" cy="94" r="5.5" fill="#B0BEC5" />
          <circle cx="302" cy="94" r="5.5" fill="#B0BEC5" />
        </svg>
      </div>

      {/* door slider track + handle (scene-level, below the train on the platform) */}
      {!closed && (
        <div className="absolute" style={{ left: "30%", top: "76%", width: "30%", height: "12%", zIndex: 7 }}>
          <div className="absolute inset-x-0" style={{ top: "34%", height: "32%", background: "#FFF7E8", border: "3px solid #96405D", borderRadius: 999 }} aria-hidden />
          <div
            onPointerDown={doorDown}
            onPointerMove={doorMove}
            onPointerUp={doorUp}
            onPointerCancel={doorUp}
            className="absolute cursor-grab touch-none"
            style={{
              left: `${(1 - slide) * 76}%`,
              top: "-12%",
              width: "24%",
              height: "124%",
              transition: "left .05s linear",
              filter: hlDoor ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
            role="slider"
            aria-label={fa ? "دستگیرهٔ در قطار" : "train door handle"}
            aria-valuenow={Math.round(slide * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <svg viewBox="0 0 40 34" className="block h-full w-full">
              <circle cx="20" cy="17" r="14" fill="#FFD154" stroke="#96405D" strokeWidth="4" />
              <path d="M26 10 l-9 7 9 7" fill="none" stroke="#96405D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      )}

      {/* crate on the rail (draggable off) */}
      {!cleared && (
        <div
          ref={crateRef}
          {...crateDrag.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "64%",
            top: "66%",
            width: "15%",
            transform: `translate(${crateDrag.x}px, ${crateDrag.y}px)`,
            filter: hlCrate ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-label={fa ? "جعبه روی ریل" : "crate on the rail"}
        >
          <svg viewBox="0 0 90 74" className="block w-full">
            <rect x="6" y="8" width="78" height="60" rx="8" fill="#C98A4B" stroke="#7C4A21" strokeWidth="5" />
            <line x1="6" y1="28" x2="84" y2="28" stroke="#7C4A21" strokeWidth="5" />
            <line x1="6" y1="48" x2="84" y2="48" stroke="#7C4A21" strokeWidth="5" />
            <line x1="30" y1="8" x2="30" y2="68" stroke="#7C4A21" strokeWidth="5" />
            <line x1="60" y1="8" x2="60" y2="68" stroke="#7C4A21" strokeWidth="5" />
          </svg>
        </div>
      )}

      {/* depart button */}
      <button
        onClick={depart}
        disabled={solved || departed}
        aria-label={fa ? "دکمهٔ حرکت قطار" : "depart button"}
        className="absolute block cursor-pointer border-none bg-transparent p-0"
        style={{
          left: "84%",
          top: "56%",
          width: "13%",
          filter: hlBtn ? "drop-shadow(0 0 14px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 80 80" className="block w-full" style={{ animation: cleared && closed ? "breathe 1.2s ease-in-out infinite" : undefined }}>
          <circle cx="40" cy="40" r="34" fill={cleared && closed ? "#66BB6A" : "#B0BEC5"} stroke={cleared && closed ? "#2E7D32" : "#546E7A"} strokeWidth="5" />
          <path d="M32 24 l20 16 -20 16 z" fill={cleared && closed ? "#FFF7E8" : "#78909C"} />
        </svg>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3E4238]">
          {done
            ? fa
              ? "قطار راه افتاد!"
              : "The train is rolling!"
            : departed
              ? fa
                ? "قطار در حال حرکت است..."
                : "The train is moving..."
            : !cleared
              ? fa
                ? "جعبه را از روی ریل کنار بگذار."
                : "Drag the crate off the rail."
            : !closed
              ? fa
                ? "دستگیرهٔ در را به سمت چپ بکش تا درها بسته شوند."
                : "Slide the handle left to shut the doors."
              : fa
                ? "دکمهٔ حرکت را بزن!"
                : "Press the depart button!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#96405D", color: "#fff", border: "3px solid #5E2738", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مترو حرکت کرد!" : "Metro departed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#96405D", "#FFD54F", "#66BB6A", "#FFB300"][i]} stroke="#5E2738" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
