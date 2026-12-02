"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Planet Dance («رقص سیاره‌ها»). DOCX:                       */
/* «دو سیاره با سرعت متفاوت حرکت می‌کنند؛ آن‌ها را هماهنگ کن.» — a        */
/* green planet orbits slowly (6s period) and a pink planet zips        */
/* around fast (2.1s at 1.0×). Drag the control-bar knob to slow the    */
/* pink planet down until both dance in unison.                         */
/* Mechanic: Planet-Speed Slider Sync (medium).                         */
/* SCENE: dark cosmos (#1A1A2E); smiling sun at (450,225) w11%; dashed  */
/* orbit rings r=105 (green, slow) and r=170 (pink, fast) drawn in an   */
/* overlay SVG whose mapping matches pctX/pctY exactly; SYNC gauge      */
/* «هماهنگی» at (760,110); control bar at (450,398) w32% with a round   */
/* pink knob labelled «سرعت سیارهٔ صورتی».                               */
/* INTERACTION: knob drag (pointer events, constrained to the track)    */
/* maps linearly to the pink planet's speed multiplier 2.2× → 0.2×      */
/* (initial 1.0×, i.e. too fast). Gauge fill = 1-|ratio-1| updates via  */
/* refs while dragging. Planets orbit via a single rAF writing left/top */
/* on refs (no per-frame setState; id capped-pushed into timers).       */
/* |ratio-1| ≤ 0.08 → gauge locks full, planets glow, sparkle ring      */
/* bursts, badge «هماهنگ شدند!» → win (rAF stops right after the        */
/* onSolved timer; planets keep dancing in unison meanwhile).           */
/* MISTAKE: tapping a planet directly → throttled toast                 */
/* «سیاره‌ها را نمی‌شود گرفت؛ از نوار کنترل استفاده کن!».                */
/* hintPulse: 1→glow both planets; 2→glow slider knob + track;          */
/* 3→glow slider + gauge.                                               */
/* KEY LAYOUT: sun (450,225); gauge (760,110) w17%; slider (450,398)    */
/* w32%; rings overlay 2%/2% 96%/82% viewBox 0 0 900 460.               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const SUN = { x: 450, y: 225 };
const R_GREEN = 105;
const R_PINK = 170;
const SLOW_PERIOD = 6000;
const FAST_BASE = 2100;
const SYNC_TOL = 0.08;
const KNOB_INIT_F = 0.6; /* multiplier = 2.2 - 2*f → 1.0 at f = 0.6 */

function star(cx: number, cy: number, r = 5): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute smiling sun with rays */
function SunArt() {
  return (
    <svg viewBox="0 0 130 130" className="block h-full w-full" aria-hidden>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1={65 + Math.cos(rad) * 42}
            y1={65 + Math.sin(rad) * 42}
            x2={65 + Math.cos(rad) * 56}
            y2={65 + Math.sin(rad) * 56}
            stroke="#E8A832"
            strokeWidth="7"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="65" cy="65" r="34" fill="#FFD154" stroke="#E8A832" strokeWidth="5" />
      <circle cx="55" cy="60" r="4.5" fill="#8A5A18" />
      <circle cx="75" cy="60" r="4.5" fill="#8A5A18" />
      <path d="M 56 72 Q 65 80 74 72" fill="none" stroke="#8A5A18" strokeWidth="4" strokeLinecap="round" />
      <circle cx="46" cy="70" r="4" fill="#F48FB1" opacity="0.6" />
      <circle cx="84" cy="70" r="4" fill="#F48FB1" opacity="0.6" />
    </svg>
  );
}

