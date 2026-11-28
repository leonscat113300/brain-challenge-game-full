"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 215 — The Power Generator. DOCX: دستگاه تولید برق خاموش        */
/* شده است / چرخ‌دندهٔ جداشده را در جای خود قرار بده و اهرم را بکش.      */
/* (ترکیب اشیا)                                                        */
/* A generator stands with an empty dashed gear socket and an idle     */
/* lever. The detached gear lies on the floor: drag it into the socket, */
/* then pull the lever down. Pulling without the gear = mistake.       */
/* Gear in + lever pulled → gears spin, the bulb lights, electricity!  */
/* ------------------------------------------------------------------ */

export default function Level215({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [gearIn, setGearIn] = useState(false);
  const [pulled, setPulled] = useState(false);
  const [done, setDone] = useState(false);
  const gearRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const gearDrag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    const ok = overElement(gearRef, socketRef, 22);
    api.reset();
    if (!ok) {
      sfx.pop();
      return;
    }
    if (doneRef.current) return;
    setGearIn(true);
    sfx.unlock();
    onProgress(0.5);
  });

  const leverDrag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    if (d.y >= 28) {
      if (gearIn && !doneRef.current) {
        doneRef.current = true;
        setPulled(true);
        sfx.whoosh();
        sfx.click();
        onProgress(0.9);
        timers.current.push(setTimeout(() => sfx.sparkle(), 700));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
        timers.current.push(setTimeout(() => sfx.cheer(), 1800));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 2200)
        );
      } else if (!gearIn) {
        sfx.fail();
        onMistake({
          fa: "دستگاه بی‌چرخ‌دنده نمی‌چرخد! اول چرخ‌دنده را در جای خالی جا بزن.",
          en: "The machine cannot spin without its gear! Slot the gear in first.",
        });
      }
    }
    api.reset();
  });

  const leverY = pulled ? 44 : Math.max(0, Math.min(leverDrag.y, 44));
  const theta = pulled ? 35 : Math.min(leverY * 0.8, 35);
  const rad = (theta * Math.PI) / 180;

  return (
    <Scene bg="linear-gradient(180deg,#FDE7EF 0%,#F6D7E3 100%)">
      {/* generator machine */}
      <div className="absolute" style={{ left: "32%", top: "12%", width: "56%" }} aria-hidden>
        <svg viewBox="0 0 300 240" className="block w-full">
          {/* bulb on top */}
          <line x1="150" y1="10" x2="150" y2="30" stroke="#3B2E5A" strokeWidth="4" />
          <circle
            cx="150"
            cy="18"
            r="12"
            fill={pulled ? "#FFD154" : "#CFD8DC"}
            stroke="#3B2E5A"
            strokeWidth="3"
            style={pulled ? { filter: "drop-shadow(0 0 10px #FFD154)" } : undefined}
          />
          {pulled && <path d="M138 10 l-5 -6 M162 10 l5 -6 M150 4 l0 -8" stroke="#FFC107" strokeWidth="2.6" strokeLinecap="round" />}
          {/* body */}
          <rect x="40" y="34" width="220" height="150" rx="24" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="4" />
          {/* inner gear (left) — spins when running */}
          <g>
            <circle cx="105" cy="105" r="30" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.4" />
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i * Math.PI) / 4;
              return <rect key={i} x="101" y="70" width="8" height="12" rx="3" fill="#78909C" stroke="#3B2E5A" strokeWidth="2" transform={`rotate(${(a * 180) / Math.PI} 105 105)`} />;
            })}
            <circle cx="105" cy="105" r="9" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
            {pulled && (
              <animateTransform attributeName="transform" type="rotate" from="0 105 105" to="360 105 105" dur="1.1s" repeatCount="indefinite" />
            )}
          </g>
          {/* socket for the detached gear */}
          <g>
            <circle cx="195" cy="105" r="30" fill={gearIn ? "#B0BEC5" : "#FFF8F0"} stroke="#3B2E5A" strokeWidth="3.4" strokeDasharray={gearIn ? undefined : "7 6"} />
            {gearIn ? (
              <g>
                {Array.from({ length: 8 }).map((_, i) => {
                  const a = (i * Math.PI) / 4;
                  return <rect key={i} x="191" y="70" width="8" height="12" rx="3" fill="#EF9A9A" stroke="#3B2E5A" strokeWidth="2" transform={`rotate(${(a * 180) / Math.PI} 195 105)`} />;
                })}
                <circle cx="195" cy="105" r="30" fill="none" stroke="#3B2E5A" strokeWidth="3.4" />
                <circle cx="195" cy="105" r="9" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
                {pulled && (
                  <animateTransform attributeName="transform" type="rotate" from="0 195 105" to="-360 195 105" dur="1.1s" repeatCount="indefinite" />
                )}
              </g>
            ) : (
              <text x="195" y="111" textAnchor="middle" fontSize="16" fontWeight="900" fill="#B0A6B5">?</text>
            )}
          </g>
          {/* lever slot + arm (rotates around pivot at 247,158) */}
          <rect x="238" y="150" width="34" height="18" rx="9" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="3" />
          <g transform={`rotate(${theta} 247 158)`}>
            <rect x="242" y="98" width="10" height="60" rx="5" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="238" y="84" width="18" height="14" rx="7" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          {/* feet */}
          <rect x="62" y="184" width="26" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="212" y="184" width="26" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          {/* sparks when running */}
          {pulled &&
            [0, 1, 2].map((i) => (
              <path key={i} d="M150 34 l4 7 -9 0 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" style={{ animation: `star-pop .6s ${i * 0.2}s ease both` }} />
            ))}
        </svg>
        {/* socket hit zone (matches dashed circle) */}
        <div
          ref={socketRef}
          aria-hidden
          className="absolute"
          style={{ left: "58%", top: "28%", width: "26%", aspectRatio: "1" }}
        />
        {/* lever knob drag handle — tracks the rotated knob position */}
        <div
          {...leverDrag.bind}
          role="button"
          aria-label={fa ? "اهرم دستگاه" : "machine lever"}
          className="absolute cursor-grab active:cursor-grabbing"
          style={{
            left: `${82.3 + 22.3 * Math.sin(rad)}%`,
            top: `${65.8 - 27.9 * Math.cos(rad)}%`,
            width: "12%",
            aspectRatio: "1.3",
            transform: "translate(-50%, -50%)",
            touchAction: "none",
            filter: hintPulse > 0 && !solved && gearIn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        />      </div>

      {/* detached gear on the floor */}
      {!gearIn && (
        <div
          {...gearDrag.bind}
          ref={gearRef}
          role="button"
          aria-label={fa ? "چرخ‌دندهٔ جداشده" : "detached gear"}
          className="absolute z-20 cursor-grab active:cursor-grabbing"
          style={{
            left: "6%",
            bottom: "9%",
            width: "20%",
            touchAction: "none",
            transform: `translate(${gearDrag.x}px, ${gearDrag.y}px)`,
            animation: gearDrag.dragging ? undefined : "bob 2.8s ease-in-out infinite",
            filter: hintPulse > 0 && !solved && !gearIn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 90 90" className="block w-full">
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i * Math.PI) / 4;
              return <rect key={i} x="41" y="8" width="8" height="14" rx="3" fill="#EF9A9A" stroke="#3B2E5A" strokeWidth="2.4" transform={`rotate(${(a * 180) / Math.PI} 45 45)`} />;
            })}
            <circle cx="45" cy="45" r="30" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.4" />
            <circle cx="45" cy="45" r="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#FFC107", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ژنراتور روشن شد؛ برق تولید شد!" : "The generator runs — power is on!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${15 + i * 21}%`, top: "12%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#4DD0E1", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
