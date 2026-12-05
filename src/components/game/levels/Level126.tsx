"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { BiText, LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 126 — The Slipping Penguin. A 4×4 ice board: swipe anywhere   */
/* and the penguin slides in that direction until something stops it   */
/* (rocks are hard, the grid edge is hard). Sliding into a water hole  */
/* = splash + back to start; landing on the fish tile = win.           */
/* Rocks: (0,3) (3,2) — holes: (2,1) (3,3).                            */
/* Start (3,0), fish (1,3). Solution: up, right, down, right, up.      */
/* ------------------------------------------------------------------ */

type Dir = "up" | "down" | "left" | "right";

const START = { r: 3, c: 0 };
const FISH = { r: 1, c: 3 };
const ROCKS = new Set(["0,3", "3,2"]);
const HOLES = new Set(["2,1", "3,3"]);
const HOLE_CELLS: Array<{ r: number; c: number }> = [
  { r: 2, c: 1 },
  { r: 3, c: 3 },
];
const DIRS: Record<Dir, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

const SPLASH_MSG: BiText = { fa: "بلاپ! در حفرهٔ آب افتاد!", en: "Splash! He fell into the water hole!" };

const CELLS: Array<{ r: number; c: number }> = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) CELLS.push({ r, c });

function RockSvg() {
  return (
    <svg viewBox="0 0 80 60" className="block h-auto w-full" aria-hidden>
      <path
        d="M14 52 Q6 36 18 22 Q32 8 54 12 Q72 16 72 34 Q72 50 56 52 Z"
        fill="#B9B4C7"
        stroke="#3B2E5A"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M30 22 L38 34 M52 18 L48 32" fill="none" stroke="#8F8AA3" strokeWidth="3" strokeLinecap="round" />
      <circle cx="64" cy="47" r="6" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="2.8" />
    </svg>
  );
}

function HoleSvg() {
  return (
    <svg viewBox="0 0 80 60" className="block h-auto w-full" aria-hidden>
      <ellipse cx="40" cy="31" rx="31" ry="20" fill="#0F8C93" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="40" cy="31" rx="21" ry="12" fill="#0A5E66" />
      <ellipse cx="40" cy="31" rx="26" ry="15.5" fill="none" stroke="#7FE3E8" strokeWidth="2.2" opacity="0.75" />
      <ellipse cx="40" cy="31" rx="13" ry="7" fill="none" stroke="#FAFAFA" strokeWidth="1.8" opacity="0.55" />
    </svg>
  );
}

