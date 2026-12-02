"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 495 — The Dark Planet («سیارهٔ تاریک»). World 52:               */
/* «دروازهٔ نهایی» — a deep space-green void. A sleepy dark planet      */
/* drifts on the right while a cute golden star waits on the left.      */
/* Drag the star toward the planet: the closer it gets, the warmer the  */
/* planet glows (live proximity glow). Drop it near enough and the      */
/* planet ignites, the star snaps into orbit → win.                     */
/* Mechanic: Proximity-Glow Star Drag (medium).                         */
/* SCENE: bg #1F2A26; dark planet (610,225) w22% (PlanetArt with glow   */
/* 0..1: body mix(#2B352F→#F2B23E), craters, rim-light arc, aura,       */
/* dashed orbit ring when lit); star (185,300) w10% (drag, wiggle);     */
/* nebula band; 8 twinkling stars; distant rocks.                       */
/* INTERACTION: effect → rAF → dist(planet,star) via rects,             */
/* glow = clamp((360-dist)/270); crossing 0.5 → onProgress(.5). Drop    */
/* with dist <= 130 → starSnapped (snap to orbit point (525,150)),      */
/* glow forced 1, sfx.sparkle+whoosh, onProgress(.6), orbit + win       */
/* after 600ms. Else spring back + mistake "carry it closer!".          */
/* hintPulse: 1→glow star; 2→star + planet mild; 3→strong glow planet.  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const PLANET = { x: 610, y: 225 };
const STAR = { x: 185, y: 300 };
const ORBIT_POINT = { x: 525, y: 150 };

/* hex-lerp helper: mix two #RRGGBB colors by t (0..1) */
function mix(a: string, b: string, t: number) {
  const k = Math.max(0, Math.min(1, t));
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * k));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/* the dark planet: lights up as glow rises 0 → 1 */
function PlanetArt({ glow }: { glow: number }) {
  const body = mix("#2B352F", "#F2B23E", glow);
  const crater = mix("#232C27", "#C98F33", glow);
  return (
    <svg viewBox="0 0 240 240" className="block h-full w-full" style={{ overflow: "visible" }} aria-hidden>
      {/* soft aura */}
      <circle cx="120" cy="120" r="130" fill="#FFCB6B" opacity={glow * 0.28} />
      {/* body */}
      <circle cx="120" cy="120" r="92" fill={body} stroke={glow > 0.5 ? "#FFE39B" : "#3E4A44"} strokeWidth="6" style={{ transition: "fill .3s ease, stroke .3s ease" }} />
      {/* craters */}
      <circle cx="88" cy="96" r="16" fill={crater} />
      <circle cx="142" cy="132" r="11" fill={crater} />
      <circle cx="110" cy="160" r="8" fill={crater} />
      {/* rim-light arc */}
      <path d="M 55 55 A 92 92 0 0 1 185 55" fill="none" stroke="#FFE39B" strokeWidth="6" strokeLinecap="round" opacity={glow * 0.9} />
      {/* dashed orbit ring appears when fully lit */}
      <circle cx="120" cy="120" r="134" fill="none" stroke="#FFD154" strokeWidth="3.5" strokeDasharray="9 10" opacity={glow > 0.95 ? 1 : 0} style={{ transition: "opacity .6s ease" }} />
    </svg>
  );
}

