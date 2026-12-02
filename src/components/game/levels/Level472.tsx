"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Frozen Droplet («قطرهٔ متوقف»). DOCX:                      */
/* «زمان در اتاق متوقف شده؛ چگونه قطرهٔ آب را حرکت می‌دهی؟» — time in a   */
/* frosty room is frozen: a water droplet hangs mid-air inside a frost  */
/* clock-ring. Step 1: drag the pocket clock close to the droplet;      */
/* step 2: press START TIME and the frost melts, the droplet wobbles,   */
/* falls into the bucket and time flows again.                          */
/* Mechanic: Clock-Approach Time Restart (special).                     */
/* SCENE: pale ice-blue frozen room, frost corner crystals + static     */
/* snowflakes; droplet suspended at (450,170, w 9%) in a frost ring;    */
/* bucket (450,345, w 14%); draggable pocket clock at (720,380, w 12%); */
/* hidden START button «شروع زمان»/"START TIME" at (450,415) pops in    */
/* only after step 1.                                                   */
/* INTERACTION (two steps): (1) drag pocket clock; on release           */
/* overElement(clock, dropletZone, 26) → clock snaps beside the droplet */
/* at (545,195), sticks, glows, sfx.click, onProgress(0.5), START pops  */
/* in. Dropped elsewhere → silent snap back. (2) press START → frost    */
/* overlay fades, droplet wobbles then falls into the bucket (CSS       */
/* keyframes), splash particles, bucket fills, clock hands spin, badge  */
/* «زمان جاری شد! 💧» → win sequence with onProgress(1).                 */
/* MISTAKE PATHS: tapping the droplet before the clock is placed →      */
/* toast «قطره یخ زده؛ اول ساعت را نزدیکش ببر!» (rate-limited).          */
/* hintPulse: 1→glow droplet; 2→glow pocket clock; 3→glow droplet zone  */
/* ring + clock.                                                        */
/* KEY LAYOUT: droplet (450,170), droplet zone (450,170), bucket        */
/* (450,345), clock (720,380)→(545,195), button (450,415).              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

/* six-arm flat snowflake */
function snow(cx: number, cy: number, r = 8): string {
  const arm = (dx: number, dy: number) => `M ${cx - dx} ${cy - dy} L ${cx + dx} ${cy + dy}`;
  return [arm(r, 0), arm(0, r), arm(r * 0.68, r * 0.68), arm(r * 0.68, -r * 0.68)].join(" ");
}

/* frozen teardrop with a surprised cute face */
function DropletArt() {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      <path d="M 45 8 C 45 8 14 48 14 72 A 31 31 0 0 0 76 72 C 76 48 45 8 45 8 Z" fill="#A8D8F0" stroke="#6FA8CF" strokeWidth="5" strokeLinejoin="round" />
      <path d="M 27 60 Q 21 72 27 84" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M 58 36 L 58 46 M 53 41 L 63 41" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
      <circle cx="37" cy="70" r="4" fill="#2E5B7E" />
      <circle cx="53" cy="70" r="4" fill="#2E5B7E" />
      <circle cx="45" cy="84" r="4" fill="#2E5B7E" />
      <circle cx="30" cy="62" r="3" fill="#E86A8A" opacity="0.5" />
      <circle cx="60" cy="62" r="3" fill="#E86A8A" opacity="0.5" />
    </svg>
  );
}

/* frost clock-ring around the droplet (frozen hand at 12) */
function FrostRingArt() {
  return (
    <svg viewBox="0 0 150 150" className="block h-full w-full" aria-hidden>
      <circle cx="75" cy="75" r="62" fill="none" stroke="#8FB8D8" strokeWidth="4" strokeDasharray="10 8" opacity="0.9" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={75 + Math.cos(a) * 52}
            y1={75 + Math.sin(a) * 52}
            x2={75 + Math.cos(a) * 62}
            y2={75 + Math.sin(a) * 62}
            stroke="#8FB8D8"
            strokeWidth="3"
            strokeLinecap="round"
          />
        );
      })}
      <path d="M 75 13 L 75 27" stroke="#6FA8CF" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* cute bucket that fills with water */
