"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 191 — Which Piece Completes the Wheel? DOCX: کدام شکل می‌تواند */
/* چرخ را کامل کند؟ / قطعه دایره‌ای مناسب را در قسمت خالی قرار بده.    */
/* A wagon wheel is missing a thin wedge. Three candidate pieces lie   */
/* below: the matching thin wedge (correct), a wide quarter wedge      */
/* (wrong) and a square block (wrong). Drag the right piece into the   */
/* wheel's empty slot; the wheel then spins and the cart rolls away.   */
/* ------------------------------------------------------------------ */

/** a circular sector from angle a0 to a1 (degrees, 0 = up) on radius r */
function wedgePath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const x0 = cx + r * Math.sin(rad(a0));
  const y0 = cy - r * Math.cos(rad(a0));
  const x1 = cx + r * Math.sin(rad(a1));
  const y1 = cy - r * Math.cos(rad(a1));
  return `M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

const SLOT = { a0: 28, a1: 60 }; // the missing wedge: between the 28deg and 60deg spokes

function PieceSvg({ kind }: { kind: "thin" | "wide" | "square" }) {
  if (kind === "thin") {
    return (
      <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
        <path d={wedgePath(40, 40, 32, 28, 60)} fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
        <path d={wedgePath(40, 40, 20, 28, 60)} fill="none" stroke="#E8A81C" strokeWidth="2.4" />
      </svg>
    );
  }
  if (kind === "wide") {
    return (
      <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
        <path d={wedgePath(40, 40, 32, 90, 170)} fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
      <rect x="14" y="14" width="52" height="52" rx="8" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function WheelSvg({ complete, spin }: { complete: boolean; spin: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="block h-full w-full" style={spin ? { animation: "spin 1.6s ease-out" } : undefined} aria-hidden>
      {/* spokes + rim, with the slot left empty until complete */}
      <circle cx="100" cy="100" r="88" fill="none" stroke="#3B2E5A" strokeWidth="8" />
      <circle cx="100" cy="100" r="70" fill="none" stroke="#8C5A2B" strokeWidth="5" />
      {[0, 28, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
        <line key={a} x1="100" y1="100" x2="100" y2="14" stroke="#8C5A2B" strokeWidth="4" transform={`rotate(${a} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* the missing wedge slot */}
      {!complete && <path d={wedgePath(100, 100, 88, SLOT.a0, SLOT.a1)} fill="#FFFFFF" opacity="0.85" />}
      {complete && <path d={wedgePath(100, 100, 88, SLOT.a0, SLOT.a1)} fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />}
    </svg>
  );
}

export default function Level191({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ kind: "thin" | "wide" | "square"; dx: number; dy: number } | null>(null);
  const [complete, setComplete] = useState(false);
  const [spin, setSpin] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const pieceRef = useRef<HTMLDivElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, kind: "thin" | "wide" | "square") => {
    if (solved || doneRef.current || complete) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ kind, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ kind: drag.kind, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const p = pieceRef.current?.getBoundingClientRect();
    const w = wheelRef.current?.getBoundingClientRect();
    const hit = p && w && p.left + p.width / 2 >= w.left - 10 && p.left + p.width / 2 <= w.right + 10 && p.top + p.height / 2 >= w.top - 10 && p.top + p.height / 2 <= w.bottom + 10;
    const kind = drag.kind;
    setDrag(null);
    if (hit && kind === "thin") {
      doneRef.current = true;
      setComplete(true);
      sfx.unlock();
      onProgress(0.7);
      timers.current.push(setTimeout(() => setSpin(true), 250));
      timers.current.push(setTimeout(() => sfx.chime(), 900));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2200)
      );
    } else if (hit) {
      sfx.fail();
      onMistake(fa ? { fa: "این قطعه اندازهٔ جای خالی نیست!", en: "That piece does not fit the slot!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#CBEAD0 100%)">
      {/* the cart */}
      <div className="absolute" style={{ right: "6%", bottom: "10%", width: "40%" }}>
        <svg viewBox="0 0 160 110" className="block w-full" aria-hidden>
          <rect x="10" y="18" width="120" height="46" rx="10" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="20" y="6" width="70" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M126 40 h22 l8 22 h-30 Z" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          {spin && (
            <text x="60" y="46" textAnchor="middle" fontSize="14" fontWeight="900" fill="#3B2E5A" opacity="0.5">
              ~ !
            </text>
          )}
        </svg>
      </div>

      {/* the big wheel */}
      <div ref={wheelRef} className="absolute" style={{ left: "12%", top: "8%", width: "46%", aspectRatio: "1 / 1" }}>
        <WheelSvg complete={complete} spin={spin} />
        {/* slot highlight for the hint pulse */}
        {hintPulse > 0 && !solved && !complete && (
          <svg viewBox="0 0 200 200" className="absolute inset-0 block h-full w-full" aria-hidden>
            <path d={wedgePath(100, 100, 92, SLOT.a0, SLOT.a1)} fill="none" stroke="#FFD154" strokeWidth="4" style={{ animation: "pulse-ring 1.2s ease-in-out infinite" }} />
          </svg>
        )}
      </div>

      {/* candidate pieces along the bottom */}
      {(["thin", "wide", "square"] as const).map((kind, i) => {
        const gone = complete && kind === "thin";
        const dragging = drag?.kind === kind;
        return (
          <div
            key={kind}
            ref={dragging ? pieceRef : undefined}
            role="button"
            aria-label={fa ? (kind === "thin" ? "قطعهٔ گوه‌ای باریک" : kind === "wide" ? "قطعهٔ پهن" : "قطعهٔ مربع") : `${kind} piece`}
            onPointerDown={(e) => onDown(e, kind)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: `${16 + i * 26}%`,
              bottom: "4%",
              width: "20%",
              touchAction: "none",
              zIndex: dragging ? 50 : 40,
              opacity: gone ? 0 : 1,
              pointerEvents: gone ? "none" : "auto",
              transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: dragging ? "none" : "transform .25s ease",
              animation: dragging ? undefined : `bob ${2 + i * 0.25}s ease-in-out infinite`,
              filter: hintPulse > 0 && !solved && kind === "thin" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <PieceSvg kind={kind} />
          </div>
        );
      })}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چرخ کامل شد و گاری راه افتاد!" : "Wheel fixed — the cart rolls!"}</span>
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
