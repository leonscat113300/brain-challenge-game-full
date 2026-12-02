"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 494 — The Two-Dimensional Gate («دروازهٔ دوبُعدی»). World 52:   */
/* «دروازهٔ نهایی» — a dusk violet rift-room split by a dashed          */
/* divider: on the left a leaf-green portal drifts beside a tiny hero;  */
/* on the right its ghostly shadow-silhouette waits. Drag the portal    */
/* onto its shadow so the two dimensions overlap: the silhouette fades, */
/* a ripple rings out, the portal brightens and the hero steps through  */
/* → win. Mechanic: Portal-Silhouette Overlap Drag (medium).            */
/* SCENE: bg #3A2C4A; portal (250,235) w17% (drag, idle float); hero    */
/* (155,330) w8% (bob); shadow silhouette (640,235) w17% (tap →         */
/* mistake, bob); dashed divider x=450; 6 floating sparkles.            */
/* INTERACTION: drag portal; drop with overElement(portal,shadow,32)    */
/* → merged=true: portal snaps to (640,235) spring .45s, sfx.whoosh,    */
/* onProgress(.6), silhouette fades, ripple, hero walks in and shrinks, */
/* winSequence ~1200ms. Drop elsewhere → spring back + mistake.         */
/* Tap shadow → mistake "drag the gate toward its own shadow!".         */
/* hintPulse: 1→glow portal; 2→portal + silhouette; 3→strong glow       */
/* silhouette.                                                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const PORTAL = { x: 250, y: 235 };
const HERO = { x: 155, y: 330 };
const SHADOW = { x: 640, y: 235 };

/* leaf-green portal with swirls and sparkles */
function PortalArt({ merged }: { merged: boolean }) {
  return (
    <svg viewBox="0 0 200 230" className="block h-full w-full" aria-hidden>
      <ellipse cx="100" cy="115" rx="78" ry="95" fill="#2E5847" stroke="#16302B" strokeWidth="6" />
      <ellipse cx="100" cy="115" rx="56" ry="72" fill={merged ? "#B8F5D0" : "#7BE0AE"} opacity={merged ? 0.95 : 0.75} style={{ transition: "fill .5s ease, opacity .5s ease" }} />
      <path d="M 62 82 Q 100 58 138 86" fill="none" stroke="#FFFDF4" strokeWidth="5" strokeLinecap="round" opacity="0.4" />
      <path d="M 72 148 Q 106 168 136 144" fill="none" stroke="#FFFDF4" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
      <circle cx="72" cy="70" r="3" fill="#FFFDF4" opacity="0.8" />
      <circle cx="128" cy="160" r="3" fill="#FFFDF4" opacity="0.7" />
      <circle cx="118" cy="58" r="2" fill="#FFFDF4" opacity="0.8" />
    </svg>
  );
}