/* cute golden star with a tiny face */
function StarArt() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="50" r="44" fill="#FFD154" opacity="0.35" />
      <path d="M 50 12 L 58.8 35.9 L 84.2 36.9 L 64.3 52.6 L 71.2 77.1 L 50 63 L 28.8 77.1 L 35.7 52.6 L 15.8 36.9 L 41.2 35.9 Z" fill="#FFD154" stroke="#C9922A" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="44" cy="46" r="2.6" fill="#7A5218" />
      <circle cx="56" cy="46" r="2.6" fill="#7A5218" />
      <path d="M 44 52 Q 50 57 56 52" fill="none" stroke="#7A5218" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Level495({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [glow, setGlow] = useState(() => (solved ? 1 : 0));
  const [starSnapped, setStarSnapped] = useState(() => solved);
  const [orbiting, setOrbiting] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const planetRef = useRef<HTMLDivElement | null>(null);
  const starRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<SVGSVGElement | null>(null);
  const snapRef = useRef(solved);
  const progRef = useRef(solved);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* convert a screen point into the 900x460 design space so distance
     thresholds stay identical on every viewport (mobile & desktop) */
  function toDesign(x: number, y: number) {
    const svg = backdropRef.current;
    if (!svg) return { x, y };
    const r = svg.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return { x, y };
    return { x: ((x - r.left) / r.width) * 900, y: ((y - r.top) / r.height) * 460 };
  }

  function centerDist() {
    const p = planetRef.current;
    const s = starRef.current;
    if (!p || !s) return 9999;
    const pr = p.getBoundingClientRect();
    const sr = s.getBoundingClientRect();
    const a = toDesign(pr.left + pr.width / 2, pr.top + pr.height / 2);
    const b = toDesign(sr.left + sr.width / 2, sr.top + sr.height / 2);
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /* drag the star toward the planet */
  const starDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate || starSnapped) return;
    if (!d.everMoved) return;
    if (centerDist() <= 130) {
      setStarSnapped(true);
      snapRef.current = true;
      setGlow(1);
      sfx.sparkle();
      sfx.whoosh();
      onProgress(0.6);
      timers.current.push(
        window.setTimeout(() => {
          setOrbiting(true);
          winSequence();
        }, 600)
      );
    } else {
      wrong({ fa: "ستاره هنوز خیلی دور است؛ نزدیک‌تر ببر!", en: "The star is still too far; carry it closer!" });
    }
  });

  /* live proximity glow: rAF-deferred so state updates stay out of the sync effect body */
  useEffect(() => {
    if (snapRef.current || winRef.current) return;
    const raf = window.requestAnimationFrame(() => {
      const dist = centerDist();
      const g = Math.round(Math.max(0, Math.min(1, (360 - dist) / 270)) * 100) / 100;
      setGlow(g);
      if (g >= 0.5 && !progRef.current) {
        progRef.current = true;
        onProgress(0.5);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [starDrag.x, starDrag.y]);

  const frozen = solved || celebrate;
  const hlStar = (hintPulse === 1 || hintPulse === 2) && !frozen && !starSnapped;
  const hlPlanetMild = hintPulse === 2 && !frozen && !starSnapped;
  const planetStrong = hintPulse >= 3 && !frozen && !starSnapped;

  return (
    <Scene bg="#1F2A26">
      <style>{`
        @keyframes l495-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l495-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,203,107,.5)); } 50% { filter: drop-shadow(0 0 18px #FFCB6B); } }
        @keyframes l495-wiggle { 0% { transform: rotate(-8deg); } 100% { transform: rotate(8deg); } }
        @keyframes l495-orbit { 0% { transform: translate(-50%, -50%) translate(-91%, -78%); } 25% { transform: translate(-50%, -50%) translate(78%, -91%); } 50% { transform: translate(-50%, -50%) translate(91%, 78%); } 75% { transform: translate(-50%, -50%) translate(-78%, 91%); } 100% { transform: translate(-50%, -50%) translate(-91%, -78%); } }
        @keyframes l495-twinkle { 0% { opacity: .2; } 100% { opacity: .85; } }
      `}</style>

      {/* scenery: deep space-green void */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg
          ref={(el) => {
            backdropRef.current = el;
          }}
          viewBox="0 0 900 460"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden
        >
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1F2A26" stroke="#35544A" strokeWidth="7" />
          {/* faint nebula band */}
          <ellipse cx="430" cy="140" rx="400" ry="85" fill="#4E6E5E" opacity="0.10" />
          <ellipse cx="600" cy="185" rx="260" ry="60" fill="#3E5C50" opacity="0.12" />
          {/* distant rocks */}
          <path d="M 120 400 l 16 -12 l 20 6 l -6 14 l -24 5 Z" fill="#3A4A42" stroke="#2C3A33" strokeWidth="3" />
          <path d="M 790 386 l 20 -14 l 24 8 l -8 16 l -28 6 Z" fill="#3A4A42" stroke="#2C3A33" strokeWidth="3" />
          <circle cx="182" cy="352" r="10" fill="#3A4A42" stroke="#2C3A33" strokeWidth="3" />
          {/* twinkling stars */}
          {(
            [
              [80, 80, 3],
              [160, 150, 2.5],
              [300, 60, 3],
              [380, 130, 2.5],
              [520, 90, 3],
              [700, 70, 3],
              [800, 140, 2.5],
              [760, 230, 2.5],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#BFD8C7" style={{ animation: `l495-twinkle ${1.6 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.3}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* the dark planet (lights up with proximity) */}
      <div
        ref={(el) => {
          planetRef.current = el;
        }}
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(PLANET.x)}%`,
          top: `${pctY(PLANET.y)}%`,
          width: "22%",
          minWidth: 170,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          filter: `drop-shadow(0 0 ${8 + glow * 24}px rgba(255,203,107,${0.2 + glow * 0.55}))`,
          animation: planetStrong ? "l495-strong 1.1s ease-in-out infinite" : hlPlanetMild ? `l495-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <PlanetArt glow={glow} />
      </div>

      {/* the draggable golden star */}
      <div
        ref={(el) => {
          starRef.current = el;
        }}
        role="button"
        aria-label={fa ? "ستارهٔ درخشان" : "golden star"}
        {...(frozen || starSnapped ? {} : starDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(orbiting ? PLANET.x : starSnapped ? ORBIT_POINT.x : STAR.x)}%`,
          top: `${pctY(orbiting ? PLANET.y : starSnapped ? ORBIT_POINT.y : STAR.y)}%`,
          width: "10%",
          minWidth: 60,
          aspectRatio: "1 / 1",
          transform: orbiting ? undefined : starDrag.dragging ? `translate(calc(-50% + ${starDrag.x}px), calc(-50% + ${starDrag.y}px))` : "translate(-50%, -50%)",
          zIndex: starDrag.dragging ? 30 : 20,
          cursor: frozen || starSnapped ? "default" : starDrag.dragging ? "grabbing" : "grab",
          transition: starDrag.dragging ? "none" : "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1), transform .5s ease",
          animation: orbiting ? "l495-orbit 7s linear infinite" : undefined,
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            animation: starDrag.dragging || starSnapped ? undefined : hlStar ? `l495-wiggle 2.4s ease-in-out infinite alternate, l495-hint 1.1s ease-in-out ${hintPulse}` : "l495-wiggle 2.4s ease-in-out infinite alternate",
          }}
        >
          <StarArt />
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
        <p className="text-center text-xs font-black text-[#AFC4B6]" style={{ textShadow: "0 1px 3px rgba(6,12,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ستاره را نزدیک بردم و سیاره با نور طلایی جان گرفت."
              : "I carried the star close and the planet came alive with golden light."
            : fa
              ? "سیاره‌ای بدون نور در تاریکی گم شده است."
              : "A lightless planet is lost in the dark."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#1F2A26", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سیاره روشن شد!" : "The planet lit up!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#35604B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
