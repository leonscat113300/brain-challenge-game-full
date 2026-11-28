"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 213 — Robot and Colors. DOCX: ربات نمی‌تواند رنگ‌ها را         */
/* تشخیص دهد؛ کمکش کن! / کارت‌های رنگی را به ترتیب رنگ‌های              */
/* نمایش‌داده‌شده روی نمایشگر بچین. (تطبیق)                             */
/* A friendly robot's screen shows three color cells: red, yellow,     */
/* blue. Three shuffled cards lie on the bench; the child drags each   */
/* card into the empty slot right under its matching screen cell.      */
/* Wrong slot → snap back + mistake. All three placed → the robot's    */
/* eyes turn happy, the screen glows and the level is solved.          */
/* ------------------------------------------------------------------ */

const DISPLAY: Array<"red" | "yellow" | "blue"> = ["red", "yellow", "blue"];
const CARD_COLORS: Array<"red" | "yellow" | "blue"> = ["yellow", "blue", "red"]; // shuffled bench order
const CARD_LEFT = ["15%", "39%", "63%"];

const FILL: Record<"red" | "yellow" | "blue", string> = {
  red: "#EF5350",
  yellow: "#FFD154",
  blue: "#42A5F5",
};

interface CardProps {
  color: "red" | "yellow" | "blue";
  left: string;
  slotRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
  placed: boolean;
  disabled: boolean;
  hintOn: boolean;
  onDrop: (color: "red" | "yellow" | "blue", slotIdx: number | null) => void;
}

function DraggableCard({ color, left, slotRefs, placed, disabled, hintOn, onDrop }: CardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    let hit: number | null = null;
    slotRefs.current.forEach((el, i) => {
      if (el && overElement(cardRef, { current: el } as React.RefObject<HTMLElement>, 16)) hit = i;
    });
    api.reset();
    if (hit === null) {
      sfx.pop();
      return;
    }
    onDrop(color, hit);
  });

  if (placed) return null;
  return (
    <div
      {...drag.bind}
      ref={cardRef}
      role="button"
      aria-label={color === "red" ? "کارت قرمز" : color === "yellow" ? "کارت زرد" : "کارت آبی"}
      className="absolute z-20 cursor-grab active:cursor-grabbing"
      style={{
        left,
        bottom: "7%",
        width: "15%",
        touchAction: "none",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        filter: hintOn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        sfx.pop();
        drag.bind.onPointerDown(e);
      }}
    >
      <svg viewBox="0 0 80 96" className="block w-full">
        <rect x="4" y="4" width="72" height="88" rx="14" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" />
        <circle cx="40" cy="46" r="22" fill={FILL[color]} stroke="#3B2E5A" strokeWidth="3" />
        <path d="M30 46 q4 -4 8 0 M42 46 q4 -4 8 0" stroke="#3B2E5A" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.55" />
      </svg>
    </div>
  );
}

