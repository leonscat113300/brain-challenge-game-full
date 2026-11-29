"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 235 — The Dirty Sensor. DOCX: دستگاه شمارش اشتباه می‌کند. /    */
/* یکی از حسگرهای پوشیده‌شده را تمیز کن تا تعداد درست ثبت شود.          */
/* (Wipe — Sensor)                                                     */
/* A counting device shows 3; four balls sit on the table. The middle  */
/* sensor lens is covered with a dust smudge. Drag (wipe) across the   */
/* smudge to clean it — the dust fades with wipe progress. Pressing    */
/* the count button while the sensor is dirty = mistake (wrong count). */
/* After cleaning, the button reads 4 and the device is happy → win.   */
/* ------------------------------------------------------------------ */

export default function Level235({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [wipe, setWipe] = useState(0); // 0..1
  const [clean, setClean] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const wiping = useRef(false);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const wipeRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";
  const smudgeRef = useRef<HTMLDivElement | null>(null);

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
      }, 1900)
    );
  };

  const pressCount = () => {
    if (solved || doneRef.current) return;
    if (!clean) {
      setCount(3);
      sfx.fail();
      onMistake({
        fa: "دستگاه می‌گوید ۳ اما روی میز ۴ توپ است! حسگر پوشیده‌شده را تمیز کن.",
        en: "The device says 3 but there are 4 balls on the table! Clean the covered sensor.",
      });
      return;
    }
    setCount(4);
    sfx.chime();
    onProgress(0.9);
    timers.current.push(setTimeout(finish, 900));
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || clean) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    wiping.current = true;
    lastPt.current = { x: e.clientX, y: e.clientY };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!wiping.current || clean) return;
    const p = { x: e.clientX, y: e.clientY };
    if (lastPt.current) {
      const d = Math.hypot(p.x - lastPt.current.x, p.y - lastPt.current.y);
      if (d > 0) {
        wipeRef.current = Math.min(1, wipeRef.current + d * 0.012);
        setWipe(wipeRef.current);
      }
    }
    lastPt.current = p;
  };

  const onUp = () => {
    if (!wiping.current) return;
    wiping.current = false;
    lastPt.current = null;
    if (clean) return;
    if (wipeRef.current >= 1) {
      setClean(true);
      sfx.sparkle();
      onProgress(0.6);
    } else if (wipeRef.current > 0) {
      sfx.tick();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* device */}
      <div className="absolute" style={{ left: "20%", top: "8%", width: "60%" }} aria-hidden>
        <svg viewBox="0 0 240 150" className="block w-full">
          <rect x="10" y="6" width="220" height="138" rx="16" fill="#B7A6C9" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="30" y="18" width="180" height="34" rx="8" fill="#2E2438" />
          <text x="120" y="42" textAnchor="middle" fontSize="22" fontWeight="900" fill="#7CFFB2" fontFamily="monospace">
            {count !== null ? (fa ? `تعداد: ${count === 4 ? "۴" : "۳"}` : `count: ${count}`) : fa ? "تعداد: ؟" : "count: ?"}
          </text>
          {/* three sensor lenses */}
          {[58, 120, 182].map((cx, i) => (
            <g key={i}>
              <circle cx={cx} cy="86" r="17" fill="#37474F" stroke="#3B2E5A" strokeWidth="3" />
              <circle cx={cx - 4} cy="82" r="5" fill="#7CFFB2" opacity={clean || i !== 1 ? 0.9 : 0.25} />
            </g>
          ))}
          {/* count button */}
          <rect x="88" y="112" width="64" height="24" rx="10" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          <text x="120" y="128" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2E5A">
            {fa ? "شمارش" : "count"}
          </text>
        </svg>

        {/* dust smudge over the middle sensor (interactive wipe zone) */}
        {!clean && (
          <div
            ref={smudgeRef}
            {...{ onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp }}
            className="absolute cursor-grab touch-none"
            style={{
              left: "41%",
              top: "44%",
              width: "18%",
              height: "26%",
              touchAction: "none",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
            role="button"
            aria-label={fa ? "حسگر گردوغباری" : "dusty sensor"}
          >
            <svg viewBox="0 0 60 50" className="block w-full" style={{ opacity: 1 - wipe * 0.92 }}>
              <ellipse cx="30" cy="25" rx="26" ry="18" fill="#D7CCC8" opacity="0.92" />
              <ellipse cx="22" cy="20" rx="10" ry="7" fill="#EFEBE9" opacity="0.9" />
              <ellipse cx="38" cy="30" rx="9" ry="6" fill="#EFEBE9" opacity="0.8" />
              <path d="M14 36 q6 -4 10 0 M34 16 q5 -3 9 0" stroke="#A1887F" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </div>
        )}
        {clean && (
          <svg viewBox="0 0 60 50" className="pointer-events-none absolute" style={{ left: "41%", top: "44%", width: "18%", height: "26%" }} aria-hidden>
            <path d="M30 8 l3 8 8 1 -6 6 2 9 -7 -5 -7 5 2 -9 -6 -6 8 -1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" style={{ animation: "pop-in .4s ease both" }} />
          </svg>
        )}

        {/* the count button tap zone */}
        <button
          onClick={pressCount}
          disabled={solved || done}
          aria-label={fa ? "دکمهٔ شمارش" : "count button"}
          className="absolute cursor-pointer"
          style={{ left: "36%", top: "72%", width: "28%", height: "20%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved && clean ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* table with 4 balls */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "16%" }} aria-hidden>
        <rect width="400" height="60" fill="#C4B1D6" />
        <path d="M0 8 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>
      <div className="absolute" style={{ left: "18%", bottom: "4%", width: "64%" }} aria-hidden>
        <div className="flex items-end justify-between px-[8%]">
          {[46, 26, 36, 20].map((r, i) => (
            <svg key={i} viewBox="0 0 60 60" className="w-[3.4rem]" style={{ width: "17%" }}>
              <circle cx="30" cy={58 - r} r={r / 2.6} fill={["#EF5350", "#4CAF50", "#FFD154", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="2.6" />
              <circle cx={30 - r / 8} cy={56 - r - r / 8} r={r / 10} fill="#fff" opacity="0.7" />
            </svg>
          ))}
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "شمارش درست شد: ۴ توپ!" : "Correct count: 4 balls!"}</span>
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
