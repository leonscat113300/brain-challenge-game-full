"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 489 — The Endless Loop («حلقهٔ بی‌پایان»). A kid with a scarf   */
/* is trapped walking a circular time loop: a rAF orbit (6s per lap)   */
/* writes his position straight to element refs (no per-frame state).  */
/* At every lap start the chamber flashes white — the "reset".         */
/* Mechanic: Loop-Interrupt Object Placement (special).                */
/* SCENE: violet loop chamber (#26182E) with faint rune marks; dashed  */
/* ring track r150 at (450,230); loop progress bar at (450,405) w34%;  */
/* golden key on a pedestal at (130,118) w7%; hidden exit door at      */
/* (795,230) w9% (opacity .12 until the loop breaks).                  */
/* INTERACTION: drag the key; drop it with its center within 150±38 of */
/* the loop center → it sticks to the ring (placedAngle stored); else  */
/* it springs back to the pedestal + mistake. When the character's     */
/* orbit angle reaches the key (±0.12 rad) the loop breaks: orbit      */
/* stops, ring cracks, the kid flashes gold, the exit door fades in    */
/* glowing, and the kid walks into it (rAF interpolation ~1.2s) while  */
/* the badge «حلقه شکست!» fires the win sequence.                       */
/* MISTAKES: tapping the kid or the progress bar → throttled toasts.   */
/* hintPulse: 1→loop bar glows; 2→key glows; 3→ring track glows.       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const TAU = Math.PI * 2;
const CENTER = { x: 450, y: 230 };
const R = 150;
const OMEGA = TAU / 6000; /* one lap = 6s */
const PEDESTAL: [number, number] = [130, 100];
const DOOR = { x: 795, y: 230 };
const KEY_SOLVED: [number, number] = [CENTER.x + R * Math.cos(2.4), CENTER.y + R * Math.sin(2.4)];
const CRACK_AT = [0.5, 1.7, 2.9, 4.1, 5.3];

/* kid with a fluttery scarf */
function KidArt() {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      {/* scarf tail */}
      <path d="M 24 52 Q 8 56 4 70 Q 14 66 24 62 Z" fill="#E57373" className="block" style={{ transformOrigin: "24px 56px", animation: "l489-scarf 1.1s ease-in-out infinite" }} />
      {/* head */}
      <circle cx="45" cy="30" r="22" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="4" />
      <path d="M 30 18 Q 45 6 60 18 Q 52 12 45 13 Q 38 12 30 18 Z" fill="#6D4C41" />
      <circle cx="38" cy="30" r="3.6" fill="#4E342E" />
      <circle cx="52" cy="30" r="3.6" fill="#4E342E" />
      <path d="M 39 39 Q 45 44 51 39" fill="none" stroke="#4E342E" strokeWidth="2.6" strokeLinecap="round" />
      {/* scarf around neck */}
      <path d="M 28 50 Q 45 60 62 50 L 62 58 Q 45 68 28 58 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="2" />
      {/* body */}
      <rect x="30" y="60" width="30" height="34" rx="13" fill="#7CB56B" stroke="#4E7E43" strokeWidth="3.5" />
      {/* legs */}
      <rect x="33" y="92" width="9" height="20" rx="4" fill="#5C4033" />
      <rect x="48" y="92" width="9" height="20" rx="4" fill="#5C4033" />
      <rect x="29" y="110" width="15" height="8" rx="3.5" fill="#3E2723" />
      <rect x="46" y="110" width="15" height="8" rx="3.5" fill="#3E2723" />
    </svg>
  );
}

/* golden key */
function KeyArt() {
  return (
    <svg viewBox="0 0 90 60" className="block h-full w-full" aria-hidden>
      <circle cx="22" cy="30" r="14" fill="#FFD154" stroke="#C68A1B" strokeWidth="5" />
      <circle cx="22" cy="30" r="6" fill="#FFF3D6" stroke="#C68A1B" strokeWidth="3" />
      <rect x="34" y="25" width="42" height="10" rx="5" fill="#FFD154" stroke="#C68A1B" strokeWidth="3.5" />
      <rect x="62" y="35" width="7" height="12" rx="3" fill="#FFD154" stroke="#C68A1B" strokeWidth="3" />
      <rect x="72" y="35" width="7" height="9" rx="3" fill="#FFD154" stroke="#C68A1B" strokeWidth="3" />
      <circle cx="17" cy="24" r="4" fill="#FFFDF0" opacity="0.85" />
    </svg>
  );
}

