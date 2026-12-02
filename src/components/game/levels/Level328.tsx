"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 328 — The Mystery Sky. DOCX: کدام ستاره در تصویر پنهان شده؟   */
/* / تصویر سیاه آسمان را با انگشت روشن کن تا ستاره ظاهر شود. (پاک      */
/* کردن) A pitch-black panel hides everything. Press and drag to move  */
/* a flashlight beam; only the area inside the beam is revealed. The   */
/* real star is golden with a smile; two gray "space dust" decoys      */
/* look like stars under the light — tapping one = mistake. Holding   */
/* the beam over the real star fills a lock ring (~0.9s) → the star    */
/* flares, the darkness fades, the sky wins.                           */
/* Differs from L59/L93/L144/L179/L235 (surface wipe/scratch masks):   */
/* a moving spotlight window instead of a permanent erase trail, plus  */
/* a hold-to-lock catch step.                                          */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const STAR = { x: 285, y: 340 };
const LIGHT_R = 125;
const LOCK_MS = 900;
const DUST = [
  { x: 650, y: 175, r: 26 },
  { x: 700, y: 430, r: 30 },
];

const SPECKS = [
  { x: 120, y: 120 }, { x: 220, y: 210 }, { x: 380, y: 150 }, { x: 470, y: 260 },
  { x: 560, y: 120 }, { x: 760, y: 240 }, { x: 820, y: 150 }, { x: 160, y: 460 },
  { x: 420, y: 480 }, { x: 590, y: 460 }, { x: 130, y: 320 }, { x: 840, y: 380 },
  { x: 340, y: 90 }, { x: 720, y: 330 }, { x: 500, y: 400 }, { x: 240, y: 500 },
];

