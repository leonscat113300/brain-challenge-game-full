"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 182 — Jumping Over the Pit. DOCX: دانش‌آموز می‌خواهد از روی     */
/* گودال بپرد / تخته چوبی را روی گودال قرار بده تا پل ساخته شود. A    */
/* big pit separates Arman from the playground. Drag the wooden board */
/* from the wall onto the pit: it becomes a bridge, Arman walks       */
/* across and reaches the swing. Dropping the board anywhere else is  */
/* a mistake and the board returns to the wall.                       */
/* ------------------------------------------------------------------ */

function PlankSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 180 30" className={`block ${className}`} style={style} aria-hidden>
      <rect x="4" y="4" width="172" height="22" rx="7" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.2" />
      <path d="M22 12 h30 M66 14 h30 M110 12 h30 M44 20 h24 M88 20 h24" stroke="#A97142" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function ArmanSvg({ mood }: { mood: "wait" | "walk" | "happy" }) {
  return (
    <svg viewBox="0 0 60 96" className="block w-full" aria-hidden>
      <rect x="20" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="33" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="15" y="30" width="30" height="36" rx="12" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="30" cy="18" r="13" fill="#F2C094" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M17 14 Q19 3 30 3 Q41 3 43 14 Q36 8 30 8 Q24 8 17 14 Z" fill="#4A2E88" />
      {mood === "happy" ? (
        <>
          <circle cx="25" cy="19" r="2.4" fill="#3B2E5A" />
          <circle cx="35" cy="19" r="2.4" fill="#3B2E5A" />
          <path d="M23 25 Q30 33 37 25" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : mood === "walk" ? (
        <>
          <circle cx="25" cy="19" r="2.4" fill="#3B2E5A" />
          <circle cx="35" cy="19" r="2.4" fill="#3B2E5A" />
          <path d="M25 26 Q30 30 35 26" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M24 20 q3 -3 6 0 M33 20 q3 -3 6 0" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 27 Q30 24 34 27" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level182({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [bridged, setBridged] = useState(false);
  const [walking, setWalking] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const plankRef = useRef<HTMLDivElement | null>(null);
  const pitZoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || bridged) return;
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
    const p = plankRef.current?.getBoundingClientRect();
    const z = pitZoneRef.current?.getBoundingClientRect();
    const hit =
      p && z && p.left + p.width / 2 >= z.left - 20 && p.left + p.width / 2 <= z.right + 20 && p.top + p.height / 2 >= z.top - 20 && p.top + p.height / 2 <= z.bottom + 20;
    setDrag(null);
    if (hit) {
      layBridge();
    } else {
      sfx.fail();
      onMistake(fa ? { fa: "تخته باید روی گودال بگذرد!", en: "The board has to go across the pit!" } : undefined);
    }
  };

  const layBridge = () => {
    if (doneRef.current) return;
    setBridged(true);
    sfx.unlock();
    onProgress(0.5);
    timers.current.push(setTimeout(() => setWalking(true), 500));
    timers.current.push(setTimeout(() => sfx.chime(), 1400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 2100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2700)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#CBEAD0 100%)">
      {/* playground on the far left: swing + sign */}
      <div className="absolute" style={{ left: "3%", top: "16%", width: "22%" }}>
        <svg viewBox="0 0 90 130" className="block w-full" aria-hidden>
          <path d="M12 46 L45 6 L78 46" fill="none" stroke="#E07A5F" strokeWidth="6" strokeLinecap="round" />
          <path d="M12 46 v72 M78 46 v72" stroke="#B85C44" strokeWidth="6" strokeLinecap="round" />
          <path d="M32 20 v56 M58 20 v56" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="28" y="74" width="34" height="10" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" style={{ animation: "bob 2s ease-in-out infinite", transformBox: "fill-box" }} />
          <rect x="20" y="116" width="76" height="8" rx="4" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
        <div className="card-chunky mx-auto mt-1 bg-white px-2 py-1 text-center" style={{ width: "84%" }}>
          <span className="text-[10px] font-black text-[#3B2E5A]">{fa ? "زنگ تفریح ←" : "← Playground"}</span>
        </div>
      </div>

      {/* ground */}
      <svg viewBox="0 0 400 46" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "14%" }} aria-hidden>
        <rect width="400" height="46" fill="#8BC34A" />
        <path d="M0 5 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* the pit in the middle */}
      <div className="absolute" style={{ left: "38%", bottom: "10%", width: "26%", height: "18%" }}>
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
          <ellipse cx="50" cy="34" rx="46" ry="20" fill="#5A4632" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="50" cy="30" rx="40" ry="15" fill="#3B2E5A" />
          <path d="M18 26 q10 -6 20 0 M56 24 q10 -6 20 0" stroke="#5A4632" strokeWidth="3" fill="none" />
        </svg>
        {/* warning sign next to the pit */}
        <svg viewBox="0 0 30 40" className="absolute" style={{ right: "-24%", bottom: "10%", width: "22%" }} aria-hidden>
          <rect x="12" y="14" width="5" height="24" rx="2.5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2" />
          <circle cx="15" cy="10" r="9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
          <text x="15" y="14" textAnchor="middle" fontSize="11" fontWeight="900" fill="#3B2E5A">
            !
          </text>
        </svg>
        {/* drop zone over the pit */}
        <div ref={pitZoneRef} className="absolute" style={{ left: "-18%", top: "-24%", width: "136%", height: "150%" }} aria-hidden />
        {/* the bridge once placed */}
        {bridged && (
          <div className="absolute z-30" style={{ left: "-16%", top: "-30%", width: "132%", animation: "pop-in .4s ease both" }} aria-hidden>
            <PlankSvg className="w-full" />
          </div>
        )}
      </div>

      {/* Arman on the right side */}
      <div
        className="absolute"
        style={{
          right: "10%",
          bottom: "14%",
          width: "13%",
          animation: walking ? "walk-across 1.6s ease-in-out forwards" : done ? undefined : "bob 2.4s ease-in-out infinite",
        }}
      >
        <style>{`@keyframes walk-across { 0% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-30vw) translateY(-14px) rotate(-4deg); } 50% { transform: translateX(-56vw) translateY(0) rotate(4deg); } 75% { transform: translateX(-72vw) translateY(-10px) rotate(-3deg); } 100% { transform: translateX(-80vw) translateY(0) rotate(0deg); } }`}</style>
        <ArmanSvg mood={done ? "happy" : walking ? "walk" : "wait"} />
        {/* exclamation above his head while waiting */}
        {!bridged && (
          <svg viewBox="0 0 30 34" className="absolute" style={{ left: "58%", top: "-42%", width: "36%" }} aria-hidden>
            <ellipse cx="15" cy="14" rx="13" ry="12" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.4" />
            <text x="15" y="20" textAnchor="middle" fontSize="13" fontWeight="900" fill="#E02B4E">
              ?
            </text>
            <circle cx="7" cy="30" r="2.6" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        )}
      </div>

      {/* draggable wooden board leaning by the wall */}
      {!bridged && (
        <div
          ref={plankRef}
          role="button"
          aria-label={fa ? "تختهٔ چوبی" : "wooden board"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            right: "6%",
            top: "10%",
            width: "30%",
            touchAction: "none",
            zIndex: drag ? 50 : 40,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px) rotate(-8deg)` : "rotate(-24deg)",
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "breathe 2.4s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <PlankSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" />
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پل ساخته شد؛ زنگ تفریح!" : "Bridge built — recess time!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