/* little stone pedestal */
function PedestalArt() {
  return (
    <svg viewBox="0 0 90 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="45" cy="72" rx="32" ry="7" fill="#1C1126" />
      <rect x="26" y="30" width="38" height="42" rx="8" fill="#3A2B5F" stroke="#B79ACE" strokeWidth="3.5" />
      <rect x="18" y="20" width="54" height="14" rx="6" fill="#4A3B6B" stroke="#B79ACE" strokeWidth="3.5" />
      <path d="M 30 40 L 30 64 M 45 40 L 45 64 M 60 40 L 60 64" stroke="#B79ACE" strokeWidth="2.5" opacity="0.5" />
    </svg>
  );
}

/* exit door: glowing arch that was always there, unseen */
function DoorArt() {
  return (
    <svg viewBox="0 0 90 140" className="block h-full w-full" aria-hidden>
      <path d="M 12 136 L 12 56 Q 45 10 78 56 L 78 136 Z" fill="#12081C" stroke="#B79ACE" strokeWidth="5" />
      <path d="M 22 132 L 22 60 Q 45 26 68 60 L 68 132 Z" fill="#2A1B3D" />
      <circle cx="45" cy="86" r="9" fill="#FFD154" opacity="0.85" />
      <rect x="43" y="92" width="4" height="18" rx="2" fill="#FFD154" opacity="0.85" />
    </svg>
  );
}

const polar = (a: number): [number, number] => [CENTER.x + R * Math.cos(a), CENTER.y + R * Math.sin(a)];

