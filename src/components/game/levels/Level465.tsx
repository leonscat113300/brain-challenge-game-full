"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Unfinished Orbit («مدار ناتمام»). META:                  */
/* «سیاره در حال سقوط است؛ مدار آن را اصلاح کن.»                        */
/* Draw a full circle around the star to lock the falling planet's     */
/* orbit. Mechanic: Circle-Draw Orbit Fix (special).                   */
/* SCENE: soft space panel (flat dark-indigo scene art). Cute sun/star */
/* center (450,230, w 14%). Worried cute planet at (620,110, w 11%)    */
/* with slow CSS falling-bob + dashed trajectory line down to          */
/* warning-striped ground y≈430. Progress ring top-left (60,60) shows  */
/* angular coverage %.                                                 */
/* INTERACTION: full-scene drawing overlay (pointer events only):      */
/* pointerdown starts path (points in a ref, rendered as SVG polyline),*/
/* pointermove appends when moved >8px (cap 400 points), pointerup     */
/* evaluates: swept angle around (450,230) via unwrapping, avg radius, */
/* stddev. SUCCESS: sweep ≥ 320° AND 110 ≤ avgR ≤ 180 AND stddev < 45  */
/* → sketch replaced by clean solid circle at avgR, planet CSS-        */
/* transitions onto the circle then orbits slowly (SMIL rotate, no     */
/* rAF), planet gets happy face, badge «مدار کامل شد! 🪐», win seq.    */
/* FAIL: toast «کمان ناتمام بود؛ یک دور کامل دور ستاره بکش!»,          */
/* onMistake, sketch fades.                                            */
/* hintPulse: 1→glow sun; 2→glow planet + ghost guide circle (r 140);  */
/* 3→guide stronger + progress ring glows.                             */
/* KEY LAYOUT: sun (450,230), planet (620,110), guide r≈140, ring      */
/* (60,60).                                                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ACCENT = "#6A1B9A";
const SUN: [number, number] = [450, 230];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

type Pt = [number, number];

/** total swept angle (deg, unwrapped) of a point path around the sun */
function sweepDeg(pts: Pt[]): number {
  if (pts.length < 3) return 0;
  const angs = pts.map(([x, y]) => Math.atan2(y - SUN[1], x - SUN[0]));
  let total = 0;
  let prev = angs[0];
  for (let i = 1; i < angs.length; i++) {
    let d = angs[i] - prev;
    if (d > Math.PI) d -= 2 * Math.PI;
    else if (d < -Math.PI) d += 2 * Math.PI;
    total += d;
    prev = angs[i];
  }
  return (Math.abs(total) * 180) / Math.PI;
}

/* cute planet with worried / happy face */
function PlanetArt({ happy }: { happy: boolean }) {
  return (
    <g>
      {/* body */}
      <circle cx="0" cy="0" r="46" fill="#90CAF9" stroke="#547AA3" strokeWidth="5" />
      {/* band + craters */}
      <path d="M -44 -10 Q 0 6 44 -10" fill="none" stroke="#B3D7F2" strokeWidth="9" strokeLinecap="round" opacity="0.85" />
      <circle cx="-20" cy="24" r="7" fill="#B3D7F2" opacity="0.8" />
      <circle cx="24" cy="-30" r="5" fill="#B3D7F2" opacity="0.8" />
      {happy ? (
        <>
          {/* happy closed eyes + big smile */}
          <path d="M -24 -8 Q -18 -16 -12 -8" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" />
          <path d="M 12 -8 Q 18 -16 24 -8" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" />
          <path d="M -12 8 Q 0 20 12 8" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-32" cy="4" r="6" fill="#F8BBD0" opacity="0.9" />
          <circle cx="32" cy="4" r="6" fill="#F8BBD0" opacity="0.9" />
        </>
      ) : (
        <>
          {/* worried brows, round eyes, wavy mouth, sweat drop */}
          <path d="M -26 -18 L -12 -13" fill="none" stroke="#263238" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 26 -18 L 12 -13" fill="none" stroke="#263238" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="-18" cy="-4" r="5" fill="#263238" />
          <circle cx="18" cy="-4" r="5" fill="#263238" />
          <circle cx="-16.5" cy="-5.5" r="1.6" fill="#FFFDF5" />
          <circle cx="19.5" cy="-5.5" r="1.6" fill="#FFFDF5" />
          <path d="M -10 12 Q -5 8 0 12 Q 5 16 10 12" fill="none" stroke="#263238" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 34 -34 C 30 -26 38 -26 34 -18 C 32 -23 36 -27 34 -34 Z" fill="#90E0F2" stroke="#547AA3" strokeWidth="2" />
        </>
      )}
    </g>
  );
}

