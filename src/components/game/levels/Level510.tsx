"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 510 — The Photo Memory («حافظهٔ تصویری»). World 53 «تالار      */
/* منطق» (wine #6D1A36, soft #F4E6EB). Cozy room wall (#F2ECDF) with   */
/* a big photo frame (450,225) w 56% viewBox 520x300 — backdrop art    */
/* only. Five cute shelf objects live as absolutely-positioned HTML    */
/* divs mapped over the frame (so QA getBoundingClientRect works):     */
/* teddy (285,244), ball (382,262), flower (479,256), books (576,252), */
/* star pillow (654,246) — generous w-14% hit wrappers.                */
/* MECHANIC (Flash-Hide Memory Diff Tap, medium), two phases:          */
/* PHASE 1 (memorize): photo visible 4s with a circular countdown ring */
/* (l510-ring animates stroke-dashoffset); «آماده‌ام» pill (640,395)    */
/* skips early. Then the dark curtain closes over the frame (l510-     */
/* cover), 0.8s pause, curtain opens on PHASE 2.                       */
/* PHASE 2 (find the change): the ball is now polka-dot (white + wine  */
/* dots) instead of red/white striped — the single deterministic       */
/* change. Tap the ball → magnifier zoom ring + sparkle, sfx.sparkle,  */
/* winSequence 900ms later. Tap an unchanged object → mistake. No      */
/* timer fail in phase 2; a gentle one-time toast appears after 12s.   */
/* Interactions are disabled while the curtain transition runs.        */
/* PROGRESS: onProgress(0.4) when phase 1 ends; winSequence handles 1. */
/* hintPulse: 1→glow frame (phase 1); 2→glow all 5 objects (phase 2);  */
/* 3→strong glow the ball (infinite).                                  */
/* QA PATH: wait for phase 2 (or tap «آماده‌ام»), tap the ball → win.  */
/* SOLVED INITIAL: solved prop true → render phase 2, ball dotted,     */
/* celebrate true + success caption.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const BALL_IDX = 1;
const OBJECTS = [
  { x: 285, y: 244, fa: "خرس کوکی", en: "teddy" },
  { x: 382, y: 262, fa: "توپ راه‌راه", en: "striped ball" },
  { x: 479, y: 256, fa: "گل کاغذی", en: "paper flower" },
  { x: 576, y: 252, fa: "کتاب‌ها", en: "book stack" },
  { x: 654, y: 246, fa: "بالش ستاره", en: "star pillow" },
];

function starPath(cx: number, cy: number, r: number): string {
  const r2 = r * 0.42;
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r2;
    pts.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

function ObjectArt({ kind, dotted }: { kind: number; dotted: boolean }) {
  if (kind === 0) {
    return (
      <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
        <circle cx="38" cy="30" r="14" fill="#B98A5E" stroke="#5C4636" strokeWidth="4" />
        <circle cx="92" cy="30" r="14" fill="#B98A5E" stroke="#5C4636" strokeWidth="4" />
        <circle cx="38" cy="30" r="6" fill="#E8C9A8" />
        <circle cx="92" cy="30" r="6" fill="#E8C9A8" />
        <circle cx="65" cy="48" r="30" fill="#B98A5E" stroke="#5C4636" strokeWidth="4" />
        <ellipse cx="65" cy="58" rx="14" ry="10" fill="#E8C9A8" />
        <circle cx="65" cy="54" r="4" fill="#5C4636" />
        <path d="M 65 58 L 65 63 M 60 64 Q 65 68 70 64" stroke="#5C4636" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="54" cy="42" r="4" fill="#3A2E24" />
        <circle cx="76" cy="42" r="4" fill="#3A2E24" />
        <ellipse cx="65" cy="94" rx="26" ry="20" fill="#B98A5E" stroke="#5C4636" strokeWidth="4" />
        <ellipse cx="65" cy="98" rx="14" ry="11" fill="#E8C9A8" />
        <circle cx="36" cy="88" r="9" fill="#A97A50" stroke="#5C4636" strokeWidth="3.5" />
        <circle cx="94" cy="88" r="9" fill="#A97A50" stroke="#5C4636" strokeWidth="3.5" />
      </svg>
    );
  }
  if (kind === 1) {
    if (!dotted) {
      /* striped red/white ball (phase 1) */
      return (
        <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
          <defs>
            <clipPath id="l510-ballstripe">
              <circle cx="65" cy="66" r="40" />
            </clipPath>
          </defs>
          <circle cx="65" cy="66" r="40" fill="#FFFDF6" />
          <g clipPath="url(#l510-ballstripe)">
            <rect x="20" y="42" width="90" height="12" fill="#E05A4E" />
            <rect x="20" y="62" width="90" height="12" fill="#E05A4E" />
            <rect x="20" y="82" width="90" height="12" fill="#E05A4E" />
          </g>
          <circle cx="65" cy="66" r="40" fill="none" stroke="#C25E3A" strokeWidth="5" />
          <path d="M 45 44 Q 52 38 60 41" stroke="#FFFDF6" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    }
    /* polka-dot ball (phase 2 — the change) */
    return (
      <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
        <circle cx="65" cy="66" r="40" fill="#FFFDF6" stroke="#6D1A36" strokeWidth="5" />
        <g fill="#6D1A36">
          <circle cx="52" cy="50" r="6" />
          <circle cx="78" cy="46" r="5" />
          <circle cx="90" cy="66" r="6" />
          <circle cx="65" cy="66" r="5" />
          <circle cx="42" cy="70" r="5" />
          <circle cx="58" cy="88" r="6" />
          <circle cx="82" cy="86" r="5" />
        </g>
        <circle cx="65" cy="66" r="40" fill="none" stroke="#6D1A36" strokeWidth="5" />
      </svg>
    );
  }
  if (kind === 2) {
    return (
      <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
        <path d="M 65 78 Q 62 62 65 48" stroke="#5E9150" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M 64 66 Q 54 62 50 54 Q 60 54 64 60 Z" fill="#7CB56B" />
        <path d="M 46 84 L 84 84 L 78 112 L 52 112 Z" fill="#C96F4A" stroke="#8A4A2E" strokeWidth="4" strokeLinejoin="round" />
        <rect x="42" y="78" width="46" height="10" rx="4" fill="#B25E3A" stroke="#8A4A2E" strokeWidth="3" />
        <g fill="#FFD154" stroke="#B98A1F" strokeWidth="3">
          <circle cx="65" cy="28" r="11" />
          <circle cx="50" cy="38" r="11" />
          <circle cx="80" cy="38" r="11" />
          <circle cx="55" cy="52" r="11" />
          <circle cx="75" cy="52" r="11" />
        </g>
        <circle cx="65" cy="41" r="10" fill="#E58840" stroke="#B25E2A" strokeWidth="3" />
      </svg>
    );
  }
  if (kind === 3) {
    return (
      <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
        <rect x="28" y="86" width="74" height="18" rx="6" fill="#6D1A36" stroke="#4A1526" strokeWidth="3.5" />
        <rect x="34" y="68" width="62" height="18" rx="6" fill="#4E8D7C" stroke="#2F5F53" strokeWidth="3.5" transform="rotate(-3 65 77)" />
        <rect x="40" y="50" width="52" height="18" rx="6" fill="#E58840" stroke="#B25E2A" strokeWidth="3.5" transform="rotate(2 66 59)" />
        <rect x="72" y="90" width="10" height="10" rx="2" fill="#F4E6EB" opacity="0.7" />
        <path d="M 48 58 L 58 56" stroke="#FFFDF6" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 130 120" className="block h-full w-full" aria-hidden>
      <path d={starPath(65, 64, 40)} fill="#CE93D8" stroke="#8E4E9E" strokeWidth="4.5" strokeLinejoin="round" />
      <path d={starPath(65, 64, 24)} fill="none" stroke="#B26FBF" strokeWidth="2.5" strokeLinejoin="round" opacity="0.8" />
      <circle cx="65" cy="64" r="5" fill="#F4E6EB" />
    </svg>
  );
}

