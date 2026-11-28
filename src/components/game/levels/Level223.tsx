"use client";

import React, { useRef, useState } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 223 — The Plus Terminal. DOCX: کدام سیم باید به قطب مثبت       */
/* وصل شود؟ / سیم دارای علامت مثبت را به قطب مثبت باتری متصل کن.        */
/* (تطبیق)                                                             */
/* A big battery with two terminals (+ red left, − gray right); two     */
/* loose wires lie on the bench, one tagged + and one tagged −. Drag    */
/* the + wire onto the + terminal → sparks and the pilot lamp lights.   */
/* Any other pairing = mistake.                                         */
/* ------------------------------------------------------------------ */

type WireKey = "plus" | "minus";

interface WireProps {
  wire: WireKey;
  lang: Lang;
  left: string;
  plusRef: React.RefObject<HTMLDivElement | null>;
  minusRef: React.RefObject<HTMLDivElement | null>;
  connected: boolean;
  disabled: boolean;
  hintOn: boolean;
  onDrop: (wire: WireKey, zone: "plus" | "minus" | null) => void;
}

function Wire({ wire, lang, left, plusRef, minusRef, connected, disabled, hintOn, onDrop }: WireProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    let zone: "plus" | "minus" | null = null;
    if (overElement(ref, plusRef, 20)) zone = "plus";
    else if (overElement(ref, minusRef, 20)) zone = "minus";
    api.reset();
    if (!zone) {
      sfx.pop();
      return;
    }
    onDrop(wire, zone);
  });
  if (connected) return null;
  const isPlus = wire === "plus";
  return (
    <div
      {...drag.bind}
      ref={ref}
      role="button"
      aria-label={lang === "fa" ? (wire === "plus" ? "سیم علامت‌دار (+)" : "سیم علامت‌دار (−)") : wire === "plus" ? "plus wire" : "minus wire"}
      className="absolute z-20 cursor-grab active:cursor-grabbing"
      style={{
        left,
        bottom: "8%",
        width: "20%",
        touchAction: "none",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        animation: drag.dragging ? undefined : "bob 2.8s ease-in-out infinite",
        filter: hintOn && isPlus ? "drop-shadow(0 0 12px #FFD154)" : undefined,
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        sfx.pop();
        drag.bind.onPointerDown(e);
      }}
    >
      <svg viewBox="0 0 120 90" className="block w-full">
        {/* curly cable */}
        <path d={isPlus ? "M14 66 q14 -18 28 0 q14 18 28 0" : "M22 66 q14 -18 28 0 q14 18 28 0"} fill="none" stroke={isPlus ? "#E05545" : "#78909C"} strokeWidth="6" strokeLinecap="round" />
        {/* plug */}
        <rect x="70" y="52" width="26" height="22" rx="7" fill={isPlus ? "#EF5350" : "#90A4AE"} stroke="#3B2E5A" strokeWidth="3.2" />
        <rect x="96" y="58" width="12" height="10" rx="3" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.6" />
        {/* tag */}
        <circle cx="18" cy="30" r="16" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
        <text x="18" y="37" textAnchor="middle" fontSize="18" fontWeight="900" fill={isPlus ? "#E53935" : "#546E7A"}>
          {isPlus ? "+" : "−"}
        </text>
      </svg>
    </div>
  );
}

export default function Level223({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState<WireKey | null>(null);
  const [done, setDone] = useState(false);
  const plusRef = useRef<HTMLDivElement | null>(null);
  const minusRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const handleDrop = (wire: WireKey, zone: "plus" | "minus" | null) => {
    if (doneRef.current) return;
    if (wire === "plus" && zone === "plus") {
      doneRef.current = true;
      setConnected("plus");
      sfx.click();
      sfx.unlock();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
    } else {
      sfx.fail();
      onMistake({
        fa:
          wire === "minus"
            ? "این سیم علامت منفی دارد؛ سیمِ + را پیدا کن!"
            : "این قطب منفی است؛ سیم + باید به قطب + وصل شود!",
        en:
          wire === "minus"
            ? "That wire wears a minus sign — find the + wire!"
            : "That is the minus terminal; the + wire goes to the + terminal!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E6DCD6 100%)">
      {/* big battery with two terminals */}
      <div className="absolute" style={{ left: "28%", top: "16%", width: "46%" }} aria-hidden>
        <svg viewBox="0 0 300 170" className="block w-full">
          {/* terminals */}
          <rect x="62" y="34" width="34" height="30" rx="9" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.6" />
          <text x="79" y="57" textAnchor="middle" fontSize="20" fontWeight="900" fill="#FFF8F0">+</text>
          <rect x="204" y="34" width="34" height="30" rx="9" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.6" />
          <text x="221" y="57" textAnchor="middle" fontSize="20" fontWeight="900" fill="#FFF8F0">−</text>
          {/* body */}
          <rect x="26" y="62" width="248" height="78" rx="18" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="44" y="80" width="60" height="42" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
          {/* pilot lamp */}
          <circle
            cx="222"
            cy="100"
            r="15"
            fill={done ? "#8BC34A" : "#CFD8DC"}
            stroke="#3B2E5A"
            strokeWidth="3"
            style={done ? { filter: "drop-shadow(0 0 10px #8BC34A)" } : undefined}
          />
          {/* lightning bolt label */}
          <path d="M135 78 l-12 26 h12 l-6 22 20 -30 h-12 l8 -18 Z" fill={done ? "#EF6C00" : "#E8C24A"} stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
          {/* sparks on win */}
          {done &&
            [0, 1, 2].map((i) => (
              <path key={i} d={`M${70 + i * 8} 30 l5 9 -10 0 Z`} fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" style={{ animation: `star-pop .55s ${i * 0.18}s ease both` }} />
            ))}
        </svg>
        {/* terminal hit zones */}
        <div ref={plusRef} aria-hidden className="absolute" style={{ left: "14%", top: "8%", width: "22%", aspectRatio: "1" }} />
        <div ref={minusRef} aria-hidden className="absolute" style={{ left: "64%", top: "8%", width: "22%", aspectRatio: "1" }} />
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* loose wires */}
      <Wire wire="plus" lang={lang} left="8%" plusRef={plusRef} minusRef={minusRef} connected={connected === "plus"} disabled={solved || done} hintOn={hintPulse > 0 && !solved} onDrop={handleDrop} />
      <Wire wire="minus" lang={lang} left="66%" plusRef={plusRef} minusRef={minusRef} connected={connected === "minus"} disabled={solved || done} hintOn={hintPulse > 0 && !solved} onDrop={handleDrop} />

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "اتصال درست! چراغ روشن شد" : "Correct hookup — the lamp is on!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#795548", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
