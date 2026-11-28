"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 145 — Help the Ants Carry Food Home. Draw a free path with   */
/* your finger from the crumb (bottom-left) to the nest (top-right),  */
/* avoiding the stone and the puddle. A valid path turns green and    */
/* three ants march along it (SVG SMIL animateMotion) carrying the    */
/* crumb. DOCX: مسیر را از غذا تا لانه با کشیدن انگشت مشخص کن.        */
/* ------------------------------------------------------------------ */

const STONE = { x: 56, y: 36, r: 15 };
const PUDDLE = { x: 42, y: 64, r: 13 };
const CRUMB = { x: 13, y: 84, r: 9 };
const NEST = { x: 84, y: 14, r: 10 };

function CrumbSvg() {
  return (
    <svg viewBox="0 0 70 60" className="block h-full w-full" aria-hidden>
      <path d="M12 40 Q8 22 26 16 Q48 8 58 26 Q66 40 50 48 Q28 56 12 40 Z" fill="#E3A25B" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="30" cy="30" r="3" fill="#8C5A2B" />
      <circle cx="44" cy="34" r="3" fill="#8C5A2B" />
      <circle cx="36" cy="42" r="2.6" fill="#8C5A2B" />
    </svg>
  );
}

function NestSvg({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 100 86" className="block h-full w-full" aria-hidden>
      {lit && <ellipse cx="50" cy="62" rx="30" ry="20" fill="#FFD154" opacity="0.4" style={{ animation: "pulse-ring 1.6s ease-in-out infinite" }} />}
      <path d="M14 78 Q10 40 34 22 Q50 8 66 22 Q90 40 86 78 Z" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M30 56 Q50 46 70 56 M36 68 Q50 62 64 68" stroke="#8C5A2B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="50" cy="66" rx="14" ry="10" fill="#5A3A2E" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="50" cy="66" rx="9" ry="6.4" fill="#2E1D18" />
    </svg>
  );
}

/** ant art centered on origin (0,0) so animateMotion can carry it */
function AntArt({ carrying }: { carrying: boolean }) {
  return (
    <g>
      {carrying && <circle cx="0" cy="-12" r="5.6" fill="#E3A25B" stroke="#3B2E5A" strokeWidth="2.4" />}
      <circle cx="0" cy="0" r="5.4" fill="#3B2E5A" />
      <ellipse cx="0" cy="9" rx="7.6" ry="5.8" fill="#3B2E5A" />
      <circle cx="0" cy="-6.4" r="4.2" fill="#3B2E5A" />
      <path d="M-2.6 -10 Q-5.4 -14 -8 -14 M2.6 -10 Q5.4 -14 8 -14" stroke="#3B2E5A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </g>
  );
}

