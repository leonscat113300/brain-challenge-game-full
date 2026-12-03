"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 559 — The Ball and the Stairs («توپ و پله‌ها»). DOCX (559):    */
/* «یک توپ از بالای پله‌ها پایین می‌آید؛ کدام مسیر سریع‌تر است؟»         */
/* solution: pick the straight steep ramp.                              */
/* Mechanic: Ramp-vs-Stairs Race Pick (easy).                           */
/* SCENE: platform top-left; two lanes descend to a finish flag at the  */
/* bottom-right — Lane A: smooth violet ramp (240,110)→(720,380) with   */
/* gold rail ticks; Lane B: 6-step staircase zigzag between the same    */
/* endpoints (drawn under a bg-colored halo so the ramp reads on top).  */
/* INTERACTION: tap a lane chip (or the lane path). A ball (warm orange */
/* with a gold star) rides animateMotion: ramp 1.4s → chime + win;      */
/* stairs 3.6s with 6 bump pops → mistake + ball resets to start.       */
/* Chips disabled while racing; runId re-keys the moving ball so        */
/* animations restart on every attempt. onProgress(.5) on lane pick.    */
/* hintPulse: the ramp chip.                                            */
/* DIFFERS from plain lane-choice picks: a real physics race animation  */
/* with per-step sound and a reset-to-start failure path.               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];
const STAIRS_D = "M 240 110 L 320 110 L 320 155 L 400 155 L 400 200 L 480 200 L 480 245 L 560 245 L 560 290 L 640 290 L 640 335 L 720 335 L 720 380";
const RAMP_PATH = "M 240 96 L 720 366 L 752 372";
const STAIR_PATH = "M 240 96 L 320 96 L 320 141 L 400 141 L 400 186 L 480 186 L 480 231 L 560 231 L 560 276 L 640 276 L 640 321 L 720 321 L 720 366";
const STAR_D = "M 0 -7 L 2 -2 L 7 0 L 2 2 L 0 7 L -2 2 L -7 0 L -2 -2 Z";

export default function Level559({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [racing, setRacing] = useState<null | "ramp" | "stairs">(null);
  const [runId, setRunId] = useState(0);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function pick(lane: "ramp" | "stairs") {
    if (frozen || racing !== null) return;
    sfx.whoosh();
    if (!solved && !celebrate) onProgress(0.5);
    setRunId((r) => r + 1);
    setRacing(lane);
    if (lane === "ramp") {
      timers.current.push(window.setTimeout(() => sfx.chime(), 1400));
      timers.current.push(window.setTimeout(() => win(), 2000));
    } else {
      [500, 1100, 1700, 2300, 2900, 3500].forEach((t) => {
        timers.current.push(window.setTimeout(() => sfx.pop(), t));
      });
      timers.current.push(
        window.setTimeout(() => {
          setRacing(null);
          wrong({
            fa: "پله‌ها کندتر بودند؛ مسیر شیب‌دار مستقیم سریع‌تر است!",
            en: "The stairs were slower — the straight steep ramp wins!",
          });
        }, 3700)
      );
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const canPick = !frozen && racing === null;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l559-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l559-spark { 0%,100% { opacity: .2; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* race scene */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* ground */}
          <rect x="6" y="396" width="888" height="58" fill="#E0D3F0" />
          {[140, 340, 520, 700].map((x) => (
            <path key={`gr${x}`} d={`M ${x} 396 q 5 -12 10 0`} stroke="#B39DDB" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}
          {/* start platform */}
          <rect x="120" y="66" width="140" height="44" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          {/* stairs (drawn first — ramp halo will pass over it) */}
          <path d={STAIRS_D} fill="none" stroke="#8D6E63" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          {/* ramp halo + line + ticks */}
          <line x1="240" y1="110" x2="720" y2="380" stroke="#F7F2FC" strokeWidth="26" strokeLinecap="round" />
          {celebrate && <line x1="240" y1="110" x2="720" y2="380" stroke="#FFD154" strokeWidth="26" opacity="0.35" strokeLinecap="round" />}
          <line x1="240" y1="110" x2="720" y2="380" stroke={celebrate ? "#FFD154" : "#9575CD"} strokeWidth="12" strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const t = i / 7;
            const x = 240 + 480 * t;
            const y = 110 + 270 * t;
            return <line key={`tk${i}`} x1={x - 4.4} y1={y + 7.9} x2={x + 4.4} y2={y - 7.9} stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />;
          })}
          {/* lane hit areas */}
          <line
            x1="240"
            y1="110"
            x2="720"
            y2="380"
            stroke="transparent"
            strokeWidth={34}
            pointerEvents={canPick ? "stroke" : "none"}
            style={{ cursor: canPick ? "pointer" : "default" }}
            onClick={() => pick("ramp")}
          />
          <path
            d={STAIRS_D}
            fill="none"
            stroke="transparent"
            strokeWidth={30}
            pointerEvents={canPick ? "stroke" : "none"}
            style={{ cursor: canPick ? "pointer" : "default" }}
            onClick={() => pick("stairs")}
          />
          {/* finish flag */}
          <line x1="770" y1="330" x2="770" y2="408" stroke="#5D4037" strokeWidth="6" strokeLinecap="round" />
          <path d="M 770 330 L 816 344 L 770 358 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="770" cy="410" rx="14" ry="6" fill="#B39DDB" stroke="#9575CD" strokeWidth="3" />
          {/* gold sparkle burst at the flag on win */}
          {celebrate &&
            [
              [790, 318, 9],
              [748, 314, 7],
              [772, 298, 6],
            ].map(([sx, sy, sr], i) => (
              <path
                key={`sp${i}`}
                d={`M ${sx} ${sy - sr} L ${sx + sr * 0.32} ${sy - sr * 0.32} L ${sx + sr} ${sy} L ${sx + sr * 0.32} ${sy + sr * 0.32} L ${sx} ${sy + sr} L ${sx - sr * 0.32} ${sy + sr * 0.32} L ${sx - sr} ${sy} L ${sx - sr * 0.32} ${sy - sr * 0.32} Z`}
                fill="#FFD154"
                stroke="#C9A227"
                strokeWidth="2"
                style={{ animation: `l559-spark 1.2s ${i * 0.2}s ease-in-out infinite`, transformOrigin: `${sx}px ${sy}px` }}
              />
            ))}
          {/* idle ball at the start */}
          {racing === null && !celebrate && (
            <g transform="translate(240, 96)">
              <circle r="14" fill="#E57373" stroke="#B84A42" strokeWidth="4" />
              <path d={STAR_D} fill="#FFD154" />
            </g>
          )}
          {/* moving ball (mounted only while racing; keyed by attempt) */}
          {racing !== null && (
            <g key={`run${runId}`}>
              <circle r="14" fill="#E57373" stroke="#B84A42" strokeWidth="4" />
              <path d={STAR_D} fill="#FFD154" />
              <animateMotion
                dur={racing === "ramp" ? "1.4s" : "3.6s"}
                fill="freeze"
                rotate={racing === "ramp" ? "auto" : "0"}
                path={racing === "ramp" ? RAMP_PATH : STAIR_PATH}
              />
            </g>
          )}
          {/* ball resting at the flag (solved / won state) */}
          {celebrate && racing === null && (
            <g transform="translate(752, 372)">
              <circle r="14" fill="#E57373" stroke="#B84A42" strokeWidth="4" />
              <path d={STAR_D} fill="#FFD154" />
            </g>
          )}
        </svg>
      </div>

      {/* ramp chip */}
      <button
        type="button"
        onClick={() => pick("ramp")}
        disabled={frozen || racing !== null}
        aria-label={fa ? "سرسرا" : "Ramp"}
        className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-105"
        style={{
          left: `${pctX(480)}%`,
          top: `${pctY(222)}%`,
          width: 84,
          height: 34,
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
          border: "3px solid #C9A227",
          boxShadow: "0 3px 0 #a97f1c",
          zIndex: 22,
          cursor: canPick ? "pointer" : "default",
          animation: hl ? "l559-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <span className="block text-center text-[11px] font-black leading-[26px]" style={{ color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "سرسرا" : "Ramp"}
        </span>
      </button>

      {/* stairs chip */}
      <button
        type="button"
        onClick={() => pick("stairs")}
        disabled={frozen || racing !== null}
        aria-label={fa ? "پله‌ها" : "Stairs"}
        className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-105"
        style={{
          left: `${pctX(610)}%`,
          top: `${pctY(300)}%`,
          width: 84,
          height: 42,
          transform: "translate(-50%, -50%)",
          background: "#FFFDF5",
          border: "3px solid #4A2C6D",
          boxShadow: "0 3px 0 rgba(74,44,109,.4)",
          zIndex: 22,
          cursor: canPick ? "pointer" : "default",
        }}
      >
        <span className="block text-center text-[10px] font-black leading-[16px]" style={{ color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "پله‌ها" : "Stairs"}
        </span>
        <span className="block text-center text-[8px] font-black leading-[13px]" style={{ color: "#8D6E63" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `${num(6, fa ? "fa" : "en")} پله` : `${num(6, fa ? "fa" : "en")} steps`}
        </span>
      </button>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "مسیر شیب‌دار مستقیم زودتر می‌رساند!"
              : "The straight steep ramp wins!"
            : fa
              ? "کدام مسیر توپ را زودتر می‌رساند؟"
              : "Which path gets the ball down faster?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سرسرا برنده شد!" : "The ramp wins!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
