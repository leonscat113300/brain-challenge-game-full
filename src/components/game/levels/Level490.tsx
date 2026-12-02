"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 490 — The Broken Hourglass («ساعت شنی شکسته»). On the         */
/* clockmaker's top shelf sits a cracked hourglass, empty; 22 grains   */
/* are scattered on the floor in a loose pile. Drag the glass bowl     */
/* under the pile, then spin the wooden dial: a hidden sweeper arm     */
/* rotates with it and every 30 degrees swept flicks one grain into    */
/* the bowl. When all 22 are gathered the bowl tips, sand streams back */
/* into the lower bulb and the hourglass flows again.                  */
/* Mechanic: Rotate-Sweep Sand Collect (medium).                       */
/* SCENE: warm workshop (#2E2620); shelf+hourglass group at (450,85)   */
/* w30%; grain pile centered (450,312) spread ~190x80; bowl at         */
/* (140,372) w10%; dial at (748,372) w12%.                             */
/* INTERACTION: bowl drop checked with overElement(bowlRef, sandZone,  */
/* 42) where the invisible zone is centered (450,325) → dock + arm     */
/* fades in + dial glows; wrong drop springs back + mistake. Dial drag */
/* uses atan2 angle deltas (unwrapped); turning it without the bowl    */
/* placed → mistake. Grains are clickable → mistake.                   */
/* hintPulse: 1→glow bowl; 2→glow sand cluster; 3→glow dial.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const PILE = { x: 450, y: 312 };
const BOWL_HOME: [number, number] = [140, 372];
const BOWL_DOCK: [number, number] = [450, 358];
const DIAL = { x: 748, y: 372 };
const GRAIN_TOTAL = 22;
const SWEEP_PER_GRAIN = 30; /* degrees */
/* deterministic grain offsets around the pile center (x ±90, y -36..28) */
const GRAIN_OFFS: Array<[number, number]> = [
  [0, -36], [-34, -30], [32, -32], [-64, -18], [62, -20], [-88, -6], [86, -4],
  [-4, -14], [26, -12], [-26, -12], [4, -2], [-48, -34], [48, -36], [-70, 12],
  [72, 10], [-16, 26], [18, 24], [-40, 20], [42, 18], [0, 28], [-58, -14], [56, -12],
];

/* cracked, empty hourglass on wooden caps; lower bulb fills on pour */
function HourglassArt({ pouring }: { pouring: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="block h-full w-full" aria-hidden>
      <rect x="24" y="6" width="72" height="14" rx="6" fill="#8A5A2E" stroke="#5C3A1C" strokeWidth="3.5" />
      <rect x="24" y="130" width="72" height="14" rx="6" fill="#8A5A2E" stroke="#5C3A1C" strokeWidth="3.5" />
      <line x1="28" y1="20" x2="28" y2="130" stroke="#5C3A1C" strokeWidth="5" strokeLinecap="round" />
      <line x1="92" y1="20" x2="92" y2="130" stroke="#5C3A1C" strokeWidth="5" strokeLinecap="round" />
      {/* upper cone (empty) */}
      <path d="M 32 24 L 88 24 L 62 72 L 58 72 Z" fill="#DCEBF2" opacity="0.28" stroke="#B8CFDB" strokeWidth="3" />
      {/* crack line between the cones */}
      <path d="M 50 73 L 57 75 L 51 77 L 60 79" fill="none" stroke="#FFF6DE" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      {/* lower cone */}
      <path d="M 58 78 L 62 78 L 88 126 L 32 126 Z" fill="#DCEBF2" opacity="0.28" stroke="#B8CFDB" strokeWidth="3" />
      {/* lower bulb sand fill (grows when pouring) */}
      <g style={{ transformBox: "fill-box", transformOrigin: "50% 100%", transform: pouring ? "scaleY(1)" : "scaleY(0.03)", transition: "transform 1.5s ease .25s" }}>
        <path d="M 60 80 L 86 125 L 34 125 Z" fill="#E8B960" />
        <path d="M 60 80 L 72 104 L 60 104 Z" fill="#F6D488" opacity="0.7" />
      </g>
      {/* falling stream when pouring */}
      {pouring && (
        <g stroke="#F6D488" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 7">
          <line x1="56" y1="74" x2="56" y2="126" style={{ animation: "l490-flow .5s linear infinite" }} />
          <line x1="60" y1="74" x2="60" y2="126" style={{ animation: "l490-flow .42s linear infinite" }} />
          <line x1="64" y1="74" x2="64" y2="126" style={{ animation: "l490-flow .56s linear infinite" }} />
        </g>
      )}
      {/* glass shine */}
      <path d="M 40 30 L 52 56" stroke="#FFFFFF" strokeWidth="3" opacity="0.4" strokeLinecap="round" />
    </svg>
  );
}