function BucketArt({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 130 110" className="block h-full w-full" aria-hidden>
      <defs>
        <clipPath id="l472-bclip">
          <path d="M 24 32 L 106 32 L 94 100 L 36 100 Z" />
        </clipPath>
      </defs>
      <path d="M 24 32 L 106 32 L 94 100 L 36 100 Z" fill="#5FA8D3" stroke="#3E7EA6" strokeWidth="5" strokeLinejoin="round" />
      <g clipPath="url(#l472-bclip)">
        <rect x="24" y="94" width="82" height="8" fill="#6FC3E8" opacity={filled ? 0 : 0.9} style={{ transition: "opacity .4s ease" }} />
        <rect x="24" y="54" width="82" height="48" fill="#6FC3E8" opacity={filled ? 0.95 : 0} style={{ transition: "opacity .7s ease .1s" }} />
        <ellipse cx="65" cy="54" rx="41" ry="5" fill="#9FDDF2" opacity={filled ? 0.9 : 0} style={{ transition: "opacity .7s ease .1s" }} />
      </g>
      <ellipse cx="65" cy="32" rx="42" ry="8" fill="#7FB8DD" stroke="#3E7EA6" strokeWidth="4" />
      <circle cx="52" cy="44" r="3.5" fill="#1E4E6E" />
      <circle cx="78" cy="44" r="3.5" fill="#1E4E6E" />
      <path d="M 58 51 Q 65 56 72 51" fill="none" stroke="#1E4E6E" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* pocket watch with spinning hands once time flows */
function PocketClockArt({ running }: { running: boolean }) {
  const handStyle = (dur: number): React.CSSProperties => ({
    transformBox: "view-box",
    transformOrigin: "55px 66px",
    animation: running ? `l472-spin ${dur}s linear infinite` : undefined,
  });
  return (
    <svg viewBox="0 0 110 120" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="15" r="8" fill="none" stroke="#8E76B8" strokeWidth="5" />
      <rect x="46" y="20" width="18" height="9" rx="4" fill="#8E76B8" />
      <circle cx="55" cy="66" r="42" fill="#FFFDF5" stroke="#8E76B8" strokeWidth="6" />
      {[0, 90, 180, 270].map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1={55 + Math.cos(rad) * 33}
            y1={66 + Math.sin(rad) * 33}
            x2={55 + Math.cos(rad) * 39}
            y2={66 + Math.sin(rad) * 39}
            stroke="#B7A6D6"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        );
      })}
      <g style={handStyle(1)}>
        <path d="M 55 66 L 55 48" stroke="#3A2B5F" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <g style={handStyle(1.6)}>
        <path d="M 55 66 L 70 66" stroke="#3A2B5F" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="55" cy="66" r="3.5" fill="#3A2B5F" />
      <circle cx="43" cy="82" r="2.2" fill="#3A2B5F" />
      <circle cx="67" cy="82" r="2.2" fill="#3A2B5F" />
      <path d="M 50 88 Q 55 92 60 88" fill="none" stroke="#3A2B5F" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

type Phase = "frozen" | "melting" | "falling" | "done";

export default function Level472({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [clockPos, setClockPos] = useState<[number, number]>(() => (solved ? [545, 195] : [720, 380]));
  const [clockPlaced, setClockPlaced] = useState(() => solved);
  const [phase, setPhase] = useState<Phase>(() => (solved ? "done" : "frozen"));
  const [splashed, setSplashed] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const clockRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 900));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function endClock(d: { everMoved: boolean }, api: { reset: () => void }) {
    if (solved || celebrate || clockPlaced) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      api.reset();
      return;
    }
    const el = clockRef.current;
    if (el && overElement(el, zoneRef.current, 26)) {
      sfx.click();
      setClockPos([545, 195]);
      setClockPlaced(true);
      onProgress(0.5);
      api.reset();
      return;
    }
    api.reset(); /* dropped elsewhere → silent snap back */
  }

  const clockDrag = useDragMove((d, api) => endClock(d, api));

  /* tapping the droplet before the clock arrives is a mistake */
  function tapDroplet() {
    if (solved || celebrate || phase !== "frozen") return;
    if (clockPlaced) return;
    wrong({ fa: "قطره یخ زده؛ اول ساعت را نزدیکش ببر!", en: "The droplet's frozen; bring the clock close first!" });
  }

  function pressStart() {
    if (solved || celebrate || !clockPlaced) return;
    sfx.click();
    setPhase("melting");
    timers.current.push(
      window.setTimeout(() => {
        setPhase("falling");
        sfx.whoosh();
      }, 900),
    );
    timers.current.push(
      window.setTimeout(() => {
        setPhase("done");
        setSplashed(true);
        sfx.pop();
      }, 1700),
    );
    timers.current.push(window.setTimeout(() => winSequence(), 1900));
  }

  const frozen = solved || celebrate;
  /* hands spin from the fall until the level is marked solved */
  const timeRunning = !solved && (phase === "falling" || phase === "done");
  const hlDroplet = hintPulse === 1 && !frozen;
  const hlClock = hintPulse === 2 && !frozen;
  const hlZone = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#E9F3FB">
      <style>{`
        @keyframes l472-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l472-glow { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.55)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l472-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @keyframes l472-wobble {
          0%,100% { transform: rotate(0deg); }
          25% { transform: rotate(-9deg) translateY(-3px); }
          75% { transform: rotate(9deg) translateY(-3px); }
        }
        @keyframes l472-fall { 0% { top: ${pctY(170)}%; opacity: 1; } 80% { opacity: 1; } 100% { top: ${pctY(330)}%; opacity: 0; } }
        @keyframes l472-splash { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%, -190%) scale(1.1); opacity: 0; } }
        @keyframes l472-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* scenery: frozen room with frost corners + static snowflakes */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F2F9FD" stroke="#9CC6E4" strokeWidth="7" />
          {/* frost corner crystals */}
          {(
            [
              "M 30 90 L 52 40 L 74 88 Z M 44 96 L 70 62 L 92 96 Z M 26 120 L 44 92 L 60 122 Z",
              "M 806 90 L 828 40 L 850 88 Z M 788 96 L 814 62 L 838 96 Z M 822 120 L 840 92 L 856 122 Z",
            ] as string[]
          ).map((d, i) => (
            <path key={`fc${i}`} d={d} fill="#CFE8F7" stroke="#A9D4EE" strokeWidth="3" strokeLinejoin="round" />
          ))}
          {/* static snowflakes */}
          {(
            [
              [180, 110, 9],
              [320, 70, 7],
              [620, 90, 8],
              [760, 180, 7],
              [120, 260, 7],
              [840, 300, 8],
              [240, 200, 6],
              [540, 60, 6],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`sn${si}`} d={snow(sx, sy, sr)} fill="none" stroke="#B7D9EF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          ))}
          {/* floor */}
          <rect x="30" y="380" width="840" height="70" rx="16" fill="#DFEDF6" />
          <line x1="48" y1="380" x2="852" y2="380" stroke="#B7D9EF" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>

      {/* droplet zone: drop target + frost clock-ring */}
      <div
        className="absolute"
        ref={(el) => {
          zoneRef.current = el;
        }}
        aria-label={fa ? "قلمرو قطره" : "droplet zone"}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(170)}%`,
          width: "17%",
          minWidth: 110,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 11,
          pointerEvents: "none",
          animation: hlZone ? `l472-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", opacity: phase === "frozen" ? 1 : 0, transition: "opacity .8s ease" }}>
          <FrostRingArt />
        </div>
      </div>

      {/* suspended droplet (tapping it too early = mistake) */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "قطرهٔ آب یخ‌زده" : "frozen water droplet"}
        onClick={tapDroplet}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(170)}%`,
          width: "9%",
          minWidth: 62,
          aspectRatio: "90 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          cursor: !clockPlaced && !frozen && phase === "frozen" ? "pointer" : "default",
          opacity: phase === "done" ? 0 : 1,
          transition: "opacity .3s ease",
          animation: phase === "falling" ? `l472-fall .8s ease-in forwards` : hlDroplet ? `l472-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            animation: phase === "frozen" && !frozen ? "l472-float 3s ease-in-out infinite" : phase === "melting" ? "l472-wobble .7s ease-in-out 2" : undefined,
          }}
        >
          <DropletArt />
        </div>
      </div>

      {/* bucket */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(450)}%`, top: `${pctY(345)}%`, width: "14%", minWidth: 96, aspectRatio: "130 / 110", transform: "translate(-50%, -50%)", zIndex: 24, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.12))" }}>
        <BucketArt filled={splashed} />
      </div>

      {/* splash particles (live celebration only) */}
      {splashed && !solved &&
        [400, 425, 450, 475, 500].map((sx, i) => (
          <div key={`sp${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(sx)}%`, top: `${pctY(308)}%`, width: "2.2%", minWidth: 12, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 28, background: i % 2 ? "#6FC3E8" : "#A8D8F0", borderRadius: "50%", animation: `l472-splash .9s ease-out ${i * 0.08}s both` }} />
        ))}

      {/* draggable pocket clock */}
      <div
        className="absolute"
        ref={(el) => {
          clockRef.current = el;
        }}
        role="img"
        aria-label={fa ? "ساعت جیبی" : "pocket clock"}
        {...(frozen || clockPlaced ? {} : clockDrag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(clockPos[0])}%`,
          top: `${pctY(clockPos[1])}%`,
          width: "12%",
          minWidth: 78,
          aspectRatio: "110 / 120",
          transform: `translate(calc(-50% + ${clockDrag.x}px), calc(-50% + ${clockDrag.y}px))`,
          zIndex: clockDrag.dragging ? 30 : 26,
          cursor: frozen || clockPlaced ? "default" : clockDrag.dragging ? "grabbing" : "grab",
          transition: clockDrag.dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease",
          animation: clockPlaced && !timeRunning ? "l472-glow 1.4s ease-in-out infinite" : (hlClock || hlZone) && !clockDrag.dragging ? `l472-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: clockDrag.dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
        }}
      >
        <PocketClockArt running={timeRunning} />
      </div>

      {/* START TIME button (hidden until the clock is placed) */}
      {clockPlaced && (
        <button
          onClick={pressStart}
          className="absolute"
          dir={fa ? "rtl" : "ltr"}
          aria-label={fa ? "شروع زمان" : "start time"}
          style={{
            left: `${pctX(450)}%`,
            top: `${pctY(415)}%`,
            width: "24%",
            minWidth: 150,
            aspectRatio: "220 / 54",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            background: "#7CB56B",
            color: "#FFFFFF",
            border: "3px solid #4E7E43",
            borderRadius: 999,
            fontWeight: 900,
            fontSize: "clamp(11px, 1.8vw, 17px)",
            letterSpacing: "0.03em",
            cursor: frozen ? "default" : "pointer",
            boxShadow: "0 4px 0 #4E7E43",
            animation: "pop-in .4s ease both",
            whiteSpace: "nowrap",
          }}
        >
          {fa ? "شروع زمان" : "START TIME"}
        </button>
      )}

      {/* frost overlay fading away once time restarts */}
      <div
        className="pointer-events-none absolute"
        aria-hidden
        style={{
          left: "2%",
          right: "2%",
          top: "2%",
          bottom: "2%",
          borderRadius: 30,
          background: "rgba(186,222,246,.38)",
          zIndex: 33,
          opacity: phase === "frozen" ? 1 : 0,
          transition: "opacity 1.1s ease",
        }}
      />

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "2.5%", top: "82%", width: "30%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33566E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ساعت را کنار قطره بردم و زمان را روشن کردم؛ قطره افتاد، سطل پر شد و زمان جاری شد."
              : "I brought the clock beside the droplet and started time; the droplet fell, the bucket filled and time flowed again."
            : fa
              ? "زمان در اتاق متوقف شده؛ چگونه قطرهٔ آب را حرکت می‌دهی؟"
              : "Time in the room is frozen; how do you move the water droplet?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زمان جاری شد! 💧" : "Time flows again! 💧"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
