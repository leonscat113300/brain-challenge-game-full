"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 243 — The Winding Path. DOCX: ربات باید از یک مسیر پیچ‌درپیچ   */
/* عبور کند / مسیر را با کشیدن انگشت از نقطه شروع تا خروجی مشخص کن.    */
/* (رسم مسیر) A 6x4 maze of solid wall blocks with a winding snake     */
/* corridor and dead-end pockets. The player presses the start pad and */
/* draws with one continuous stroke; sampling checks every point       */
/* against wall rects — touching a wall flashes red, clears the line   */
/* and counts as a mistake. TWO glowing energy stars sit in side       */
/* pockets: the stroke must pass through both (live pop feedback)      */
/* before releasing inside the exit cell (stricter radius), otherwise  */
/* it is a teaching fail. Then the robot walks the drawn polyline.     */
/* Differs from Level 35 (free-form obstacle doodle): grid maze with   */
/* wall collision + the robot physically follows the drawn stroke.     */
/* ------------------------------------------------------------------ */

const VW = 920;
const VH = 620;
const COLS = 6;
const ROWS = 4;
const CW = VW / COLS;
const CH = VH / ROWS;

/** solid wall cells (col,row) — winding snake corridor with dead-end pockets */
const WALLS: Array<[number, number]> = [
  [1, 0],
  [2, 0],
  [2, 1],
  [4, 1],
  [0, 2],
  [4, 2],
  [2, 3],
];
const START = { c: 0, r: 3 };
const EXIT = { c: 5, r: 0 };

/** energy-star cells the stroke must pass through (inside side pockets) */
const STARS: Array<[number, number]> = [
  [0, 0],
  [4, 3],
];
const STAR_COLLECT_R = 64;

