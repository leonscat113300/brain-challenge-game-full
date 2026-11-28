"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 192 — The Basket Is Too Far. DOCX: دانش‌آموز می‌خواهد برگه‌اش  */
/* را تحویل دهد، اما سبد دور است / سبد را به سمت دانش‌آموز بکش. Arman  */
/* holds his paper on the right; the wooden hand-in basket rests on   */
/* the far desk. Drag the BASKET next to Arman (dragging the paper is */
/* a mistake): he drops the paper in and the level solves.            */
/* ------------------------------------------------------------------ */

function BasketSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 90 80" className={`block ${className}`} style={style} aria-hidden>
      <path d="M14 30 L76 30 L68 72 Q66 76 60 76 L30 76 Q24 76 22 72 Z" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M22 40 h46 M24 52 h42 M28 64 h34" stroke="#A97142" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 30 Q45 8 60 30" fill="none" stroke="#8C5A2B" strokeWidth="4" strokeLinecap="round" />
      <rect x="10" y="26" width="70" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function PaperSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 54 68" className={`block ${className}`} style={style} aria-hidden>
      <rect x="4" y="4" width="46" height="60" rx="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M10 16 h34 M10 26 h34 M10 36 h22" stroke="#C9C3D8" strokeWidth="2.4" strokeLinecap="round" />
      <text x="27" y="56" textAnchor="middle" fontSize="12" fontWeight="900" fill="#E02B4E">
        ۲۰
      </text>
    </svg>
  );
}

export default function Level192({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [delivered, setDelivered] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const basketRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || delivered) return;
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
    const b = basketRef.current?.getBoundingClientRect();
    const z = zoneRef.current?.getBoundingClientRect();
    const hit = b && z && b.left + b.width / 2 >= z.left - 16 && b.left + b.width / 2 <= z.right + 16 && b.top + b.height / 2 >= z.top - 16 && b.top + b.height / 2 <= z.bottom + 16;
    setDrag(null);
    if (hit) {
      doneRef.current = true;
      setDelivered(true);
      sfx.unlock();
      onProgress(0.8);
      timers.current.push(setTimeout(() => sfx.chime(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1900)
      );
    } else {
      sfx.fail();
      onMistake(fa ? { fa: "سبد باید کنار آرمان برود!", en: "The basket goes next to Arman!" } : undefined);
    }
  };
  const paperTap = () => {
    if (solved || doneRef.current || delivered) return;
    sfx.fail();
    onMistake(fa ? { fa: "برگه را نکش؛ سبد را نزدیک بیار!", en: "Do not drag the paper — bring the basket!" } : undefined);
  };

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* teacher desk (far side) with the basket */}
      <div className="absolute" style={{ left: "5%", top: "6%", width: "34%" }}>
        <svg viewBox="0 0 140 70" className="block w-full" aria-hidden>
          <rect x="4" y="10" width="132" height="16" rx="8" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.2" />
          <rect x="16" y="26" width="12" height="40" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="112" y="26" width="12" height="40" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          <text x="70" y="22" textAnchor="middle" fontSize="10" fontWeight="900" fill="#3B2E5A">
            {fa ? "سبد تحویل" : "hand-in"}
          </text>
        </svg>
        {/* the basket stays on the desk until dragged; a ghost hint arrow appears */}
        {!delivered && (
          <div
            ref={basketRef}
            role="button"
            aria-label={fa ? "سبد تحویل" : "hand-in basket"}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: "18%",
              top: "-58%",
              width: "62%",
              touchAction: "none",
              zIndex: drag ? 50 : 40,
              transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: drag ? "none" : "transform .25s ease",
              animation: drag ? undefined : "bob 2.2s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <BasketSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" />
          </div>
        )}
      </div>

      {/* Arman on the right, holding his paper */}
      <div className="absolute" style={{ right: "8%", bottom: "12%", width: "20%" }}>
        <div ref={zoneRef} className="absolute" style={{ left: "-40%", bottom: "-20%", width: "170%", height: "130%" }} aria-hidden />
        <button onClick={paperTap} disabled={solved || delivered} aria-label={fa ? "برگهٔ آرمان" : "Arman's paper"} className="relative block w-full cursor-pointer">
          <svg viewBox="0 0 60 96" className="block w-full" aria-hidden>
            <rect x="20" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="33" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="15" y="30" width="30" height="36" rx="12" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="30" cy="18" r="13" fill="#F2C094" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M17 14 Q19 3 30 3 Q41 3 43 14 Q36 8 30 8 Q24 8 17 14 Z" fill="#4A2E88" />
            {delivered ? (
              <>
                <circle cx="25" cy="19" r="2.4" fill="#3B2E5A" />
                <circle cx="35" cy="19" r="2.4" fill="#3B2E5A" />
                <path d="M23 25 Q30 33 37 25" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="25" cy="19" r="2.4" fill="#3B2E5A" />
                <circle cx="35" cy="19" r="2.4" fill="#3B2E5A" />
                <path d="M25 26 Q30 30 35 26" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
              </>
            )}
          </svg>
          {!delivered && (
            <div className="absolute" style={{ right: "-4%", top: "-52%", width: "56%", transform: "rotate(8deg)" }} aria-hidden>
              <PaperSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]" style={{ animation: "bob 2.6s ease-in-out infinite" }} />
            </div>
          )}
        </button>
        {delivered && (
          <div className="absolute" style={{ left: "-46%", bottom: "6%", width: "62%", animation: "pop-in .4s ease both" }} aria-hidden>
            <BasketSvg className="w-full" />
          </div>
        )}
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "برگهٔ ۲۰ تحویل شد!" : "Paper delivered — full marks!"}</span>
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
