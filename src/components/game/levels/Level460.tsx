"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Time Loop («حلقهٔ زمانی»). DOCX:                         */
/* «سفینه در یک حلقه زمانی گرفتار شده است.» — stop the orbiting ship    */
/* inside the golden seam to break the loop.                           */
/* Mechanic: Orbit-Seam Timing Stop (special).                         */
/* SCENE: dashed circular orbit track (cx 450, cy 230, r 130) with a   */
/* cute small spaceship travelling around it. A setInterval (~40ms)    */
/* drives the angle (full lap ≈ 4.4s); a pulsing gold seam zone sits   */
/* at 300° (top-right of the circle, width ~28°). Big round STOP       */
/* button bottom-center (450,400) labelled «توقف» / "STOP". A loop-№  */
/* tag near the top shows the repeat count.                            */
/* INTERACTION: press STOP while the ship is within ±14° of the seam   */
/* → freeze, seam bursts, badge «حلقه شکست! ⭐» + confetti → win.        */
/* Missed → mistake + quick ship flash; the loop keeps running.        */
/* MISTAKE PATHS: STOP outside the seam (rate-limited 600ms).          */
/* hintPulse: the STOP button and the seam pulse until solved.         */
/* KEY LAYOUT: orbit center (450,230); seam at 300°; STOP (450,400).   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const SEAM_CENTER = 300;
const SEAM_HALF = 14;

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute flat spaceship, nose pointing up */
function ShipArt() {
  return (
    <svg viewBox="0 0 90 110" className="block h-full w-full" aria-hidden>
      {/* engine flame */}
      <path d="M 37 90 Q 45 108 53 90 Q 45 96 37 90 Z" fill="#FFD154" stroke="#E6A93C" strokeWidth="2" style={{ transformBox: "fill-box", transformOrigin: "50% 0%", animation: "l460-flame .5s ease-in-out infinite alternate" }} />
      {/* fins */}
      <path d="M 24 58 L 8 84 L 26 80 Z" fill="#C62828" stroke="#8E1B1B" strokeWidth="3" />
      <path d="M 66 58 L 82 84 L 64 80 Z" fill="#C62828" stroke="#8E1B1B" strokeWidth="3" />
      {/* body */}
      <path d="M 45 8 Q 68 30 68 62 Q 68 88 45 88 Q 22 88 22 62 Q 22 30 45 8 Z" fill="#FFF3E0" stroke="#C62828" strokeWidth="4" />
      {/* nose cone */}
      <path d="M 45 8 Q 58 20 63 40 L 27 40 Q 32 20 45 8 Z" fill="#C62828" />
      {/* round window */}
      <circle cx="45" cy="55" r="13" fill="#90CAF9" stroke="#547AA3" strokeWidth="3.5" />
      <circle cx="41" cy="51" r="4" fill="#D6E9FB" />
    </svg>
  );
}