export default function Level328({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [light, setLight] = useState<{ x: number; y: number } | null>(null);
  const [lockP, setLockP] = useState(0);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const holdRef = useRef<number | null>(null);
  const lightRef = useRef<{ x: number; y: number } | null>(null);
  const lockRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => {
    lightRef.current = light;
  }, [light]);

  useEffect(() => () => {
    if (holdRef.current) window.clearInterval(holdRef.current);
    timers.current.forEach(clearTimeout);
  }, []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const stopHold = () => {
    if (holdRef.current) {
      window.clearInterval(holdRef.current);
      holdRef.current = null;
    }
    if (!doneRef.current && lockRef.current > 0) {
      lockRef.current = 0;
      setLockP(0);
    }
  };

  const startHoldLoop = () => {
    if (holdRef.current) return;
    holdRef.current = window.setInterval(() => {
      const l = lightRef.current;
      if (!l || doneRef.current) return;
      const d = Math.hypot(l.x - STAR.x, l.y - STAR.y);
      if (d < 70) {
        lockRef.current = Math.min(1, lockRef.current + 60 / LOCK_MS);
        setLockP(lockRef.current);
        onProgress(0.2 + lockRef.current * 0.75);
        if (lockRef.current >= 1) {
          doneRef.current = true;
          if (holdRef.current) window.clearInterval(holdRef.current);
          holdRef.current = null;
          sfx.unlock();
          timers.current.push(setTimeout(() => sfx.sparkle(), 400));
          timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 1800)
          );
        }
      } else if (lockRef.current > 0) {
        lockRef.current = 0;
        setLockP(0);
      }
    }, 60);
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    // decoy dust tap: pressing directly on a dust blob
    for (const d of DUST) {
      if (Math.hypot(p.x - d.x, p.y - d.y) < d.r + 8) {
        sfx.fail();
        onMistake({
          fa: "این فقط غبار کیهانی است؛ ستارهٔ طلایی را پیدا کن!",
          en: "That's just space dust; find the golden star!",
        });
        return;
      }
    }
    setLight(p);
    startHoldLoop();
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (solved || doneRef.current || !lightRef.current) return;
    const p = toLocal(e);
    if (p) setLight(p);
  };

  const onUp = () => {
    if (solved || doneRef.current) return;
    stopHold();
    setLight(null);
  };

  const starVisible = light ? Math.max(0, 1 - Math.hypot(light.x - STAR.x, light.y - STAR.y) / 120) : 0;
  const hl = hintPulse > 0 && !solved && !done;

  return (
    <Scene bg="linear-gradient(180deg,#0B1024 0%,#1B2440 60%,#131A30 100%)">
      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "12%", touchAction: "none", cursor: light ? "crosshair" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <clipPath id="beam">
              <circle cx={light?.x ?? -200} cy={light?.y ?? -200} r={LIGHT_R} />
            </clipPath>
          </defs>

          {/* faint specks (always barely visible) */}
          <g>
            {SPECKS.map((s, i) => (
              <circle key={`s${i}`} cx={s.x} cy={s.y} r={i % 3 === 0 ? 2.6 : 1.8} fill="#8A93A5" opacity="0.35" />
            ))}
          </g>

          {/* the darkness */}
          <rect
            x="0" y="0" width={VW} height={VH}
            fill="#05060D"
            opacity={done ? 0 : 0.96}
            style={{ transition: "opacity 1.2s ease", filter: hl && !light ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          />

          {/* revealed layer inside beam */}
          {!done && (
            <g clipPath="url(#beam)">
              <rect x="0" y="0" width={VW} height={VH} fill="#0E1528" opacity="0.9" />
              {SPECKS.map((s, i) => (
                <g key={`b${i}`}>
                  <circle cx={s.x} cy={s.y} r={i % 3 === 0 ? 3.4 : 2.4} fill="#E8DCCE" opacity="0.9" />
                  {i % 4 === 0 && <path d={`M ${s.x} ${s.y - 7} L ${s.x + 1.6} ${s.y - 1.6} L ${s.x + 7} ${s.y} L ${s.x + 1.6} ${s.y + 1.6} L ${s.x} ${s.y + 7} L ${s.x - 1.6} ${s.y + 1.6} L ${s.x - 7} ${s.y} L ${s.x - 1.6} ${s.y - 1.6} Z`} fill="#E8DCCE" opacity="0.75" />}
                </g>
              ))}
              {/* dust decoys under light */}
              {DUST.map((d, i) => (
                <g key={`d${i}`}>
                  <circle cx={d.x} cy={d.y} r={d.r} fill="#5A5F6B" stroke="#3C4048" strokeWidth="4" />
                  <circle cx={d.x - d.r / 3} cy={d.y - d.r / 3} r={d.r / 4} fill="#474C55" />
                  <path d={`M ${d.x - 8} ${d.y - d.r - 6} q 8 -6 16 0`} fill="none" stroke="#8A93A5" strokeWidth="3" opacity="0.6" />
                </g>
              ))}
              {/* the real star under light */}
              <g opacity={starVisible} style={{ filter: "drop-shadow(0 0 10px #FFD154)" }}>
                <path d={`M ${STAR.x} ${STAR.y - 44} L ${STAR.x + 12} ${STAR.y - 13} L ${STAR.x + 45} ${STAR.y - 10} L ${STAR.x + 20} ${STAR.y + 12} L ${STAR.x + 28} ${STAR.y + 44} L ${STAR.x} ${STAR.y + 24} L ${STAR.x - 28} ${STAR.y + 44} L ${STAR.x - 20} ${STAR.y + 12} L ${STAR.x - 45} ${STAR.y - 10} L ${STAR.x - 12} ${STAR.y - 13} Z`} fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
                <circle cx={STAR.x - 9} cy={STAR.y - 2} r="4.5" fill="#4A3660" />
                <circle cx={STAR.x + 9} cy={STAR.y - 2} r="4.5" fill="#4A3660" />
                <path d={`M ${STAR.x - 7} ${STAR.y + 10} q 7 6 14 0`} fill="none" stroke="#4A3660" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            </g>
          )}

          {/* lock ring on the star */}
          {!done && lockP > 0 && (
            <g>
              <circle cx={STAR.x} cy={STAR.y} r="58" fill="none" stroke="#FFD154" strokeWidth="6" opacity="0.25" />
              <circle
                cx={STAR.x} cy={STAR.y} r="58" fill="none" stroke="#FFD154" strokeWidth="7" strokeLinecap="round"
                strokeDasharray={`${lockP * 364} 364`}
                transform={`rotate(-90 ${STAR.x} ${STAR.y})`}
              />
            </g>
          )}

          {/* flared star after win */}
          {done && (
            <g style={{ animation: "star-pop .6s ease both", filter: "drop-shadow(0 0 18px #FFD154)" }}>
              <path d={`M ${STAR.x} ${STAR.y - 52} L ${STAR.x + 14} ${STAR.y - 15} L ${STAR.x + 53} ${STAR.y - 11} L ${STAR.x + 23} ${STAR.y + 14} L ${STAR.x + 32} ${STAR.y + 52} L ${STAR.x} ${STAR.y + 28} L ${STAR.x - 32} ${STAR.y + 52} L ${STAR.x - 23} ${STAR.y + 14} L ${STAR.x - 53} ${STAR.y - 11} L ${STAR.x - 14} ${STAR.y - 15} Z`} fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
              <circle cx={STAR.x - 10} cy={STAR.y - 2} r="5" fill="#4A3660" />
              <circle cx={STAR.x + 10} cy={STAR.y - 2} r="5" fill="#4A3660" />
              <path d={`M ${STAR.x - 8} ${STAR.y + 11} q 8 7 16 0`} fill="none" stroke="#4A3660" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}

          {/* flashlight lens */}
          {!done && light && (
            <g style={{ pointerEvents: "none" }}>
              <circle cx={light.x} cy={light.y} r={LIGHT_R} fill="none" stroke="#FFD154" strokeWidth="4" opacity="0.55" />
              <circle cx={light.x} cy={light.y} r="12" fill="#FFF3D6" opacity="0.9" />
            </g>
          )}

          {/* instruction when idle */}
          {!light && !done && (
            <text x={VW / 2} y="70" textAnchor="middle" fontSize="24" fontWeight="900" fill="#8A93A5" style={{ direction: fa ? "rtl" : "ltr" }}>
              {fa ? "چراغ‌قوه را روی آسمان بکش ✨" : "Drag the flashlight across the sky ✨"}
            </text>
          )}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "ستارهٔ پنهان پیدا شد!" : "The hidden star is found!"
            : fa ? "ستارهٔ طلایی را زیر نور نگه دار." : "Hold the light over the golden star."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "آسمان روشن شد!" : "The sky lights up!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
