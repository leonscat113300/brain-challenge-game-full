"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 338 — Not Ready for Launch. DOCX: موشک آماده پرتاب نیست. /    */
/* باله‌های موشک را در جای خود قرار بده و دریچه سوخت را ببند.          */
/* (ترکیب اشیا) A cute rocket sits unfueled: 3 fins lie on the ground  */
/* each stamped with a marker (triangle / square / circle); the body   */
/* has 3 matching sockets near its base. Drag each fin to its          */
/* marker-matched socket → snap+click. When all 3 fins are on, the     */
/* fuel cap glows: drag around it to screw it shut — the turn counter  */
/* accumulates rotation (2 full turns = 720°). At 2 turns the cap      */
/* tightens, countdown 3-2-1 → rocket lifts off with flame → win.      */
/* Differs from L301 (fuel hose connect), L330 (fuel slider + switch)  */
/* and L323 (aim-at-angle rotation): marker-matched fin assembly plus  */
/* ACCUMULATING screw rotation and a launch payoff.                    */
/* ------------------------------------------------------------------ */

type Mark = "tri" | "square" | "circle";

const VW = 900;
const VH = 560;
const ROCKET_X = 450;
const BASE_Y = 470;
const SOCKETS: { mark: Mark; x: number; y: number }[] = [
  { mark: "tri", x: ROCKET_X - 66, y: BASE_Y - 34 },
  { mark: "square", x: ROCKET_X, y: BASE_Y - 40 },
  { mark: "circle", x: ROCKET_X + 66, y: BASE_Y - 34 },
];
const FIN_HOME: Record<Mark, { x: number; y: number }> = {
  tri: { x: 150, y: 505 },
  square: { x: 450, y: 520 },
  circle: { x: 760, y: 505 },
};
const CAP = { x: ROCKET_X + 108, y: BASE_Y - 170 };
const TURNS_NEEDED = 2; // 720 degrees
const NEEDLE_LEN = 34;

function MarkIcon({ mark, size = 18 }: { mark: Mark; size?: number }) {
  const s = size;
  if (mark === "tri") return <svg viewBox="0 0 20 20" width={s} height={s}><path d="M10 3 L17 16 L3 16 Z" fill="#B23832" /></svg>;
  if (mark === "square") return <svg viewBox="0 0 20 20" width={s} height={s}><rect x="3" y="3" width="14" height="14" rx="2" fill="#C9A227" /></svg>;
  return <svg viewBox="0 0 20 20" width={s} height={s}><circle cx="10" cy="10" r="7" fill="#3E8E52" /></svg>;
}

