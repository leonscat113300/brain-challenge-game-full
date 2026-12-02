"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 383 — The Five-Point Star. DOCX: «جادوگر باید یک ستارهٔ پنج‌پر */
/* رسم کند.» / راه‌حل: «مسیر را از روی نقاط راهنما دنبال کن تا ستارهٔ    */
/* پنج‌پر کامل شود.» Mechanic: Dot-to-Dot Star Path Trace (medium).    */
/* A young kawaii wizard (purple star-hat) stands beside a big upright */
/* MAGIC BOARD (deep purple panel, gold frame). 10 glowing gold dots — */
/* 5 outer + 5 inner — are pre-computed as a pentagram outline. The    */
/* player PRESSES the pulsing start dot (topmost point), keeps the     */
/* pointer down and sweeps through the dots IN ORDER; each dot within  */
/* 28 svg-units connects with a gold segment (sfx.tick, counter n/10,  */
/* onProgress 0.3→0.9). Touching a wrong unconnected dot, or lifting   */
/* the finger early, resets the line with a rate-limited mistake and a */
/* soft board shake. Differs from L379/L380 ordered DROP drags: this   */
/* grades ONE continuous trace gesture live, with no drop zones. When  */
/* all 10 dots are connected the star closes and FILLS with golden     */
/* light, sparkles burst, the wizard cheers arms-up (sfx.fanfare) →    */
/* onSolved(). hintPulse glows the start dot.                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const BOARD = { x0: 452, y0: 46, w: 376, h: 378 };
const STAR_C = { x: 622, y: 218 };
const R_OUT = 138;
const R_IN = 53;
const HIT_R = 28;

/* pentagram stroke order: outer / inner alternating along the path */
const DOT_ORDER: Array<[number, number]> = [
  [-90, R_OUT], [18, R_IN], [54, R_OUT], [162, R_IN],
  [198, R_OUT], [-54, R_IN], [-18, R_OUT], [90, R_IN],
  [126, R_OUT], [234, R_IN],
];
const DOTS = DOT_ORDER.map(([a, r]) => {
  const rad = (a * Math.PI) / 180;
  return { x: STAR_C.x + r * Math.cos(rad), y: STAR_C.y + r * Math.sin(rad) };
});
const STAR_FILL_PTS = [-90, -18, 54, 126, 198]
  .map((a) => {
    const rad = (a * Math.PI) / 180;
    return `${(STAR_C.x + R_OUT * Math.cos(rad)).toFixed(1)},${(STAR_C.y + R_OUT * Math.sin(rad)).toFixed(1)}`;
  })
  .join(" ");
const WIN_SPARKS = [
  { dx: -140, dy: -140 }, { dx: 140, dy: -140 }, { dx: -130, dy: 80 },
  { dx: 130, dy: 80 }, { dx: -70, dy: 150 }, { dx: 80, dy: 150 },
];
const MOTES = [
  { x: 90, y: 90 }, { x: 300, y: 60 }, { x: 380, y: 150 },
  { x: 160, y: 260 }, { x: 60, y: 330 },
];