export default function Level213({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Record<"red" | "yellow" | "blue", boolean>>({ red: false, yellow: false, blue: false });
  const [done, setDone] = useState(false);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);

  const handleDrop = (color: "red" | "yellow" | "blue", slotIdx: number | null) => {
    if (doneRef.current) return;
    if (slotIdx !== null && DISPLAY[slotIdx] === color) {
      // correct slot under the matching screen cell
      const next = { ...placed, [color]: true };
      setPlaced(next);
      const count = Object.values(next).filter(Boolean).length;
      sfx.unlock();
      slotRefs.current[slotIdx]?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 320 });
      onProgress(0.35 + count * 0.18);
      if (count === 3) {
        doneRef.current = true;
        sfx.sparkle();
        timers.current.push(setTimeout(() => sfx.fanfare(), 500));
        timers.current.push(setTimeout(() => sfx.cheer(), 1100));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 1900)
        );
      }
    } else {
      // wrong slot — snap back with a mistake
      sfx.fail();
      if (slotIdx !== null) {
        setShakeSlot(slotIdx);
        timers.current.push(setTimeout(() => setShakeSlot(null), 620));
      }
      onMistake({
        fa: "این رنگ مال این خانه نیست! به رنگ خانهٔ نمایشگر نگاه کن.",
        en: "That color does not belong here! Look at the screen cell's color.",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FCE4EC 0%,#F8D7E3 100%)">
      {/* the robot with its color screen */}
      <div className="absolute" style={{ left: "50%", top: "4%", width: "36%", transform: "translateX(-50%)" }} aria-hidden>
        <svg viewBox="0 0 220 250" className="block w-full">
          {/* antenna */}
          <line x1="110" y1="18" x2="110" y2="40" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          <circle cx="110" cy="14" r="9" fill={done ? "#8BC34A" : "#FFD154"} stroke="#3B2E5A" strokeWidth="3" />
          {/* head */}
          <rect x="34" y="40" width="152" height="118" rx="26" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
          {/* screen with three cells */}
          <rect x="50" y="62" width="120" height="44" rx="10" fill="#263238" stroke="#3B2E5A" strokeWidth="3" />
          {DISPLAY.map((c, i) => (
            <circle
              key={c}
              cx={74 + i * 36}
              cy="84"
              r="12"
              fill={FILL[c]}
              stroke="#3B2E5A"
              strokeWidth="2.4"
              style={done ? { animation: `star-pop .45s ${i * 0.16}s ease both` } : undefined}
            />
          ))}
          {/* eyes */}
          {done ? (
            <g stroke="#3B2E5A" strokeWidth="4.4" fill="none" strokeLinecap="round">
              <path d="M62 128 q8 -10 16 0" />
              <path d="M142 128 q8 -10 16 0" />
            </g>
          ) : (
            <g fill="#3B2E5A">
              <circle cx="70" cy="128" r="7" />
              <circle cx="150" cy="128" r="7" />
            </g>
          )}
          {/* mouth */}
          {done ? (
            <path d="M92 146 q18 14 36 0" stroke="#3B2E5A" strokeWidth="4" fill="none" strokeLinecap="round" />
          ) : (
            <rect x="98" y="144" width="24" height="5" rx="2.5" fill="#3B2E5A" />
          )}
          {/* body */}
          <rect x="66" y="164" width="88" height="62" rx="20" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="110" cy="195" r="14" fill={done ? "#FFD154" : "#B0BEC5"} stroke="#3B2E5A" strokeWidth="3" />
          {/* little arms */}
          <path d="M62 178 q-16 6 -18 22" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M158 178 q16 6 18 22" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* slots row — each slot sits under its matching screen cell */}
      <div className="absolute" style={{ left: "50%", top: "50%", width: "36%", transform: "translateX(-50%)" }}>
        {/* dir=ltr keeps slot columns aligned with the screen cells (red left) */}
        <div className="flex justify-between" dir="ltr">
          {DISPLAY.map((c, i) => {
            const filled = placed[c];
            return (
              <div
                key={c}
                ref={(el) => {
                  slotRefs.current[i] = el;
                }}
                className="relative"
                style={{
                  width: "28%",
                  aspectRatio: "0.86",
                  borderRadius: 14,
                  background: filled ? FILL[c] : "rgba(255,255,255,0.55)",
                  border: `3.5px dashed ${filled ? "#3B2E5A" : "#8E6B7E"}`,
                  animation: shakeSlot === i ? "shake-hard .5s ease both" : undefined,
                }}
                aria-hidden
              >
                {filled && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2"
                    style={{ top: "-26%", width: "72%", animation: "pop-in .35s ease both" }}
                  >
                    <svg viewBox="0 0 80 96" className="block w-full">
                      <rect x="4" y="4" width="72" height="88" rx="14" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" />
                      <circle cx="40" cy="46" r="22" fill={FILL[c]} stroke="#3B2E5A" strokeWidth="3" />
                    </svg>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* shuffled cards */}
      {CARD_COLORS.map((c, i) => (
        <DraggableCard
          key={c}
          color={c}
          left={CARD_LEFT[i]}
          slotRefs={slotRefs}
          placed={placed[c]}
          disabled={solved || done}
          hintOn={hintPulse > 0 && !solved}
          onDrop={handleDrop}
        />
      ))}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2%", transform: "translateX(-50%)", background: "#8BC34A", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات حالا رنگ‌ها را می‌بیند!" : "The robot sees colors now!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${18 + i * 21}%`, top: "14%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#42A5F5", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