/* semi-transparent glass bowl with rim highlight */
function BowlArt({ fill }: { fill: number }) {
  return (
    <svg viewBox="0 0 100 84" className="block h-full w-full" aria-hidden>
      {/* collected sand mound */}
      <g style={{ transformBox: "fill-box", transformOrigin: "50% 100%", transform: `scaleY(${Math.max(0.06, fill)})`, transition: "transform .3s ease" }}>
        <path d="M 18 50 Q 50 24 82 50 L 82 64 Q 50 76 18 64 Z" fill="#E8B960" />
      </g>
      <path d="M 8 28 Q 10 74 50 76 Q 90 74 92 28" fill="rgba(205,232,244,.3)" stroke="#9FB8C8" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 12 26 Q 50 36 88 26" fill="none" stroke="#DFF1FA" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      <path d="M 18 44 Q 24 62 36 68" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.5" strokeLinecap="round" />
    </svg>
  );
}

/* wooden rotating dial with a handle stick */
function DialArt() {
  return (
    <svg viewBox="0 0 110 110" className="block h-full w-full" aria-hidden>
      <ellipse cx="55" cy="100" rx="40" ry="7" fill="#1E1610" />
      <circle cx="55" cy="55" r="44" fill="#5C3A1C" />
      <circle cx="55" cy="55" r="36" fill="#8A5A2E" stroke="#5C3A1C" strokeWidth="3" />
      <path d="M 28 44 Q 55 30 82 44 M 26 62 Q 55 74 84 62" stroke="#5C3A1C" strokeWidth="2.5" fill="none" opacity="0.55" />
      <rect x="49" y="10" width="12" height="36" rx="6" fill="#E8A54B" stroke="#B97A2E" strokeWidth="3" />
      <circle cx="55" cy="12" r="8" fill="#FFD154" stroke="#B97A2E" strokeWidth="3" />
      <circle cx="55" cy="55" r="9" fill="#E8A54B" stroke="#B97A2E" strokeWidth="3" />
    </svg>
  );
}

/* a floor grain dot */
function GrainDot() {
  return (
    <svg viewBox="0 0 14 14" className="block h-full w-full" aria-hidden>
      <circle cx="7" cy="7" r="5.5" fill="#E8B960" stroke="#B98A3A" strokeWidth="2" />
      <circle cx="5" cy="5" r="1.6" fill="#F9DF9F" />
    </svg>
  );
}

