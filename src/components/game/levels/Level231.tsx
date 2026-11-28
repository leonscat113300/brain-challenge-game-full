"use client";

import React, { useRef, useState } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 231 — Two Batteries. DOCX: دستگاه باید فقط با دو باتری روشن    */
/* شود / دو باتری را در جهت مثبت و منفی صحیح داخل محفظه قرار بده.       */
/* (Drag)                                                              */
/* A device compartment has two slots with opposite polarity marks      */
/* (left: + up; right: − up). Two identical batteries lie on the bench; */
/* tapping flips one around. Drop each into the slot whose marks match  */
/* its orientation. Both correct → the device powers on.                */
/* ------------------------------------------------------------------ */

function BatterySVG({ flipped }: { flipped: boolean }) {
  return (
    <svg width={90} height={150} viewBox="0 0 90 150" className="block" style={{ transformBox: "fill-box", transformOrigin: "center", transform: flipped ? "rotate(180deg)" : undefined, transition: "transform .3s ease" }}>
      <rect x="36" y="4" width="18" height="12" rx="4" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="14" y="16" width="62" height="126" rx="14" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="14" y="30" width="62" height="30" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" />
      <text x="45" y="54" textAnchor="middle" fontSize="22" fontWeight="900" fill="#FFF8F0">+</text>
      <text x="45" y="122" textAnchor="middle" fontSize="20" fontWeight="900" fill="#546E7A">−</text>
    </svg>
  );
}

interface BatteryProps {
  id: "b1" | "b2";
  lang: Lang;
  left: string;
  flipped: boolean;
  placed: boolean;
  disabled: boolean;
  hintOn: boolean;
  slotLRef: React.RefObject<HTMLDivElement | null>;
  slotRRef: React.RefObject<HTMLDivElement | null>;
  onFlip: (id: "b1" | "b2") => void;
  onDrop: (id: "b1" | "b2", slot: "L" | "R" | null) => void;
}

function Battery({ id, lang, left, flipped, placed, disabled, hintOn, slotLRef, slotRRef, onFlip, onDrop }: BatteryProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (!d.everMoved) {
      // a plain tap flips the battery
      api.reset();
      if (!disabled) onFlip(id);
      return;
    }
    let slot: "L" | "R" | null = null;
    if (overElement(ref, slotLRef, 18)) slot = "L";
    else if (overElement(ref, slotRRef, 18)) slot = "R";
    api.reset();
    if (!slot) {
      sfx.pop();
      return;
    }
    onDrop(id, slot);
  });
  if (placed) return null;
  return (
    <div
      {...drag.bind}
      ref={ref}
      role="button"
      aria-label={lang === "fa" ? `باتری ${id === "b1" ? "اول" : "دوم"}` : `battery ${id === "b1" ? "one" : "two"}`}
      className="absolute z-20 cursor-grab active:cursor-grabbing"
      style={{
        left,
        bottom: "8%",
        width: "15%",
        touchAction: "none",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        animation: drag.dragging ? undefined : "bob 2.8s ease-in-out infinite",
        filter: hintOn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        sfx.pop();
        drag.bind.onPointerDown(e);
      }}
    >
      <BatterySVG flipped={flipped} />
    </div>
  );
}

