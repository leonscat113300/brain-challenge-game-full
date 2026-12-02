"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 487 — The Dance of Three («رقص سه سیاره»). World 51 special:     */
/* «سه سیاره باید هم‌زمان در یک خط قرار بگیرند.» — three planets sit at   */
/* the left end of rails y=150/235/320 (x 130..620) with travel times    */
/* 3.0s / 4.0s / 5.0s. A golden target line glows at x=640. Tap a planet */
/* to cycle its launch delay 0→1→2→0 s (chip «تأخیر: ۰» above-right),    */
/* then press LAUNCH: one rAF loop computes p_i = clamp((t - delay_i)/   */
/* travel_i) and writes x_i = 130 + p_i*490 straight to the element refs */
/* (no per-frame setState), recording each arrival timestamp. When all   */
/* p=1: spread ≤ 450ms → aligned win «هم‌خط شدند!» (pulse-glow + sparkle */
/* ring on the line); otherwise «هم‌زمان نبودند؛ دوباره تنظیم کن!» and   */
/* after 900ms the planets reset to x=130. Launch disabled while running */
/* (launchingRef). Correct solution: red 2s, teal 1s, yellow 0s — all    */
/* arrive at 5.0s. Mechanic: Stagger-Launch Alignment (special).         */
/* SCENE: bg #1E1430 with stars; rails (130..620); golden line x=640     */
/* (y 105..365) labelled «خط هدف» / "target line"; LAUNCH button at      */
/* (450,405) w16%.                                                       */
/* hintPulse: 1→glow planets; 2→glow delay chips; 3→glow launch button.  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const RAIL_YS = [150, 235, 320];
const X_START = 130;
const X_END = 620;
const LINE_X = 640;
const TRAVEL_MS = [3000, 4000, 5000];
const SYNC_TOL = 450;
const PLANET_COLORS: { color: string; dark: string; fa: string; en: string }[] = [
  { color: "#E57373", dark: "#C25E5E", fa: "سرخ", en: "red" },
  { color: "#4DD0C4", dark: "#2E9E94", fa: "فیروزه‌ای", en: "teal" },
  { color: "#FFD154", dark: "#E8A832", fa: "زرد", en: "yellow" },
];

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

export default function Level487({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [delays, setDelays] = useState<number[]>(() => (solved ? [2, 1, 0] : [0, 0, 0]));
  const [launching, setLaunching] = useState(false);
  const [aligned, setAligned] = useState(() => solved);
  const [atEnd, setAtEnd] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const launchingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const planetRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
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

  function stopRun() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function resetPlanets() {
    stopRun();
    planetRefs.current.forEach((el) => {
      if (el) el.style.left = `${pctX(X_START)}%`;
    });
    launchingRef.current = false;
    setLaunching(false);
    setAtEnd(false);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    stopRun();
    launchingRef.current = false;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tap a planet → cycle its launch delay 0→1→2→0 seconds */
  function cycleDelay(i: number) {
    if (launchingRef.current || winRef.current || solved || celebrate) return;
    setDelays((prev) => prev.map((v, idx) => (idx === i ? (v + 1) % 3 : v)));
    sfx.click();
  }

  /* LAUNCH → single rAF run; positions written to refs, arrivals timed */
  function run() {
    if (launchingRef.current || winRef.current || solved || celebrate) return;
    launchingRef.current = true;
    setLaunching(true);
    const dl = [...delays];
    const t0 = performance.now();
    const arrived: (number | null)[] = [null, null, null];
    const loop = (now: number) => {
      const t = now - t0;
      for (let i = 0; i < 3; i++) {
        const p = Math.min(1, Math.max(0, (t - dl[i] * 1000) / TRAVEL_MS[i]));
        const x = X_START + p * (X_END - X_START);
        const el = planetRefs.current[i];
        if (el) el.style.left = `${pctX(x)}%`;
        if (p >= 1 && arrived[i] === null) arrived[i] = now;
      }
      if (arrived.some((a) => a === null)) {
        rafRef.current = window.requestAnimationFrame(loop);
        timers.current.push(rafRef.current);
        if (timers.current.length > 8) timers.current.shift();
        return;
      }
      rafRef.current = null;
      const times = arrived as number[];
      const spread = Math.max(...times) - Math.min(...times);
      if (spread <= SYNC_TOL) {
        setAtEnd(true);
        setAligned(true);
        winSequence();
      } else {
        setAtEnd(true);
        onProgress(0.4);
        wrong({ fa: "هم‌زمان نبودند؛ دوباره تنظیم کن!", en: "Not simultaneous; retune!" });
        timers.current.push(window.setTimeout(() => resetPlanets(), 900));
      }
    };
    rafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(rafRef.current);
  }

  function tapTrack() {
    if (winRef.current || solved || celebrate || launchingRef.current) return;
    wrong({ fa: "سیاره‌ها را با لمس تنظیم کن؛ از دکمهٔ پرتاب شروع کن!", en: "Tune the planets by tapping them; then press launch!" });
  }

  const frozen = solved || celebrate;
  const hlPlanets = hintPulse === 1 && !frozen;
  const hlChips = hintPulse === 2 && !frozen;
  const hlLaunch = hintPulse >= 3 && !frozen;
  const baseX = aligned || atEnd ? X_END : X_START;

  return (
    <Scene bg="#1E1430">
      <style>{`
        @keyframes l487-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l487-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.65)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l487-twinkle { 0% { opacity: .25; } 100% { opacity: .95; } }
        @keyframes l487-ring { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(2.6); opacity: 0; } }
        @keyframes l487-linepulse { 0%,100% { opacity: .75; } 50% { opacity: 1; } }
      `}</style>

      {/* cosmos scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1E1430" stroke="#3A2B5F" strokeWidth="7" />
          <ellipse cx="300" cy="110" rx="150" ry="44" fill="#2A1F44" opacity="0.55" />
          <ellipse cx="760" cy="380" rx="120" ry="40" fill="#2A1F44" opacity="0.5" />
          {(
            [
              [90, 90, 4],
              [210, 60, 3],
              [420, 60, 4],
              [560, 110, 3],
              [760, 70, 4],
              [850, 140, 3],
              [60, 300, 4],
              [150, 400, 3],
              [400, 430, 3],
              [700, 430, 4],
              [860, 330, 3],
              [520, 200, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#D9CFF2" style={{ animation: `l487-twinkle ${1.3 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* golden target line + label */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute" aria-hidden style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 12 }}>
        <line x1={LINE_X} y1={105} x2={LINE_X} y2={365} stroke="#FFD154" strokeWidth="6" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 7px #FFD154)", animation: "l487-linepulse 1.4s ease-in-out infinite" }} />
        <g opacity="0.9">
          {[105, 235, 365].map((gy) => (
            <circle key={`nm${gy}`} cx={LINE_X} cy={gy} r="5" fill="#FFD154" />
          ))}
        </g>
      </svg>
      <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(LINE_X)}%`, top: `${pctY(92)}%`, transform: "translate(-50%, -50%)", zIndex: 13, background: "rgba(255,209,84,.16)", border: "2px solid #FFD154", borderRadius: 999, padding: "1px 10px", whiteSpace: "nowrap" }}>
        <span className="text-[10px] font-black text-[#FFE9B8]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "خط هدف" : "target line"}
        </span>
      </div>

      {/* three rails (tap → tune-by-tapping mistake) */}
      {RAIL_YS.map((ry, ri) => (
        <div
          key={`rail${ri}`}
          role="button"
          aria-label={fa ? `مسیر سیارهٔ ${PLANET_COLORS[ri].fa}` : `track of the ${PLANET_COLORS[ri].en} planet`}
          onClick={tapTrack}
          style={{
            position: "absolute",
            left: `${pctX(X_START)}%`,
            top: `${pctY(ry)}%`,
            width: `${((X_END - X_START) / 900) * 96}%`,
            height: 16,
            transform: "translateY(-50%)",
            zIndex: 8,
            background: "linear-gradient(180deg, rgba(160,82,45,.55), rgba(90,52,30,.55))",
            border: "3px solid #A0522D",
            borderRadius: 999,
            cursor: frozen ? "default" : "pointer",
            boxShadow: "inset 0 2px 3px rgba(0,0,0,.4)",
          }}
        >
          <span aria-hidden style={{ position: "absolute", left: "1%", top: "26%", width: "98%", height: "22%", borderTop: "2px dashed rgba(255,233,184,.4)", borderRadius: 999 }} />
          <span aria-hidden style={{ position: "absolute", left: -4, top: -3, width: 16, height: 16, borderRadius: "50%", background: "#8B5A2B", border: "2px solid #D9A05B" }} />
        </div>
      ))}

      {/* the three planets with delay chips (positions driven by rAF via refs) */}
      {PLANET_COLORS.map((pc, i) => (
        <div
          key={`pl${i}`}
          ref={(el) => {
            planetRefs.current[i] = el;
          }}
          className="absolute"
          role="button"
          aria-label={fa ? `سیارهٔ ${pc.fa}، تأخیر ${num(delays[i])} ثانیه` : `${pc.en} planet, delay ${delays[i]}s`}
          onClick={() => cycleDelay(i)}
          style={{
            left: `${pctX(baseX)}%`,
            top: `${pctY(RAIL_YS[i])}%`,
            width: "8%",
            minWidth: 54,
            aspectRatio: "120 / 112",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            cursor: frozen || launching ? "default" : "pointer",
            animation: aligned ? "l487-glow 1.4s ease-in-out infinite" : hlPlanets ? `l487-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            filter: aligned ? undefined : "drop-shadow(0 3px 5px rgba(0,0,0,.4))",
          }}
        >
          <PlanetArt color={pc.color} dark={pc.dark} />
          <span
            aria-hidden
            style={{
              position: "absolute",
              left: "86%",
              top: "-30%",
              transform: "translate(-50%, -50%)",
              background: "#FFF8E1",
              border: "3px solid #A0522D",
              borderRadius: 999,
              padding: "1px 8px",
              whiteSpace: "nowrap",
              pointerEvents: "none",
              animation: hlChips ? `l487-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              boxShadow: "0 2px 4px rgba(0,0,0,.35)",
            }}
          >
            <span className="text-[10px] font-black text-[#6B4423]" dir={fa ? "rtl" : "ltr"}>
              {fa ? `تأخیر: ${num(delays[i])}` : `Delay: ${delays[i]}`}
            </span>
          </span>
        </div>
      ))}

      {/* sparkle ring on the golden line when aligned */}
      {celebrate && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(LINE_X - 10)}%`, top: `${pctY(235)}%`, width: "18%", minWidth: 120, aspectRatio: "1 / 1", border: "4px solid #FFD154", borderRadius: "50%", zIndex: 26, animation: "l487-ring 1s ease-out forwards" }} />
      )}

      {/* big LAUNCH button */}
      <div
        role="button"
        aria-label={fa ? "دکمهٔ پرتاب" : "launch button"}
        aria-disabled={launching || frozen}
        onClick={run}
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(405)}%`,
          width: "16%",
          minWidth: 132,
          height: "9%",
          minHeight: 40,
          transform: "translate(-50%, -50%)",
          zIndex: 30,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: launching || frozen ? "linear-gradient(180deg,#C9A876,#A88A5C)" : "linear-gradient(180deg,#FFD154,#E8A832)",
          border: "4px solid #8B5A2B",
          borderRadius: 999,
          cursor: launching || frozen ? "default" : "pointer",
          boxShadow: launching ? "none" : "0 4px 8px rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.5)",
          opacity: launching ? 0.75 : 1,
          animation: !frozen && !launching && hlLaunch ? "l487-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden style={{ width: 18, height: 18 }}>
          <path d="M 12 2 Q 18 10 15 19 L 9 19 Q 6 10 12 2 Z" fill="#8B5A2B" />
          <path d="M 9 19 L 7 22 M 15 19 L 17 22" stroke="#8B5A2B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <span className="text-base font-black text-[#4E342E]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "پرتاب!" : "Launch!"}
        </span>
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
        <p className="text-center text-xs font-black text-[#C9BCE8]" style={{ textShadow: "0 1px 3px rgba(8,4,20,.9)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "زمان پرتاب هر سیاره را تنظیم کردم؛ هر سه هم‌زمان روی خط طلایی ایستادند."
              : "I tuned each planet's launch timing; all three stopped on the golden line together."
            : fa
              ? "سه سیاره باید هم‌زمان در یک خط قرار بگیرند."
              : "Three planets must line up at the same moment."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #3A2B5F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هم‌خط شدند!" : "Aligned!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#3A2B5F" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