const starPath = (cx: number, cy: number, R: number, rin: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : rin;
    pts.push(`${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
};

const cellRect = (c: number, r: number, inset: number) => ({
  x: c * CW + inset,
  y: r * CH + inset,
  w: CW - inset * 2,
  h: CH - inset * 2,
});

const center = (c: number, r: number) => ({ x: c * CW + CW / 2, y: r * CH + CH / 2 });

interface Pt {
  x: number;
  y: number;
}

export default function Level243({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pts, setPts] = useState<Pt[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [badFlash, setBadFlash] = useState(false);
  const [walking, setWalking] = useState(false);
  const [robot, setRobot] = useState<Pt | null>(null);
  const [collected, setCollected] = useState<boolean[]>([false, false]);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const ptsRef = useRef<Pt[]>([]);
  const collectedRef = useRef<boolean[]>([false, false]);
  const walkTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const hitsWall = (p: Pt) =>
    WALLS.some(([c, r]) => {
      const q = cellRect(c, r, 12);
      return p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h;
    });

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (walkTimer.current) {
      clearInterval(walkTimer.current);
      walkTimer.current = null;
    }
  };

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1700)
    );
  };

  const failDraw = (msg: { fa: string; en: string }) => {
    sfx.fail();
    onMistake(msg);
    setBadFlash(true);
    timers.current.push(
      setTimeout(() => {
        setBadFlash(false);
        setPts([]);
        setDrawing(false);
        ptsRef.current = [];
        collectedRef.current = [false, false];
        setCollected([false, false]);
      }, 480)
    );
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || walking) return;
    const p = toLocal(e);
    if (!p) return;
    const s = center(START.c, START.r);
    const nearStart = Math.hypot(p.x - s.x, p.y - s.y) < 68;
    if (!nearStart) {
      if (ptsRef.current.length > 0) return; // ignore stray presses mid-draw
      sfx.tick();
      onMistake({
        fa: "مسیر را از نقطهٔ شروع کنار ربات آغاز کن!",
        en: "Start the path from the pad next to the robot!",
      });
      return;
    }
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    ptsRef.current = [s];
    collectedRef.current = [false, false];
    setCollected([false, false]);
    setPts([s]);
    setDrawing(true);
    sfx.tick();
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawing || solved || doneRef.current || walking) return;
    const p = toLocal(e);
    if (!p) return;
    const last = ptsRef.current[ptsRef.current.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) < 9) return;
    if (hitsWall(p)) {
      failDraw({
        fa: "خطت به دیوار خورد! مسیر باید از راهروهای خالی بگذرد.",
        en: "Your line hit a wall! The path must stay in the open corridors.",
      });
      return;
    }
    // collect the energy stars the stroke passes through (live feedback)
    STARS.forEach(([c, r], si) => {
      if (collectedRef.current[si]) return;
      const sp = center(c, r);
      if (Math.hypot(p.x - sp.x, p.y - sp.y) < STAR_COLLECT_R) {
        collectedRef.current[si] = true;
        setCollected([...collectedRef.current]);
        sfx.pop();
        onProgress(Math.min(0.6, 0.3 + collectedRef.current.filter(Boolean).length * 0.15));
      }
    });
    ptsRef.current = [...ptsRef.current, p];
    setPts(ptsRef.current);
  };

  const onUp = () => {
    if (!drawing || solved || doneRef.current || walking) return;
    setDrawing(false);
    const line = ptsRef.current;
    if (line.length < 4) {
      failDraw({
        fa: "",
        en: "The line is too short; draw from start to exit.",
      });
      return;
    }
    if (collectedRef.current.some((v) => !v)) {
      failDraw({
        fa: "ربات هنوز انرژی ندارد! هر دو ستارهٔ انرژی را در مسیر بردار.",
        en: "The robot has no power yet! Pick up both energy stars along the way.",
      });
      return;
    }
    const ex = center(EXIT.c, EXIT.r);
    const last = line[line.length - 1];
    if (Math.hypot(last.x - ex.x, last.y - ex.y) > 72) {
      failDraw({
        fa: "",
        en: "Release your finger inside the exit cell (the flag)!",
      });
      return;
    }
    // accept: robot walks the drawn polyline
    setWalking(true);
    onProgress(0.75);
    sfx.whoosh();
    let i = 0;
    walkTimer.current = setInterval(() => {
      i += 2;
      if (i >= line.length - 1) {
        if (walkTimer.current) clearInterval(walkTimer.current);
        walkTimer.current = null;
        setRobot(ex);
        timers.current.push(setTimeout(finish, 500));
        return;
      }
      setRobot(line[i]);
    }, 30);
  };

  const startP = center(START.c, START.r);
  const exitP = center(EXIT.c, EXIT.r);
  const highlight = hintPulse > 0 && !solved && !done && !walking;

  return (
    <Scene bg="linear-gradient(180deg,#E0F2F1 0%,#CFEBE6 100%)">
      {/* maze field */}
      <div
        ref={fieldRef}
        className="absolute touch-none"
        style={{ left: "5%", top: "10%", width: "90%", height: "66%", cursor: drawing ? "grabbing" : "pointer" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="img"
        aria-label={fa ? "ماز ربات؛ مسیر را از نقطهٔ شروع تا خروجی بکش و ستاره‌های انرژی را بردار" : "Robot maze; draw the path from start to exit while collecting the energy stars"}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} className="block h-full w-full">
          {/* floor tiles */}
          {Array.from({ length: ROWS }).map((_, r) =>
            Array.from({ length: COLS }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * CW + 5}
                y={r * CH + 5}
                width={CW - 10}
                height={CH - 10}
                rx={16}
                fill="#FFFFFF"
                opacity={WALLS.some(([wc, wr]) => wc === c && wr === r) ? 0 : 0.75}
                stroke="#B2DFDB"
                strokeWidth="3"
              />
            ))
          )}
          {/* wall blocks */}
          {WALLS.map(([c, r]) => {
            const q = cellRect(c, r, 2);
            return (
              <g key={`w${c}-${r}`}>
                <rect x={q.x} y={q.y} width={q.w} height={q.h} rx={18} fill="#4DB6AC" stroke="#00695C" strokeWidth="5" />
                <rect x={q.x + 14} y={q.y + 14} width={q.w - 28} height={q.h - 28} rx={12} fill="none" stroke="#00695C" strokeWidth="3" opacity="0.35" />
              </g>
            );
          })}
          {/* energy stars — the stroke must pass through both */}
          {STARS.map(([c, r], si) =>
            collected[si] ? null : (
              <g
                key={`star-${si}`}
                style={{
                  transformOrigin: `${center(c, r).x}px ${center(c, r).y}px`,
                  animation: "breathe 1.3s ease-in-out infinite",
                  filter: highlight ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                }}
              >
                <path d={starPath(center(c, r).x, center(c, r).y, 30, 13.5)} fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
              </g>
            )
          )}
          {/* start pad */}
          <g>
            <circle cx={startP.x} cy={startP.y} r={40} fill="#FFD54F" stroke="#3B2E5A" strokeWidth="5" opacity={pts.length === 0 ? 1 : 0.45} />
            <circle cx={startP.x} cy={startP.y} r={16} fill="#3B2E5A" />
            <text x={startP.x} y={startP.y + CH / 2 + 30} textAnchor="middle" fontSize="24" fontWeight="900" fill="#00695C">
              {fa ? "شروع" : "start"}
            </text>
          </g>
          {/* exit */}
          <g>
            <rect
              x={exitP.x - CW / 2 + 8}
              y={exitP.y - CH / 2 + 8}
              width={CW - 16}
              height={CH - 16}
              rx={16}
              fill={done || walking ? "#B2FF59" : "#E8F5E9"}
              stroke="#33691E"
              strokeWidth="5"
              strokeDasharray="14 10"
            />
            <path d={`M${exitP.x + 6} ${exitP.y - 44} v56`} stroke="#33691E" strokeWidth="6" strokeLinecap="round" />
            <path d={`M${exitP.x + 6} ${exitP.y - 44} h44 l-12 14 12 14 h-44 Z`} fill="#FF8A65" stroke="#33691E" strokeWidth="4" />
            <text x={exitP.x} y={exitP.y + CH / 2 + 26} textAnchor="middle" fontSize="24" fontWeight="900" fill="#33691E">
              {fa ? "خروجی" : "exit"}
            </text>
          </g>
          {/* drawn path */}
          {pts.length > 1 && (
            <polyline
              points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={badFlash ? "#EF5350" : "#3B2E5A"}
              strokeWidth="13"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="2 24"
              opacity={badFlash ? 0.95 : 0.9}
            />
          )}
          {/* walking robot */}
          {robot && (
            <g transform={`translate(${robot.x - 34} ${robot.y - 40})`}>
              <g style={{ animation: "bob .5s ease-in-out infinite" }}>
                <rect x="8" y="18" width="52" height="42" rx="12" fill="#78909C" stroke="#3B2E5A" strokeWidth="4.5" />
                <rect x="16" y="0" width="36" height="26" rx="10" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="4.5" />
                <circle cx="28" cy="13" r="5" fill="#3B2E5A" />
                <circle cx="40" cy="13" r="5" fill="#3B2E5A" />
                <path d="M34 -6 v6" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
                <circle cx="34" cy="-8" r="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
                <rect x="20" y="30" width="28" height="8" rx="4" fill="#4DB6AC" />
                <rect x="0" y="26" width="10" height="20" rx="5" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.5" />
                <rect x="58" y="26" width="10" height="20" rx="5" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.5" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* static robot waiting at start */}
      {!robot && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${(startP.x / VW) * 90 + 5}%`, top: `${(startP.y / VH) * 66 + 10}%`, width: "11%", transform: "translate(-50%,-50%)", filter: highlight ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          aria-hidden
        >
          <svg viewBox="0 0 70 66" className="block w-full">
            <rect x="8" y="18" width="52" height="42" rx="12" fill="#78909C" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="16" y="0" width="36" height="26" rx="10" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="4.5" />
            <circle cx="28" cy="13" r="5" fill="#3B2E5A" />
            <circle cx="40" cy="13" r="5" fill="#3B2E5A" />
            <path d="M34 -2 v4" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
            <circle cx="34" cy="-6" r="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="20" y="30" width="28" height="8" rx="4" fill="#4DB6AC" />
          </svg>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#4DB6AC", color: "#fff", border: "3px solid #00695C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات از مسیر تو گذشت!" : "The robot walked your path!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DB6AC", "#FFD154", "#FF8A65", "#B2FF59"][i]} stroke="#00695C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
