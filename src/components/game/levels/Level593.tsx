"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { clamp } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 593 — The Falling Rescue («نجات سقوط»). DOCX (593):           */
/* «یک توپ از بالای برج سقوط می‌کند؛ قبل از برخورد با زمین نجاتش بده.»  */
/* solution: «سبد را زیر توپ حرکت بده و در لحظه مناسب آن را متوقف کن.»  */
/* Mechanic: Falling-Ball Basket Catch (medium).                       */
/* SCENE: dark dusk sky (gradient #2C4A52→#4A6B70) with stars + moon,  */
/* a stone tower on the LEFT (x 100..210, y 64..400) with merlons and  */
/* one arched window; a wooden plank runs from the tower out to x=580  */
/* so the ball rolls from the window to the plank end at x=560 and     */
/* free-falls 310 scene-units onto the ground strip (y 372..446).      */
/* A dashed gold target ellipse marks the landing spot; a faint        */
/* dashed guide line drops from tower-top height along x=560.          */
/* LOOP (chained timeouts, never setInterval): waiting 1100ms (ball    */
/* in window) → rolling .62s (window → plank end) → falling 1.5s CSS   */
/* keyframe ease-in → impact: if |basketCenterX-560| ≤ 80 → caught     */
/* (ball hidden in basket, bounce, pop+boing, win) else splat (dust    */
/* puff, fail+toast) → 1300ms reset → waiting again while !frozen.     */
/* Basket: woven gold-banded plum basket, horizontal-only drag via     */
/* useDragMove, center clamped to [110, 790]. First drag → 0.35.       */
/* hintPulse: the dashed target ellipse pulses gold.                   */
/* DIFFERS from L125 ring-alignment timing and L139 ice-hole timing:   */
/* real-time free-fall physics with a movable catcher basket.          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#E0503C", "#E0A62B", "#FFD154", "#2FA898"];

const BALL_WAIT_X = 160; // tower window
const FALL_X = 560; // plank end / fall path
const BALL_TOP_Y = 82; // HTML-space y so ball bottom rests on sill/plank
const BALL_SPLAT_Y = 451; // HTML-space y for the flattened ball on the ground
const BASKET_Y = 465; // HTML-space y so basket sits on the ground strip
const CATCH_TOL = 80;

type Phase = "waiting" | "rolling" | "falling" | "caught" | "splat";

const SPLAT_TOAST = { fa: "توپ به زمین خورد! سبد را زیر سایهٔ توپ ببر.", en: "The ball hit the ground! Park the basket under its shadow." };

function BallSvg({ squashed }: { squashed: boolean }) {
  return (
    <svg viewBox="0 0 44 44" className="block h-auto w-full" style={{ transform: squashed ? "scaleY(.45) translateY(14px)" : undefined }} aria-hidden>
      <circle cx="22" cy="22" r="20" fill="#E0503C" stroke="#A83426" strokeWidth="3" />
      <circle cx="15" cy="15" r="5" fill="#F08070" opacity="0.8" />
      <path d="M22,11 L24.6,18.2 L32.2,18.5 L26.3,23.2 L28.3,30.6 L22,26.4 L15.7,30.6 L17.7,23.2 L11.8,18.5 L19.4,18.2 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function BasketSvg() {
  return (
    <svg viewBox="0 0 120 54" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      <path d="M8,8 A52,44 0 0 0 112,8 Z" fill="#9A5A46" stroke="#6B3A2C" strokeWidth="4" strokeLinejoin="round" />
      <path d="M14,20 Q60,34 106,20" fill="none" stroke="#7A4636" strokeWidth="3" opacity="0.85" />
      <path d="M18,32 Q60,44 102,32" fill="none" stroke="#7A4636" strokeWidth="3" opacity="0.85" />
      <path d="M30,10 L36,48 M60,12 L60,50 M90,10 L84,48" stroke="#6B3A2C" strokeWidth="2.5" opacity="0.6" />
      <rect x="4" y="2" width="112" height="12" rx="6" fill="#E0A62B" stroke="#B27F1E" strokeWidth="3" />
    </svg>
  );
}

export default function Level593({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [phase, setPhase] = useState<Phase>(() => (solved ? "caught" : "waiting"));
  const [basketX, setBasketX] = useState(250);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [rectSize, setRectSize] = useState<{ w: number; h: number } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const basketLiveRef = useRef(250);
  const basketBaseRef = useRef(250);
  const frozenRef = useRef(false);
  const everDragRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    frozenRef.current = solved || celebrate;
  }, [solved, celebrate]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* keep the scene rect cached (used for px→scene-unit conversion) */
  useEffect(() => {
    const measure = () => {
      const r = sceneRef.current?.getBoundingClientRect();
      if (r) setRectSize({ w: r.width, h: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* px of the free-fall (310 scene-units) in the live container */
  const fallPx = rectSize ? rectSize.h * 0.661 : 300;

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
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function resolveImpact() {
    const caught = Math.abs(basketLiveRef.current - FALL_X) <= CATCH_TOL;
    if (caught) {
      setPhase("caught");
      sfx.pop();
      timers.current.push(window.setTimeout(() => sfx.boing(), 250));
      timers.current.push(window.setTimeout(() => win(), 850));
    } else {
      setPhase("splat");
      wrong(SPLAT_TOAST);
    }
  }

  /* the fall cycle: waiting → rolling → falling → impact (→ reset loop) */
  useEffect(() => {
    if (frozenRef.current) return;
    if (phase === "waiting") {
      timers.current.push(window.setTimeout(() => {
        if (!frozenRef.current) {
          sfx.tick();
          setPhase("rolling");
        }
      }, 1100));
    } else if (phase === "rolling") {
      timers.current.push(window.setTimeout(() => {
        if (!frozenRef.current) {
          sfx.whoosh();
          setPhase("falling");
        }
      }, 640));
    } else if (phase === "falling") {
      timers.current.push(window.setTimeout(() => {
        if (!frozenRef.current) resolveImpact();
      }, 1500));
    } else if (phase === "splat") {
      timers.current.push(window.setTimeout(() => {
        if (!frozenRef.current) setPhase("waiting");
      }, 1300));
    }
  }, [phase]);

  /* basket drag — horizontal only */
  const drag = useDragMove((d, api) => {
    const dxScene = rectSize ? (d.x / rectSize.w) * 900 : 0;
    const nx = clamp(basketBaseRef.current + dxScene, 110, 790);
    basketBaseRef.current = nx;
    setBasketX(nx);
    api.reset();
    if (d.everMoved && !everDragRef.current) {
      everDragRef.current = true;
      onProgress(0.35);
    }
  });

  const dragDX = drag.dragging && rectSize ? (drag.x / rectSize.w) * 900 : 0;
  const basketVisual = clamp(basketX + dragDX, 110, 790);
  useEffect(() => {
    basketLiveRef.current = basketVisual;
  });

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  const ballX = phase === "waiting" ? BALL_WAIT_X : FALL_X;
  const ballY = phase === "splat" ? BALL_SPLAT_Y : BALL_TOP_Y;
  const ballHidden = phase === "caught";

  return (
    <Scene bg="#1F3A44">
      <style>{`
        @keyframes l593-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l593-fall { 0% { transform: translateY(0); } 100% { transform: translateY(${fallPx}px); } }
        @keyframes l593-rollspin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes l593-catch { 0% { transform: translate(-50%, -50%); } 35% { transform: translate(-50%, calc(-50% - 18px)) scale(1.06,.94); } 65% { transform: translate(-50%, calc(-50% + 3px)) scale(.95,1.05); } 100% { transform: translate(-50%, -50%); } }
        @keyframes l593-dust { 0% { opacity: .95; transform: scale(.35); } 100% { opacity: 0; transform: scale(1.9); } }
        @keyframes l593-spark { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .95; transform: scale(1.35); } }
      `}</style>

      {/* dusk backdrop: sky, tower, plank, ground, guide, target */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l593-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2C4A52" />
              <stop offset="1" stopColor="#4A6B70" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="url(#l593-sky)" stroke="#142E36" strokeWidth="7" />
          {/* stars + moon */}
          {[[240, 60], [300, 110], [380, 48], [660, 70], [700, 130], [760, 46], [820, 110], [470, 60]].map(([sx, sy], k) => (
            <circle key={`st${k}`} cx={sx} cy={sy} r={k % 3 === 0 ? 2.6 : 1.7} fill="#E8D9A0" opacity="0.55" />
          ))}
          <path d="M796,64 a20,20 0 1 0 14,34 a16,16 0 0 1 -14,-34" fill="#F2E3B0" opacity="0.85" />
          {/* ground */}
          <rect x="8" y="380" width="884" height="72" fill="#4E2A3A" />
          <rect x="8" y="372" width="884" height="14" rx="6" fill="#3A1F2B" />
          {[60, 300, 430, 700, 820].map((gx, k) => (
            <path key={`gr${k}`} d={`M ${gx} 378 q 4 -9 8 0 M ${gx + 8} 378 q 4 -7 8 0`} fill="none" stroke="#55705A" strokeWidth="3" strokeLinecap="round" />
          ))}
          {/* stone tower */}
          <rect x="100" y="64" width="110" height="336" fill="#5C5060" stroke="#3E3444" strokeWidth="5" />
          {[100, 127, 154, 181].map((mx) => (
            <rect key={`mn${mx}`} x={mx} y="46" width="15" height="20" rx="3" fill="#5C5060" stroke="#3E3444" strokeWidth="4" />
          ))}
          {[[110, 120], [150, 160], [118, 220], [160, 250], [112, 300], [155, 330]].map(([bx, by], k) => (
            <rect key={`bk${k}`} x={bx} y={by} width="34" height="16" rx="4" fill="#6B5D6E" opacity="0.5" />
          ))}
          {/* arched window (ball starts here) */}
          <path d="M138,92 L138,62 A22,22 0 0 1 182,62 L182,92 Z" fill="#241A2C" stroke="#3E3444" strokeWidth="4" />
          <ellipse cx="160" cy="72" rx="15" ry="18" fill="#FFB84D" opacity="0.28" />
          <rect x="130" y="92" width="60" height="9" rx="4" fill="#6B5D6E" stroke="#3E3444" strokeWidth="3" />
          {/* wooden plank + post out to the fall path */}
          <rect x="210" y="92" width="370" height="12" rx="5" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="3.5" />
          <rect x="468" y="104" width="12" height="276" fill="#7A4A26" stroke="#5E3A1C" strokeWidth="3" />
          {/* faint guide line down the fall path */}
          <line x1="560" y1="40" x2="560" y2="370" stroke="#FFD154" strokeWidth="2.5" strokeDasharray="7 11" opacity="0.16" />
          {/* landing shadow + dashed gold target ellipse */}
          <ellipse cx="560" cy="392" rx="17" ry="4.5" fill="#1F3A44" opacity="0.4" />
          <ellipse
            cx="560" cy="404" rx="72" ry="14" fill="none" stroke="#FFD154" strokeWidth="3.5" strokeDasharray="12 9" opacity="0.55"
            style={hl ? { animation: "l593-hint 1.1s ease-in-out infinite" } : undefined}
          />
        </svg>
      </div>

      {/* the ball */}
      {!ballHidden && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(ballX)}%`,
            top: `${pctY(ballY)}%`,
            width: "4.7%",
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            transition: phase === "rolling" ? "left .62s linear" : "none",
          }}
        >
          <div style={{ animation: phase === "falling" ? "l593-fall 1.5s ease-in forwards" : phase === "rolling" ? "l593-rollspin .62s linear" : undefined }}>
            <BallSvg squashed={phase === "splat"} />
          </div>
        </div>
      )}

      {/* dust puff on splat */}
      {phase === "splat" &&
        [
          { dx: -16, dy: -2, s: 15, d: "0s" },
          { dx: 0, dy: -8, s: 19, d: ".06s" },
          { dx: 16, dy: -2, s: 14, d: ".12s" },
        ].map((p, k) => (
          <span
            key={`du${k}`}
            className="pointer-events-none absolute rounded-full"
            style={{
              left: `calc(${pctX(FALL_X)}% + ${p.dx}px)`,
              top: `${pctY(446)}%`,
              width: p.s,
              height: p.s,
              marginTop: p.dy,
              background: "#C9B8A8",
              zIndex: 28,
              animation: `l593-dust .55s ${p.d} ease-out both`,
            }}
            aria-hidden
          />
        ))}

      {/* the rescue basket */}
      <button
        type="button"
        {...drag.bind}
        onPointerDown={(e) => {
          if (!frozenRef.current) drag.bind.onPointerDown(e);
        }}
        disabled={frozen}
        aria-label={fa ? "سبد نجات" : "rescue basket"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(basketVisual)}%`,
          top: `${pctY(BASKET_Y)}%`,
          width: "12.8%",
          height: "11.3%",
          transform: `translate(calc(-50% + ${drag.dragging ? drag.x : 0}px), -50%)`,
          zIndex: 26,
          cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
          touchAction: "none",
          transition: drag.dragging ? "none" : "left .25s ease",
          animation: phase === "caught" ? "l593-catch .55s ease both" : undefined,
        }}
      >
        <BasketSvg />
      </button>

      {/* gold sparkles above the basket when caught */}
      {phase === "caught" &&
        [
          { x: 505, y: 396, d: "0s" },
          { x: 560, y: 378, d: ".12s" },
          { x: 615, y: 396, d: ".24s" },
        ].map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "2.8%", zIndex: 30, animation: `l593-spark .9s ${p.d} ease-in-out infinite` }} aria-hidden>
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "توپ درست روی سبد نشست؛ نجات پیدا کرد!"
              : "The ball landed right in the basket — rescued!"
            : fa
              ? "سبد را زیر مسیر سقوط ببر و در لحظهٔ مناسب نگهش دار."
              : "Slide the basket under the fall line and hold it at the right moment."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #E0503C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "توپ نجات پیدا کرد!" : "The ball is rescued!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