/* tiny cute hero: round head, round body, small feet */
function HeroArt() {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      <path d="M 24 78 L 17 92" stroke="#2E5847" strokeWidth="7" strokeLinecap="round" />
      <path d="M 66 78 L 73 92" stroke="#2E5847" strokeWidth="7" strokeLinecap="round" />
      <circle cx="16" cy="93" r="4.5" fill="#FFD9B0" />
      <circle cx="74" cy="93" r="4.5" fill="#FFD9B0" />
      <ellipse cx="45" cy="86" rx="24" ry="25" fill="#35604B" />
      <ellipse cx="35" cy="113" rx="8" ry="4.5" fill="#16302B" />
      <ellipse cx="55" cy="113" rx="8" ry="4.5" fill="#16302B" />
      <circle cx="45" cy="36" r="22" fill="#FFD9B0" />
      <circle cx="38" cy="33" r="2.8" fill="#3E2F26" />
      <circle cx="52" cy="33" r="2.8" fill="#3E2F26" />
      <path d="M 38 42 Q 45 48 52 42" fill="none" stroke="#3E2F26" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export default function Level494({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [merged, setMerged] = useState(() => solved);
  const [heroGone, setHeroGone] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const portalRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);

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

  /* drag the portal onto its own shadow */
  const portalDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate || merged) return;
    if (!d.everMoved) return;
    if (overElement(portalRef, shadowRef, 32)) {
      setMerged(true);
      setHeroGone(true);
      sfx.whoosh();
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => winSequence(), 1200));
    } else {
      wrong({ fa: "سایهٔ دروازه جای دیگری است!", en: "The gate's shadow is somewhere else!" });
    }
  });

  function tapShadow() {
    if (winRef.current || solved || celebrate || merged) return;
    wrong({ fa: "دروازه را به سمت سایهٔ خودش بکش!", en: "Drag the gate toward its own shadow!" });
  }

  const frozen = solved || celebrate;
  const hlPortal = (hintPulse === 1 || hintPulse === 2) && !frozen && !merged;
  const hlShadow = (hintPulse === 2 || hintPulse >= 3) && !frozen && !merged;
  const shadowStrong = hintPulse >= 3 && !frozen && !merged;

  return (
    <Scene bg="#3A2C4A">
      <style>{`
        @keyframes l494-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(123,224,174,.4)); } 50% { filter: drop-shadow(0 0 12px #7BE0AE); } }
        @keyframes l494-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(184,245,208,.5)); } 50% { filter: drop-shadow(0 0 16px #B8F5D0); } }
        @keyframes l494-win { 0%,100% { filter: drop-shadow(0 0 6px rgba(123,224,174,.5)); } 50% { filter: drop-shadow(0 0 18px #7BE0AE); } }
        @keyframes l494-float { 0% { transform: translateY(-5px); } 100% { transform: translateY(5px); } }
        @keyframes l494-bob { 0% { transform: translateY(-4px); } 100% { transform: translateY(4px); } }
        @keyframes l494-ripple { 0% { transform: translate(-50%, -50%) scale(.6); opacity: .8; } 100% { transform: translate(-50%, -50%) scale(1.6); opacity: 0; } }
        @keyframes l494-twinkle { 0% { opacity: .2; } 100% { opacity: .8; } }
      `}</style>

      {/* scenery: dusk violet rift-room */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2C4A" stroke="#5A4A6E" strokeWidth="7" />
          {/* subtle floor band */}
          <rect x="6" y="384" width="888" height="70" fill="#453656" opacity="0.85" />
          <path d="M 6 388 L 894 388" stroke="#5A4A6E" strokeWidth="4" opacity="0.8" />
          {/* dashed dimensional divider */}
          <line x1="450" y1="34" x2="450" y2="426" stroke="rgba(255,255,255,.18)" strokeWidth="4" strokeDasharray="10 12" strokeLinecap="round" />
          {/* floating sparkles */}
          {(
            [
              [140, 90, 3],
              [300, 60, 4],
              [520, 140, 3],
              [600, 70, 4],
              [780, 180, 3],
              [840, 90, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`sp${si}`} cx={sx} cy={sy} r={sr} fill="#B8F5D0" style={{ animation: `l494-twinkle ${1.6 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* hero character (walks through the portal after merge) */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(merged ? SHADOW.x : HERO.x)}%`,
          top: `${pctY(merged ? SHADOW.y : HERO.y)}%`,
          width: "8%",
          minWidth: 56,
          aspectRatio: "90 / 120",
          transform: heroGone ? "translate(-50%, -50%) scale(0.2)" : "translate(-50%, -50%)",
          opacity: heroGone ? 0 : 1,
          zIndex: 12,
          pointerEvents: "none",
          transition: "left .8s ease, top .8s ease, transform .5s ease .8s, opacity .5s ease .8s",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: heroGone ? undefined : "l494-bob 1.8s ease-in-out infinite alternate" }}>
          <HeroArt />
        </div>
      </div>

      {/* shadow silhouette (tap → mistake) */}
      <div
        ref={(el) => {
          shadowRef.current = el;
        }}
        role="button"
        aria-label={fa ? "سایهٔ دروازه" : "gate shadow silhouette"}
        onClick={tapShadow}
        style={{
          position: "absolute",
          left: `${pctX(SHADOW.x)}%`,
          top: `${pctY(SHADOW.y)}%`,
          width: "17%",
          minWidth: 150,
          aspectRatio: "200 / 230",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          borderRadius: "50%",
          border: "3px dashed rgba(200,220,210,.5)",
          background: "rgba(160,190,175,.14)",
          opacity: merged ? 0 : 1,
          pointerEvents: merged ? "none" : "auto",
          cursor: frozen || merged ? "default" : "pointer",
          transition: "opacity .4s ease",
          animation: shadowStrong ? "l494-strong 1.1s ease-in-out infinite" : hlShadow ? `l494-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: merged ? undefined : "l494-bob 2.6s ease-in-out infinite alternate" }}>
          <svg viewBox="0 0 200 230" className="block h-full w-full" aria-hidden>
            <ellipse cx="100" cy="115" rx="60" ry="78" fill="none" stroke="rgba(200,220,210,.35)" strokeWidth="4" strokeDasharray="9 9" />
            <ellipse cx="100" cy="115" rx="30" ry="42" fill="rgba(200,220,210,.12)" />
          </svg>
        </div>
      </div>

      {/* expanding ripple when the dimensions merge */}
      {merged && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: `${pctX(SHADOW.x)}%`,
            top: `${pctY(SHADOW.y)}%`,
            width: "15%",
            minWidth: 108,
            aspectRatio: "1 / 1",
            borderRadius: "50%",
            border: "7px solid rgba(123,224,174,.85)",
            transform: "translate(-50%, -50%)",
            zIndex: 19,
            pointerEvents: "none",
            animation: "l494-ripple .9s ease-out forwards",
          }}
        />
      )}

      {/* the draggable portal */}
      <div
        ref={(el) => {
          portalRef.current = el;
        }}
        role="button"
        aria-label={fa ? "دروازهٔ دوبُعدی" : "two-dimensional gate"}
        {...(frozen || merged ? {} : portalDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(merged ? SHADOW.x : PORTAL.x)}%`,
          top: `${pctY(PORTAL.y)}%`,
          width: "17%",
          minWidth: 150,
          aspectRatio: "200 / 230",
          transform: `translate(calc(-50% + ${portalDrag.x}px), calc(-50% + ${portalDrag.y}px))`,
          zIndex: portalDrag.dragging ? 30 : 20,
          cursor: frozen || merged ? "default" : portalDrag.dragging ? "grabbing" : "grab",
          transition: portalDrag.dragging ? "none" : "left .45s cubic-bezier(.5,1.6,.4,1), top .45s cubic-bezier(.5,1.6,.4,1), transform .45s cubic-bezier(.5,1.6,.4,1)",
          filter: "drop-shadow(0 5px 7px rgba(0,0,0,.35))",
          animation: merged ? "l494-win 1.6s ease-in-out infinite" : hlPortal ? `l494-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: portalDrag.dragging || merged ? undefined : "l494-float 3s ease-in-out infinite alternate" }}>
          <PortalArt merged={merged} />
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
        <p className="text-center text-xs font-black text-[#D8CFE6]" style={{ textShadow: "0 1px 3px rgba(16,10,22,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دروازه را روی سایه‌اش گذاشتم؛ دو بُعد یکی شدند و شخصیت گذشت."
              : "I set the gate on its shadow; the dimensions merged and the hero passed through."
            : fa
              ? "دروازه را روی سایه‌اش بکش تا دو بُعد یکی شوند."
              : "Drag the gate onto its shadow so the two dimensions overlap."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#2E2440", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دو بُعد یکی شدند!" : "The dimensions merged!"}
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