/* cute flat planet ball with craters + face */
function PlanetArt({ color, dark }: { color: string; dark: string }) {
  return (
    <svg viewBox="0 0 120 112" className="block h-full w-full" aria-hidden>
      <circle cx="60" cy="54" r="42" fill={color} stroke={dark} strokeWidth="5" />
      <circle cx="42" cy="38" r="7" fill={dark} opacity="0.4" />
      <circle cx="76" cy="66" r="9" fill={dark} opacity="0.4" />
      <circle cx="52" cy="78" r="5" fill={dark} opacity="0.35" />
      <path d="M 34 34 Q 42 24 56 22" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
      <circle cx="50" cy="52" r="4.5" fill="#3A2B5F" />
      <circle cx="68" cy="52" r="4.5" fill="#3A2B5F" />
      <path d="M 52 64 Q 60 70 68 64" fill="none" stroke="#3A2B5F" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

const ORBIT_POS = (ang: number, r: number): [number, number] => [SUN.x + r * Math.cos(ang), SUN.y + r * Math.sin(ang)];

const ANG_G_INIT = (200 * Math.PI) / 180;
const ANG_P_INIT = (-30 * Math.PI) / 180;
const ANG_G_SOLVED = Math.PI / 6;
const ANG_P_SOLVED = (7 * Math.PI) / 6;

export default function Level482({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [synced, setSynced] = useState(() => solved);
  const [ariaMul, setAriaMul] = useState(() => (solved ? 0.35 : 1));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const angRef = useRef({ g: solved ? ANG_G_SOLVED : ANG_G_INIT, p: solved ? ANG_P_SOLVED : ANG_P_INIT });
  const mulRef = useRef(1); /* pink speed multiplier: 2.2 (knob left) → 0.2 (knob right) */
  const fRef = useRef(KNOB_INIT_F);
  const syncedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startF: 0 });
  const knobRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const gaugeFillRef = useRef<HTMLDivElement | null>(null);
  const greenRef = useRef<HTMLDivElement | null>(null);
  const pinkRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function placePlanet(el: HTMLDivElement | null, ang: number, r: number) {
    if (!el) return;
    const [px, py] = ORBIT_POS(ang, r);
    el.style.left = `${pctX(px)}%`;
    el.style.top = `${pctY(py)}%`;
  }

  function stopOrbit() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  /* the orbit loop — one rAF for both planets; positions written straight
     to element refs so React state stays cheap. Runs until shortly after
     onSolved (planets keep dancing in unison during the celebration). */
  useEffect(() => {
    if (solved) return;
    lastTRef.current = performance.now();
    const SLOW_W = (2 * Math.PI) / SLOW_PERIOD;
    const loop = (t: number) => {
      const dt = Math.min(64, t - lastTRef.current);
      lastTRef.current = t;
      angRef.current.g += dt * SLOW_W;
      angRef.current.p += dt * (syncedRef.current ? SLOW_W : (2 * Math.PI * mulRef.current) / FAST_BASE);
      placePlanet(greenRef.current, angRef.current.g, R_GREEN);
      placePlanet(pinkRef.current, angRef.current.p, R_PINK);
      rafRef.current = window.requestAnimationFrame(loop);
      timers.current.push(rafRef.current);
      if (timers.current.length > 6) timers.current.shift();
    };
    rafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(rafRef.current);
    return () => stopOrbit();
  }, [solved]);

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
    syncedRef.current = true;
    setSynced(true);
    setAriaMul(0.35);
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    if (gaugeFillRef.current) gaugeFillRef.current.style.width = "100%";
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
    /* stop the continuous orbit right after the onSolved timer fires */
    timers.current.push(window.setTimeout(() => stopOrbit(), 1750));
  }

  function applyKnob(f: number) {
    if (winRef.current || solved || celebrate) return;
    const fc = Math.min(1, Math.max(0, f));
    fRef.current = fc;
    mulRef.current = 2.2 - 2 * fc;
    if (knobRef.current) knobRef.current.style.left = `${fc * 100}%`;
    const periodFast = FAST_BASE / mulRef.current;
    const ratio = periodFast / SLOW_PERIOD;
    const fill = Math.min(1, Math.max(0, 1 - Math.abs(ratio - 1)));
    if (gaugeFillRef.current) gaugeFillRef.current.style.width = `${fill * 100}%`;
    if (Math.abs(ratio - 1) <= SYNC_TOL) winSequence();
  }

  function knobDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { active: true, startX: e.clientX, startF: fRef.current };
    setDragging(true);
  }

  function knobMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const track = trackRef.current;
    if (!track) return;
    const w = track.getBoundingClientRect().width;
    if (w <= 0) return;
    applyKnob(dragRef.current.startF + (e.clientX - dragRef.current.startX) / w);
  }

  function knobUp() {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    setAriaMul(Math.round(mulRef.current * 100) / 100);
  }

  function trackDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    applyKnob((e.clientX - rect.left) / rect.width);
  }

  function tapPlanet(name: { fa: string; en: string }) {
    if (solved || celebrate || winRef.current) return;
    wrong(name);
  }

  const frozen = solved || celebrate;
  const [g0x, g0y] = ORBIT_POS(solved ? ANG_G_SOLVED : ANG_G_INIT, R_GREEN);
  const [p0x, p0y] = ORBIT_POS(solved ? ANG_P_SOLVED : ANG_P_INIT, R_PINK);
  const hlPlanets = hintPulse === 1 && !frozen;
  const hlSlider = (hintPulse === 2 || hintPulse >= 3) && !frozen;
  const hlGauge = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#1A1A2E">
      <style>{`
        @keyframes l482-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l482-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.65)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l482-twinkle { 0% { opacity: .3; } 100% { opacity: .95; } }
        @keyframes l482-sun { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
        @keyframes l482-ring { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(2.6); opacity: 0; } }
      `}</style>

      {/* cosmic scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1A1A2E" stroke="#4A3B6B" strokeWidth="7" />
          <ellipse cx="220" cy="90" rx="140" ry="46" fill="#2A2148" opacity="0.4" />
          <ellipse cx="760" cy="360" rx="120" ry="42" fill="#2A2148" opacity="0.35" />
          {(
            [
              [120, 140, 4],
              [260, 320, 4],
              [360, 60, 3],
              [620, 60, 4],
              [840, 140, 4],
              [860, 240, 3],
              [90, 260, 4],
              [180, 400, 3],
              [680, 420, 3],
              [830, 60, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#E5D7F5" style={{ animation: `l482-twinkle ${1.4 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* orbit rings overlay — mapping matches pctX/pctY so planets ride the rings */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute" aria-hidden style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 5 }}>
        <circle cx={SUN.x} cy={SUN.y} r={R_GREEN} fill="none" stroke="#7CB56B" strokeWidth="4" strokeDasharray="10 9" opacity="0.75" />
        <circle cx={SUN.x} cy={SUN.y} r={R_PINK} fill="none" stroke="#F48FB1" strokeWidth="4" strokeDasharray="12 10" opacity="0.75" />
      </svg>

      {/* cute smiling sun */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(SUN.x)}%`, top: `${pctY(SUN.y)}%`, width: "11%", minWidth: 80, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 10, animation: !frozen ? "l482-sun 3s ease-in-out infinite" : undefined }}>
        <SunArt />
      </div>

      {/* the two orbiting planets (positions driven by rAF via refs) */}
      <div
        ref={(el) => {
          greenRef.current = el;
        }}
        className="absolute"
        role="button"
        aria-label={fa ? "سیارهٔ سبز آهسته" : "slow green planet"}
        onClick={() => tapPlanet({ fa: "سیاره‌ها را نمی‌شود گرفت؛ از نوار کنترل استفاده کن!", en: "You can't grab the planets; use the control bar!" })}
        style={{
          left: `${pctX(g0x)}%`,
          top: `${pctY(g0y)}%`,
          width: "7.5%",
          minWidth: 56,
          aspectRatio: "120 / 112",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: frozen ? "default" : "pointer",
          animation: synced ? "l482-glow 1.4s ease-in-out infinite" : hlPlanets ? `l482-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: synced ? undefined : "drop-shadow(0 3px 5px rgba(0,0,0,.3))",
        }}
      >
        <PlanetArt color="#7CB56B" dark="#4E7E43" />
      </div>
      <div
        ref={(el) => {
          pinkRef.current = el;
        }}
        className="absolute"
        role="button"
        aria-label={fa ? "سیارهٔ صورتی تند" : "fast pink planet"}
        onClick={() => tapPlanet({ fa: "سیاره‌ها را نمی‌شود گرفت؛ از نوار کنترل استفاده کن!", en: "You can't grab the planets; use the control bar!" })}
        style={{
          left: `${pctX(p0x)}%`,
          top: `${pctY(p0y)}%`,
          width: "8%",
          minWidth: 60,
          aspectRatio: "120 / 112",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: frozen ? "default" : "pointer",
          animation: synced ? "l482-glow 1.4s ease-in-out infinite" : hlPlanets ? `l482-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: synced ? undefined : "drop-shadow(0 3px 5px rgba(0,0,0,.3))",
        }}
      >
        <PlanetArt color="#F48FB1" dark="#C25E5E" />
      </div>

      {/* sparkle ring burst on sync */}
      {celebrate && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(SUN.x)}%`, top: `${pctY(SUN.y)}%`, width: "16%", minWidth: 110, aspectRatio: "1 / 1", border: "4px solid #FFD154", borderRadius: "50%", zIndex: 25, animation: "l482-ring 1s ease-out forwards" }} />
      )}

      {/* sync gauge (top right) */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "سنجهٔ هماهنگی" : "sync gauge"}
        style={{
          left: `${pctX(760)}%`,
          top: `${pctY(110)}%`,
          width: "17%",
          minWidth: 128,
          aspectRatio: "170 / 54",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          background: "#FFFDF5",
          border: "3px solid #C25E5E",
          borderRadius: 999,
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "0 10px",
          animation: hlGauge ? `l482-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          boxShadow: synced ? "0 0 14px rgba(255,209,84,.75)" : "0 3px 5px rgba(0,0,0,.25)",
        }}
      >
        <span className="text-[10px] font-black text-[#C25E5E]" dir={fa ? "rtl" : "ltr"} style={{ whiteSpace: "nowrap" }}>
          {fa ? "هماهنگی" : "Sync"}
        </span>
        <div style={{ position: "relative", flex: 1, height: "46%", background: "#F3E3E3", borderRadius: 999, overflow: "hidden" }}>
          <div
            ref={(el) => {
              gaugeFillRef.current = el;
            }}
            style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: solved ? "100%" : "35%", background: "linear-gradient(90deg,#FFB74D,#FFD154)", borderRadius: 999 }}
          />
        </div>
      </div>

      {/* control bar (bottom): draggable pink knob */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(398)}%`, width: "32%", minWidth: 208, transform: "translate(-50%, -50%)", zIndex: 30 }}>
        <p className="mb-1 text-center text-[11px] font-black text-[#FFE9B8]" dir={fa ? "rtl" : "ltr"} style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)", margin: 0 }}>
          {fa ? "سرعت سیارهٔ صورتی" : "Pink planet speed"}
        </p>
        <div
          ref={(el) => {
            trackRef.current = el;
          }}
          className="relative"
          onPointerDown={trackDown}
          aria-label={fa ? "نوار کنترل سرعت" : "speed control bar"}
          style={{
            width: "100%",
            aspectRatio: "270 / 34",
            background: "rgba(58,46,102,.9)",
            border: "3px solid #B79ACE",
            borderRadius: 999,
            cursor: frozen ? "default" : "pointer",
            animation: hlSlider ? `l482-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            touchAction: "none",
          }}
        >
          {/* tick marks */}
          {[10, 30, 50, 70, 90].map((tx) => (
            <span key={`tk${tx}`} aria-hidden style={{ position: "absolute", left: `${tx}%`, top: "26%", width: 3, height: "48%", background: "#B79ACE", opacity: 0.6, borderRadius: 2 }} />
          ))}
          {/* knob */}
          <div
            ref={(el) => {
              knobRef.current = el;
            }}
            role="slider"
            aria-label={fa ? "دستهٔ سرعت" : "speed knob"}
            aria-valuemin={0.2}
            aria-valuemax={2.2}
            aria-valuenow={ariaMul}
            onPointerDown={knobDown}
            onPointerMove={knobMove}
            onPointerUp={knobUp}
            onPointerCancel={knobUp}
            style={{
              position: "absolute",
              left: solved ? `${(2.2 - 0.35) / 2 * 100}%` : `${KNOB_INIT_F * 100}%`,
              top: "50%",
              width: "26%",
              minWidth: 30,
              aspectRatio: "1 / 1",
              transform: `translate(-50%, -50%) scale(${dragging ? 1.12 : 1})`,
              transition: dragging ? "none" : "transform .2s ease",
              background: "#F48FB1",
              border: "4px solid #C25E5E",
              borderRadius: "50%",
              boxShadow: dragging ? "0 0 12px rgba(244,143,177,.85)" : "0 3px 5px rgba(0,0,0,.35)",
              cursor: frozen ? "default" : dragging ? "grabbing" : "grab",
              touchAction: "none",
            }}
          >
            <span aria-hidden style={{ position: "absolute", left: "22%", top: "16%", width: "26%", height: "26%", background: "#FFD3E3", borderRadius: "50%", opacity: 0.9 }} />
          </div>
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
        <p className="text-center text-xs font-black text-[#CBB8E8]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سرعت سیارهٔ سریع‌تر را با نوار کنترل کاهش دادم تا با سیارهٔ دیگر هماهنگ شد."
              : "I reduced the faster planet's speed with the control bar until it synced with the other."
            : fa
              ? "دو سیاره با سرعت متفاوت حرکت می‌کنند؛ آن‌ها را هماهنگ کن."
              : "Two planets orbit at different speeds; synchronize them."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هماهنگ شدند!" : "They dance in sync!"}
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