export default function Level489({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [broken, setBroken] = useState(() => solved);
  const [charGone, setCharGone] = useState(() => solved);
  const [keyPlaced, setKeyPlaced] = useState(() => solved);
  const [keyDropPos, setKeyDropPos] = useState<[number, number] | null>(() => (solved ? [...KEY_SOLVED] : null));
  const [lap, setLap] = useState(0);
  const [flash, setFlash] = useState(false);
  const [keyDragging, setKeyDragging] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const angRef = useRef(0);
  const lapRef = useRef(0);
  const placedAngleRef = useRef<number | null>(null);
  const brokenRef = useRef(false);
  const keyPosRef = useRef<[number, number]>(solved ? KEY_SOLVED : [...PEDESTAL]);
  const rafRef = useRef<number | null>(null);
  const walkRafRef = useRef<number | null>(null);
  const dragRef = useRef({ active: false, moved: false, px: 0, py: 0, cx: 0, cy: 0 });
  const charElRef = useRef<HTMLDivElement | null>(null);
  const keyElRef = useRef<HTMLDivElement | null>(null);
  const barFillRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (walkRafRef.current !== null) window.cancelAnimationFrame(walkRafRef.current);
    };
  }, []);

  function placeChar(el: HTMLDivElement | null, pos: [number, number]) {
    if (!el) return;
    el.style.left = `${pctX(pos[0])}%`;
    el.style.top = `${pctY(pos[1])}%`;
  }

  function stopOrbit() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function stopWalk() {
    if (walkRafRef.current !== null) {
      window.cancelAnimationFrame(walkRafRef.current);
      walkRafRef.current = null;
    }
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

  function startDoorWalk() {
    const [sx, sy] = polar(angRef.current);
    const t0 = performance.now();
    const DUR = 1200;
    const walk = (t: number) => {
      const p = Math.min(1, (t - t0) / DUR);
      const e = p * p * (3 - 2 * p);
      placeChar(charElRef.current, [sx + (DOOR.x - sx) * e, sy + (DOOR.y - sy) * e]);
      if (p < 1) {
        walkRafRef.current = window.requestAnimationFrame(walk);
        timers.current.push(walkRafRef.current);
        if (timers.current.length > 8) timers.current.shift();
      } else {
        walkRafRef.current = null;
        setCharGone(true);
      }
    };
    walkRafRef.current = window.requestAnimationFrame(walk);
    timers.current.push(walkRafRef.current);
  }

  function breakLoop() {
    if (brokenRef.current) return;
    brokenRef.current = true;
    stopOrbit();
    setBroken(true);
    sfx.boing();
    sfx.whoosh();
    startDoorWalk();
    winSequence();
    timers.current.push(window.setTimeout(() => stopWalk(), 1750));
  }

  /* the endless orbit: angle grows forever; laps trigger the white reset flash;
     if the kid reaches the placed key angle the loop breaks */
  useEffect(() => {
    if (solved) return;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      const na = angRef.current + dt * OMEGA;
      const lap = Math.floor(na / TAU);
      if (lap > lapRef.current) {
        lapRef.current = lap;
        setLap(lap);
        setFlash(true);
      }
      const pa = placedAngleRef.current;
      if (pa !== null && !brokenRef.current) {
        const diff = Math.abs(Math.atan2(Math.sin(na - pa), Math.cos(na - pa)));
        if (diff < 0.12) {
          angRef.current = na;
          breakLoop();
          return;
        }
      }
      angRef.current = na;
      placeChar(charElRef.current, polar(na));
      if (barFillRef.current) barFillRef.current.style.width = `${((na % TAU) / TAU) * 100}%`;
      rafRef.current = window.requestAnimationFrame(loop);
      timers.current.push(rafRef.current);
      if (timers.current.length > 8) timers.current.shift();
    };
    rafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(rafRef.current);
    lapRef.current = Math.floor(angRef.current / TAU);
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

  function writeKey() {
    const el = keyElRef.current;
    if (!el) return;
    el.style.left = `${pctX(keyPosRef.current[0])}%`;
    el.style.top = `${pctY(keyPosRef.current[1])}%`;
  }

  function keyDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = { active: true, moved: false, px: e.clientX, py: e.clientY, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
    setKeyDragging(true);
  }

  function keyMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d.active) return;
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    d.moved = true;
    const lx = ((d.cx + (e.clientX - d.px) - rect.left) / rect.width) * 900;
    const ly = ((d.cy + (e.clientY - d.py) - rect.top) / rect.height) * 460;
    keyPosRef.current = [Math.min(886, Math.max(14, lx)), Math.min(446, Math.max(14, ly))];
    writeKey();
  }

  function keyUp() {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    setKeyDragging(false);
    const [lx, ly] = keyPosRef.current;
    const dist = Math.hypot(lx - CENTER.x, ly - CENTER.y);
    if (dist >= R - 38 && dist <= R + 38) {
      const a = Math.atan2(ly - CENTER.y, lx - CENTER.x);
      placedAngleRef.current = a;
      keyPosRef.current = polar(a);
      writeKey();
      setKeyDropPos([...keyPosRef.current]);
      setKeyPlaced(true);
      sfx.click();
      onProgress(0.5);
    } else {
      const el = keyElRef.current;
      if (el) el.style.transition = "left .3s ease, top .3s ease";
      keyPosRef.current = [...PEDESTAL];
      writeKey();
      timers.current.push(
        window.setTimeout(() => {
          if (keyElRef.current) keyElRef.current.style.transition = "";
        }, 340),
      );
      if (d.moved) wrong({ fa: "کلید را روی مسیر حلقه بگذار!", en: "Put the key on the loop's path!" });
    }
  }

  function tapKid() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "او در چرخه است؛ چیزی سر راهش بگذار!", en: "They're stuck in the cycle; put something in their path!" });
  }

  function tapBar() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "نوار فقط پیشرفت حلقه را نشان می‌دهد.", en: "The bar only shows loop progress." });
  }

  const frozen = solved || celebrate;
  const [c0x, c0y] = polar(0);
  const hlBar = hintPulse === 1 && !frozen;
  const hlKey = hintPulse === 2 && !frozen;
  const hlRing = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#26182E">
      <style>{`
        @keyframes l489-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l489-flash { 0% { opacity: .85; } 100% { opacity: 0; } }
        @keyframes l489-bob { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
        @keyframes l489-gold { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l489-scarf { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-9deg); } }
        @keyframes l489-crack { 0% { opacity: 0; } 100% { opacity: .95; } }
        @keyframes l489-twinkle { 0% { opacity: .15; } 100% { opacity: .8; } }
      `}</style>

      {/* chamber scenery with faint rune marks */}
      <div
        ref={(el) => {
          boardRef.current = el;
        }}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}
      >
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#26182E" stroke="#3A2B5F" strokeWidth="7" />
          <g opacity="0.16" stroke="#B79ACE" fill="none" strokeWidth="3" strokeLinecap="round">
            <circle cx="120" cy="90" r="18" />
            <path d="M 108 90 L 132 90 M 120 78 L 120 102" />
            <path d="M 760 70 L 784 110 L 736 110 Z" />
            <path d="M 770 380 Q 784 362 798 380 Q 784 398 770 380 Z" />
            <path d="M 96 366 L 118 402 L 74 402 Z" />
            <path d="M 300 40 L 330 40 M 315 28 L 315 52" />
            <path d="M 600 424 L 640 424 M 620 412 L 620 436" />
          </g>
        </svg>
      </div>

      {/* ring track overlay + cracks */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute" aria-hidden style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 5, animation: hlRing ? `l489-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <circle cx={CENTER.x} cy={CENTER.y} r={R} fill="none" stroke="#B79ACE" strokeWidth="4" strokeDasharray="12 10" opacity={broken ? 0.16 : 0.85} style={{ transition: "opacity .8s ease" }} />
        {broken && (
          <g stroke="#F3E3FF" strokeWidth="5" strokeLinecap="round" fill="none" style={{ animation: "l489-crack .5s ease both" }}>
            {CRACK_AT.map((a, i) => {
              const x1 = CENTER.x + (R - 22) * Math.cos(a);
              const y1 = CENTER.y + (R - 22) * Math.sin(a);
              const xm = CENTER.x + R * Math.cos(a) + 7 * Math.cos(a + Math.PI / 2) * (i % 2 === 0 ? 1 : -1);
              const ym = CENTER.y + R * Math.sin(a) + 7 * Math.sin(a + Math.PI / 2) * (i % 2 === 0 ? 1 : -1);
              const x2 = CENTER.x + (R + 22) * Math.cos(a);
              const y2 = CENTER.y + (R + 22) * Math.sin(a);
              return <path key={`ck${i}`} d={`M ${x1} ${y1} L ${xm} ${ym} L ${x2} ${y2}`} />;
            })}
          </g>
        )}
        {keyPlaced && !broken && keyDropPos && (
          <circle cx={keyDropPos[0]} cy={keyDropPos[1]} r="9" fill="#FFD154" opacity="0.35" />
        )}
      </svg>

      {/* hidden exit door */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "در خروجی" : "exit door"}
        style={{
          left: `${pctX(DOOR.x)}%`,
          top: `${pctY(DOOR.y)}%`,
          width: "9%",
          minWidth: 64,
          aspectRatio: "90 / 140",
          transform: "translate(-50%, -50%)",
          zIndex: 8,
          opacity: broken ? 1 : 0.12,
          filter: broken ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : "none",
          transition: "opacity .7s ease, filter .7s ease",
        }}
      >
        <DoorArt />
      </div>

      {/* pedestal with the golden key */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(130)}%`, top: `${pctY(126)}%`, width: "7%", minWidth: 50, aspectRatio: "90 / 80", transform: "translate(-50%, -50%)", zIndex: 9 }}>
        <PedestalArt />
      </div>
      <div
        ref={(el) => {
          keyElRef.current = el;
        }}
        role="button"
        aria-label={fa ? "کلید طلایی" : "golden key"}
        onPointerDown={keyDown}
        onPointerMove={keyMove}
        onPointerUp={keyUp}
        onPointerCancel={keyUp}
        onClick={(e) => e.stopPropagation()}
        className="absolute"
        style={{
          left: `${pctX(keyDropPos ? keyDropPos[0] : PEDESTAL[0])}%`,
          top: `${pctY(keyDropPos ? keyDropPos[1] : PEDESTAL[1])}%`,
          width: "7%",
          minWidth: 48,
          aspectRatio: "90 / 60",
          transform: `translate(-50%, -50%) scale(${keyDragging ? 1.12 : 1})`,
          zIndex: keyDragging ? 32 : 22,
          cursor: frozen ? "default" : keyDragging ? "grabbing" : "grab",
          touchAction: "none",
          animation: hlKey ? `l489-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: keyPlaced || keyDragging ? "drop-shadow(0 0 8px rgba(255,209,84,.75))" : "drop-shadow(0 3px 5px rgba(0,0,0,.35))",
        }}
      >
        <KeyArt />
      </div>

      {/* the trapped kid (position driven by rAF via refs) */}
      <div
        ref={(el) => {
          charElRef.current = el;
        }}
        role="button"
        aria-label={fa ? "شخصیت گرفتار در حلقه" : "kid trapped in the loop"}
        onClick={tapKid}
        className="absolute"
        style={{
          left: `${pctX(c0x)}%`,
          top: `${pctY(c0y)}%`,
          width: "7.5%",
          minWidth: 54,
          aspectRatio: "90 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen ? "default" : "pointer",
          opacity: charGone ? 0 : 1,
          transition: "opacity .6s ease",
          filter: "drop-shadow(0 3px 5px rgba(0,0,0,.4))",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            animation: !charGone ? "l489-bob .6s ease-in-out infinite" : undefined,
            ...(broken && !charGone ? { animation: "l489-bob .5s ease-in-out infinite, l489-gold 1.2s ease-in-out infinite" } : {}),
          }}
        >
          <KidArt />
        </div>
      </div>

      {/* loop progress bar */}
      <div
        role="img"
        aria-label={fa ? `نوار پیشرفت حلقه، دور ${num(lap + 1)}` : `loop progress bar, lap ${lap + 1}`}
        onClick={tapBar}
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(405)}%`,
          width: "34%",
          minWidth: 226,
          transform: "translate(-50%, -50%)",
          zIndex: 24,
          background: "rgba(42,27,61,.9)",
          border: "3px solid #B79ACE",
          borderRadius: 999,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 12px",
          cursor: frozen ? "default" : "pointer",
          animation: hlBar ? `l489-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          boxShadow: "0 3px 6px rgba(0,0,0,.35)",
        }}
      >
        <span className="text-[10px] font-black text-[#D9C7F0]" dir={fa ? "rtl" : "ltr"} style={{ whiteSpace: "nowrap" }}>
          {fa ? "حلقه" : "Loop"}
        </span>
        <div style={{ position: "relative", flex: 1, height: "48%", background: "#1C1126", borderRadius: 999, overflow: "hidden" }}>
          <div
            ref={(el) => {
              barFillRef.current = el;
            }}
            style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: solved ? "100%" : "0%", background: "linear-gradient(90deg,#7E5FA8,#B79ACE)", borderRadius: 999 }}
          />
        </div>
      </div>

      {/* lap reset flash */}
      {flash && !broken && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: 0, right: 0, top: 0, bottom: 0, background: "#FFFFFF", zIndex: 28, animation: "l489-flash .26s ease forwards" }} onAnimationEnd={() => setFlash(false)} />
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
        <p className="text-center text-xs font-black text-[#D9C7F0]" style={{ textShadow: "0 1px 3px rgba(12,4,24,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کلید را پیش از ری‌ست سر راه شخصیت گذاشتم؛ در چرخهٔ بعد کلید را برداشت و حلقه شکست."
              : "I placed the key in the character's path before the reset; next cycle they grabbed it and the loop broke."
            : fa
              ? "شخصیت در یک حلقه زمانی گرفتار شده است."
              : "The character is trapped in a time loop."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "حلقه شکست!" : "The loop broke!"}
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