/* flying grain: dot that glides from its floor spot into the bowl */
function FlyingGrain({ from }: { from: [number, number] }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setGo(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const to: [number, number] = [BOWL_DOCK[0], BOWL_DOCK[1] - 12];
  return (
    <div
      className="pointer-events-none absolute"
      aria-hidden
      style={{
        left: `${pctX(go ? to[0] : from[0])}%`,
        top: `${pctY(go ? to[1] : from[1])}%`,
        width: "1.6%",
        minWidth: 13,
        aspectRatio: "1 / 1",
        transform: "translate(-50%, -50%)",
        zIndex: 26,
        transition: "left .55s ease-in, top .55s ease-in, opacity .55s ease-in",
        opacity: go ? 0.15 : 1,
      }}
    >
      <GrainDot />
    </div>
  );
}

export default function Level490({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [bowlPlaced, setBowlPlaced] = useState(() => solved);
  const [pouring, setPouring] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [floorGrains, setFloorGrains] = useState<Array<{ id: number; x: number; y: number }>>(() => (solved ? [] : GRAIN_OFFS.map(([dx, dy], i) => ({ id: i, x: PILE.x + dx, y: PILE.y + dy }))));
  const [flying, setFlying] = useState<Array<{ key: number; x: number; y: number }>>([]);
  const [bowlCount, setBowlCount] = useState(() => (solved ? GRAIN_TOTAL : 0));
  const [bowlDragging, setBowlDragging] = useState(false);
  const [dialDragging, setDialDragging] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const bowlPosRef = useRef<[number, number]>(solved ? [...BOWL_DOCK] : [...BOWL_HOME]);
  const grainsRef = useRef<Array<{ id: number; x: number; y: number }>>(solved ? [] : floorGrains);
  const bowlCountRef = useRef(solved ? GRAIN_TOTAL : 0);
  const placedRef = useRef(!!solved);
  const totalRotRef = useRef(0);
  const sweptRef = useRef(0);
  const flyIdRef = useRef(0);
  const bowlDragRef = useRef({ active: false, moved: false, px: 0, py: 0, cx: 0, cy: 0 });
  const dialDragRef = useRef({ active: false, cx: 0, cy: 0, last: 0 });
  const bowlElRef = useRef<HTMLDivElement | null>(null);
  const sandZoneRef = useRef<HTMLDivElement | null>(null);
  const dialElRef = useRef<HTMLDivElement | null>(null);
  const dialKnobRef = useRef<HTMLDivElement | null>(null);
  const armRef = useRef<HTMLDivElement | null>(null);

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

  function pourSand() {
    if (winRef.current || pouring) return;
    sfx.whoosh();
    sfx.pop();
    setPouring(true);
    timers.current.push(window.setTimeout(() => winSequence(), 900));
  }

  function transferGrain() {
    const g = grainsRef.current[0];
    if (!g) return;
    grainsRef.current = grainsRef.current.slice(1);
    setFloorGrains(grainsRef.current);
    const fk = ++flyIdRef.current;
    setFlying((f) => [...f, { key: fk, x: g.x, y: g.y }]);
    timers.current.push(
      window.setTimeout(() => {
        setFlying((f) => f.filter((v) => v.key !== fk));
      }, 700),
    );
    bowlCountRef.current += 1;
    setBowlCount(bowlCountRef.current);
    sfx.tick();
    if (bowlCountRef.current >= GRAIN_TOTAL) pourSand();
  }

  function writeBowl() {
    const el = bowlElRef.current;
    if (!el) return;
    el.style.left = `${pctX(bowlPosRef.current[0])}%`;
    el.style.top = `${pctY(bowlPosRef.current[1])}%`;
  }

  function bowlDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current || placedRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    bowlDragRef.current = { active: true, moved: false, px: e.clientX, py: e.clientY, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
    setBowlDragging(true);
  }

  function bowlMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = bowlDragRef.current;
    if (!d.active) return;
    d.moved = true;
    /* the bowl's offset parent is the Scene box; logical 900x460 spans
       left 2%..98% and top 2%..84% of it (inverse of pctX/pctY) */
    const scene = bowlElRef.current?.parentElement;
    const rect = scene?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const lx = (((d.cx + (e.clientX - d.px) - rect.left) / rect.width) * 100 - 2) * (900 / 96);
    const ly = (((d.cy + (e.clientY - d.py) - rect.top) / rect.height) * 100 - 2) * (460 / 82);
    bowlPosRef.current = [Math.min(886, Math.max(14, lx)), Math.min(446, Math.max(14, ly))];
    writeBowl();
  }

  function bowlUp() {
    const d = bowlDragRef.current;
    if (!d.active) return;
    d.active = false;
    setBowlDragging(false);
    if (overElement(bowlElRef, sandZoneRef, 42)) {
      placedRef.current = true;
      bowlPosRef.current = [...BOWL_DOCK];
      writeBowl();
      setBowlPlaced(true);
      sfx.click();
      sfx.pop();
      onProgress(0.5);
    } else {
      const el = bowlElRef.current;
      if (el) el.style.transition = "left .3s ease, top .3s ease";
      bowlPosRef.current = [...BOWL_HOME];
      writeBowl();
      timers.current.push(
        window.setTimeout(() => {
          if (bowlElRef.current) bowlElRef.current.style.transition = "";
        }, 340),
      );
      if (d.moved) wrong({ fa: "کاسه را زیر تپهٔ شن بگذار!", en: "Set the bowl under the sand pile!" });
    }
  }

  function dialDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dialDragRef.current = { active: true, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, last: Math.atan2(e.clientY - rect.top - rect.height / 2, e.clientX - rect.left - rect.width / 2) };
    setDialDragging(true);
  }

  function dialMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dialDragRef.current;
    if (!d.active) return;
    const a = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
    let delta = a - d.last;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    d.last = a;
    if (!placedRef.current) {
      wrong({ fa: "اول کاسه را زیر شن‌ها بگذار!", en: "First place the bowl under the sand!" });
      return;
    }
    if (winRef.current || bowlCountRef.current >= GRAIN_TOTAL) return;
    totalRotRef.current += delta;
    sweptRef.current += (Math.abs(delta) * 180) / Math.PI;
    const deg = (totalRotRef.current * 180) / Math.PI;
    if (armRef.current) armRef.current.style.transform = `rotate(${deg}deg)`;
    if (dialKnobRef.current) dialKnobRef.current.style.transform = `rotate(${deg}deg)`;
    while (sweptRef.current >= SWEEP_PER_GRAIN) {
      sweptRef.current -= SWEEP_PER_GRAIN;
      transferGrain();
    }
  }

  function dialUp() {
    if (!dialDragRef.current.active) return;
    dialDragRef.current.active = false;
    setDialDragging(false);
  }

  function tapGrain() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "شن‌ها را با جاروی چرخان جمع کن!", en: "Collect the grains with the rotating sweeper!" });
  }

  const frozen = solved || celebrate;
  const hlBowl = hintPulse === 1 && !frozen;
  const hlSand = hintPulse === 2 && !frozen;
  const hlDial = hintPulse >= 3 && !frozen;
  const bowlFill = bowlCount / GRAIN_TOTAL;
  const grainsLeft = solved ? 0 : floorGrains.length;

  return (
    <Scene bg="#2E2620">
      <style>{`
        @keyframes l490-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l490-flow { 0% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -24; } }
        @keyframes l490-sway { 0%,100% { transform: translate(-50%, -50%) rotate(7deg); } 50% { transform: translate(-50%, -50%) rotate(3deg); } }
        @keyframes l490-ring { 0% { transform: translate(-50%,-50%) scale(.6); opacity: .9; } 100% { transform: translate(-50%,-50%) scale(1.5); opacity: 0; } }
      `}</style>

      {/* workshop scenery: wall panels, pegboard with tools, wooden floor */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2620" stroke="#4A3A2A" strokeWidth="7" />
          {/* floor */}
          <rect x="6" y="356" width="888" height="98" fill="#3E3226" />
          <path d="M 6 356 L 894 356" stroke="#5C4A32" strokeWidth="5" />
          <path d="M 130 360 L 110 452 M 320 360 L 310 452 M 510 360 L 520 452 M 700 360 L 724 452" stroke="#4A3A2A" strokeWidth="3" opacity="0.7" />
          {/* pegboard with tiny tools */}
          <rect x="60" y="60" width="150" height="110" rx="10" fill="#4A3A2A" stroke="#5C4A32" strokeWidth="4" />
          {(
            [
              [85, 85],
              [105, 85],
              [125, 85],
              [85, 105],
              [105, 105],
              [125, 105],
              [145, 105],
              [85, 125],
              [125, 125],
              [165, 125],
            ] as [number, number][]
          ).map(([hx, hy], i) => (
            <circle key={`peg${i}`} cx={hx} cy={hy} r="2.6" fill="#2E2620" />
          ))}
          <path d="M 170 92 L 196 78" stroke="#C9A876" strokeWidth="5" strokeLinecap="round" />
          <circle cx="200" cy="74" r="9" fill="none" stroke="#C9A876" strokeWidth="4" />
          <path d="M 78 152 L 78 128 L 88 128 L 88 152 Z" fill="#C9A876" />
          {/* gear decorations */}
          <circle cx="290" cy="52" r="16" fill="none" stroke="#6B5638" strokeWidth="5" />
          <circle cx="290" cy="52" r="5" fill="#6B5638" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <line key={`gr${a}`} x1={290 + 16 * Math.cos((a * Math.PI) / 180)} y1={52 + 16 * Math.sin((a * Math.PI) / 180)} x2={290 + 22 * Math.cos((a * Math.PI) / 180)} y2={52 + 22 * Math.sin((a * Math.PI) / 180)} stroke="#6B5638" strokeWidth="4" strokeLinecap="round" />
          ))}
          <circle cx="620" cy="50" r="12" fill="none" stroke="#6B5638" strokeWidth="4" />
          <circle cx="620" cy="50" r="4" fill="#6B5638" />
          {/* little shelf with jars on the right wall */}
          <rect x="700" y="120" width="150" height="10" rx="4" fill="#6B4E2E" stroke="#4E342E" strokeWidth="3" />
          <rect x="716" y="88" width="26" height="32" rx="5" fill="#8FA6B5" opacity="0.55" stroke="#9FB8C8" strokeWidth="3" />
          <rect x="752" y="94" width="22" height="26" rx="5" fill="#E8B960" opacity="0.6" stroke="#B98A3A" strokeWidth="3" />
          <rect x="786" y="86" width="28" height="34" rx="5" fill="#CE93D8" opacity="0.4" stroke="#B79ACE" strokeWidth="3" />
        </svg>
      </div>

      {/* top shelf plank + brackets */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(450)}%`, top: `${pctY(150)}%`, width: "30%", minWidth: 210, aspectRatio: "270 / 16", transform: "translate(-50%, -50%)", zIndex: 6 }}>
        <svg viewBox="0 0 270 16" className="block h-full w-full" aria-hidden>
          <rect x="0" y="2" width="270" height="12" rx="4" fill="#6B4E2E" stroke="#4E342E" strokeWidth="3" />
          <path d="M 26 14 L 40 14 L 26 4 Z" fill="#4E342E" />
          <path d="M 244 14 L 230 14 L 244 4 Z" fill="#4E342E" />
        </svg>
      </div>

      {/* the broken, empty hourglass (slightly tilted) on the shelf */}
      <div
        role="img"
        aria-label={fa ? "ساعت شنی شکسته" : "broken hourglass"}
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(92)}%`,
          width: "13%",
          minWidth: 96,
          aspectRatio: "120 / 150",
          transform: "translate(-50%, -50%) rotate(6deg)",
          zIndex: 8,
          animation: !frozen && pouring ? "l490-sway 2.2s ease-in-out infinite" : undefined,
          filter: pouring ? "drop-shadow(0 0 10px rgba(255,209,84,.6))" : "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
        }}
      >
        <HourglassArt pouring={pouring} />
      </div>

      {/* invisible drop zone for the bowl (also the sand cluster hint anchor) */}
      <div
        ref={(el) => {
          sandZoneRef.current = el;
        }}
        aria-hidden
        className="absolute"
        style={{ left: `${pctX(450)}%`, top: `${pctY(325)}%`, width: "23.5%", minWidth: 170, aspectRatio: "210 / 120", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlSand ? `l490-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
      />

      {/* sweeper arm: pivot above the pile, appears after the bowl is placed */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(450)}%`, top: `${pctY(244)}%`, width: "3.2%", minWidth: 24, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 15, opacity: bowlPlaced && !pouring ? 1 : 0, transition: "opacity .6s ease" }}>
        <svg viewBox="0 0 30 30" className="block h-full w-full">
          <circle cx="15" cy="15" r="9" fill="#5C3A1C" stroke="#C9A876" strokeWidth="3" />
          <circle cx="15" cy="15" r="3" fill="#FFD154" />
        </svg>
      </div>
      <div
        ref={(el) => {
          armRef.current = el;
        }}
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(248)}%`,
          width: "1.4%",
          minWidth: 11,
          height: "16.5%",
          transformOrigin: "50% 0%",
          transform: "rotate(0deg)",
          zIndex: 15,
          opacity: bowlPlaced && !pouring ? 0.95 : 0,
          transition: "opacity .6s ease",
          pointerEvents: "none",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#C9A876,#8A5A2E)", borderRadius: 6 }} />
        <div style={{ position: "absolute", left: "50%", bottom: "-7%", width: "340%", height: "11%", transform: "translateX(-50%)", background: "#E8B960", border: "3px solid #B98A3A", borderRadius: "6px 6px 12px 12px" }} />
      </div>

      {/* floor grains (removable state, grain-rate updates) */}
      {floorGrains.map((g) => (
        <div
          key={`gn${g.id}`}
          role="button"
          aria-label={fa ? "دانهٔ شن" : "sand grain"}
          onClick={tapGrain}
          className="absolute"
          style={{
            left: `${pctX(g.x)}%`,
            top: `${pctY(g.y)}%`,
            width: "1.7%",
            minWidth: 14,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 14,
            cursor: frozen ? "default" : "pointer",
            animation: hlSand ? `l490-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <GrainDot />
        </div>
      ))}

      {/* flying grains on their way to the bowl */}
      {flying.map((f) => (
        <FlyingGrain key={`fg${f.key}`} from={[f.x, f.y]} />
      ))}

      {/* the draggable glass bowl */}
      <div
        ref={(el) => {
          bowlElRef.current = el;
        }}
        role="button"
        aria-label={fa ? "کاسهٔ شیشه‌ای" : "glass bowl"}
        onPointerDown={bowlDown}
        onPointerMove={bowlMove}
        onPointerUp={bowlUp}
        onPointerCancel={bowlUp}
        className="absolute"
        style={{
          left: `${pctX(bowlPlaced ? BOWL_DOCK[0] : BOWL_HOME[0])}%`,
          top: `${pctY(bowlPlaced ? BOWL_DOCK[1] : BOWL_HOME[1])}%`,
          width: "10%",
          minWidth: 72,
          aspectRatio: "100 / 84",
          transform: `translate(-50%, -50%) rotate(${pouring ? -42 : 0}deg)`,
          zIndex: bowlDragging ? 30 : 24,
          cursor: frozen || bowlPlaced ? "default" : bowlDragging ? "grabbing" : "grab",
          touchAction: "none",
          transition: bowlDragging ? "none" : "left .3s ease, top .3s ease, transform .9s ease .1s",
          animation: hlBowl && !bowlPlaced ? `l490-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 3px 6px rgba(0,0,0,.3))",
        }}
      >
        <BowlArt fill={pouring ? 0 : bowlFill} />
      </div>

      {/* rotating wooden dial */}
      <div
        ref={(el) => {
          dialElRef.current = el;
        }}
        role="button"
        aria-label={fa ? `چرخانهٔ جارو، ${num(bowlCount)} از ${num(GRAIN_TOTAL)} دانه` : `sweeper dial, ${bowlCount} of ${GRAIN_TOTAL} grains`}
        onPointerDown={dialDown}
        onPointerMove={dialMove}
        onPointerUp={dialUp}
        onPointerCancel={dialUp}
        className="absolute"
        style={{
          left: `${pctX(DIAL.x)}%`,
          top: `${pctY(DIAL.y)}%`,
          width: "12%",
          minWidth: 88,
          aspectRatio: "110 / 110",
          transform: "translate(-50%, -50%)",
          zIndex: 24,
          cursor: frozen ? "default" : dialDragging ? "grabbing" : "grab",
          touchAction: "none",
          animation: hlDial ? `l490-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: bowlPlaced && !pouring ? "drop-shadow(0 0 12px rgba(255,209,84,.75))" : "drop-shadow(0 3px 6px rgba(0,0,0,.3))",
        }}
      >
        <div
          ref={(el) => {
            dialKnobRef.current = el;
          }}
          style={{ width: "100%", height: "100%", transform: "rotate(0deg)" }}
        >
          <DialArt />
        </div>
      </div>
      {bowlPlaced && !pouring && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(DIAL.x)}%`, top: `${pctY(DIAL.y)}%`, width: "13.5%", minWidth: 100, aspectRatio: "1 / 1", borderRadius: "50%", border: "3px dashed #FFD154", transform: "translate(-50%, -50%)", zIndex: 23, animation: "l490-ring 1.6s ease-out infinite" }} />
      )}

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
        <p className="text-center text-xs font-black text-[#E8C99A]" style={{ textShadow: "0 1px 3px rgba(16,10,4,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کاسه را زیر شن‌ها گذاشتم و صفحه را چرخاندم؛ همهٔ شن‌ها جمع شد و ساعت شنی دوباره جاری شد."
              : "I set the bowl beneath the sand and spun the dial; every grain was gathered and the hourglass flowed again."
            : fa
              ? "ساعت شنی شکسته و شن‌ها پخش شده‌اند."
              : "The hourglass broke and its sand scattered."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "شن‌ها جمع شد!" : "All sand collected!"}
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