export default function Level383({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(0);
  const [tracing, setTracing] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [closed, setClosed] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeT, setShakeT] = useState(0);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const tracingRef = useRef(false);
  const connectedRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlStart = hintPulse > 0 && connected === 0 && !tracing && !done && !solved;
  const cheer = closed || done;
  const num = (v: number) => (fa ? v.toLocaleString("fa-IR") : String(v));

  function wrong(msgFa: string, msgEn: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeT(Date.now());
    onMistake({ fa: msgFa, en: msgEn });
  }

  function resetTrace() {
    tracingRef.current = false;
    connectedRef.current = 0;
    setTracing(false);
    setConnected(0);
    setCursor(null);
  }

  function progFor(n: number) {
    return Math.min(0.9, 0.3 + ((n - 1) * 0.6) / 8);
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    tracingRef.current = false;
    setTracing(false);
    setCursor(null);
    setClosed(true);
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.cheer(), 800));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1900)
    );
  }

  function toSvg(e: React.PointerEvent<HTMLDivElement>) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return {
      x: BOARD.x0 + ((e.clientX - rect.left) / rect.width) * BOARD.w,
      y: BOARD.y0 + ((e.clientY - rect.top) / rect.height) * BOARD.h,
    };
  }

  function onTraceDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || doneRef.current) return;
    if (tracingRef.current) return;
    const p = toSvg(e);
    if (!p) return;
    const d0 = DOTS[0];
    if (Math.hypot(p.x - d0.x, p.y - d0.y) <= HIT_R + 8) {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      tracingRef.current = true;
      connectedRef.current = 1;
      setTracing(true);
      setConnected(1);
      setCursor(p);
      sfx.pop();
      onProgress(progFor(1));
    } else {
      wrong("خط باید از نقطهٔ درخشان بالای تخته شروع شود!", "The line must start from the glowing top dot!");
    }
  }

  function onTraceMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!tracingRef.current || doneRef.current || solved) return;
    const p = toSvg(e);
    if (!p) return;
    setCursor(p);
    const next = DOTS[connectedRef.current];
    if (!next) return;
    if (Math.hypot(p.x - next.x, p.y - next.y) <= HIT_R) {
      const n = connectedRef.current + 1;
      connectedRef.current = n;
      setConnected(n);
      sfx.tick();
      if (n >= 10) {
        winSeq();
      } else {
        onProgress(progFor(n));
      }
      return;
    }
    for (let i = connectedRef.current + 1; i < DOTS.length; i++) {
      const d = DOTS[i];
      if (Math.hypot(p.x - d.x, p.y - d.y) <= HIT_R) {
        wrong("نقطه‌ها را به ترتیب به هم وصل کن!", "Connect the dots in order!");
        resetTrace();
        return;
      }
    }
  }

  function onTraceUp() {
    if (!tracingRef.current) return;
    if (connectedRef.current > 0 && connectedRef.current < 10 && !doneRef.current) {
      wrong("انگشتت را برندار؛ همهٔ نقاط را دنبال کن!", "Keep your finger down and follow all the dots!");
    }
    resetTrace();
  }

  const connectedPts = DOTS.slice(0, connected)
    .map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`)
    .join(" ");

  return (
    <Scene bg="#F3E8F7">
      {/* drifting gold motes */}
      {MOTES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.55, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}
          aria-hidden
        >
          <circle cx="6" cy="6" r="3.6" fill="#FFE082" />
        </svg>
      ))}

      {/* room scenery: shelves, potions, floor */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* soft lilac floor */}
          <rect x="0" y="384" width="900" height="76" fill="#DFC9EA" />
          <rect x="0" y="384" width="900" height="6" fill="#C9A9DC" />
          {/* magic shelf with potions and books */}
          <rect x="30" y="152" width="132" height="10" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="52" y="118" width="22" height="34" rx="8" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3" />
          <rect x="59" y="108" width="8" height="12" rx="3" fill="#8D6E63" />
          <circle cx="98" cy="136" r="16" fill="#66BB6A" stroke="#4E9455" strokeWidth="3" />
          <rect x="94" y="106" width="8" height="16" rx="3" fill="#8D6E63" />
          <rect x="124" y="120" width="20" height="32" rx="7" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
          <rect x="130" y="110" width="8" height="12" rx="3" fill="#8D6E63" />
          <rect x="30" y="232" width="132" height="10" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="46" y="196" width="15" height="36" rx="3" fill="#EF5350" stroke="#C62828" strokeWidth="2.5" />
          <rect x="64" y="200" width="14" height="32" rx="3" fill="#FFD54F" stroke="#C9A227" strokeWidth="2.5" />
          <rect x="82" y="196" width="15" height="36" rx="3" fill="#66BB6A" stroke="#4E9455" strokeWidth="2.5" />
          <rect x="110" y="206" width="34" height="26" rx="4" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="2.5" transform="rotate(-8 127 219)" />
          {/* shadows */}
          <ellipse cx="188" cy="422" rx="72" ry="10" fill="#C9A9DC" opacity="0.6" />
          <ellipse cx="640" cy="440" rx="195" ry="11" fill="#C9A9DC" opacity="0.5" />
        </svg>
      </div>
      {/* floor strip continuation below the svg band */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: 0, height: "16%", background: "#DFC9EA" }} aria-hidden />

      {/* dynamic magic board layer */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <g
            key={shakeT}
            style={shakeT ? { animation: "shake-hard .5s ease-in-out", transformBox: "fill-box", transformOrigin: "50% 50%" } : undefined}
          >
            {/* board feet */}
            <rect x="528" y="420" width="36" height="16" rx="6" fill="#8D6E63" stroke="#4E342E" strokeWidth="3" />
            <rect x="690" y="420" width="36" height="16" rx="6" fill="#8D6E63" stroke="#4E342E" strokeWidth="3" />
            {/* gold frame + deep purple panel */}
            <rect x={BOARD.x0} y={BOARD.y0} width={BOARD.w} height={BOARD.h} rx="26" fill="#C9A227" stroke="#8A6D1B" strokeWidth="5" />
            <rect x="472" y="66" width="336" height="338" rx="16" fill="#46316B" stroke="#352455" strokeWidth="3" />
            {/* faint star doodles on the panel */}
            {[
              { x: 500, y: 96 }, { x: 748, y: 96 }, { x: 500, y: 372 }, { x: 748, y: 372 },
            ].map((p, i) => (
              <path
                key={i}
                d="M 0 -5 L 1.5 -1.5 L 5 0 L 1.5 1.5 L 0 5 L -1.5 1.5 L -5 0 L -1.5 -1.5 Z"
                transform={`translate(${p.x} ${p.y})`}
                fill="#FFD154"
                opacity="0.25"
              />
            ))}
            {/* the closed + filled star on win */}
            {closed && (
              <>
                <polygon
                  points={STAR_FILL_PTS}
                  fill="#FFD154"
                  opacity="0.92"
                  style={{ filter: "drop-shadow(0 0 18px rgba(255,209,84,.95))", animation: "pop-in .55s ease both", transformBox: "fill-box", transformOrigin: "50% 50%" }}
                />
                <line x1={DOTS[9].x} y1={DOTS[9].y} x2={DOTS[0].x} y2={DOTS[0].y} stroke="#FFE082" strokeWidth="7" strokeLinecap="round" />
                {WIN_SPARKS.map((s, i) => (
                  <path
                    key={i}
                    d="M 0 -7 L 2 -2 L 7 0 L 2 2 L 0 7 L -2 2 L -7 0 L -2 -2 Z"
                    transform={`translate(${STAR_C.x + s.dx} ${STAR_C.y + s.dy})`}
                    fill="#FFE082"
                    style={{ animation: `star-pop .5s ${0.15 + i * 0.12}s ease both` }}
                  />
                ))}
              </>
            )}
            {/* connected segments */}
            {connected >= 2 && (
              <polyline
                points={connectedPts}
                fill="none"
                stroke="#FFD154"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ filter: "drop-shadow(0 0 6px rgba(255,209,84,.8))" }}
              />
            )}
            {/* live dashed segment to the finger */}
            {tracing && cursor && connected >= 1 && connected < 10 && (
              <line
                x1={DOTS[connected - 1].x}
                y1={DOTS[connected - 1].y}
                x2={cursor.x}
                y2={cursor.y}
                stroke="#FFE082"
                strokeWidth="5"
                strokeDasharray="9 9"
                strokeLinecap="round"
                opacity="0.85"
              />
            )}
            {/* the 10 glowing dots */}
            {DOTS.map((d, i) => {
              const isStart = i === 0;
              const got = i < connected;
              const r = isStart ? 12 : i % 2 === 0 ? 8.5 : 7;
              return (
                <g key={i} style={isStart && hlStart ? { filter: "drop-shadow(0 0 12px #FFD154)" } : undefined}>
                  {isStart && (
                    <circle
                      cx={d.x}
                      cy={d.y}
                      r="19"
                      fill="none"
                      stroke="#FFE082"
                      strokeWidth="3"
                      opacity="0.65"
                      style={{ animation: "pulse-ring 1.5s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }}
                    />
                  )}
                  <circle cx={d.x} cy={d.y} r={r + 7} fill="#FFD154" opacity={got ? 0.3 : 0.16} />
                  <circle cx={d.x} cy={d.y} r={r} fill={got ? "#FFE082" : "#FFD154"} stroke="#C9A227" strokeWidth="3" />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* invisible trace surface over the board */}
      <div
        ref={boardRef}
        role="button"
        aria-label={fa ? "تختهٔ جادو؛ از نقطهٔ شروع بکش" : "magic board; trace from the start dot"}
        onPointerDown={onTraceDown}
        onPointerMove={onTraceMove}
        onPointerUp={onTraceUp}
        onPointerCancel={onTraceUp}
        className="absolute"
        style={{
          left: `${pctX(BOARD.x0)}%`,
          top: `${pctY(BOARD.y0)}%`,
          width: `${(BOARD.w / 900) * 96}%`,
          height: `${(BOARD.h / 460) * 82}%`,
          zIndex: 20,
          touchAction: "none",
          cursor: solved || done ? "default" : "pointer",
          pointerEvents: solved || done ? "none" : "auto",
        }}
      />

      {/* tiny START label above the first dot */}
      {!closed && !done && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(622)}%`, top: `${pctY(52)}%`, transform: "translate(-50%, -50%)", zIndex: 26 }}
        >
          <span
            dir={fa ? "rtl" : "ltr"}
            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black"
            style={{ background: "#4A3660", color: "#FFD154", border: "2px solid #C9A227", whiteSpace: "nowrap" }}
          >
            {fa ? "شروع" : "START"}
          </span>
        </div>
      )}

      {/* dot counter pill */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(508)}%`, top: `${pctY(390)}%`, transform: "translate(-50%, -50%)", zIndex: 26 }}
      >
        <span
          dir={fa ? "rtl" : "ltr"}
          className="inline-block rounded-full px-3 py-1 text-[13px] font-black"
          style={{ background: "#FFF8E1", color: "#4A3660", border: "3px solid #C9A227", whiteSpace: "nowrap" }}
        >
          {`${num(connected)} / ${num(10)}`}
        </span>
      </div>

      {/* the young wizard (tap = gentle reminder) */}
      <button
        type="button"
        aria-label={fa ? "جادوگر کوچک" : "young wizard"}
        disabled={solved || done}
        onClick={() => wrong("جادوگر منتظر است؛ از نقطهٔ شروع شروع کن!", "The wizard is waiting; start from the start dot!")}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(185)}%`,
          top: `${pctY(252)}%`,
          width: "26%",
          minWidth: 200,
          transform: "translate(-50%, -50%)",
          zIndex: 30,
          cursor: solved || done ? "default" : "pointer",
        }}
      >
        <svg viewBox="0 0 240 220" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.15))", animation: cheer ? "bob .9s ease-in-out 2" : undefined }} aria-hidden>
          <WizardArt cheer={cheer} />
        </svg>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p dir={fa ? "rtl" : "ltr"} className="text-center text-xs font-black text-[#5A4676]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "ستارهٔ پنج‌پر کامل شد!"
              : "The five-point star is complete!"
            : tracing
              ? fa
                ? "همهٔ نقاط را به ترتیب و بدون برداشتن انگشت دنبال کن!"
                : "Follow every dot in order — without lifting your finger!"
              : fa
                ? "از نقطهٔ درخشان شروع کن و ستارهٔ جادویی را بکش!"
                : "Start at the glowing dot and trace the magic star!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span dir={fa ? "rtl" : "ltr"} className="text-sm font-black">
              {fa ? "ستارهٔ پنج‌پر کامل شد! ⭐✨" : "The five-point star is complete! ⭐✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* young kawaii wizard: purple robe + star hat; cheer pose has arms up */
function WizardArt({ cheer }: { cheer: boolean }) {
  return (
    <g>
      {/* robe */}
      <path d="M 62 208 Q 58 132 120 124 Q 182 132 178 208 Z" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="4" />
      <path d="M 104 206 Q 118 156 120 126" stroke="#8E3FB0" strokeWidth="3" fill="none" opacity="0.6" />
      {/* arms */}
      {cheer ? (
        <>
          <path d="M 66 150 Q 42 124 54 96" stroke="#AB47BC" strokeWidth="13" fill="none" strokeLinecap="round" />
          <circle cx="56" cy="94" r="8" fill="#FFE0B2" stroke="#B98E68" strokeWidth="2.5" />
          <path d="M 174 150 Q 198 124 186 96" stroke="#AB47BC" strokeWidth="13" fill="none" strokeLinecap="round" />
          <circle cx="184" cy="94" r="8" fill="#FFE0B2" stroke="#B98E68" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <path d="M 66 150 Q 44 162 40 184" stroke="#AB47BC" strokeWidth="13" fill="none" strokeLinecap="round" />
          <circle cx="40" cy="186" r="8" fill="#FFE0B2" stroke="#B98E68" strokeWidth="2.5" />
          <path d="M 174 150 Q 198 142 204 120" stroke="#AB47BC" strokeWidth="13" fill="none" strokeLinecap="round" />
          <circle cx="205" cy="118" r="8" fill="#FFE0B2" stroke="#B98E68" strokeWidth="2.5" />
          {/* wand with star tip */}
          <line x1="208" y1="112" x2="224" y2="76" stroke="#8D6E63" strokeWidth="5" strokeLinecap="round" />
          <path d="M 227 70 l 2.4 5.6 5.6 0.6 -4.2 4 1.2 6 -5 -3 -5 3 1.2 -6 -4.2 -4 5.6 -0.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
        </>
      )}
      {/* feet */}
      <ellipse cx="100" cy="212" rx="12" ry="7" fill="#4E342E" />
      <ellipse cx="140" cy="212" rx="12" ry="7" fill="#4E342E" />
      {/* head */}
      <circle cx="120" cy="92" r="34" fill="#FFE0B2" stroke="#B98E68" strokeWidth="3" />
      {/* hat */}
      <path d="M 88 72 Q 120 -6 152 72 Z" fill="#7B1FA2" stroke="#5E35B1" strokeWidth="4" />
      <ellipse cx="120" cy="74" rx="46" ry="11" fill="#7B1FA2" stroke="#5E35B1" strokeWidth="3.5" />
      <rect x="100" y="52" width="40" height="9" rx="4.5" fill="#FFD154" />
      <path d="M 120 22 l 3 7 7.4 0.8 -5.4 5.2 1.6 7.6 -6.6 -4 -6.6 4 1.6 -7.6 -5.4 -5.2 7.4 -0.8 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
      {/* face */}
      <circle cx="107" cy="94" r="3.6" fill="#4E342E" />
      <circle cx="133" cy="94" r="3.6" fill="#4E342E" />
      <circle cx="99" cy="105" r="5" fill="#F8BBD0" opacity="0.75" />
      <circle cx="141" cy="105" r="5" fill="#F8BBD0" opacity="0.75" />
      {cheer ? (
        <path d="M 110 106 Q 120 118 130 106 Z" fill="#4E342E" />
      ) : (
        <path d="M 111 106 Q 120 113 129 106" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}
      {cheer &&
        [0, 1, 2].map((k) => (
          <path
            key={k}
            d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z"
            transform={`translate(${168 + k * 15} ${30 + (k % 2) * 18})`}
            fill="#FFE082"
            style={{ animation: `star-pop .5s ${k * 0.14}s ease both` }}
          />
        ))}
    </g>
  );
}