export default function Level510({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [phase, setPhase] = useState<"memorize" | "find">(() => (solved ? "find" : "memorize"));
  const [transitioning, setTransitioning] = useState(false);
  const [coverPhase, setCoverPhase] = useState<"close" | "open" | null>(null);
  const [found, setFound] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const countdownRef = useRef<number | null>(null);
  const idleShownRef = useRef(false);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        window.clearTimeout(countdownRef.current);
        countdownRef.current = null;
      }
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function endPhase1() {
    if (winRef.current || solved || frozen) return;
    if (phase !== "memorize" || transitioning) return;
    if (countdownRef.current) {
      window.clearTimeout(countdownRef.current);
      countdownRef.current = null;
    }
    setTransitioning(true);
    setCoverPhase("close");
    onProgress(0.4);
    /* 0.55s curtain close + 0.8s dark pause, then open on phase 2 */
    timers.current.push(
      window.setTimeout(() => {
        setPhase("find");
        setCoverPhase("open");
        timers.current.push(
          window.setTimeout(() => {
            setCoverPhase(null);
            setTransitioning(false);
          }, 600)
        );
      }, 1350)
    );
  }

  /* phase 1 countdown: 4s to memorize (skipped when solved) */
  useEffect(() => {
    if (solved) return;
    countdownRef.current = window.setTimeout(() => endPhase1(), 4000);
    timers.current.push(countdownRef.current);
  }, []);

  /* gentle one-time nudge after 12s idle in phase 2 */
  useEffect(() => {
    if (phase !== "find" || solved) return;
    const id = window.setTimeout(() => {
      if (winRef.current || idleShownRef.current) return;
      idleShownRef.current = true;
      sfx.pop();
      setToast({ fa: "خاطره‌ات را ورق بزن: چه چیزی شکلش عوض شده؟", en: "Flip through your memory: which thing changed shape?" });
      timers.current.push(window.setTimeout(() => setToast(null), 2000));
    }, 12000);
    timers.current.push(id);
  }, [phase, solved]);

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
    if (winRef.current) return;
    winRef.current = true;
    if (countdownRef.current) {
      window.clearTimeout(countdownRef.current);
      countdownRef.current = null;
    }
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function tapObject(i: number) {
    if (frozen || transitioning || phase !== "find" || found) return;
    if (i === BALL_IDX) {
      setFound(true);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => winSequence(), 900));
    } else {
      wrong({ fa: "این یکی همان‌طور که بود مانده!", en: "This one stayed just as it was!" });
    }
  }

  const hlFrame = !frozen && hintPulse === 1 && phase === "memorize" ? `l510-hint 1.1s ease-in-out ${hintPulse}` : undefined;
  const ballStrong = !frozen && hintPulse >= 3;

  return (
    <Scene bg="#F2ECDF">
      <style>{`
        @keyframes l510-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l510-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l510-ring { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 100; } }
        @keyframes l510-cover { from { transform: translateX(-103%); } to { transform: translateX(0); } }
        @keyframes l510-zoom { 0% { transform: translate(-50%, -50%) scale(1); } 40% { transform: translate(-50%, -50%) scale(1.22); } 100% { transform: translate(-50%, -50%) scale(1); } }
      `}</style>

      {/* scenery: cozy wall, wallpaper dots, photo frame + shelf */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F2ECDF" stroke="#C9B48E" strokeWidth="7" />
          {[
            [90, 90],
            [140, 160],
            [80, 330],
            [790, 90],
            [830, 170],
            [810, 330],
          ].map(([dx, dy], k) => (
            <circle key={`wd${k}`} cx={dx} cy={dy} r="7" fill="#E3D2B8" />
          ))}
          {/* photo frame */}
          <rect x="198" y="79" width="504" height="291" rx="18" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="10" />
          <rect x="216" y="97" width="468" height="255" rx="10" fill="#F7EFE2" stroke="#DCD2C4" strokeWidth="3" />
          {/* shelf inside the photo */}
          <rect x="240" y="300" width="420" height="9" rx="4.5" fill="#C9B48E" />
          <rect x="258" y="309" width="9" height="12" rx="3" fill="#B49B72" />
          <rect x="632" y="309" width="9" height="12" rx="3" fill="#B49B72" />
          {/* little doodles on the photo mat */}
          <path d="M 250 128 Q 258 118 266 128 Q 274 118 282 128" stroke="#E8B4C8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d={starPath(636, 132, 10)} fill="none" stroke="#E8B4C8" strokeWidth="2.5" strokeLinejoin="round" />
          {/* floor line */}
          <rect x="30" y="424" width="840" height="12" rx="6" fill="#DFD5C6" />
        </svg>
      </div>

      {/* invisible frame box carrying the phase-1 hint glow */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(225)}%`, width: "56%", minWidth: 300, aspectRatio: "520 / 300", transform: "translate(-50%, -50%)", zIndex: 12, borderRadius: 18, animation: hlFrame }} aria-hidden />

      {/* phase chip */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(45)}%`, transform: "translate(-50%, -50%)", zIndex: 26 }} role="status">
        <span className="block rounded-full px-4 py-1 text-xs font-black" style={{ background: "#6D1A36", color: "#F4E6EB", border: "3px solid #4A1526", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {phase === "memorize" ? (fa ? `${num(1)} — خوب نگاه کن` : "1 — look closely") : fa ? `${num(2)} — کجا عوض شد؟` : "2 — what changed?"}
        </span>
      </div>

      {/* countdown ring (phase 1 only) */}
      {phase === "memorize" && !solved && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(632)}%`, top: `${pctY(126)}%`, width: "8%", minWidth: 54, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 24 }} aria-hidden>
          <svg viewBox="0 0 60 60" className="block h-full w-full">
            <circle cx="30" cy="30" r="24" fill="rgba(255,253,246,.9)" stroke="#DCD2C4" strokeWidth="6" />
            <circle cx="30" cy="30" r="24" fill="none" stroke="#6D1A36" strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray={100} transform="rotate(-90 30 30)" style={{ animation: "l510-ring 4s linear forwards" }} />
          </svg>
        </div>
      )}

      {/* the five shelf objects (HTML overlays over the frame art) */}
      {OBJECTS.map((o, i) => {
        const isBall = i === BALL_IDX;
        const changed = isBall && (phase === "find" || found);
        const hlObj = !frozen && hintPulse === 2 && phase === "find";
        return (
          <div
            key={`obj${i}`}
            role="button"
            aria-label={fa ? o.fa : o.en}
            onClick={() => tapObject(i)}
            className="absolute"
            style={{
              left: `${pctX(o.x)}%`,
              top: `${pctY(o.y)}%`,
              width: "14%",
              minWidth: 86,
              aspectRatio: "130 / 120",
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              cursor: frozen || transitioning || phase !== "find" ? "default" : "pointer",
              animation: found && isBall ? "l510-zoom .5s ease" : ballStrong && isBall ? "l510-hintstrong 1.1s ease-in-out infinite" : hlObj ? `l510-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: found && isBall ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
            }}
          >
            <ObjectArt kind={i} dotted={changed} />
          </div>
        );
      })}

      {/* magnifier zoom ring on the changed ball */}
      {found && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(OBJECTS[BALL_IDX].x)}%`, top: `${pctY(OBJECTS[BALL_IDX].y)}%`, width: "17%", minWidth: 118, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 28, animation: "pop-in .4s ease both" }} aria-hidden>
          <div className="absolute inset-0 rounded-full" style={{ border: "5px solid #FFD154", boxShadow: "0 0 16px rgba(255,209,84,.7), inset 0 0 10px rgba(255,209,84,.3)" }} />
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            <line x1="77" y1="77" x2="92" y2="92" stroke="#FFD154" strokeWidth="9" strokeLinecap="round" />
          </svg>
          {[0, 1, 2].map((k) => (
            <svg key={`sp${k}`} viewBox="0 0 20 20" className="absolute w-[18%]" style={{ left: `${8 + k * 34}%`, top: `${6 + (k % 2) * 70}%`, animation: `pop-in .35s ease ${(0.15 + k * 0.12).toFixed(2)}s both` }}>
              <path d={starPath(10, 10, 8)} fill="#FFD154" />
            </svg>
          ))}
        </div>
      )}

      {/* «آماده‌ام» skip button (phase 1) */}
      {phase === "memorize" && !transitioning && !frozen && (
        <button
          type="button"
          aria-label={fa ? "آماده‌ام" : "I am ready"}
          onClick={endPhase1}
          className="absolute border-0 bg-transparent p-0"
          style={{ left: `${pctX(640)}%`, top: `${pctY(395)}%`, transform: "translate(-50%, -50%)", zIndex: 26, cursor: "pointer" }}
        >
          <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFFDF6", color: "#6D1A36", border: "3px solid #6D1A36", boxShadow: "0 3px 0 rgba(74,21,38,.35)", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "آماده‌ام" : "Ready!"}
          </span>
        </button>
      )}

      {/* dark curtain over the frame during the flash-hide transition */}
      <div className="absolute overflow-hidden" style={{ left: `${pctX(198)}%`, top: `${pctY(79)}%`, width: "56%", minWidth: 300, aspectRatio: "520 / 300", zIndex: 25, pointerEvents: "none", borderRadius: 18 }} aria-hidden>
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            background: "#3A2E24",
            borderRadius: 18,
            transform: "translateX(-103%)",
            animation: coverPhase === "close" ? "l510-cover .55s ease-in-out forwards" : coverPhase === "open" ? "l510-cover .55s ease-in-out reverse forwards" : undefined,
          }}
        >
          <span className="text-2xl font-black text-[#F4E6EB]">…</span>
        </div>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B573D]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "توپ خال‌خالی شده بود! حافظهٔ تصویری‌ات عالی است."
              : "The ball went polka-dot! Your visual memory is great."
            : fa
              ? "یک تصویر برای چند ثانیه نمایش داده می‌شود؛ سپس ناپدید می‌شود. کدام شیء تغییر کرده است؟"
              : "A picture shows for a few seconds, then hides. Which object changed?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A1526", border: "3px solid #6D1A36", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "تغییر را پیدا کردی: توپ خال‌خالی شد!" : "You spotted it: the ball went polka-dot!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6D1A36" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
