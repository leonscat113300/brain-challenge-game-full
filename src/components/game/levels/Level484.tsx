"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 484 — The Deceptive Map («نقشهٔ فریبنده»). World 51:             */
/* «کدام مسیر کوتاه‌تر است؟» — a parchment map with two roads from the   */
/* start house (150,340) to the goal castle (770,120): a gentle STRAIGHT*/
/* arc (real ~98 m) and a winding detour that LOOKS compact but is      */
/* really ~142 m. Drag the cute ruler chip onto a road to measure it —  */
/* a marker travels the road while an odometer counts up (98m / 142m).  */
/* When both are measured the straight road gains a golden glow. Tap    */
/* the straight road → the capped kid walks it (~1.6s rAF over sampled  */
/* points) → win «مسیر درست!»; tap the winding one → shake + mistake;   */
/* tap the goal → «اول مسیر را انتخاب کن!». Mechanic: Ruler-Measure     */
/* Path Pick (medium).                                                  */
/* SCENE: bg #E8D9B0 parchment; compass rose (100,100); house (150,340) */
/* w8%; castle+flag (770,120) w8%; roads in bg SVG (#B98A4E straight,   */
/* #8A9B6E curved, dashed center lines); ruler chip parked (450,408)   */
/* w9%; odometer pill above it; measured-length tags at road midpoints. */
/* Path sampling: precomputed plain point arrays (quad/cubic beziers),  */
/* no per-frame setState — marker/character/odometer driven via refs.   */
/* hintPulse: 1→both roads glow; 2→ruler chip glows; 3→straight road.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

type Pt = [number, number];

function quadPts(p0: Pt, c: Pt, p1: Pt, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
  }
  return pts;
}
function cubicPts(p0: Pt, c1: Pt, c2: Pt, p1: Pt, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
      u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
    ]);
  }
  return pts;
}

const S_D = "M 150 340 Q 470 190 770 120";
const C_D = "M 150 340 C 240 425 340 452 430 395 C 525 438 610 398 640 300 C 690 238 730 182 770 120";
const S_PTS: Pt[] = quadPts([150, 340], [470, 190], [770, 120], 44);
const C_PTS: Pt[] = [
  ...cubicPts([150, 340], [240, 425], [340, 452], [430, 395], 26),
  ...cubicPts([430, 395], [525, 438], [610, 398], [640, 300], 26).slice(1),
  ...cubicPts([640, 300], [690, 238], [730, 182], [770, 120], 22).slice(1),
];
const LEN_S = 98;
const LEN_C = 142;
const PROXIMITY = 46;
const MEASURE_MS = 1400;
const WALK_MS = 1600;

/* cute flat kid with a cap */
function KidArt() {
  return (
    <svg viewBox="0 0 100 130" className="block h-full w-full" aria-hidden>
      {/* cap */}
      <path d="M 26 30 Q 30 8 50 8 Q 70 8 74 30 L 74 34 L 22 34 Z" fill="#C25E5E" />
      <path d="M 22 34 L 88 34 Q 84 42 74 40 L 22 40 Z" fill="#A84444" />
      <circle cx="50" cy="8" r="5" fill="#A84444" />
      {/* head */}
      <circle cx="50" cy="46" r="24" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="3.5" />
      <circle cx="42" cy="44" r="4" fill="#4E342E" />
      <circle cx="58" cy="44" r="4" fill="#4E342E" />
      <path d="M 44 56 Q 50 62 56 56" fill="none" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
      <circle cx="34" cy="52" r="3.5" fill="#F48FB1" opacity="0.55" />
      <circle cx="66" cy="52" r="3.5" fill="#F48FB1" opacity="0.55" />
      {/* body */}
      <rect x="34" y="70" width="32" height="34" rx="13" fill="#7CB56B" stroke="#4E7E43" strokeWidth="3.5" />
      {/* arms mid-stride */}
      <path d="M 36 78 Q 24 86 28 96" fill="none" stroke="#7CB56B" strokeWidth="8" strokeLinecap="round" />
      <path d="M 64 78 Q 78 84 74 94" fill="none" stroke="#7CB56B" strokeWidth="8" strokeLinecap="round" />
      {/* legs */}
      <rect x="38" y="102" width="10" height="20" rx="4" fill="#6D4C41" />
      <rect x="52" y="102" width="10" height="18" rx="4" fill="#6D4C41" />
      <rect x="34" y="120" width="16" height="8" rx="3.5" fill="#4E342E" />
      <rect x="50" y="118" width="16" height="8" rx="3.5" fill="#4E342E" />
    </svg>
  );
}

