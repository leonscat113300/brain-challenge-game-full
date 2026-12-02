"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 339 — Chasing the Comet. DOCX: ستاره دنباله‌دار را دنبال کن.  */
/* انگشتت را روی مسیر حرکت ستاره بکش. (دنبال کردن) A comet glides      */
/* along a dotted route across the sky, but ONLY advances while your   */
/* finger stays on it (keep-touch escort, moving target). Losing       */
/* contact for >0.45s makes the comet zip back to the start (mistake   */
/* feedback, retry). Escort it to the ringed planet at the end →       */
/* sparkle + win. Differs from L322 (static tunnel trace), L317        */
/* (constellation draw) and L341 (rail drag): the target moves on its  */
/* own and must be continuously chased.                                */
/* ------------------------------------------------------------------ */

const FOLLOW_R = 74;
const LOST_MS = 450;
const SPEED = 0.16; // progress per second

/* cubic-bezier sampled route across the sky */
const ROUTE: { x: number; y: number }[] = (() => {
  const pts: { x: number; y: number }[] = [];
  const segs: [number, number, number, number, number, number, number, number][] = [
    // x0 y0 c1x c1y c2x c2y x1 y1
    [70, 430, 180, 330, 260, 470, 340, 380],
    [340, 380, 430, 290, 480, 430, 560, 330],
    [560, 330, 640, 230, 700, 260, 780, 160],
    [780, 160, 810, 120, 825, 110, 832, 104],
  ];
  for (const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] of segs) {
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const u = 1 - t;
      pts.push({
        x: u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1,
        y: u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1,
      });
    }
  }
  return pts;
})();

