"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 578 — The Half Cup («نصف لیوان»). DOCX (578):                  */
/* «دو لیوان یکسان داریم؛ یکی پر از آب و دیگری خالی است. بدون اضافه     */
/* کردن آب، مقدار آب آن‌ها را برابر کن.» — solution: pour HALF of the   */
/* full cup's water into the empty cup so both cups hold the same      */
/* amount (0.5 / 0.5).                                                 */
/* Mechanic: Tilt-Pour Half Equalize (medium).                          */
/* SCENE: sunny kitchen (#1F3A36 outer, #2A5C55 inner frame stroked     */
/* #7FC8C0): window with a pulsing sun + cloud top-left, wooden shelf  */
/* plank across y=330 (#8C5A2B) with brackets, potted plant on the     */
/* right end. TWO identical glass cups stand on the shelf: LEFT (full) */
/* center x=300, RIGHT (empty) center x=600 — trapezoid glass fill     */
/* rgba(255,255,255,.14) stroke #CFE8E4 3px; teal #7FC8C0 water clipped */
/* to the cup interior with a wavy surface line, height = level ×      */
/* interior (206..324). A dashed gold HALF guide at y=265 (50% of the  */
/* interior) runs across both cups with a tiny «نصف» label.            */
/* INTERACTION (ghost-drag adapted from L560): the LEFT cup is a       */
/* draggable <button> (pointer capture, sfx.tick, onProgress(.5) once  */
/* via everDraggedRef); the tray cup dims while a live ghost cup       */
/* follows the pointer in SVG coords (sceneRef.toSvg) with its water   */
/* mirroring leftLevel. Within 100 SVG px of the right cup center →    */
/* POUR MODE: ghost tilts rotate(32deg), a teal stream + l578-drip     */
/* droplets fall from the lip to the right mouth, and a 60ms interval  */
/* (in pourIntRef, started/stopped by pour-mode transitions) transfers */
/* 0.02 per tick: leftLevel−, rightLevel+ (clamped 0..1), sfx.tick on  */
/* every 3rd tick. Release evaluates rightLevel:                       */
/*  • 0.40–0.60 → SUCCESS: both cups ease-settle to 0.5 (JS tween),    */
/*    sparkles (l578-sparkle), win() after ~900ms.                     */
/*  • < 0.40 → "less than half" mistake; levels PERSIST (keep pouring).*/
/*  • > 0.60 → OVERFLOW: droplets spill down the right side (l578-     */
/*    overflow) + puddle, mistake, full reset (1/0) after 1200ms.      */
/* Tapping the empty cup alone → gentle mistake (pour from the full    */
/* one!). Solved state renders both cups half-full and sparkling.      */
/* hintPulse: the LEFT (full) cup (l578-hint).                          */
/* DIFFERS from L504 (no-spill cup SWAP drag), L523 (tap-pour jug      */
/* state machine) and L246 (pour&stir recipe): a LIVE tilt-and-        */
/* transfer equalize with a ±0.1 half-line tolerance — the AMOUNT      */
/* poured matters, not the drop point.                                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#2A5C5A", "#7FC8C0", "#FFD154", "#E2EFED"];

/* cup geometry (SVG units) */
const CUP_TOP = 200;
const CUP_BOT = 330;
const INT_TOP = 206;
const INT_BOT = 324;
const HALF_Y = INT_BOT - (INT_BOT - INT_TOP) / 2; // 265 — the 50% line
const LEFT_X = 300;
const RIGHT_X = 600;
const CUP_CY = (CUP_TOP + CUP_BOT) / 2; // 265
const POUR_R = 100;
const WIN_LO = 0.4;
const WIN_HI = 0.6;
const POUR_STEP = 0.02;

const glassPath = (cx: number) =>
  `M ${cx - 55},${CUP_TOP} L ${cx + 55},${CUP_TOP} L ${cx + 44},${CUP_BOT} L ${cx - 44},${CUP_BOT} Z`;

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