export default function Level145({ lang, solved, onSolved, onMistake, onProgress }: LevelProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ptsRef = useRef<Array<{ x: number; y: number }>>([]);
  const [pts, setPts] = useState<Array<{ x: number; y: number }>>([]);
  const [failed, setFailed] = useState(false);
  const [valid, setValid] = useState(false);
  const [marching, setMarching] = useState(false);
  const [lit, setLit] = useState(false);
  const drawing = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toStage = (e: React.PointerEvent) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  const hitsObstacle = (x: number, y: number) =>
    Math.hypot(x - STONE.x, y - STONE.y) < STONE.r + 2.4 || Math.hypot(x - PUDDLE.x, y - PUDDLE.y) < PUDDLE.r + 2.4;

  const failLine = () => {
    drawing.current = false;
    setFailed(true);
    sfx.fail();
    onMistake({ fa: "خط به مانع خورد! دورش بزن.", en: "Your line hit an obstacle; go around it!" });
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || marching) return;
    const p = toStage(e);
    if (Math.hypot(p.x - CRUMB.x, p.y - CRUMB.y) > CRUMB.r + 6) {
      sfx.boing();
      onMistake({ fa: "خط را از کرامب شروع کن!", en: "Start your line at the crumb!" });
      return;
    }
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drawing.current = true;
    setFailed(false);
    setValid(false);
    ptsRef.current = [p];
    setPts([p]);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const p = toStage(e);
    const arr = ptsRef.current;
    const last = arr[arr.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 1.6) return;
    if (hitsObstacle(p.x, p.y)) {
      ptsRef.current = [...arr, p];
      setPts(ptsRef.current);
      failLine();
      return;
    }
    ptsRef.current = [...arr, p];
    setPts(ptsRef.current);
  };

  const onUp = useCallback(() => {
    if (!drawing.current) return;
    drawing.current = false;
    const arr = ptsRef.current;
    const last = arr[arr.length - 1];
    if (!last) return;
    if (Math.hypot(last.x - NEST.x, last.y - NEST.y) > NEST.r + 8) {
      setFailed(true);
      sfx.boing();
      onMistake({ fa: "خط باید تا سوراخ لانه برسد!", en: "Your line must reach the nest hole!" });
      return;
    }
    setValid(true);
    onProgress(0.6);
    sfx.sparkle();
    setMarching(true);
    timers.current.push(setTimeout(() => { setLit(true); sfx.pop(); onProgress(1); }, 2400));
    timers.current.push(setTimeout(() => { sfx.fanfare(); onSolved(); }, 3400));
  }, [onMistake, onProgress, onSolved, solved]);

  const pathD = pts.length > 1 ? `M ${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")}` : "";

  return (
    <Scene bg="linear-gradient(180deg,#E7F4DE 0%,#D7EDCB 60%,#C3E0AE 100%)">
      <div
        ref={stageRef}
        className="absolute inset-0"
        style={{ touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="application"
        aria-label={lang === "fa" ? "کشیدن مسیر مورچه‌ها" : "draw the ants' path"}
      >
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {/* obstacles */}
          <circle cx={STONE.x} cy={STONE.y} r={STONE.r} fill="#B9BCC9" stroke="#3B2E5A" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <circle cx={STONE.x - 4} cy={STONE.y - 4} r="4" fill="#DDD8EA" opacity="0.7" />
          <ellipse cx={PUDDLE.x} cy={PUDDLE.y} rx={PUDDLE.r + 4} ry={PUDDLE.r - 1} fill="#9FE3E6" stroke="#3B2E5A" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <path d={`M ${PUDDLE.x - 6} ${PUDDLE.y} q 3 -2.6 6 0 q 3 2.6 6 0`} stroke="#3B2E5A" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" opacity="0.6" />

          {/* the drawn path */}
          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke={failed ? "#E85D8A" : valid ? "#4CAF50" : "#3B2E5A"}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={failed ? "4 3" : undefined}
              vectorEffect="non-scaling-stroke"
              style={failed ? { animation: "shake-hard .4s ease-in-out" } : undefined}
            />
          )}

          {/* marching ants follow the drawn path (SMIL) */}
          {marching &&
            [0, 1, 2].map((i) => (
              <g key={i} opacity={i === 0 || lit ? 1 : 0.95}>
                <AntArt carrying={i === 0} />
                <animateMotion dur="3s" begin={`${0.15 + i * 0.45}s`} fill="freeze" path={pathD} />
              </g>
            ))}
        </svg>

        {/* crumb */}
        <div className="pointer-events-none absolute w-[13%]" style={{ left: `${CRUMB.x - 6.5}%`, top: `${CRUMB.y - 5}%` }} aria-hidden>
          <CrumbSvg />
        </div>

        {/* nest */}
        <div className="pointer-events-none absolute w-[16%]" style={{ left: `${NEST.x - 8}%`, top: `${NEST.y - 6}%` }} aria-hidden>
          <NestSvg lit={lit} />
        </div>

        {/* waiting ants near the crumb */}
        {!marching &&
          [0, 1, 2].map((i) => (
            <div key={i} className="pointer-events-none absolute w-[6%]" style={{ left: `${4 + i * 6}%`, top: "64%", animation: `bob 1.8s ${i * 0.25}s ease-in-out infinite` }} aria-hidden>
              <svg viewBox="-24 -24 48 48" className="block w-full">
                <AntArt carrying={false} />
              </svg>
            </div>
          ))}

        {/* celebratory sparkles */}
        {lit &&
          [0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[4.5%]" style={{ left: `${30 + i * 16}%`, top: `${24 + i * 10}%`, animation: `star-pop .7s ${i * 0.15}s ease-out both` }} aria-hidden>
              <path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
      </div>

      {/* tiny flower markers */}
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute w-[4%]" style={{ left: `${24 + i * 22}%`, top: `${40 + i * 14}%` }} aria-hidden>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="12" cy="7" rx="3" ry="4.6" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.4" transform={`rotate(${a} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="3.4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
        </svg>
      ))}
    </Scene>
  );
}