export default function Level460({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [angle, setAngle] = useState(() => (solved ? SEAM_CENTER : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flash, setFlash] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const angleRef = useRef(solved ? SEAM_CENTER : 0);
  const intervalRef = useRef<number | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function stopLoop() {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  /* the orbit loop — cleared on unmount, on win, whenever frozen */
  const frozen = solved || celebrate;
  useEffect(() => {
    if (frozen) {
      stopLoop();
      return;
    }
    intervalRef.current = window.setInterval(() => {
      angleRef.current += 3.27; /* full lap ≈ 4.4s */
      setAngle(angleRef.current);
    }, 40);
    return () => stopLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frozen]);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    stopLoop();
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 500));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  /* current angle in [0,360) */
  const deg = ((angle % 360) + 360) % 360;
  const laps = Math.floor(angle / 360) + 1;

  function pressStop() {
    if (solved || celebrate) return;
    /* use the freshest tick value, not the last rendered frame */
    const a = ((angleRef.current % 360) + 360) % 360;
    const d = Math.abs(((a - SEAM_CENTER + 540) % 360) - 180);
    if (d <= SEAM_HALF) {
      win();
      return;
    }
    setFlash(true);
    timers.current.push(window.setTimeout(() => setFlash(false), 480));
    wrong({ fa: "سفینه هنوز داخل درز نبود!", en: "The ship wasn't in the seam yet!" });
  }

  /* ship position on the orbit; drifts outward (frees itself) when broken */
  const orbitR = frozen ? 195 : 130;
  const rad = (deg * Math.PI) / 180;
  const shipX = 450 + orbitR * Math.cos(rad);
  const shipY = 230 + orbitR * Math.sin(rad);

  const hlStop = hintPulse > 0 && !solved;
  const hlSeam = hintPulse > 0 && !solved;

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l460-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l460-seam { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes l460-burst { 0% { transform: scale(.6); opacity: 1; } 100% { transform: scale(2.1); opacity: 0; } }
        @keyframes l460-flash { 0%,100% { filter: none; } 50% { filter: drop-shadow(0 0 10px #E57373) brightness(1.3); } }
        @keyframes l460-flame { 0% { transform: scaleY(.85); } 100% { transform: scaleY(1.15); } }
        @keyframes l460-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* cosmic scenery + orbit track */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF1F1" stroke="#E8A8A8" strokeWidth="7" />
          {(
            [
              [100, 90, 6],
              [240, 60, 5],
              [660, 60, 5],
              [800, 100, 6],
              [850, 210, 4],
              [58, 210, 5],
              [160, 330, 4],
              [740, 330, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#F4B3B3" style={{ animation: `l460-twinkle 1.7s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* dashed orbit path */}
          <circle cx="450" cy="230" r="130" fill="none" stroke="#E8A8A8" strokeWidth="8" strokeDasharray="14 12" strokeLinecap="round" />
          {/* orbit centre dot */}
          <circle cx="450" cy="230" r="8" fill="#F4B3B3" />
          {/* the glowing seam zone (pulsing gold, bursts when broken) */}
          <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: celebrate ? "l460-burst .8s ease-out forwards" : undefined }}>
            <path
              d="M 485.8 105.0 A 130 130 0 0 1 540.3 136.5"
              fill="none"
              stroke="#FFD154"
              strokeWidth="14"
              strokeLinecap="round"
              style={celebrate ? undefined : { animation: hlSeam ? `l460-seam 1.2s ease-in-out infinite, l460-hint 1.1s ease-in-out ${hintPulse}` : "l460-seam 1.2s ease-in-out infinite" }}
            />
          </g>
          {/* seam centre knob */}
          {!celebrate && <circle cx="515" cy="117.4" r="7" fill="#C9A227" stroke="#FFD154" strokeWidth="3" />}
          {/* seam burst rays */}
          {celebrate && (
            <g stroke="#FFD154" strokeWidth="5" strokeLinecap="round">
              <line x1="515" y1="117" x2="515" y2="76" />
              <line x1="515" y1="117" x2="556" y2="92" />
              <line x1="515" y1="117" x2="478" y2="80" />
              <line x1="515" y1="117" x2="560" y2="140" />
            </g>
          )}
        </svg>
      </div>

      {/* loop-№ tag near the top */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(730)}%`, top: `${pctY(56)}%`, transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #E8A8A8", color: "#C62828", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `تکرار ${num(laps, lang)}` : `Loop ${num(laps, lang)}`}
        </span>
      </div>

      {/* the travelling spaceship */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(shipX)}%`,
          top: `${pctY(shipY)}%`,
          width: "10%",
          minWidth: 74,
          aspectRatio: "90 / 110",
          transform: `translate(-50%, -50%) rotate(${angle + 180}deg)`,
          zIndex: 16,
          transition: frozen ? "left 1.3s ease-in-out, top 1.3s ease-in-out" : "none",
          animation: flash ? "l460-flash .45s ease" : undefined,
          filter: frozen ? "drop-shadow(0 0 10px #FFD154)" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
        }}
      >
        <ShipArt />
      </div>

      {/* big round STOP button */}
      <button
        type="button"
        aria-label={fa ? "دکمهٔ توقف" : "stop button"}
        onClick={pressStop}
        disabled={frozen}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(400)}%`,
          width: "17%",
          minWidth: 128,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen ? "default" : "pointer",
          animation: hlStop ? `l460-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="#C62828" stroke="#8E1B1B" strokeWidth="4" />
          <circle cx="50" cy="50" r="36" fill="#FFF5F5" stroke="#E0A0A0" strokeWidth="3" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-base font-black text-[#C62828]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "توقف" : "STOP"}
        </span>
      </button>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "8%", transform: "translateX(-50%)", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "27%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "وقتی سفینه به درز رسید دکمهٔ توقف را زدم؛ حلقه شکست و سفینه آزاد شد."
              : "I hit STOP as the ship reached the seam; the loop broke and the ship flew free."
            : fa
              ? "سفینه در یک حلقه زمانی گرفتار شده است."
              : "The spaceship is trapped in a time loop."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFD154", color: "#4E342E", border: "3px solid #C62828", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "حلقه شکست! ⭐" : "The loop is broken! ⭐"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${14 + i * 19}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C62828" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