const UNDER_HALF = { fa: "هنوز کمتر از نصف است؛ دوباره بگیر و بریز!", en: "Less than half yet; grab and pour more!" };
const TOO_MUCH = { fa: "زیادی ریختی! دوباره از اول.", en: "Too much poured! Start over." };
const EMPTY_CUP = { fa: "لیوان خالی سر جایش می‌ماند؛ از لیوان پر آب بریز!", en: "The empty cup stays put; pour from the full one!" };

/** Teal water body + wavy surface, scaled from its own bottom (level 0..1). */
function WaterBody({ cx, level }: { cx: number; level: number }) {
  return (
    <g
      style={{
        transformBox: "fill-box",
        transformOrigin: "50% 100%",
        transform: `scaleY(${level})`,
        transition: "transform .14s linear",
      }}
    >
      <rect x={cx - 52} y={204} width={104} height={122} fill="#7FC8C0" />
      <path
        d={`M ${cx - 48},209 q 8,-7 16,0 t 16,0 t 16,0 t 16,0 t 16,0 t 16,0`}
        fill="none"
        stroke="#DFF3F0"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Flat cute glass cup: tint body, clipped water, outline + shine. */
function CupArt({ cx, level, clip }: { cx: number; level: number; clip: string }) {
  return (
    <>
      <path d={glassPath(cx)} fill="rgba(255,255,255,.14)" />
      <g clipPath={`url(#${clip})`}>
        <WaterBody cx={cx} level={level} />
      </g>
      <path d={glassPath(cx)} fill="none" stroke="#CFE8E4" strokeWidth="3" strokeLinejoin="round" />
      <line x1={cx - 51} y1={INT_TOP} x2={cx + 51} y2={INT_TOP} stroke="#CFE8E4" strokeWidth="2" opacity="0.55" />
      <line x1={cx - 36} y1={220} x2={cx - 45} y2={300} stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
    </>
  );
}

/** Twinkling stars above a rim (win / solved state). */
function CupSparkles({ cx }: { cx: number }) {
  return (
    <g>
      {[
        { x: cx - 44, y: 186, r: 8, d: 0 },
        { x: cx + 6, y: 172, r: 10, d: 0.35 },
        { x: cx + 44, y: 192, r: 7, d: 0.7 },
      ].map((s, i) => (
        <path
          key={`sp${i}`}
          d={star(s.x, s.y, s.r)}
          fill="#FFD154"
          stroke="#C9A227"
          strokeWidth="2"
          strokeLinejoin="round"
          style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l578-sparkle 1.3s ${s.d}s ease-in-out infinite` }}
        />
      ))}
    </g>
  );
}

export default function Level578({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [leftLevel, setLeftLevel] = useState(() => (solved ? 0.5 : 1));
  const [rightLevel, setRightLevel] = useState(() => (solved ? 0.5 : 0));
  const leftRef = useRef(solved ? 0.5 : 1);
  const rightRef = useRef(solved ? 0.5 : 0);
  const [sparkle, setSparkle] = useState(() => solved);
  const doneRef = useRef(solved);
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const everDraggedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const pourIntRef = useRef<number | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (pourIntRef.current !== null) window.clearInterval(pourIntRef.current);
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

  function toSvg(clientX: number, clientY: number) {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  const near = ghost !== null && Math.hypot(ghost.x - RIGHT_X, ghost.y - CUP_CY) < POUR_R;
  const pouring = dragging && near;

  /* pour pump — started/stopped by pour-mode transitions */
  useEffect(() => {
    if (!pouring || sparkle) return;
    let n = 0;
    pourIntRef.current = window.setInterval(() => {
      if (leftRef.current <= 0.0001) return;
      const nl = Math.max(0, leftRef.current - POUR_STEP);
      const nr = Math.min(1, rightRef.current + POUR_STEP);
      leftRef.current = nl;
      rightRef.current = nr;
      setLeftLevel(nl);
      setRightLevel(nr);
      n += 1;
      if (n % 3 === 0) sfx.tick();
    }, 60);
    return () => {
      if (pourIntRef.current !== null) {
        window.clearInterval(pourIntRef.current);
        pourIntRef.current = null;
      }
    };
  }, [pouring, sparkle]);

  /** Overflow cleanup: full reset (1/0), deferred while the player keeps dragging. */
  function scheduleReset(delay: number) {
    timers.current.push(
      window.setTimeout(() => {
        if (draggingRef.current) {
          scheduleReset(400);
          return;
        }
        if (doneRef.current) return;
        leftRef.current = 1;
        rightRef.current = 0;
        setLeftLevel(1);
        setRightLevel(0);
        setOverflow(false);
      }, delay)
    );
  }

  /** Ease both levels to exactly 0.5 (settle animation). */
  function settleToHalf() {
    const fromL = leftRef.current;
    const fromR = rightRef.current;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / 550);
      const e = 1 - Math.pow(1 - t, 3);
      leftRef.current = fromL + (0.5 - fromL) * e;
      rightRef.current = fromR + (0.5 - fromR) * e;
      setLeftLevel(leftRef.current);
      setRightLevel(rightRef.current);
      if (t >= 1) window.clearInterval(id);
    }, 30);
    timers.current.push(id);
  }

  function releaseEvaluate() {
    const nr = rightRef.current;
    if (nr >= WIN_LO && nr <= WIN_HI) {
      sfx.pop();
      doneRef.current = true;
      setSparkle(true);
      settleToHalf();
      timers.current.push(window.setTimeout(() => win(), 900));
    } else if (nr < WIN_LO) {
      wrong(UNDER_HALF); // levels persist — the player keeps pouring
    } else {
      setOverflow(true);
      wrong(TOO_MUCH);
      scheduleReset(1200);
    }
  }

  function startDrag(e: React.PointerEvent<HTMLButtonElement>) {
    if (solved || celebrate || sparkle) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sfx.tick();
    draggingRef.current = true;
    setDragging(true);
    setGhost({ x: LEFT_X, y: CUP_CY });
    if (!everDraggedRef.current) {
      everDraggedRef.current = true;
      onProgress(0.5);
    }
  }

  function onMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    setGhost(toSvg(e.clientX, e.clientY));
  }

  function onUp() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    setGhost(null);
    releaseEvaluate();
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const locked = frozen || sparkle;

  return (
    <Scene bg="#1F3A36">
      <style>{`
        @keyframes l578-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l578-drip { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: .95; } 100% { transform: translateY(var(--d, 60px)); opacity: 0; } }
        @keyframes l578-overflow { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .9; } 100% { transform: translateY(64px); opacity: 0; } }
        @keyframes l578-sparkle { 0%,100% { opacity: .15; transform: scale(.5); } 50% { opacity: 1; transform: scale(1.2); } }
        @keyframes l578-sun { 0%,100% { transform: scale(1); opacity: .92; } 50% { transform: scale(1.07); opacity: 1; } }
        @keyframes l578-sway { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
        @keyframes l578-dash { to { stroke-dashoffset: -42; } }
        @keyframes l578-fade { from { opacity: 0; } to { opacity: .85; } }
      `}</style>

      {/* sunny kitchen scenery + cups + pour stream */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <clipPath id="l578-clipL">
              <path d={`M ${LEFT_X - 51},${INT_TOP} L ${LEFT_X + 51},${INT_TOP} L ${LEFT_X + 40},${INT_BOT} L ${LEFT_X - 40},${INT_BOT} Z`} />
            </clipPath>
            <clipPath id="l578-clipR">
              <path d={`M ${RIGHT_X - 51},${INT_TOP} L ${RIGHT_X + 51},${INT_TOP} L ${RIGHT_X + 40},${INT_BOT} L ${RIGHT_X - 40},${INT_BOT} Z`} />
            </clipPath>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2A5C55" stroke="#7FC8C0" strokeWidth="7" />

          {/* window with sun (top-left) */}
          <rect x="64" y="44" width="132" height="116" rx="12" fill="#A8DAD4" stroke="#E2EFED" strokeWidth="6" />
          <line x1="130" y1="47" x2="130" y2="157" stroke="#E2EFED" strokeWidth="5" />
          <line x1="67" y1="102" x2="193" y2="102" stroke="#E2EFED" strokeWidth="5" />
          <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l578-sun 2.6s ease-in-out infinite" }}>
            <circle cx="104" cy="84" r="19" fill="#FFD154" stroke="#E8B93B" strokeWidth="3" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4;
              return (
                <line
                  key={`ray${i}`}
                  x1={104 + Math.cos(a) * 24}
                  y1={84 + Math.sin(a) * 24}
                  x2={104 + Math.cos(a) * 31}
                  y2={84 + Math.sin(a) * 31}
                  stroke="#FFD154"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              );
            })}
          </g>
          <ellipse cx="163" cy="132" rx="17" ry="8" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="147" cy="126" rx="11" ry="6" fill="#FFFFFF" opacity="0.9" />

          {/* shelf plank + brackets */}
          <rect x="44" y="330" width="812" height="18" rx="6" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="3" />
          <path d="M140,348 L140,374 L166,348 Z" fill="#6B4A2B" />
          <path d="M740,348 L740,374 L766,348 Z" fill="#6B4A2B" />

          {/* potted plant (right corner of the shelf) */}
          <g style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l578-sway 3s ease-in-out infinite" }}>
            <ellipse cx="800" cy="272" rx="9" ry="16" fill="#4FA3A5" transform="rotate(-22 800 272)" />
            <ellipse cx="824" cy="272" rx="9" ry="16" fill="#4FA3A5" transform="rotate(22 824 272)" />
            <ellipse cx="812" cy="266" rx="9" ry="22" fill="#7FC8C0" />
            <line x1="812" y1="245" x2="812" y2="240" stroke="#4FA3A5" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="812" cy="239" r="5" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          </g>
          <rect x="788" y="288" width="48" height="10" rx="3" fill="#B85C3E" stroke="#8C4A2B" strokeWidth="2.5" />
          <path d="M794,298 L830,298 L824,330 L800,330 Z" fill="#C96F4A" stroke="#8C4A2B" strokeWidth="3" strokeLinejoin="round" />

          {/* dashed HALF guide across both cups + tiny label */}
          <line x1="238" y1={HALF_Y} x2="662" y2={HALF_Y} stroke="#FFD154" strokeWidth="3" strokeDasharray="11 9" opacity="0.85" />
          <text
            x="450"
            y={HALF_Y - 9}
            textAnchor="middle"
            fontSize="15"
            fontWeight="900"
            fill="#FFD154"
            stroke="rgba(31,58,54,.55)"
            strokeWidth="3"
            style={{ paintOrder: "stroke" }}
          >
            {fa ? "نصف" : "half"}
          </text>

          {/* pour-target ring while dragging */}
          {dragging && (
            <rect
              x="534"
              y="184"
              width="132"
              height="160"
              rx="22"
              fill="none"
              stroke="#FFD154"
              strokeWidth="3.5"
              strokeDasharray="12 9"
              opacity={pouring ? 0.95 : 0.35}
              style={{ animation: "l578-dash 1.2s linear infinite" }}
            />
          )}

          {/* the two cups (left tray cup dims while dragging) */}
          <g style={{ opacity: dragging ? 0.3 : 1, transition: "opacity .2s ease" }}>
            <CupArt cx={LEFT_X} level={leftLevel} clip="l578-clipL" />
          </g>
          <CupArt cx={RIGHT_X} level={rightLevel} clip="l578-clipR" />

          {/* overflow: droplets spilling down the right cup's side + puddle */}
          {overflow && (
            <g>
              <ellipse cx="688" cy="337" rx="30" ry="6" fill="#7FC8C0" opacity="0.85" style={{ animation: "l578-fade .4s ease both" }} />
              {[
                [652, 240, 0],
                [647, 262, 0.15],
                [654, 250, 0.3],
                [646, 276, 0.45],
              ].map(([dx, dy, dd], i) => (
                <circle
                  key={`ov${i}`}
                  cx={dx}
                  cy={dy}
                  r="3.6"
                  fill="#7FC8C0"
                  style={{ transformBox: "fill-box", animation: `l578-overflow .9s ${dd}s linear infinite` }}
                />
              ))}
            </g>
          )}

          {/* sparkles on both cups (win / solved) */}
          {sparkle && (
            <>
              <CupSparkles cx={LEFT_X} />
              <CupSparkles cx={RIGHT_X} />
            </>
          )}

          {/* pour stream: ribbon from the tilted ghost lip into the right mouth + drips */}
          {pouring && ghost && leftLevel > 0.005 && (() => {
            const lx = Math.max(508, Math.min(642, ghost.x - 44));
            const ly = Math.min(ghost.y - 30, 192);
            const mx = RIGHT_X;
            const my = 212;
            return (
              <g>
                <path
                  d={`M ${lx - 6},${ly} Q ${(lx + mx) / 2},${ly + 8} ${mx - 7},${my} L ${mx + 7},${my} Q ${(lx + mx) / 2},${ly + 20} ${lx + 6},${ly} Z`}
                  fill="rgba(127,200,192,.82)"
                />
                <path
                  d={`M ${lx},${ly + 3} Q ${(lx + mx) / 2},${ly + 12} ${mx},${my - 3}`}
                  fill="none"
                  stroke="#DFF3F0"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.65"
                />
                {[0, 1, 2, 3].map((i) => (
                  <circle
                    key={`dr${i}`}
                    cx={592 + i * 5}
                    cy={220 + (i % 2) * 9}
                    r={3.5 - i * 0.3}
                    fill="#A8DAD4"
                    style={{ "--d": `${46 + i * 7}px`, animation: `l578-drip .5s ${i * 0.11}s linear infinite` } as React.CSSProperties}
                  />
                ))}
              </g>
            );
          })()}
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #7FC8C0", color: "#1f4a46" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "آب لیوان پر را نصف کن تا هر دو لیوان برابر شوند" : "Split the full cup's water so both cups are equal"}
          </span>
        </div>
      )}

      {/* draggable FULL (left) cup */}
      <button
        type="button"
        onPointerDown={startDrag}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        disabled={locked}
        aria-label={fa ? `لیوان ${num(1, "fa")} — پر از آب؛ بگیر و روی لیوان خالی ببر` : "Cup 1 — full of water; grab and carry it over the empty cup"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(LEFT_X)}%`,
          top: `${pctY(CUP_CY)}%`,
          width: 124,
          height: 146,
          transform: "translate(-50%, -50%)",
          borderRadius: 18,
          zIndex: 22,
          cursor: locked ? "default" : "grab",
          touchAction: "none",
          animation: hl ? "l578-hint 1.1s ease-in-out infinite" : undefined,
        }}
      />

      {/* empty (right) cup tap guard */}
      <button
        type="button"
        onClick={() => !locked && wrong(EMPTY_CUP)}
        disabled={locked}
        aria-label={fa ? `لیوان ${num(2, "fa")} — خالی` : "Cup 2 — empty"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(RIGHT_X)}%`,
          top: `${pctY(CUP_CY)}%`,
          width: 120,
          height: 140,
          transform: "translate(-50%, -50%)",
          borderRadius: 18,
          zIndex: 22,
          cursor: locked ? "default" : "pointer",
        }}
      />

      {/* live ghost cup (tilts while pouring, water mirrors leftLevel) */}
      {dragging && ghost && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(ghost.x)}%`,
            top: `${pctY(ghost.y)}%`,
            width: `${(114 / 900) * 96}%`,
            height: `${(138 / 460) * 82}%`,
            transform: `translate(-50%, -50%) rotate(${pouring ? 32 : -8}deg)`,
            transition: "transform .22s ease",
            filter: "drop-shadow(0 5px 5px rgba(0,0,0,.28))",
            opacity: 0.96,
            zIndex: 30,
          }}
          aria-hidden
        >
          <svg viewBox="243 196 114 138" preserveAspectRatio="none" className="h-full w-full">
            <CupArt cx={LEFT_X} level={leftLevel} clip="l578-clipL" />
          </svg>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#CFE8E4]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "نصف ریختن، هنرِ برابری است!"
              : "Pouring half is the art of equality!"
            : fa
              ? "لیوان پر را بگیر، روی لیوان خالی ببر و نگه دار."
              : "Grab the full cup, carry it over the empty one and hold it there."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#1F3A36", border: "3px solid #7FC8C0", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر دو لیوان برابر شدند!" : "Both cups are equal now!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#1F3A36" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