export default function Level338({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pos, setPos] = useState<Record<Mark, { x: number; y: number }>>({ ...FIN_HOME });
  const [fins, setFins] = useState<Partial<Record<Mark, boolean>>>({});
  const [drag, setDrag] = useState<Mark | "cap" | null>(null);
  const [turns, setTurns] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [lift, setLift] = useState(0);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastAng = useRef<number | null>(null);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finsOn = Object.keys(fins).length;
  const allFins = finsOn === 3;
  const capDone = turns >= TURNS_NEEDED;

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const launch = () => {
    doneRef.current = true;
    setCountdown(3);
    sfx.click();
    [3, 2, 1].forEach((n, i) => {
      timers.current.push(
        setTimeout(() => {
          setCountdown(n);
          sfx.tick();
        }, 400 + i * 800)
      );
    });
    timers.current.push(
      setTimeout(() => {
        setCountdown(null);
        sfx.whoosh();
        setLift(1);
      }, 2900)
    );
    timers.current.push(
      setTimeout(() => {
        sfx.sparkle();
        sfx.fanfare();
        setDone(true);
        onProgress(1);
        onSolved();
      }, 3800)
    );
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    // grab a loose fin
    for (const m of ["tri", "square", "circle"] as Mark[]) {
      if (!fins[m] && Math.hypot(p.x - pos[m].x, p.y - pos[m].y) < 62) {
        setDrag(m);
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        return;
      }
    }
    // grab the fuel cap (only after all fins)
    if (allFins && !capDone && Math.hypot(p.x - CAP.x, p.y - CAP.y) < NEEDLE_LEN + 34) {
      setDrag("cap");
      lastAng.current = Math.atan2(p.y - CAP.y, p.x - CAP.x);
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    // empty click near cap before fins → hint nudge
    if (!allFins && Math.hypot(p.x - CAP.x, p.y - CAP.y) < NEEDLE_LEN + 30) {
      sfx.tick();
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (drag === "cap") {
      const ang = Math.atan2(p.y - CAP.y, p.x - CAP.x);
      if (lastAng.current !== null) {
        let d = (ang - lastAng.current) * 180 / Math.PI;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        if (d > 0) {
          setTurns((t) => Math.min(TURNS_NEEDED, t + d / 360));
        }
      }
      lastAng.current = ang;
    } else {
      setPos((s) => ({ ...s, [drag]: { x: p.x, y: p.y } }));
    }
  };

  const onUp = () => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    lastAng.current = null;
    if (d === "cap") {
      if (capDone) {
        launch();
      } else {
        sfx.tick();
      }
      return;
    }
    const sock = SOCKETS.find((s) => s.mark === d)!;
    const near = Math.hypot(pos[d].x - sock.x, pos[d].y - sock.y) < 48;
    if (near) {
      setPos((s) => ({ ...s, [d]: { x: sock.x, y: sock.y } }));
      setFins((f) => ({ ...f, [d]: true }));
      sfx.click();
      const total = finsOn + 1;
      onProgress(0.15 + 0.35 * (total / 3));
      if (total === 3) {
        timers.current.push(setTimeout(() => sfx.unlock(), 300));
      }
    } else {
      setPos((s) => ({ ...s, [d]: { ...FIN_HOME[d] } }));
      setShake(true);
      sfx.fail();
      onMistake({
        fa: "نشانهٔ باله با سوکت نمی‌خواند؛ هم‌نشانه را پیدا کن.",
        en: "The fin's marker doesn't match the socket; find its twin.",
      });
      timers.current.push(setTimeout(() => setShake(false), 500));
    }
  };

  const hlFins = hintPulse > 0 && !allFins && !solved;
  const hlCap = hintPulse > 0 && allFins && !capDone && !solved;
  const capAngle = capDone ? 720 : turns * 360;

  return (
    <Scene bg="linear-gradient(180deg,#0B1024 0%,#1A2340 55%,#0E1528 100%)">
      {/* stars */}
      {[{ l: "6%", t: "8%" }, { l: "22%", t: "5%" }, { l: "50%", t: "9%" }, { l: "74%", t: "6%" }, { l: "91%", t: "11%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none", cursor: drag ? "grabbing" : "default", animation: shake ? "shake-hard .45s ease-in-out" : undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* ground */}
          <rect x="0" y={BASE_Y} width={VW} height={VH - BASE_Y} fill="#24314E" />
          <rect x="0" y={BASE_Y} width={VW} height="10" fill="#31415F" />

          {/* rocket */}
          <g transform={`translate(${ROCKET_X} ${BASE_Y - lift * 640})`} style={{ transition: "transform 2.2s ease-in" }}>
            {/* flame when lifting */}
            {lift > 0 && (
              <g>
                <path d="M -22 0 Q 0 90 22 0 Q 0 46 -22 0 Z" fill="#FFB74D" style={{ animation: "breathe .35s ease-in-out infinite" }} />
                <path d="M -12 0 Q 0 52 12 0 Q 0 30 -12 0 Z" fill="#FFD154" />
              </g>
            )}
            {/* body */}
            <path d={`M 0 -260 Q 44 -190 44 -60 L 44 0 L -44 0 L -44 -60 Q -44 -190 0 -260 Z`} fill="#E8EAF0" stroke="#8C99A8" strokeWidth="6" />
            {/* nose */}
            <path d="M 0 -260 Q 26 -220 34 -190 Q 0 -214 -34 -190 Q -26 -220 0 -260 Z" fill="#EF5350" stroke="#B23832" strokeWidth="5" />
            {/* window */}
            <circle cx="0" cy="-150" r="26" fill="#B3D4F0" stroke="#8C99A8" strokeWidth="6" />
            <circle cx="-8" cy="-156" r="7" fill="#fff" opacity="0.8" />
            {/* stripe */}
            <rect x="-44" y="-110" width="88" height="18" fill="#EF5350" />
            {/* sockets with markers (visible when empty) */}
            {SOCKETS.map((s, i) => {
              const filled = fins[s.mark];
              return (
                <g key={i} transform={`translate(${s.x - ROCKET_X} ${s.y - BASE_Y})`} opacity={filled ? 0 : 1}>
                  <rect x="-22" y="-22" width="44" height="44" rx="10" fill="#1B2630" stroke="#FFD154" strokeWidth="3" strokeDasharray="6 5" />
                  <g transform="translate(-9 -9)"><MarkIcon mark={s.mark} size={18} /></g>
                </g>
              );
            })}
            {/* mounted fins */}
            {(Object.keys(fins) as Mark[]).map((m) => {
              const sock = SOCKETS.find((s) => s.mark === m)!;
              const side = sock.x < ROCKET_X ? -1 : sock.x > ROCKET_X ? 1 : 0;
              return (
                <g key={m} transform={`translate(${sock.x - ROCKET_X} ${sock.y - BASE_Y})`} style={{ animation: "pop-in .3s ease both" }}>
                  {side === 0 ? (
                    <path d="M -20 22 L 0 -34 L 20 22 Z" fill="#FFB74D" stroke="#C98820" strokeWidth="4" />
                  ) : (
                    <path d={`M ${side > 0 ? -18 : 18} 22 Q ${side * 46} -6 ${side > 0 ? -14 : 14} -30 Q ${side * 40} 0 ${side > 0 ? -18 : 18} 22 Z`} fill="#FFB74D" stroke="#C98820" strokeWidth="4" />
                  )}
                  <g transform={`translate(${side === 0 ? -9 : side * 6 - 9} 2)`}><MarkIcon mark={m} size={18} /></g>
                </g>
              );
            })}
            {/* fuel cap */}
            {allFins && (
              <g transform={`translate(${CAP.x - ROCKET_X} ${CAP.y - BASE_Y})`} style={{ filter: hlCap ? "drop-shadow(0 0 14px #FFD154)" : capDone ? "drop-shadow(0 0 14px #A5D6A7)" : undefined }}>
                <circle r={NEEDLE_LEN + 6} fill="#37474F" stroke="#FFD154" strokeWidth="4" />
                <g transform={`rotate(${capAngle})`} style={{ transition: "transform .15s linear" }}>
                  <rect x="-4" y={-NEEDLE_LEN - 2} width="8" height={NEEDLE_LEN} rx="4" fill="#FFD154" />
                  <circle cy={-NEEDLE_LEN - 2} r="6" fill="#EF5350" />
                </g>
                <circle r="9" fill="#26343B" />
                {/* turn pips */}
                {[0, 1].map((i) => (
                  <circle key={i} cx={-10 + i * 20} cy={NEEDLE_LEN + 16} r="6" fill={turns >= i + 1 ? "#7FCB8F" : "#263248"} stroke="#C9A227" strokeWidth="2" />
                ))}
              </g>
            )}
          </g>

          {/* loose fins on ground */}
          {(Object.keys(fins) as Mark[]).length < 3 && (["tri", "square", "circle"] as Mark[]).filter((m) => !fins[m]).map((m) => (
            <g key={m} transform={`translate(${pos[m].x} ${pos[m].y})`} style={{ cursor: "grab", filter: hlFins ? "drop-shadow(0 0 10px #FFD154)" : undefined, transition: drag === m ? "none" : "transform .2s ease" }}>
              {/* fin shape lying flat */}
              <path d="M -34 20 Q 0 -34 34 20 Q 0 6 -34 20 Z" fill="#FFB74D" stroke="#C98820" strokeWidth="4" />
              <g transform="translate(-9 -2)"><MarkIcon mark={m} size={18} /></g>
            </g>
          ))}

          {/* countdown badge */}
          {countdown !== null && (
            <g>
              <circle cx={ROCKET_X} cy="150" r="44" fill="#FFD154" stroke="#C9A227" strokeWidth="5" style={{ animation: "pop-in .3s ease both" }} />
              <text x={ROCKET_X} y="168" textAnchor="middle" fontSize="52" fontWeight="900" fill="#4A3660">{countdown}</text>
            </g>
          )}
        </svg>
      </div>

      {/* status bar */}
      <div className="absolute z-30 flex items-center justify-center gap-3" style={{ left: 0, right: 0, bottom: "4%" }}>
        <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: allFins ? "#7FCB8F" : "#2A3A55", color: allFins ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `باله‌ها: ${finsOn}/3` : `Fins: ${finsOn}/3`}
        </span>
        <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: capDone ? "#7FCB8F" : "#2A3A55", color: capDone ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `دور پیچ: ${Math.min(TURNS_NEEDED, Math.floor(turns))}/${TURNS_NEEDED}` : `Cap turns: ${Math.min(TURNS_NEEDED, Math.floor(turns))}/${TURNS_NEEDED}`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "پرتاب موفق! موشک به آسمان رسید." : "Liftoff! The rocket reached the sky."
            : lift > 0
              ? fa ? "پرتاب!" : "Liftoff!"
              : capDone
                ? fa ? "دریچه سفت شد؛ آمادهٔ پرتاب!" : "Cap sealed; ready for launch!"
                : allFins
                  ? fa ? "درِ سوخت را دور تا دور بچرخان (۲ دور کامل)." : "Spin the fuel cap around (2 full turns)."
                  : fa ? "هر باله را به سوکت هم‌نشانه‌اش بکش." : "Drag each fin to its marker-matched socket."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پرتاب شد! 🚀" : "Launched! 🚀"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#7FCB8F", "#FFB74D"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