export default function Level231({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [flipped, setFlipped] = useState<{ b1: boolean; b2: boolean }>({ b1: false, b2: false });
  const [placed, setPlaced] = useState<{ b1: "L" | "R" | null; b2: "L" | "R" | null }>({ b1: null, b2: null });
  const [done, setDone] = useState(false);
  const slotLRef = useRef<HTMLDivElement | null>(null);
  const slotRRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  // left slot expects + up (flipped=false); right slot expects − up (flipped=true)
  const handleFlip = (id: "b1" | "b2") => {
    if (doneRef.current || solved) return;
    sfx.click();
    setFlipped((f) => ({ ...f, [id]: !f[id] }));
  };

  const handleDrop = (id: "b1" | "b2", slot: "L" | "R" | null) => {
    if (doneRef.current || !slot) return;
    const needFlip = slot === "R";
    if (flipped[id] === needFlip) {
      const nextPlaced = { ...placed, [id]: slot };
      setPlaced(nextPlaced);
      sfx.unlock();
      sfx.click();
      const count = (nextPlaced.b1 ? 1 : 0) + (nextPlaced.b2 ? 1 : 0);
      onProgress(0.4 + count * 0.28);
      if (count === 2) {
        doneRef.current = true;
        sfx.sparkle();
        timers.current.push(setTimeout(() => sfx.fanfare(), 700));
        timers.current.push(setTimeout(() => sfx.cheer(), 1200));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 2000)
        );
      }
    } else {
      sfx.fail();
      onMistake({
        fa:
          slot === "R"
            ? "این خانه − بالا می‌خواهد! اول باتری را با لمس برگردان."
            : "این خانه + بالا می‌خواهد! جهت باتری برعکس است.",
        en:
          slot === "R"
            ? "This slot wants − up! Flip the battery by tapping it first."
            : "This slot wants + up! The battery is upside down.",
      });
    }
  };

  const count = (placed.b1 ? 1 : 0) + (placed.b2 ? 1 : 0);
  const powered = count === 2;

  return (
    <Scene bg="linear-gradient(180deg,#EFE8E4 0%,#E6DCD6 100%)">
      {/* device with compartment */}
      <div className="absolute" style={{ left: "30%", top: "8%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 300 230" className="block w-full">
          {/* bulb */}
          <line x1="150" y1="8" x2="150" y2="24" stroke="#3B2E5A" strokeWidth="4" />
          <circle
            cx="150"
            cy="14"
            r="11"
            fill={powered ? "#FFD154" : "#CFD8DC"}
            stroke="#3B2E5A"
            strokeWidth="3"
            style={powered ? { filter: "drop-shadow(0 0 10px #FFD154)" } : undefined}
          />
          {/* body */}
          <rect x="26" y="30" width="248" height="168" rx="20" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
          <text x="150" y="54" textAnchor="middle" fontSize="13" fontWeight="900" fill="#546E7A">
            {fa ? "محفظهٔ باتری" : "battery bay"}
          </text>
          {/* compartment */}
          <rect x="60" y="64" width="180" height="120" rx="12" fill="#37474F" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* slot L (+ up) */}
          <rect x="76" y="80" width="56" height="88" rx="9" fill="#263238" stroke="#90A4AE" strokeWidth="3" strokeDasharray={placed.b1 === "L" || placed.b2 === "L" ? undefined : "6 5"} />
          <text x="104" y="76" textAnchor="middle" fontSize="13" fontWeight="900" fill="#EF5350">+</text>
          <text x="104" y="180" textAnchor="middle" fontSize="13" fontWeight="900" fill="#90A4AE">−</text>
          {/* slot R (− up) */}
          <rect x="168" y="80" width="56" height="88" rx="9" fill="#263238" stroke="#90A4AE" strokeWidth="3" strokeDasharray={placed.b1 === "R" || placed.b2 === "R" ? undefined : "6 5"} />
          <text x="196" y="76" textAnchor="middle" fontSize="13" fontWeight="900" fill="#90A4AE">−</text>
          <text x="196" y="180" textAnchor="middle" fontSize="13" fontWeight="900" fill="#EF5350">+</text>
          {/* placed batteries inside slots */}
          {placed.b1 && (
            <g transform={`translate(${placed.b1 === "L" ? 80 : 172} 84) scale(0.55)`}>
              <BatterySVG flipped={flipped.b1} />
            </g>
          )}
          {placed.b2 && (
            <g transform={`translate(${placed.b2 === "L" ? 80 : 172} 84) scale(0.55)`}>
              <BatterySVG flipped={flipped.b2} />
            </g>
          )}
          {/* status light */}
          <circle cx="150" cy="196" r="8" fill={powered ? "#8BC34A" : "#546E7A"} stroke="#3B2E5A" strokeWidth="2.6" />
          {powered && (
            <text x="150" y="216" textAnchor="middle" fontSize="12" fontWeight="900" fill="#2E7D32">
              {fa ? "روشن شد!" : "powered!"}
            </text>
          )}
        </svg>
        {/* slot hit zones */}
        <div ref={slotLRef} aria-hidden className="absolute" style={{ left: "18%", top: "32%", width: "26%", height: "50%" }} />
        <div ref={slotRRef} aria-hidden className="absolute" style={{ left: "55%", top: "32%", width: "26%", height: "50%" }} />
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* loose batteries */}
      <Battery id="b1" lang={lang} left="8%" flipped={flipped.b1} placed={!!placed.b1} disabled={solved || done} hintOn={hintPulse > 0 && !solved} slotLRef={slotLRef} slotRRef={slotRRef} onFlip={handleFlip} onDrop={handleDrop} />
      <Battery id="b2" lang={lang} left="66%" flipped={flipped.b2} placed={!!placed.b2} disabled={solved || done} hintOn={hintPulse > 0 && !solved} slotLRef={slotLRef} slotRRef={slotRRef} onFlip={handleFlip} onDrop={handleDrop} />

      {/* flip hint chip */}
      {!done && (
        <span
          className="absolute rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black text-[#3B2E5A]"
          style={{ border: "2.5px solid #3B2E5A", left: "13%", bottom: "1%", whiteSpace: "nowrap" }}
          aria-hidden
        >
          {fa ? "لمس = چرخش" : "tap = flip"}
        </span>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "هر دو باتری درست جا رفتند!" : "Both batteries placed right!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#8BC34A", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