function FishTileSvg() {
  return (
    <svg viewBox="0 0 80 60" className="block h-auto w-full" aria-hidden>
      {/* bubble */}
      <circle cx="70" cy="12" r="4.5" fill="#C6ECF2" stroke="#3B2E5A" strokeWidth="2.2" />
      {/* tail */}
      <path d="M52 32 L70 18 L70 46 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {/* top fin */}
      <path d="M30 18 Q36 10 44 16 Q40 20 36 21 Z" fill="#17B0B8" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="34" cy="32" rx="22" ry="15" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.6" />
      <path d="M20 38 Q30 44 44 40" fill="none" stroke="#7FE3E8" strokeWidth="3" strokeLinecap="round" />
      {/* face */}
      <circle cx="24" cy="28" r="4.2" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="24" cy="28.6" r="1.8" fill="#3B2E5A" />
      <path d="M14 34 Q17 37 21 35" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function PenguinSvg() {
  return (
    <svg viewBox="0 0 80 92" className="block h-auto w-full" aria-hidden>
      {/* flippers */}
      <ellipse cx="12" cy="52" rx="7" ry="16" fill="#3B2E5A" transform="rotate(14 12 52)" />
      <ellipse cx="68" cy="52" rx="7" ry="16" fill="#3B2E5A" transform="rotate(-14 68 52)" />
      {/* orange feet */}
      <ellipse cx="30" cy="86" rx="8.5" ry="4" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" />
      <ellipse cx="50" cy="86" rx="8.5" ry="4" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" />
      {/* body */}
      <ellipse cx="40" cy="48" rx="28" ry="34" fill="#3B2E5A" stroke="#2A2140" strokeWidth="3" />
      <ellipse cx="40" cy="55" rx="18" ry="24" fill="#FAFAFA" />
      {/* eyes */}
      <circle cx="31" cy="30" r="6.6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="49" cy="30" r="6.6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="31.8" cy="30.8" r="2.8" fill="#3B2E5A" />
      <circle cx="49.8" cy="30.8" r="2.8" fill="#3B2E5A" />
      {/* orange beak */}
      <path d="M40 36 L46 43 L34 43 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* rosy cheeks */}
      <ellipse cx="24" cy="40" rx="4" ry="2.6" fill="#FFB3C1" />
      <ellipse cx="56" cy="40" rx="4" ry="2.6" fill="#FFB3C1" />
    </svg>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z"
        fill="#FF6B81"
        stroke="#3B2E5A"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function Level126({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pos, setPos] = useState({ ...START });
  const [splash, setSplash] = useState(false);
  const [splashCell, setSplashCell] = useState<{ r: number; c: number } | null>(null);
  const [won, setWon] = useState(false);
  const posRef = useRef({ ...START });
  const busyRef = useRef(false);
  const splashRef = useRef(false);
  const wonRef = useRef(false);
  const downRef = useRef<{ x: number; y: number } | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const slide = useCallback(
    (dir: Dir) => {
      if (solved || busyRef.current || splashRef.current || wonRef.current) return;
      busyRef.current = true;
      const [dr, dc] = DIRS[dir];
      let { r, c } = posRef.current;
      let hit: "none" | "hole" | "fish" = "none";
      for (;;) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr > 3 || nc < 0 || nc > 3) break; /* grid edge */
        if (ROCKS.has(`${nr},${nc}`)) break; /* rocks are hard: stop here */
        r = nr;
        c = nc;
        if (HOLES.has(`${r},${c}`)) {
          hit = "hole";
          break;
        }
        if (r === FISH.r && c === FISH.c) {
          hit = "fish";
          break;
        }
      }
      const moved = r !== posRef.current.r || c !== posRef.current.c;
      posRef.current = { r, c };
      setPos({ r, c });
      if (hit === "fish") {
        timers.current.push(
          setTimeout(() => {
            wonRef.current = true;
            setWon(true);
            sfx.fanfare();
            onProgress(1);
            timers.current.push(setTimeout(finish, 1100));
          }, 360)
        );
      } else if (hit === "hole") {
        timers.current.push(
          setTimeout(() => {
            splashRef.current = true;
            setSplash(true);
            setSplashCell({ r, c });
            sfx.fail();
            onMistake(SPLASH_MSG);
            timers.current.push(
              setTimeout(() => {
                splashRef.current = false;
                setSplash(false);
                setSplashCell(null);
                posRef.current = { ...START };
                setPos({ ...START });
                busyRef.current = false;
              }, 750)
            );
          }, 360)
        );
      } else {
        sfx.whoosh();
        timers.current.push(
          setTimeout(() => {
            busyRef.current = false;
          }, moved ? 400 : 120)
        );
      }
    },
    [solved, onMistake, onProgress, finish]
  );

  const handleDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (solved || busyRef.current || splashRef.current || wonRef.current) {
      downRef.current = null;
      return;
    }
    downRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const start = downRef.current;
    downRef.current = null;
    if (!start || solved || busyRef.current || splashRef.current || wonRef.current) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    slide(dir);
  };

  const handleCancel = () => {
    downRef.current = null;
  };

  const hintOn = hintPulse > 0 && !solved && !won;

  return (
    <Scene bg="linear-gradient(180deg,#DFF3FB,#C9E9F5)">
      {/* snow sparkles + drift */}
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-[7%] top-[4%] w-[6%]" aria-hidden>
        <path
          d="M12 2 L14 9.5 L21.5 12 L14 14.5 L12 22 L10 14.5 L2.5 12 L10 9.5 Z"
          fill="#FAFAFA"
          stroke="#3B2E5A"
          strokeWidth="1.6"
        />
      </svg>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-[9%] top-[6%] w-[5%] opacity-80" aria-hidden>
        <path
          d="M12 2 L14 9.5 L21.5 12 L14 14.5 L12 22 L10 14.5 L2.5 12 L10 9.5 Z"
          fill="#FAFAFA"
          stroke="#3B2E5A"
          strokeWidth="1.6"
        />
      </svg>
      <div className="pointer-events-none absolute bottom-[1%] left-1/2 z-0 w-[92%] -translate-x-1/2" aria-hidden>
        <svg viewBox="0 0 360 40" className="block h-auto w-full">
          <ellipse cx="90" cy="34" rx="110" ry="14" fill="#FAFAFA" opacity="0.7" />
          <ellipse cx="270" cy="36" rx="120" ry="12" fill="#FAFAFA" opacity="0.55" />
        </svg>
      </div>

      {/* ice board (swipe surface) */}
      <button
        type="button"
        dir="ltr"
        disabled={solved}
        onPointerDown={handleDown}
        onPointerUp={handleUp}
        onPointerCancel={handleCancel}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={lang === "fa" ? "" : ""}
        className="absolute left-1/2 top-[13%] z-10 grid aspect-square w-[78%] -translate-x-1/2 select-none grid-cols-4 grid-rows-4"
        style={{ touchAction: "none" }}
      >
        {CELLS.map(({ r, c }) => {
          const rock = ROCKS.has(`${r},${c}`);
          const isHole = HOLES.has(`${r},${c}`);
          const isFish = r === FISH.r && c === FISH.c;
          return (
            <div key={`${r}-${c}`} className="relative p-[3px]">
              <div className="relative flex h-full w-full items-center justify-center rounded-xl border-[3px] border-[#3B2E5A] bg-[#EAF6FF]">
                {rock && (
                  <div className="w-[72%]">
                    <RockSvg />
                  </div>
                )}
                {isHole && (
                  <div className="w-[84%]">
                    <HoleSvg />
                  </div>
                )}
                {isFish && (
                  <Pulse active={hintOn} className="w-[76%]">
                    <div style={{ animation: won ? "bob .8s ease-in-out infinite" : undefined }}>
                      <FishTileSvg />
                    </div>
                  </Pulse>
                )}
              </div>
            </div>
          );
        })}

        {/* the penguin (glides between cells) */}
        <div
          className="pointer-events-none absolute z-20"
          style={{
            left: `${pos.c * 25 + 12.5}%`,
            top: `${pos.r * 25 + 12.5}%`,
            width: "18%",
            transform: splash ? "translate(-50%,-50%) scale(0.15) rotate(60deg)" : "translate(-50%,-50%)",
            opacity: splash ? 0.25 : 1,
            transition: "left .35s ease-out, top .35s ease-out, transform .45s ease-in, opacity .45s ease-in",
          }}
        >
          <div style={{ animation: won ? "bob .8s .15s ease-in-out infinite" : undefined }}>
            <PenguinSvg />
          </div>
        </div>

        {/* splash droplets */}
        {splash && splashCell &&
          [
            { dx: -6, dy: -10 },
            { dx: 5, dy: -9 },
            { dx: 0, dy: 2 },
          ].map((o, i) => (
            <div
              key={i}
              className="pointer-events-none absolute z-30 w-[5%]"
              style={{
                left: `${splashCell.c * 25 + 12.5 + o.dx}%`,
                top: `${splashCell.r * 25 + 12.5 + o.dy}%`,
                animation: `drop-fall .6s ${i * 0.08}s ease-in both`,
              }}
              aria-hidden
            >
              <svg viewBox="0 0 16 20" className="block h-auto w-full">
                <path
                  d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z"
                  fill="#1EC8CF"
                  stroke="#3B2E5A"
                  strokeWidth="2"
                />
              </svg>
            </div>
          ))}
      </button>

      {/* celebration hearts */}
      {won &&
        [
          { l: "20%", t: "16%" },
          { l: "52%", t: "8%" },
          { l: "78%", t: "18%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, top: p.t, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
