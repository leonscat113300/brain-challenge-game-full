"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 492 — The Spiral Tunnel («تونل مارپیچ»). Deep space hides an   */
/* Archimedean spiral tunnel around (450,225): 2.4 turns, outer radius */
/* 175 shrinking to a 30px exit at the center, drawn as two parallel   */
/* wall strokes (#6C5A9E, w9) with a corridor half-width of ~34px. The */
/* entry mouth sits on the right side at (625,225) marked with dots    */
/* and chevrons.                                                       */
/* Mechanic: Spiral-Tunnel Steer Drag (special).                       */
/* SCENE: deep space (#131022) with twinkling stars and faint nebulae. */
/* INTERACTION: the cute rocket (w7.5%) starts at the outer mouth;     */
/* drag it — its center follows the pointer through the overlay rect   */
/* (client coords → 900x460). Each move computes (shipR, shipθ) around */
/* the center and compares against every spiral branch r(θ±2πk):       */
/* min |shipR − r(θc)| ≤ 36 → inside corridor, lastSafe is updated;    */
/* otherwise → wall hit: sfx.fail + throttled mistake + ship springs   */
/* back to the last safe spot. Releasing mid-corridor just parks the   */
/* ship (re-grabbable). Reaching shipR ≤ 34 → walls fade, the rocket   */
/* blasts out top-right with a sparkle trail, badge «از تونل گذشتی!»   */
/* → win sequence. Tapping the tunnel → gentle steer reminder.         */
/* hintPulse: 1→glow ship; 2→glow entry mouth; 3→glow center exit.     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const TAU = Math.PI * 2;
const TURNS = 2.4;
const THETA_MAX = TURNS * TAU;
const R_OUT = 175;
const R_IN = 30;
const CENTER = { x: 450, y: 225 };
const CORRIDOR_HALF = 36;
const START: [number, number] = [CENTER.x + R_OUT, CENTER.y];
const EXIT: [number, number] = [1020, -70];

const rOf = (t: number) => R_OUT - (R_OUT - R_IN) * (t / THETA_MAX);
const sPt = (t: number): [number, number] => [CENTER.x + rOf(t) * Math.cos(t), CENTER.y + rOf(t) * Math.sin(t)];

/* polyline for one tunnel wall, offset radially from the spiral */
function wallPath(offset: number): string {
  const N = 260;
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * THETA_MAX;
    const r = rOf(t) + offset;
    if (r < 2) continue;
    const [x, y] = sPt(t);
    d += `${d ? " L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d.trim();
}

/* closest distance from a polar point to any spiral branch of the corridor */
function corridorDiff(shipR: number, theta: number): number {
  const base = ((theta % TAU) + TAU) % TAU;
  let best = Infinity;
  for (let k = 0; k < 3; k++) {
    const t1 = base + k * TAU;
    if (t1 <= THETA_MAX + 1e-9) best = Math.min(best, Math.abs(shipR - rOf(t1)));
    if (k > 0) {
      const t2 = base - k * TAU;
      if (t2 >= -1e-9) best = Math.min(best, Math.abs(shipR - rOf(Math.max(0, t2))));
    }
  }
  return best;
}

function star(cx: number, cy: number, r = 5): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute flat rocket with a window and flickering flame */
function RocketArt({ thrust }: { thrust: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* flame */}
      <g opacity={thrust ? 1 : 0} style={{ transition: "opacity .2s ease" }}>
        <path d="M 42 96 Q 50 124 58 96 Z" fill="#FFB74D" style={{ transformOrigin: "50px 100px", animation: "l492-flicker .3s ease-in-out infinite" }} />
        <path d="M 45 98 Q 50 114 55 98 Z" fill="#FFE082" />
      </g>
      {/* fins */}
      <path d="M 30 62 Q 12 78 18 96 L 34 84 Z" fill="#CE93D8" stroke="#8E5AA8" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 70 62 Q 88 78 82 96 L 66 84 Z" fill="#CE93D8" stroke="#8E5AA8" strokeWidth="4" strokeLinejoin="round" />
      {/* body */}
      <path d="M 32 66 L 32 34 Q 32 10 50 6 Q 68 10 68 34 L 68 66 Q 68 88 50 96 Q 32 88 32 66 Z" fill="#E1D7F5" stroke="#6C5A9E" strokeWidth="5" />
      {/* nose */}
      <path d="M 36 24 Q 50 6 64 24 Q 50 16 36 24 Z" fill="#F48FB1" stroke="#6C5A9E" strokeWidth="4" />
      {/* window */}
      <circle cx="50" cy="46" r="12" fill="#8FD8F2" stroke="#6C5A9E" strokeWidth="4.5" />
      <circle cx="46" cy="42" r="3.5" fill="#E8FAFF" />
      {/* cheerful face on the hull */}
      <circle cx="45" cy="70" r="2.8" fill="#3A2B5F" />
      <circle cx="57" cy="70" r="2.8" fill="#3A2B5F" />
      <path d="M 45 77 Q 51 82 57 77" fill="none" stroke="#3A2B5F" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

const WALL_OUTER = wallPath(CORRIDOR_HALF - 2);
const WALL_INNER = wallPath(-(CORRIDOR_HALF - 2));
const WALL_GUIDE = wallPath(0);

export default function Level492({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [wallsGone, setWallsGone] = useState(() => solved);
  const [dragging, setDragging] = useState(false);
  const [shipShake, setShipShake] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const shipPosRef = useRef<[number, number]>(solved ? [...EXIT] : [...START]);
  const lastSafeRef = useRef<[number, number]>([...START]);
  const dragRef = useRef({ active: false });
  const shipElRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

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

  function writeShip() {
    const el = shipElRef.current;
    if (!el) return;
    el.style.left = `${pctX(shipPosRef.current[0])}%`;
    el.style.top = `${pctY(shipPosRef.current[1])}%`;
  }

  function startWin() {
    if (winRef.current) return;
    dragRef.current.active = false;
    setDragging(false);
    setWallsGone(true);
    const el = shipElRef.current;
    if (el) {
      el.style.transition = "left 1.1s ease-in, top 1.1s ease-in, opacity .9s ease .3s, transform 1.1s ease";
      el.style.transform = "translate(-50%, -50%) rotate(-24deg) scale(.78)";
      el.style.left = `${pctX(EXIT[0])}%`;
      el.style.top = `${pctY(EXIT[1])}%`;
      el.style.opacity = "0";
    }
    sfx.whoosh();
    winSequence();
  }

  function shipDown(e: React.PointerEvent<HTMLDivElement>) {
    if (solved || celebrate || winRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current.active = true;
    setDragging(true);
  }

  function shipMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active || winRef.current) return;
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    /* ship center follows the pointer through the overlay rect → 900x460
       (inverse of pctX/pctY: the inset box spans 2%..98% / 2%..84%) */
    const lx = (((e.clientX - rect.left) / rect.width) - 0.02) * (900 / 0.96);
    const ly = (((e.clientY - rect.top) / rect.height) - 0.02) * (460 / 0.82);
    const dx = lx - CENTER.x;
    const dy = ly - CENTER.y;
    const r = Math.hypot(dx, dy);
    if (r <= 34) {
      shipPosRef.current = [lx, ly];
      writeShip();
      startWin();
      return;
    }
    const diff = corridorDiff(r, Math.atan2(dy, dx));
    if (diff <= CORRIDOR_HALF) {
      lastSafeRef.current = [lx, ly];
      shipPosRef.current = [lx, ly];
      writeShip();
    } else {
      /* wall hit: shake, fail sfx + mistake, spring back to the last safe spot */
      dragRef.current.active = false;
      setDragging(false);
      const el = shipElRef.current;
      if (el) el.style.transition = "left .3s ease, top .3s ease";
      shipPosRef.current = [...lastSafeRef.current];
      writeShip();
      timers.current.push(
        window.setTimeout(() => {
          if (shipElRef.current) shipElRef.current.style.transition = "";
        }, 340),
      );
      setShipShake(true);
      timers.current.push(window.setTimeout(() => setShipShake(false), 520));
      wrong({ fa: "به دیوار تونل خوردی؛ از آخرین نقطهٔ امن ادامه بده!", en: "You hit the tunnel wall; resume from your last safe spot!" });
    }
  }

  function shipUp() {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
  }

  function tapTunnel() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "سفینه را بکش و از راهروی مارپیچ عبور بده!", en: "Drag the ship through the spiral corridor!" });
  }

  const frozen = solved || celebrate;
  const hlShip = hintPulse === 1 && !frozen;
  const hlMouth = hintPulse === 2 && !frozen;
  const hlExit = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#131022">
      <style>{`
        @keyframes l492-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l492-glowStrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(127,233,222,.6)); opacity: .7; } 50% { filter: drop-shadow(0 0 18px #7FE9DE); opacity: 1; } }
        @keyframes l492-twinkle { 0% { opacity: .2; } 100% { opacity: .95; } }
        @keyframes l492-flicker { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.25); } }
        @keyframes l492-shake { 0%,100% { transform: rotate(0deg); } 25% { transform: translate(-6px, 0) rotate(-8deg); } 75% { transform: translate(6px, 0) rotate(8deg); } }
        @keyframes l492-trail { 0% { transform: scale(0); opacity: 0; } 40% { transform: scale(1.3); opacity: 1; } 100% { transform: scale(.4); opacity: 0; } }
        @keyframes l492-pulse { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
      `}</style>

      {/* deep-space scenery */}
      <div
        ref={(el) => {
          boardRef.current = el;
        }}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}
      >
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#131022" stroke="#2E2750" strokeWidth="7" />
          <ellipse cx="180" cy="120" rx="150" ry="50" fill="#1E1838" opacity="0.5" />
          <ellipse cx="760" cy="340" rx="130" ry="46" fill="#1E1838" opacity="0.45" />
          <ellipse cx="620" cy="80" rx="90" ry="34" fill="#241C44" opacity="0.4" />
          {(
            [
              [110, 220, 4],
              [210, 400, 4],
              [330, 60, 3],
              [520, 420, 4],
              [700, 410, 3],
              [840, 200, 4],
              [860, 90, 3],
              [70, 70, 4],
              [280, 300, 3],
              [760, 150, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#E5D7F5" style={{ animation: `l492-twinkle ${1.4 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* spiral tunnel: two parallel wall strokes + entry mouth, drawn in a
          full-board overlay so the 900x460 mapping stays exact */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute" aria-hidden style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 8 }}>
        <g style={{ opacity: wallsGone ? 0 : 1, transition: "opacity 1.2s ease" }}>
          <path d={WALL_OUTER} fill="none" stroke="#6C5A9E" strokeWidth="9" strokeLinecap="round" opacity="0.95" />
          <path d={WALL_INNER} fill="none" stroke="#6C5A9E" strokeWidth="9" strokeLinecap="round" opacity="0.95" />
          {/* faint corridor guide */}
          <path d={WALL_GUIDE} fill="none" stroke="#8E7BC0" strokeWidth="2" strokeDasharray="3 12" opacity="0.4" />
          {/* entry mouth dots + chevrons (outer end lands at (625,225)) */}
          <circle cx={625 - CORRIDOR_HALF + 2} cy={225} r="6" fill="#B79ACE" />
          <circle cx={625 + CORRIDOR_HALF - 2} cy={225} r="6" fill="#B79ACE" />
          <path d="M 614 244 L 625 256 L 636 244" fill="none" stroke="#B79ACE" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 614 276 L 621 285 L 628 276" fill="none" stroke="#8E7BC0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        </g>
      </svg>

      {/* tunnel tap layer (walls + corridor area; the rocket rides above it) */}
      <div
        role="button"
        aria-label={fa ? `تونل مارپیچ، ${num(TURNS)} دور` : `spiral tunnel, ${num(TURNS)} turns`}
        onClick={tapTunnel}
        className="absolute"
        style={{ left: "50%", top: "42%", width: "44.6%", height: "74.6%", transform: "translate(-50%, -50%)", zIndex: 7, cursor: frozen ? "default" : "pointer" }}
      />

      {/* entry mouth hint anchor ring */}
      <div aria-hidden className="pointer-events-none absolute" style={{ left: `${pctX(625)}%`, top: `${pctY(225)}%`, width: "11%", minWidth: 78, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 9, border: "2.5px dashed #B79ACE", borderRadius: "50%", opacity: hlMouth ? 1 : 0.45, animation: hlMouth ? `l492-hint 1.1s ease-in-out ${hintPulse}` : undefined }} />

      {/* glowing center exit dot */}
      <div aria-hidden className="pointer-events-none absolute" style={{ left: `${pctX(CENTER.x)}%`, top: `${pctY(CENTER.y)}%`, width: "2.6%", minWidth: 20, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 9, animation: hlExit ? "l492-glowStrong 1s ease-in-out infinite" : !frozen ? "l492-pulse 2.2s ease-in-out infinite" : undefined }}>
        <svg viewBox="0 0 24 24" className="block h-full w-full">
          <circle cx="12" cy="12" r="7" fill="#7FE9DE" />
          <circle cx="12" cy="12" r="3" fill="#EAFFFC" />
        </svg>
      </div>

      {/* the cute rocket ship (center follows the pointer while dragging) */}
      <div
        ref={(el) => {
          shipElRef.current = el;
        }}
        role="button"
        aria-label={fa ? "سفینهٔ کوچک" : "little rocket ship"}
        onPointerDown={shipDown}
        onPointerMove={shipMove}
        onPointerUp={shipUp}
        onPointerCancel={shipUp}
        className="absolute"
        style={{
          left: `${pctX(solved ? EXIT[0] : START[0])}%`,
          top: `${pctY(solved ? EXIT[1] : START[1])}%`,
          width: "7.5%",
          minWidth: 56,
          aspectRatio: "100 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: dragging ? 30 : 20,
          cursor: frozen ? "default" : dragging ? "grabbing" : "grab",
          touchAction: "none",
          opacity: solved ? 0 : 1,
          transition: "opacity .4s ease",
          animation: hlShip ? `l492-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: dragging ? "drop-shadow(0 0 12px rgba(244,143,177,.8))" : "drop-shadow(0 3px 6px rgba(0,0,0,.4))",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: shipShake ? "l492-shake .45s ease" : undefined }}>
          <RocketArt thrust={dragging} />
        </div>
      </div>

      {/* sparkle trail left behind by the escaping ship */}
      {celebrate && !solved && (
        <>
          {(
            [
              [640, 168, 0],
              [730, 118, 1],
              [812, 76, 2],
              [872, 40, 3],
            ] as [number, number, number][]
          ).map(([tx, ty, i]) => (
            <svg key={`tr${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(tx)}%`, top: `${pctY(ty)}%`, width: "2.4%", minWidth: 18, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 26, animation: `l492-trail .8s ease-out ${0.25 + i * 0.22}s both` }}>
              <path d="M 8 1 L 9.6 6.4 L 15 8 L 9.6 9.6 L 8 15 L 6.4 9.6 L 1 8 L 6.4 6.4 Z" fill="#FFE082" />
            </svg>
          ))}
        </>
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
        <p className="text-center text-xs font-black text-[#B9ABD8]" style={{ textShadow: "0 1px 3px rgba(6,4,16,.9)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سفینه را با حوصله در مسیر مارپیچ هدایت کردم؛ بدون برخورد به خروجی رسید و پر زد بیرون."
              : "I steered the ship patiently along the spiral path; it reached the exit without a scratch and burst free."
            : fa
              ? "سفینه باید از یک تونل مارپیچ عبور کند."
              : "The ship must pass through a spiral tunnel."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "از تونل گذشتی!" : "Through the tunnel!"}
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
