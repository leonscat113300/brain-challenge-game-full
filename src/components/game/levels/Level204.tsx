"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 204 — The Stuck Robot. DOCX: ربات نمی‌تواند حرکت کند / ترکیب  */
/* اشیا. A wheel lies detached on the floor; the robot balances on a   */
/* bare axle and wobbles. Drag the wheel onto the axle (±20px) → it    */
/* pops into place and the robot rolls away happily. Tapping the       */
/* robot is a mistake.                                                 */
/* ------------------------------------------------------------------ */

function RobotSvg({ rolling, hint }: { rolling: boolean; hint: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="block w-full" aria-hidden>
      {/* antenna */}
      <line x1="60" y1="14" x2="60" y2="28" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="10" r="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" style={{ animation: rolling ? "breathe .8s ease-in-out infinite" : undefined }} />
      {/* head */}
      <rect x="30" y="28" width="60" height="44" rx="16" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.2" />
      <circle cx="47" cy="48" r="7" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="73" cy="48" r="7" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="47" cy="48" r="2.6" fill="#3B2E5A" />
      <circle cx="73" cy="48" r="2.6" fill="#3B2E5A" />
      {/* smile when rolling */}
      {rolling ? (
        <path d="M50 60 q10 8 20 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M52 62 q8 -5 16 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      )}
      {/* body */}
      <rect x="34" y="74" width="52" height="42" rx="14" fill="#FF8A65" stroke="#3B2E5A" strokeWidth="3.2" />
      <rect x="46" y="84" width="28" height="16" rx="6" fill="#FFE0B2" stroke="#3B2E5A" strokeWidth="2.4" />
      {/* arms */}
      <rect x="14" y="80" width="16" height="10" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.8" />
      <rect x="90" y="80" width="16" height="10" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.8" />
      {/* legs + axle stub */}
      <rect x="42" y="116" width="10" height="14" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.8" />
      <rect x="68" y="116" width="10" height="14" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.8" />
      <circle cx="47" cy="134" r="5" fill="#546E7A" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="73" cy="134" r={rolling ? 13 : 5} fill={rolling ? "#FFD154" : "#546E7A"} stroke="#3B2E5A" strokeWidth="2.6" style={{ transition: "r .35s cubic-bezier(.34,1.56,.64,1), fill .3s ease" }} />
      {/* empty axle highlight before solving */}
      {!rolling && hint && <circle cx="73" cy="134" r="10" fill="none" stroke="#FFD154" strokeWidth="3" strokeDasharray="4 4" />}
    </svg>
  );
}

function WheelSvg() {
  return (
    <svg viewBox="0 0 64 64" className="block w-full" aria-hidden>
      <circle cx="32" cy="32" r="27" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.2" />
      <circle cx="32" cy="32" r="13" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
      {[0, 72, 144, 216, 288].map((a) => (
        <line
          key={a}
          x1="32"
          y1="32"
          x2={32 + 22 * Math.cos((a * Math.PI) / 180)}
          y2={32 + 22 * Math.sin((a * Math.PI) / 180)}
          stroke="#3B2E5A"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export default function Level204({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [attached, setAttached] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [done, setDone] = useState(false);
  const [robotShake, setRobotShake] = useState(false);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const axleRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const tapRobot = () => {
    if (solved || doneRef.current || attached) return;
    sfx.boing();
    setRobotShake(true);
    timers.current.push(setTimeout(() => setRobotShake(false), 600));
    onMistake({ fa: "ربات چرخ ندارد! اول چرخ را پیدا و وصل کن.", en: "The robot has no wheel! Find and attach it first." });
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || attached) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const w = wheelRef.current?.getBoundingClientRect();
    const a = axleRef.current?.getBoundingClientRect();
    const hit = w && a && w.left + w.width / 2 >= a.left - 20 && w.left + w.width / 2 <= a.right + 20 && w.top + w.height / 2 >= a.top - 20 && w.top + w.height / 2 <= a.bottom + 20;
    setDrag(null);
    if (hit) {
      doneRef.current = true;
      setAttached(true);
      sfx.unlock();
      onProgress(0.55);
      timers.current.push(
        setTimeout(() => {
          setRolling(true);
          sfx.chime();
          onProgress(0.9);
        }, 700)
      );
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2200)
      );
    } else {
      sfx.fail();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FDEBDD 0%,#F2E1D5 100%)">
      {/* workbench backdrop */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "10%" }} aria-hidden>
        <rect width="400" height="60" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* robot (decoy tap / rides away when rolling) — wrapper keeps the axle
          drop zone locked to the robot's empty wheel hub */}
      <div className="absolute" style={{ left: "14%", top: "12%", width: "30%" }}>
        <button
          onClick={tapRobot}
          disabled={solved || attached}
          aria-label={fa ? "ربات" : "robot"}
          className="relative block w-full cursor-pointer"
          style={{
            animation: robotShake ? "shake-hard .5s ease" : rolling ? undefined : "wobble 2.4s ease-in-out infinite",
            transform: rolling ? "translateX(115%) rotate(4deg)" : undefined,
            transition: "transform 1.6s ease-in-out",
            zIndex: 20,
          }}
        >
          <RobotSvg rolling={rolling} hint={hintPulse > 0 && !solved} />
          {!attached && (
            <span className="absolute top-0 right-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
              {fa ? "چرخم کجاست؟" : "where is my wheel?"}
            </span>
          )}
        </button>
        {/* axle drop zone — centered on the empty hub (cx 60.8%, cy 89.3% of the robot) */}
        <div ref={axleRef} className="absolute" style={{ left: "45%", top: "80%", width: "32%", height: "19%", pointerEvents: "none" }} aria-hidden />
      </div>

      {/* detached wheel — drag to the axle */}
      {!attached && (
        <div
          ref={wheelRef}
          role="button"
          aria-label={fa ? "چرخ جداشده" : "detached wheel"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            right: "12%",
            bottom: "10%",
            width: "17%",
            touchAction: "none",
            zIndex: drag ? 50 : 30,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "bob 2.4s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <WheelSvg />
        </div>
      )}

      {/* toolbox decoration */}
      <div className="absolute" style={{ right: "4%", top: "8%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 80 60" className="block w-full">
          <rect x="6" y="18" width="68" height="38" rx="10" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M26 18 q14 -12 28 0" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="32" y="30" width="16" height="8" rx="4" fill="#FFF3E0" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات راه افتاد!" : "The robot rolls again!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
