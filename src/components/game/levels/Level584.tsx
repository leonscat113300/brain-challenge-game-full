"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 584 — Cube-Tumble Red-to-Top Rotation. DOCX (584):            */
/* «یک مکعب رنگی داریم؛ باید رنگ قرمز را در تمام وجه‌ها به یک سمت       */
/* هدایت کنی.» solution: «مکعب را بچرخان تا وجه قرمز به سمت هدف        */
/* برود.» Mechanic: Cube-Tumble Red-to-Top Rotation (medium).          */
/* SCENE: wooden workshop bench. An isometric cube (three visible      */
/* faces: top / front-left / front-right), each face a pastel color    */
/* with its own icon (star, moon, bolt, drop, flower, heart). One      */
/* face is RED with a white star emblem. Above the cube floats a       */
/* dashed golden TARGET ring labeled «بالا» — red must reach it.       */
/* STATE: face-position model (U,D,F,R,B,L) with yaw + tumble moves.   */
/* BUTTONS (right panel): «چرخش راست» / «چرخش چپ» (yaw),               */
/* «غلتش جلو» / «غلتش عقب» (tumble). Each move plays whoosh + spins    */
/* the cube art. WRONG: any move that increases the red face's         */
/* distance from top (0=top,1=side,2=bottom) → cube shakes + toast     */
/* «قرمز دورتر شد!». Reaching red-on-top → auto win (glow + confetti). */
/* hintPulse: BFS-computed best next button (l584-hint).               */
/* DIFFERS from L531 (opposite-face spin check — static quiz) and      */
/* L548 (drag-rotate box flip): live state-machine cube with goal.     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E57373", "#FFD154", "#2FA898"];

type Pos = "U" | "D" | "F" | "R" | "B" | "L";
interface Move {
  key: string;
  label: { fa: string; en: string };
  /** where each position moves to */
  map: Record<Pos, Pos>;
  icon: React.ReactNode;
}

/** yaw right: L→F, F→R, R→B, B→L (U,D fixed); yaw left: inverse. */
const YAW_R: Record<Pos, Pos> = { U: "U", D: "D", F: "R", R: "B", B: "L", L: "F" };
const YAW_L: Record<Pos, Pos> = { U: "U", D: "D", F: "L", L: "B", B: "R", R: "F" };
/** tumble forward: U→F, F→D, D→B, B→U (L,R fixed); backward inverse. */
const TUM_F: Record<Pos, Pos> = { U: "F", F: "D", D: "B", B: "U", L: "L", R: "R" };
const TUM_B: Record<Pos, Pos> = { U: "B", B: "D", D: "F", F: "U", L: "L", R: "R" };

const MOVES: Move[] = [
  {
    key: "yawR",
    label: { fa: "چرخش راست", en: "Turn right" },
    map: YAW_R,
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path d="M4,12 a8,8 0 1 1 3,6.2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M4,10 L4,16 L10,14 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "yawL",
    label: { fa: "چرخش چپ", en: "Turn left" },
    map: YAW_L,
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path d="M20,12 a8,8 0 1 0 -3,6.2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20,10 L20,16 L14,14 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "tumF",
    label: { fa: "غلتش جلو", en: "Roll forward" },
    map: TUM_F,
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path d="M12,4 v12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M6,12 L12,20 L18,12 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "tumB",
    label: { fa: "غلتش عقب", en: "Roll back" },
    map: TUM_B,
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path d="M12,20 v-12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M6,12 L12,4 L18,12 Z" fill="currentColor" />
      </svg>
    ),
  },
];

const DIST: Record<Pos, number> = { U: 0, F: 1, R: 1, L: 1, B: 1, D: 2 };

/** face colors + icon id; index = face id. */
const FACE_COLORS = ["#E57373", "#7CB56B", "#FFB84D", "#9575CD", "#2FA898", "#F2C4D0"];
const RED = 0;

/** initial: red on the R (front-right) face → min 2 moves to top. */
const INIT: Record<Pos, number> = { U: 2, F: 1, R: 0, B: 3, L: 4, D: 5 };

const AWAY_TOAST = { fa: "قرمز دورتر شد! دوباره برگردانش.", en: "Red got farther! Bring it back." };