/* start house */
function HouseArt() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <rect x="14" y="42" width="72" height="50" rx="8" fill="#E8C89A" stroke="#B98A4E" strokeWidth="5" />
      <path d="M 8 46 L 50 12 L 92 46 Z" fill="#C25E5E" stroke="#A84444" strokeWidth="5" />
      <rect x="42" y="62" width="18" height="30" rx="5" fill="#8B5A2B" />
      <circle cx="56" cy="78" r="2.5" fill="#FFE9B8" />
      <rect x="20" y="52" width="14" height="13" rx="4" fill="#FFFDF5" stroke="#B98A4E" strokeWidth="3" />
      <rect x="66" y="52" width="14" height="13" rx="4" fill="#FFFDF5" stroke="#B98A4E" strokeWidth="3" />
    </svg>
  );
}

/* goal castle with flag */
function CastleArt({ waving }: { waving: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* flag pole + pennant */}
      <line x1="50" y1="8" x2="50" y2="40" stroke="#6B4423" strokeWidth="4" />
      <g style={{ transformBox: "fill-box", transformOrigin: "left center", animation: waving ? "l484-wave .8s ease-in-out infinite" : undefined }}>
        <path d="M 50 10 L 82 18 L 50 26 Z" fill="#FFD154" stroke="#B8860B" strokeWidth="3" />
      </g>
      {/* tower */}
      <rect x="26" y="40" width="48" height="72" rx="8" fill="#D9C4A2" stroke="#A88A5C" strokeWidth="5" />
      <path d="M 26 40 L 26 32 L 36 32 L 36 40 M 46 40 L 46 32 L 56 32 L 56 40 M 66 40 L 66 32 L 74 32 L 74 40" fill="#A88A5C" />
      <path d="M 40 112 L 40 88 Q 50 78 60 88 L 60 112 Z" fill="#8B5A2B" />
      <circle cx="50" cy="60" r="9" fill="#FFFDF5" stroke="#A88A5C" strokeWidth="3.5" />
      <path d="M 44 60 L 48 64 L 57 55" fill="none" stroke="#7CB56B" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/* cute snail-ruler measuring badge */
function RulerArt() {
  return (
    <svg viewBox="0 0 130 70" className="block h-full w-full" aria-hidden>
      {/* snail shell spiral */}
      <circle cx="16" cy="42" r="16" fill="#E8A54B" stroke="#B97A2E" strokeWidth="4" />
      <path d="M 16 42 Q 16 34 24 36 Q 30 38 28 44 Q 26 50 20 48" fill="none" stroke="#B97A2E" strokeWidth="3" strokeLinecap="round" />
      {/* ruler body */}
      <rect x="30" y="16" width="94" height="38" rx="10" fill="#FFFDF5" stroke="#B98A4E" strokeWidth="5" />
      {[42, 54, 66, 78, 90, 102, 114].map((tx, ti) => (
        <line key={`tk${tx}`} x1={tx} y1="16" x2={tx} y2={ti % 2 === 0 ? 28 : 24} stroke="#B98A4E" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* face */}
      <circle cx="86" cy="40" r="2.8" fill="#4E342E" />
      <circle cx="98" cy="40" r="2.8" fill="#4E342E" />
      <path d="M 88 46 Q 92 50 96 46" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Level484({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [measuredS, setMeasuredS] = useState(() => solved);
  const [measuredC, setMeasuredC] = useState(() => solved);
  const [measuring, setMeasuring] = useState<null | "s" | "c">(null);
  const [walking, setWalking] = useState(() => solved);
  const [walkDone, setWalkDone] = useState(() => solved);
  const [shakeC, setShakeC] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const measuringRef = useRef<null | { road: "s" | "c"; t0: number }>(null);
  const measuredRef = useRef({ s: solved, c: solved });
  const measureRafRef = useRef<number | null>(null);
  const walkRafRef = useRef<number | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<HTMLDivElement | null>(null);
  const odoRef = useRef<HTMLSpanElement | null>(null);
  const charRef = useRef<HTMLDivElement | null>(null);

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
    if (measureRafRef.current !== null) {
      window.cancelAnimationFrame(measureRafRef.current);
      measureRafRef.current = null;
      measuringRef.current = null;
      setMeasuring(null);
    }
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* measure animation: marker rides the road while the odometer counts up */
  function startMeasure(road: "s" | "c") {
    if (winRef.current || solved || celebrate || measuringRef.current || walkRafRef.current !== null) return;
    measuringRef.current = { road, t0: performance.now() };
    setMeasuring(road);
    sfx.whoosh();
    const pts = road === "s" ? S_PTS : C_PTS;
    const len = road === "s" ? LEN_S : LEN_C;
    const loop = (now: number) => {
      const m = measuringRef.current;
      if (!m) return;
      const t = Math.min(1, (now - m.t0) / MEASURE_MS);
      const fi = t * (pts.length - 1);
      const i0 = Math.floor(fi);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const fr = fi - i0;
      const x = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * fr;
      const y = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * fr;
      if (markerRef.current) {
        markerRef.current.style.left = `${pctX(x)}%`;
        markerRef.current.style.top = `${pctY(y)}%`;
      }
      if (odoRef.current) odoRef.current.textContent = `${num(Math.round(len * t))} ${fa ? "متر" : "m"}`;
      if (t < 1) {
        measureRafRef.current = window.requestAnimationFrame(loop);
        timers.current.push(measureRafRef.current);
        if (timers.current.length > 8) timers.current.shift();
      } else {
        measureRafRef.current = null;
        measuringRef.current = null;
        setMeasuring(null);
        sfx.coin();
        if (m.road === "s") {
          measuredRef.current.s = true;
          setMeasuredS(true);
        } else {
          measuredRef.current.c = true;
          setMeasuredC(true);
        }
        const first = measuredRef.current.s !== measuredRef.current.c;
        if (first) onProgress(0.5);
        else {
          onProgress(0.75);
          sfx.sparkle();
        }
      }
    };
    measureRafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(measureRafRef.current);
  }

  /* ruler drag: on drop, check proximity to either road's sampled points */
  const rulerDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved || winRef.current || solved || celebrate) return;
    const el = rulerRef.current;
    const sc = sceneRef.current;
    if (!el || !sc) return;
    const r = el.getBoundingClientRect();
    const rc = sc.getBoundingClientRect();
    if (r.width <= 0 || rc.width <= 0) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dist = (road: Pt[]) => {
      let best = Infinity;
      for (const p of road) {
        const sx = rc.left + (rc.width * pctX(p[0])) / 100;
        const sy = rc.top + (rc.height * pctY(p[1])) / 100;
        const dd = Math.hypot(cx - sx, cy - sy);
        if (dd < best) best = dd;
      }
      return best;
    };
    const ds = dist(S_PTS);
    const dc = dist(C_PTS);
    if (ds <= PROXIMITY || dc <= PROXIMITY) startMeasure(ds <= dc ? "s" : "c");
  });

  /* the kid walks the straight road (rAF over sampled points) */
  function startWalk() {
    if (winRef.current || solved || celebrate || walking || walkRafRef.current !== null) return;
    setWalking(true);
    sfx.whoosh();
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = Math.min(1, (now - t0) / WALK_MS);
      const fi = t * (S_PTS.length - 1);
      const i0 = Math.floor(fi);
      const i1 = Math.min(S_PTS.length - 1, i0 + 1);
      const fr = fi - i0;
      const x = S_PTS[i0][0] + (S_PTS[i1][0] - S_PTS[i0][0]) * fr;
      const y = S_PTS[i0][1] + (S_PTS[i1][1] - S_PTS[i0][1]) * fr;
      if (charRef.current) {
        charRef.current.style.left = `${pctX(x)}%`;
        charRef.current.style.top = `${pctY(y)}%`;
      }
      if (t < 1) {
        walkRafRef.current = window.requestAnimationFrame(loop);
        timers.current.push(walkRafRef.current);
        if (timers.current.length > 8) timers.current.shift();
      } else {
        walkRafRef.current = null;
        setWalkDone(true);
      }
    };
    walkRafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(walkRafRef.current);
    timers.current.push(window.setTimeout(() => winSequence(), 350));
  }

  function tapStraight() {
    if (winRef.current || solved || celebrate) return;
    startWalk();
  }

  function tapCurved() {
    if (winRef.current || solved || celebrate) return;
    setShakeC(true);
    timers.current.push(window.setTimeout(() => setShakeC(false), 600));
    wrong({ fa: "مسیر پیچ‌دار طولانی‌تر شد!", en: "The winding path turned out longer!" });
  }

  function tapGoal() {
    if (winRef.current || solved || celebrate) return;
    wrong({ fa: "اول مسیر را انتخاب کن!", en: "Pick a path first!" });
  }

  const frozen = solved || celebrate;
  const bothDone = measuredS && measuredC;
  const hlRoads = hintPulse === 1 && !frozen;
  const hlRuler = hintPulse === 2 && !frozen;
  const hlStraight = hintPulse >= 3 && !frozen;
  const roadGlow = (which: "s" | "c") => {
    if (which === "s" && (bothDone || hlStraight)) return "l484-gold 1.5s ease-in-out infinite";
    if (hlRoads) return `l484-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  };
  const midS = S_PTS[Math.floor(S_PTS.length / 2)];
  const midC = C_PTS[Math.floor(C_PTS.length * 0.62)];
  const charAt = solved || walkDone ? [770, 120] : [150, 340];

  return (
    <Scene bg="#E8D9B0">
      <style>{`
        @keyframes l484-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l484-gold { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l484-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(7px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(5px); } }
        @keyframes l484-wave { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-9deg); } }
        @keyframes l484-step { 0%,100% { transform: translate(-50%, -50%) rotate(-2deg); } 50% { transform: translate(-50%, -50%) rotate(2deg); } }
      `}</style>

      <div ref={sceneRef} className="absolute" style={{ left: 0, top: 0, width: "100%", height: "100%" }}>
        {/* parchment scenery */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="26" fill="#E8D9B0" stroke="#C9B280" strokeWidth="7" />
            <rect x="18" y="18" width="864" height="424" rx="18" fill="none" stroke="#C9B280" strokeWidth="3" strokeDasharray="14 10" opacity="0.8" />
            {/* faint terrain blobs */}
            <ellipse cx="250" cy="180" rx="90" ry="34" fill="#DCC99C" opacity="0.55" />
            <ellipse cx="660" cy="400" rx="110" ry="30" fill="#DCC99C" opacity="0.5" />
            <ellipse cx="500" cy="70" rx="80" ry="24" fill="#DCC99C" opacity="0.45" />
            {/* compass rose */}
            <g opacity="0.85">
              <circle cx="100" cy="100" r="30" fill="#F3E7C8" stroke="#B98A4E" strokeWidth="4" />
              <path d="M 100 74 L 108 100 L 100 126 L 92 100 Z" fill="#C25E5E" />
              <path d="M 74 100 L 100 92 L 126 100 L 100 108 Z" fill="#8A9B6E" />
              <circle cx="100" cy="100" r="5" fill="#B98A4E" />
              <text x="100" y="66" textAnchor="middle" fontSize="14" fontWeight="900" fill="#8B5A2B">N</text>
            </g>
            {/* STRAIGHT road: thick base + dashed center line */}
            <g style={{ animation: roadGlow("s") }}>
              <path d={S_D} fill="none" stroke={bothDone ? "#D9A441" : "#B98A4E"} strokeWidth="20" strokeLinecap="round" style={{ transition: "stroke .8s ease" }} />
              <path d={S_D} fill="none" stroke="#FFF3DC" strokeWidth="3.5" strokeDasharray="12 12" opacity="0.9" />
            </g>
            {/* CURVED road: thick base + dashed center line */}
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: shakeC ? "l484-shake .5s ease" : roadGlow("c") }}>
              <path d={C_D} fill="none" stroke="#8A9B6E" strokeWidth="20" strokeLinecap="round" />
              <path d={C_D} fill="none" stroke="#FFF3DC" strokeWidth="3.5" strokeDasharray="12 12" opacity="0.9" />
            </g>
          </svg>
        </div>

        {/* invisible wide tap targets along each road */}
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute" aria-hidden style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 18, pointerEvents: frozen ? "none" : "auto" }}>
          <path d={S_D} fill="none" stroke="transparent" strokeWidth="44" strokeLinecap="round" style={{ pointerEvents: "stroke", cursor: frozen ? "default" : "pointer" }} onPointerDown={tapStraight} role="button" aria-label={fa ? "مسیر مستقیم" : "straight path"} />
          <path d={C_D} fill="none" stroke="transparent" strokeWidth="44" strokeLinecap="round" style={{ pointerEvents: "stroke", cursor: frozen ? "default" : "pointer" }} onPointerDown={tapCurved} role="button" aria-label={fa ? "مسیر پیچ‌دار" : "winding path"} />
        </svg>

        {/* start house */}
        <div className="absolute" aria-hidden style={{ left: `${pctX(150)}%`, top: `${pctY(340)}%`, width: "8%", minWidth: 56, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12, filter: "drop-shadow(0 3px 4px rgba(120,80,30,.3))" }}>
          <HouseArt />
        </div>

        {/* goal castle (tap → pick-a-path mistake) */}
        <div
          role="button"
          aria-label={fa ? "قلعهٔ هدف" : "goal castle"}
          onClick={tapGoal}
          style={{
            position: "absolute",
            left: `${pctX(770)}%`,
            top: `${pctY(120)}%`,
            width: "8%",
            minWidth: 58,
            aspectRatio: "100 / 120",
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            cursor: frozen ? "default" : "pointer",
            filter: "drop-shadow(0 3px 4px rgba(120,80,30,.3))",
          }}
        >
          <CastleArt waving={celebrate || walking} />
        </div>

        {/* the capped kid */}
        <div
          ref={(el) => {
            charRef.current = el;
          }}
          className="absolute"
          aria-hidden
          style={{
            left: `${pctX(charAt[0])}%`,
            top: `${pctY(charAt[1])}%`,
            width: "7%",
            minWidth: 50,
            aspectRatio: "100 / 130",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            pointerEvents: "none",
            animation: walking && !frozen ? "l484-step .5s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 3px 4px rgba(120,80,30,.3))",
          }}
        >
          <KidArt />
        </div>

        {/* measured-length tags at the road midpoints */}
        {measuredS && (
          <div className="pointer-events-none absolute" style={{ left: `${pctX(midS[0])}%`, top: `${pctY(midS[1] - 34)}%`, transform: "translate(-50%, -50%)", zIndex: 22, background: "#FFFDF5", border: "3px solid #B98A4E", borderRadius: 999, padding: "2px 10px", animation: "pop-in .4s ease both" }} aria-hidden>
            <span className="text-[11px] font-black text-[#8B5A2B]" dir={fa ? "rtl" : "ltr"}>
              {`${num(LEN_S)} ${fa ? "متر" : "m"}`}
            </span>
          </div>
        )}
        {measuredC && (
          <div className="pointer-events-none absolute" style={{ left: `${pctX(midC[0])}%`, top: `${pctY(midC[1] + 36)}%`, transform: "translate(-50%, -50%)", zIndex: 22, background: "#FFFDF5", border: "3px solid #8A9B6E", borderRadius: 999, padding: "2px 10px", animation: "pop-in .4s ease both" }} aria-hidden>
            <span className="text-[11px] font-black text-[#5C6B45]" dir={fa ? "rtl" : "ltr"}>
              {`${num(LEN_C)} ${fa ? "متر" : "m"}`}
            </span>
          </div>
        )}

        {/* odometer pill above the ruler's parking spot */}
        <div
          className="pointer-events-none absolute"
          aria-hidden
          style={{
            left: `${pctX(255)}%`,
            top: `${pctY(352)}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 26,
            background: "#FFFDF5",
            border: `3px solid ${measuring === "s" ? "#B98A4E" : measuring === "c" ? "#8A9B6E" : "#C9B280"}`,
            borderRadius: 999,
            padding: "2px 12px",
            boxShadow: measuring ? "0 0 10px rgba(255,209,84,.6)" : "none",
            opacity: solved ? 0.9 : 1,
          }}
        >
          <span ref={odoRef} className="text-xs font-black text-[#4E342E]" dir={fa ? "rtl" : "ltr"}>
            {`${num(0)} ${fa ? "متر" : "m"}`}
          </span>
        </div>

        {/* draggable snail-ruler chip */}
        <div
          ref={(el) => {
            rulerRef.current = el;
          }}
          role="button"
          aria-label={fa ? "خط‌کش اندازه‌گیری" : "measuring ruler"}
          {...(frozen ? {} : rulerDrag.bind)}
          style={{
            position: "absolute",
            left: `${pctX(255)}%`,
            top: `${pctY(412)}%`,
            width: "9%",
            minWidth: 68,
            aspectRatio: "130 / 70",
            transform: `translate(calc(-50% + ${rulerDrag.x}px), calc(-50% + ${rulerDrag.y}px))`,
            zIndex: rulerDrag.dragging ? 32 : 28,
            cursor: frozen ? "default" : rulerDrag.dragging ? "grabbing" : "grab",
            touchAction: "none",
            transition: rulerDrag.dragging ? "none" : "transform .45s cubic-bezier(.5,1.6,.4,1)",
            animation: hlRuler ? `l484-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            filter: rulerDrag.dragging ? "drop-shadow(0 8px 10px rgba(120,80,30,.4))" : "drop-shadow(0 3px 5px rgba(120,80,30,.3))",
          }}
        >
          <RulerArt />
        </div>

        {/* measuring marker */}
        <div ref={markerRef} className="pointer-events-none absolute" aria-hidden style={{ left: "-10%", top: "-10%", width: "3.4%", minWidth: 26, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, opacity: measuring ? 1 : 0, transition: measuring ? "opacity .2s ease" : "opacity .4s ease" }}>
          <svg viewBox="0 0 30 30" className="block h-full w-full">
            <circle cx="15" cy="15" r="11" fill="#FFD154" stroke="#B8860B" strokeWidth="3.5" />
            <circle cx="15" cy="15" r="4" fill="#8B5A2B" />
          </svg>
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
        <p className="text-center text-xs font-black text-[#6B4A25]" style={{ textShadow: "0 1px 2px rgba(255,251,235,.7)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "با خط‌کش هر دو مسیر را اندازه گرفتم؛ مسیر مستقیم کوتاه‌تر بود و شخصیت از آن عبور کرد."
              : "I measured both paths with the ruler; the straight one was shorter and the character took it."
            : fa
              ? "کدام مسیر کوتاه‌تر است؟"
              : "Which path is shorter?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #8B5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مسیر درست!" : "The right path!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8B5A2B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