export default function Level465({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [locked, setLocked] = useState(() => solved);
  const [orbiting, setOrbiting] = useState(false);
  const [orbitR, setOrbitR] = useState(() => (solved ? 140 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [pts, setPts] = useState<Pt[]>([]);
  const [sketchDying, setSketchDying] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const ptsRef = useRef<Pt[]>([]);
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
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => setOrbiting(true), 800));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1300));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1800));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function toScene(e: React.PointerEvent): Pt {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    return [((e.clientX - rect.left) / rect.width) * 900, ((e.clientY - rect.top) / rect.height) * 460];
  }

  function onDown(e: React.PointerEvent) {
    if (solved || celebrate || locked) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    drawingRef.current = true;
    const p = toScene(e);
    ptsRef.current = [p];
    setPts([p]);
    setSketchDying(false);
  }

  function onMove(e: React.PointerEvent) {
    if (!drawingRef.current || ptsRef.current.length >= 400) return;
    const p = toScene(e);
    const last = ptsRef.current[ptsRef.current.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) <= 8) return;
    ptsRef.current.push(p);
    setPts([...ptsRef.current]);
  }

  function failSketch() {
    wrong({ fa: "کمان ناتمام بود؛ یک دور کامل دور ستاره بکش!", en: "Incomplete arc; draw a full loop around the star!" });
    setSketchDying(true);
    timers.current.push(
      window.setTimeout(() => {
        ptsRef.current = [];
        setPts([]);
        setSketchDying(false);
      }, 650),
    );
  }

  function onUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const P = ptsRef.current;
    if (P.length < 10) {
      failSketch();
      return;
    }
    const sweep = sweepDeg(P);
    const rs = P.map(([x, y]) => Math.hypot(x - SUN[0], y - SUN[1]));
    const avgR = rs.reduce((a, b) => a + b, 0) / rs.length;
    const sd = Math.sqrt(rs.reduce((a, b) => a + (b - avgR) ** 2, 0) / rs.length);
    if (sweep >= 320 && avgR >= 110 && avgR <= 180 && sd < 45) {
      setOrbitR(Math.round(avgR));
      setLocked(true);
      winSequence();
    } else {
      failSketch();
    }
  }

  const frozen = solved || celebrate || locked;
  const happy = locked;
  const cover = locked ? 1 : Math.min(sweepDeg(pts), 360) / 360;
  const ringR = 34;
  const ringC = 2 * Math.PI * ringR;
  const hlSun = hintPulse === 1 && !frozen;
  const hlPlanet = hintPulse === 2 && !frozen;
  const guideLevel = hintPulse >= 2 && !frozen ? (hintPulse >= 3 ? 3 : 2) : 0;

  /* planet position across phases */
  const orbitTopY = 230 - orbitR;
  const snapDone = locked && !orbiting;

  return (
    <Scene bg="#28204E">
      <style>{`
        @keyframes l465-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l465-bob { 0%,100% { transform: translateY(-4px) rotate(-2deg); } 50% { transform: translateY(10px) rotate(2deg); } }
        @keyframes l465-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.1); } }
        @keyframes l465-rays { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes l465-guide { 0%,100% { opacity: .25; } 50% { opacity: .95; } }
        @keyframes l465-dashflow { 0% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -36; } }
        @keyframes l465-fade { 0% { opacity: 1; } 100% { opacity: 0; } }
      `}</style>

      {/* scenery: space panel, sun, falling line, striped ground */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <pattern id="l465-stripes" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="26" height="26" fill="#431050" />
              <rect width="13" height="26" fill="#FFD154" />
            </pattern>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#322A5C" stroke="#4A3F7A" strokeWidth="7" />
          {/* twinkling stars */}
          {(
            [
              [90, 90, 6],
              [210, 60, 5],
              [330, 110, 4],
              [610, 190, 5],
              [790, 80, 6],
              [840, 210, 4],
              [70, 300, 5],
              [830, 330, 5],
              [560, 60, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#B9AEE8" style={{ animation: solved ? undefined : `l465-twinkle 1.9s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* warning-striped ground */}
          <rect x="26" y="424" width="848" height="26" rx="9" fill="url(#l465-stripes)" opacity="0.95" />
          <line x1="30" y1="424" x2="870" y2="424" stroke="#F48FB1" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          {/* dashed trajectory: planet → ground (fades once orbit locks) */}
          <line
            x1="620"
            y1="158"
            x2="620"
            y2="424"
            stroke="#F48FB1"
            strokeWidth="4"
            strokeDasharray="10 9"
            strokeLinecap="round"
            opacity={locked ? 0 : 0.85}
            style={{ transition: "opacity .6s ease", animation: !frozen ? "l465-dashflow 1.1s linear infinite" : undefined }}
          />
          {/* ghost guide circle for hints */}
          {guideLevel > 0 && (
            <circle
              cx={SUN[0]}
              cy={SUN[1]}
              r="140"
              fill="none"
              stroke="#FFD154"
              strokeWidth={guideLevel === 3 ? 5 : 3.5}
              strokeDasharray="12 10"
              opacity={guideLevel === 3 ? 0.95 : 0.6}
              style={{ animation: `l465-guide 1.1s ease-in-out ${hintPulse}` }}
            />
          )}
          {/* cute sun/star */}
          <g style={{ animation: hlSun ? `l465-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <g
              style={{
                transformOrigin: "450px 230px",
                animation: !locked && !solved ? "l465-rays 18s linear infinite" : undefined,
              }}
            >
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i * 45 * Math.PI) / 180;
                return (
                  <line
                    key={`ry${i}`}
                    x1={SUN[0] + 56 * Math.cos(a)}
                    y1={SUN[1] + 56 * Math.sin(a)}
                    x2={SUN[0] + 72 * Math.cos(a)}
                    y2={SUN[1] + 72 * Math.sin(a)}
                    stroke="#F9A825"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            <circle cx={SUN[0]} cy={SUN[1]} r="46" fill="#FFD154" stroke="#F9A825" strokeWidth="5" />
            <circle cx={SUN[0] - 15} cy={SUN[1] - 10} r="5.5" fill="#795548" />
            <circle cx={SUN[0] + 15} cy={SUN[1] - 10} r="5.5" fill="#795548" />
            <circle cx={SUN[0] - 13.5} cy={SUN[1] - 12} r="1.8" fill="#FFF8E1" />
            <circle cx={SUN[0] + 16.5} cy={SUN[1] - 12} r="1.8" fill="#FFF8E1" />
            <path d={`M ${SUN[0] - 13} ${SUN[1] + 12} Q ${SUN[0]} ${SUN[1] + 24} ${SUN[0] + 13} ${SUN[1] + 12}`} fill="none" stroke="#795548" strokeWidth="4" strokeLinecap="round" />
            <circle cx={SUN[0] - 30} cy={SUN[1] + 8} r="7" fill="#FFE082" />
            <circle cx={SUN[0] + 30} cy={SUN[1] + 8} r="7" fill="#FFE082" />
          </g>
          {/* final clean orbit circle */}
          {locked && <circle cx={SUN[0]} cy={SUN[1]} r={orbitR} fill="none" stroke="#CE93D8" strokeWidth="7" strokeLinecap="round" opacity="0.95" />}
          {/* falling planet — snap phase (CSS transition), orbit phase (SMIL, no rAF), frozen phase */}
          {snapDone || !locked ? (
            <g
              style={{
                transform: `translate(${locked ? 450 : 620}px, ${locked ? orbitTopY : 110}px)`,
                transition: locked ? "transform .7s ease" : undefined,
                animation: hlPlanet ? `l465-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <g
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  animation: locked || solved ? undefined : "l465-bob 2.8s ease-in-out infinite",
                }}
              >
                <PlanetArt happy={happy} />
              </g>
            </g>
          ) : (
            <g>
              <animateTransform attributeName="transform" type="rotate" from="0 450 230" to="360 450 230" dur="14s" repeatCount="indefinite" />
              <g transform={`translate(450 ${orbitTopY})`}>
                <PlanetArt happy={happy} />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* sketch overlay (same stretched space as bg art) */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {pts.length > 0 && (
            <>
              <polyline
                points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
                fill="none"
                stroke="#FFD54F"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.95"
                style={sketchDying ? { animation: "l465-fade .6s ease forwards" } : undefined}
              />
              <circle cx={pts[0][0]} cy={pts[0][1]} r="8" fill="#FFF59D" stroke="#F9A825" strokeWidth="3" />
            </>
          )}
        </svg>
      </div>

      {/* drawing overlay: pointer events only, covers the scene */}
      <div
        ref={(el) => {
          overlayRef.current = el; /* HARD RULE: .current */
        }}
        className="absolute"
        aria-label={fa ? "صفحهٔ رسم مدار" : "orbit drawing surface"}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          zIndex: 24,
          touchAction: "none",
          cursor: frozen ? "default" : "crosshair",
          pointerEvents: frozen ? "none" : "auto",
        }}
      />

      {/* progress ring (angular coverage) */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? `پوشش زاویه‌ای ${Math.round(cover * 100)}٪` : `angular coverage ${Math.round(cover * 100)}%`}
        style={{
          left: `${pctX(60)}%`,
          top: `${pctY(60)}%`,
          width: "11%",
          minWidth: 74,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          animation: hintPulse >= 3 && !frozen ? `l465-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 90 90" className="block h-full w-full" aria-hidden>
          <circle cx="45" cy="45" r={ringR} fill="#241D48" stroke="#4A3F7A" strokeWidth="9" />
          <circle
            cx="45"
            cy="45"
            r={ringR}
            fill="none"
            stroke="#FFD154"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${ringC * cover} ${ringC}`}
            transform="rotate(-90 45 45)"
            style={{ transition: "stroke-dasharray .25s ease" }}
          />
          <text x="45" y="51" textAnchor="middle" fontSize="17" fontWeight="900" fill="#FFF8E1">
            {fa ? `${num(Math.round(cover * 100), lang)}٪` : `${Math.round(cover * 100)}%`}
          </text>
        </svg>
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
      <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E7DDF5]" style={{ ...CAPTION_STYLE, textShadow: "0 1px 3px rgba(0,0,0,.5)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دور ستاره یک دایرهٔ کامل کشیدم؛ مدار قفل شد و سیاره از سقوط نجات پیدا کرد."
              : "I drew a full circle around the star; the orbit locked and the planet was saved from falling."
            : fa
              ? "سیاره در حال سقوط است؛ مدار آن را اصلاح کن."
              : "The planet is falling; fix its orbit."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: `3px solid ${ACCENT}`, borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مدار کامل شد! 🪐" : "Orbit complete! 🪐"}
            </span>
          </div>
          {Array.from({ length: 14 }, (_, i) => CONFETTI_COLORS[i % CONFETTI_COLORS.length]).map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 6.3}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.13}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke={ACCENT} strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