function bfsFirstMove(state: Record<Pos, number>): string | null {
  if (state.U === RED) return null;
  const visited = new Set<string>();
  let frontier = [{ state, path: [] as string[] }];
  for (let depth = 0; depth < 4; depth++) {
    const nextFrontier: typeof frontier = [];
    for (const node of frontier) {
      for (const m of MOVES) {
        const ns: Record<Pos, number> = {} as Record<Pos, number>;
        (Object.keys(node.state) as Pos[]).forEach((p) => {
          ns[m.map[p]] = node.state[p];
        });
        const key = (Object.keys(ns) as Pos[]).map((p) => `${p}${ns[p]}`).join("|");
        if (visited.has(key)) continue;
        visited.add(key);
        const path = [...node.path, m.key];
        if (ns.U === RED) return m.key;
        nextFrontier.push({ state: ns, path });
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

/** Isometric cube svg (viewBox 0 0 300 300): top diamond + two side quads. */
function CubeSvg({ state, spin }: { state: Record<Pos, number>; spin: boolean }) {
  const top = FACE_COLORS[state.U];
  const left = FACE_COLORS[state.F];
  const right = FACE_COLORS[state.R];
  const iconFor = (fid: number, dark: string) => {
    const c = "#FFFDF5";
    if (fid === RED) {
      return (
        <g>
          <path d="M0,-13 L3.8,-4 L13,-3.6 L5.8,2.8 L8,12 L0,6.6 L-8,12 L-5.8,2.8 L-13,-3.6 L-3.8,-4 Z" fill={c} />
        </g>
      );
    }
    if (fid === 1) {
      return (
        <g>
          <path d="M0,-11 C6,-6 6,4 0,10 C-6,4 -6,-6 0,-11" fill={c} />
        </g>
      );
    }
    if (fid === 2) {
      return <path d="M0,-11 L3,-2 L12,-1 L5,5 L7,13 L0,8 L-7,13 L-5,5 L-12,-1 L-3,-2 Z" fill={c} />;
    }
    if (fid === 3) {
      return <path d="M-2,-12 L6,-2 L1,-1 L6,10 L-5,0 L0,-1 Z" fill={c} />;
    }
    if (fid === 4) {
      return <path d="M0,-12 C7,-4 7,6 0,11 C-7,6 -7,-4 0,-12 Z M0,-6 C-4,-1 -4,4 0,7" fill={c} fillRule="evenodd" />;
    }
    return (
      <g fill={c}>
        <circle cx="0" cy="-4" r="4.5" />
        <path d="M-9,9 C-9,1 -4,-2 0,-2 C4,-2 9,1 9,9 Z" />
      </g>
    );
  };
  const dark = "rgba(0,0,0,.14)";
  return (
    <svg viewBox="0 0 300 300" width="100%" height="100%" style={{ display: "block", overflow: "visible" }} aria-hidden>
      <g style={{ animation: spin ? "l584-spin .5s ease both" : undefined, transformOrigin: "150px 170px" }}>
        {/* top face */}
        <path d="M150,52 L250,104 L150,156 L50,104 Z" fill={top} stroke="rgba(0,0,0,.28)" strokeWidth="5" strokeLinejoin="round" />
        <g transform="translate(150,104)" opacity="0.95">{iconFor(state.U, dark)}</g>
        {/* front-left face */}
        <path d="M50,104 L150,156 L150,268 L50,216 Z" fill={left} stroke="rgba(0,0,0,.28)" strokeWidth="5" strokeLinejoin="round" />
        <g transform="translate(100,182) skewY(26) scale(.92)" opacity="0.95">{iconFor(state.F, dark)}</g>
        <path d="M50,104 L150,156 L150,268 L50,216 Z" fill={dark} opacity="0.18" />
        {/* front-right face */}
        <path d="M150,156 L250,104 L250,216 L150,268 Z" fill={right} stroke="rgba(0,0,0,.28)" strokeWidth="5" strokeLinejoin="round" />
        <g transform="translate(200,182) skewY(-26) scale(.92)" opacity="0.95">{iconFor(state.R, dark)}</g>
        <path d="M150,156 L250,104 L250,216 L150,268 Z" fill="#000" opacity="0.06" />
      </g>
    </svg>
  );
}

export default function Level584({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [state, setState] = useState<Record<Pos, number>>(() => ({ ...INIT }));
  const [spin, setSpin] = useState(false);
  const [shake, setShake] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everMovedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const busyRef = useRef(false);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setShake(true);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setShake(false);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function applyMove(m: Move) {
    if (solved || celebrate || busyRef.current) return;
    if (!everMovedRef.current) {
      everMovedRef.current = true;
      onProgress(0.4);
    }
    busyRef.current = true;
    const before = DIST[Object.keys(state).find((p) => state[p] === RED) as Pos];
    const ns: Record<Pos, number> = {} as Record<Pos, number>;
    (Object.keys(state) as Pos[]).forEach((p) => {
      ns[m.map[p]] = state[p];
    });
    const after = DIST[Object.keys(ns).find((p) => ns[p] === RED) as Pos];
    sfx.whoosh();
    setSpin(true);
    timers.current.push(window.setTimeout(() => setSpin(false), 520));
    setState(ns);
    if (ns.U === RED) {
      timers.current.push(window.setTimeout(() => win(), 600));
    } else if (after > before) {
      timers.current.push(window.setTimeout(() => wrong(AWAY_TOAST), 550));
    } else {
      onProgress(0.7);
    }
    timers.current.push(window.setTimeout(() => {
      busyRef.current = false;
    }, 620));
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const hintMove = hl ? bfsFirstMove(state) : null;
  const redUp = state.U === RED;

  return (
    <Scene bg="#3A2E28">
      <style>{`
        @keyframes l584-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l584-spin { 0% { transform: rotate(0deg) scale(1); } 50% { transform: rotate(9deg) scale(1.04); } 100% { transform: rotate(0deg) scale(1); } }
        @keyframes l584-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-9px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(5px); } }
        @keyframes l584-target { 0%,100% { opacity: .5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.08); } }
        @keyframes l584-glow { 0%,100% { opacity: .25; } 50% { opacity: .6; } }
        @keyframes l584-pop { 0% { transform: scale(0); } 70% { transform: scale(1.25); } 100% { transform: scale(1); } }
      `}</style>

      {/* workshop backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#4A3A31" stroke="#8E3B46" strokeWidth="7" />
          {/* pegboard dots */}
          {Array.from({ length: 4 }, (_, r) =>
            Array.from({ length: 6 }, (_, c) => (
              <circle key={`pg${r}-${c}`} cx={660 + c * 38} cy={60 + r * 34} r="3" fill="#5E4A3E" />
            ))
          )}
          {/* bench */}
          <rect x="40" y="360" width="540" height="30" rx="8" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="4" />
          <rect x="70" y="390" width="22" height="48" rx="6" fill="#6B431F" />
          <rect x="520" y="390" width="22" height="48" rx="6" fill="#6B431F" />
          {/* glow behind cube when red on top */}
          {redUp && <circle cx="300" cy="220" r="130" fill="#E57373" opacity="0.22" style={{ animation: "l584-glow 1.6s ease-in-out infinite" }} />}
        </svg>
      </div>

      {/* target ring above cube */}
      {!celebrate && !redUp && (
        <div className="pointer-events-none absolute flex flex-col items-center" style={{ left: `${pctX(300)}%`, top: `${pctY(60)}%`, transform: "translateX(-50%)", zIndex: 16 }}>
          <div className="rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #E0A62B", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "وجه قرمز باید اینجا برود" : "The red face must go here"}
          </div>
          <svg viewBox="0 0 60 70" width="58" height="66" style={{ animation: "l584-target 1.8s ease-in-out infinite" }} aria-hidden>
            <ellipse cx="30" cy="26" rx="26" ry="14" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="8 6" />
            <path d="M22,44 L30,56 L38,44" fill="none" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* the cube */}
      <div className="absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(215)}%`, width: "30%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 20, animation: shake ? "l584-shake .55s ease both" : undefined }}>
        <CubeSvg state={state} spin={spin} />
        {redUp && !celebrate && (
          <div className="pointer-events-none absolute" style={{ top: -34, left: 0, right: 0, margin: "0 auto", width: "fit-content", animation: "l584-pop .5s ease both" }} aria-hidden>
            <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#E57373", color: "#FFFDF5", border: "2.5px solid #FFFDF5" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "قرمز به بالا رسید!" : "Red is on top!"}
            </span>
          </div>
        )}
      </div>

      {/* move buttons panel */}
      <div className="absolute flex flex-col gap-2.5" style={{ left: "63%", right: "3.5%", top: "22%", zIndex: 24 }}>
        {MOVES.map((m) => {
          const hinted = hintMove === m.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => applyMove(m)}
              disabled={frozen}
              className="flex items-center justify-center gap-2 rounded-2xl px-2 py-2.5 text-xs font-black"
              style={{
                background: hinted ? "#FFD154" : "#F6E9E5",
                color: "#3A2E28",
                border: `3px solid ${hinted ? "#E0A62B" : "#D8AFA2"}`,
                boxShadow: "0 3px 0 rgba(0,0,0,.28)",
                cursor: frozen ? "default" : "pointer",
                animation: hinted ? "l584-hint 1.1s ease-in-out infinite" : undefined,
                minHeight: 44,
              }}
              dir={fa ? "rtl" : "ltr"}
            >
              {m.icon}
              <span>{fa ? m.label.fa : m.label.en}</span>
            </button>
          );
        })}
      </div>

      {/* status chip */}
      <div className="pointer-events-none absolute" style={{ left: "63%", right: "3.5%", top: "8.5%", zIndex: 16 }}>
        <div className="rounded-2xl px-3 py-2 text-[11px] font-black text-center" style={{ background: "rgba(246,233,229,.92)", border: "3px solid #8E3B46", color: "#5E3A1C" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "وجه قرمز الان کجاست؟ فقط چرخش‌های درست!" : "Where is the red face now? Only smart rotations!"}
        </div>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "وجه قرمز ستاره‌دار، پادشاه بالای مکعب شد!"
              : "The red star face now rules the top of the cube!"
            : fa
              ? `با ${num(4, fa ? "fa" : "en")} دکمهٔ چرخش، وجه قرمز را به حلقهٔ طلایی بالای مکعب برسان.`
              : `Use the ${num(4, fa ? "fa" : "en")} rotation buttons to bring the red face to the golden ring above the cube.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رنگ قرمز به سمت هدف هدایت شد!" : "The red color reached its target!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