export default function Level339({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [comet, setComet] = useState(ROUTE[0]);
  const [prog, setProg] = useState(0);
  const [lost, setLost] = useState(false);
  const [moving, setMoving] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const tRef = useRef(0);
  const seenRef = useRef(0);
  const activeRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* movement loop */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (doneRef.current) return;
      const dt = (now - last) / 1000;
      last = now;
      if (activeRef.current && now - seenRef.current <= LOST_MS) {
        tRef.current = Math.min(1, tRef.current + SPEED * dt);
        const idx = Math.min(ROUTE.length - 1, Math.floor(tRef.current * (ROUTE.length - 1)));
        setComet(ROUTE[idx]);
        setProg(tRef.current);
        setMoving(true);
        if (tRef.current >= 1) {
          doneRef.current = true;
          activeRef.current = false;
          sfx.unlock();
          timers.current.push(setTimeout(() => sfx.sparkle(), 350));
          timers.current.push(setTimeout(() => sfx.fanfare(), 950));
          onProgress(1);
          timers.current.push(
            setTimeout(() => {
              setDone(true);
              onSolved();
            }, 1300)
          );
        }
      } else if (activeRef.current && now - seenRef.current > LOST_MS) {
        // lost the comet
        activeRef.current = false;
        tRef.current = 0;
        setProg(0);
        setComet(ROUTE[0]);
        setMoving(false);
        setLost(true);
        sfx.fail();
        onMistake({
          fa: "انگشتت از دنباله‌دار جا ماند؛ دوباره از اول همراهش کن!",
          en: "You lost the comet; escort it again from the start!",
        });
        timers.current.push(setTimeout(() => setLost(false), 600));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onMistake, onProgress, onSolved]);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * 900, y: ((e.clientY - rect.top) / rect.height) * 560 };
  };

  const check = (p: { x: number; y: number }) => {
    if (Math.hypot(p.x - comet.x, p.y - comet.y) <= FOLLOW_R) {
      seenRef.current = performance.now();
      activeRef.current = true;
    }
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    check(p);
    if (Math.hypot(p.x - comet.x, p.y - comet.y) <= FOLLOW_R) sfx.tick();
  };

  const onMove = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (p) check(p);
  };

  const onUp = () => {
    // releasing the finger = lost
    if (activeRef.current && !doneRef.current) {
      seenRef.current = performance.now() - LOST_MS - 1;
    }
  };

  const hlComet = hintPulse > 0 && !done && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#0A0E22 0%,#141B3C 55%,#0B1028 100%)">
      {/* stars */}
      {[{ l: "5%", t: "10%" }, { l: "18%", t: "6%" }, { l: "36%", t: "14%" }, { l: "52%", t: "5%" }, { l: "68%", t: "12%" }, { l: "86%", t: "7%" }, { l: "94%", t: "40%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none", cursor: done ? "default" : "pointer", animation: lost ? "shake-hard .45s ease-in-out" : undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox="0 0 900 560" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* dotted route */}
          <path
            d="M70 430 C180 330 260 470 340 380 C430 290 480 430 560 330 C640 230 700 260 780 160 C810 120 825 110 832 104"
            fill="none" stroke="#8FA6D9" strokeWidth="5" strokeDasharray="2 16" strokeLinecap="round" opacity="0.75"
          />

          {/* destination planet */}
          <g transform="translate(832 104)" style={{ filter: done ? "drop-shadow(0 0 16px #A5D6A7)" : undefined }}>
            <ellipse rx="58" ry="20" fill="none" stroke="#FFE082" strokeWidth="6" transform="rotate(-16)" />
            <circle r="34" fill="#4DB6AC" stroke="#00796B" strokeWidth="5" />
            <circle cx="-10" cy="-6" r="6" fill="#fff" />
            <circle cx="12" cy="-2" r="6" fill="#fff" />
            <circle cx="-10" cy="-5" r="2.6" fill="#26343B" />
            <circle cx="12" cy="-1" r="2.6" fill="#26343B" />
            <path d="M -6 12 q 7 7 14 0" fill="none" stroke="#26343B" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* progress trail behind comet */}
          {prog > 0.01 && (
            <path
              d={`M ${ROUTE.slice(0, Math.max(2, Math.floor(prog * (ROUTE.length - 1)))).map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" L ")}`}
              fill="none" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" opacity="0.8"
            />
          )}

          {/* the comet (moving target) */}
          <g transform={`translate(${comet.x} ${comet.y})`} style={{ filter: hlComet ? "drop-shadow(0 0 16px #FFD154)" : "drop-shadow(0 0 10px #FFE082)", animation: moving ? undefined : "bob 1.6s ease-in-out infinite" }}>
            {/* tail */}
            <path d={`M 0 0 L ${-54 - prog * 20} ${14 + prog * 8} L ${-46 - prog * 20} ${-12 - prog * 6} Z`} fill="#FFD154" opacity="0.75" />
            <path d={`M 0 0 L ${-34 - prog * 14} ${8} L ${-30 - prog * 14} ${-8} Z`} fill="#FFF3C4" />
            {/* head */}
            <circle r="22" fill="#FFD154" stroke="#C9A227" strokeWidth="5" />
            <circle cx="-6" cy="-5" r="5" fill="#26343B" />
            <circle cx="7" cy="-5" r="5" fill="#26343B" />
            <circle cx="-4" cy="-6" r="1.8" fill="#fff" />
            <circle cx="9" cy="-6" r="1.8" fill="#fff" />
            <path d="M -4 8 q 5 5 10 0" fill="none" stroke="#26343B" strokeWidth="3.4" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* progress meter */}
      <div className="absolute z-30" style={{ left: "6%", right: "6%", bottom: "6%" }} aria-hidden>
        <div className="h-3 w-full rounded-full" style={{ background: "#1C2540", border: "2px solid #31415F" }}>
          <div className="h-full rounded-full" style={{ width: `${Math.round(prog * 100)}%`, background: "linear-gradient(90deg,#FFD154,#FFF3C4)", transition: "width .2s linear" }} />
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "12%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "دنباله‌دار به سیاره رسید!" : "The comet reached the planet!"
            : prog > 0.01
              ? fa ? "همراهش کن؛ انگشتت را ازش جدا نکن!" : "Keep escorting; don't lift your finger!"
              : fa ? "انگشتت را روی دنباله‌دار بگذار و همراهش حرکت کن." : "Put your finger on the comet and move with it."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "رسیدیم! ☄️" : "Arrived! ☄️"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#4DB6AC", "#7FCB8F", "#FFF3C4"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
