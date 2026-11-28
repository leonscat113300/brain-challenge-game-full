"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 172 — The Teacher Can't See the Board. DOCX: معلم نمی‌تواند   */
/* نوشته روی تخته را ببیند. / عینک معلم را از روی میز بردار و به او     */
/* بده. The blackboard writing is blurry (squiggly, blurred strokes)   */
/* and the teacher squints. Drag the round glasses from the desk onto  */
/* her face: the board becomes crisp, she smiles and the level solves. */
/* Dropping the glasses anywhere else is a mistake.                    */
/* ------------------------------------------------------------------ */

export default function Level172({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number } | null>(null);
  const [worn, setWorn] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const glassesRef = useRef<HTMLDivElement | null>(null);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || worn) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragDelta({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragDelta) return;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!dragDelta) return;
    /* rects include the live transform, so the visual position is tested */
    const g = glassesRef.current?.getBoundingClientRect();
    const f = faceRef.current?.getBoundingClientRect();
    const hit =
      g && f && g.left + g.width / 2 >= f.left - 10 && g.left + g.width / 2 <= f.right + 10 && g.top + g.height / 2 >= f.top - 10 && g.top + g.height / 2 <= f.bottom + 10;
    setDragDelta(null);
    if (hit) {
      wear();
    } else {
      sfx.fail();
      onMistake(lang === "fa" ? { fa: "عینک باید روی صورت معلم برود!", en: "The glasses go on the teacher's face!" } : undefined);
    }
  };

  const wear = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setWorn(true);
    sfx.unlock();
    onProgress(0.7);
    timers.current.push(setTimeout(() => sfx.sparkle(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* blackboard (right) */}
      <div className="absolute rounded-2xl border-[6px] border-[#8C5A2B] bg-[#2E5E4E]" style={{ right: "6%", top: "6%", width: "44%", height: "38%" }}>
        {/* blurry writing → crisp after glasses */}
        <div
          className="absolute inset-0 grid place-items-center"
          style={{ filter: worn ? "none" : "blur(2.6px)", transition: "filter .8s ease" }}
        >
          <svg viewBox="0 0 160 90" className="block h-full w-full">
            <path d="M20 30 h44 M20 44 h34 M20 58 h40" stroke="#FAFAFA" strokeWidth="4.4" strokeLinecap="round" />
            <text x="86" y="52" fontSize="30" fontWeight="900" fill="#FAFAFA">
              ۲+۲
            </text>
            <text x="120" y="52" fontSize="26" fontWeight="900" fill="#FAFAFA">
              =۴
            </text>
          </svg>
        </div>
        {!worn && (
          <svg viewBox="0 0 160 90" className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden>
            <path d="M18 32 q8 -4 16 0 q8 4 16 0 M18 46 q10 4 20 0 q10 -4 20 0" stroke="#FAFAFA" strokeWidth="2" fill="none" opacity="0.5" />
          </svg>
        )}
        {worn && (
          <svg viewBox="0 0 40 40" className="absolute" style={{ right: "8%", top: "8%", width: "18%", animation: "pop-in .4s ease both" }} aria-hidden>
            <path d="M20 4 L24 16 L36 14 L26 22 L36 32 L24 28 L20 38 L16 28 L4 32 L14 22 L4 14 L16 16 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" />
          </svg>
        )}
      </div>

      {/* teacher (left) */}
      <div className="absolute" style={{ left: "4%", top: "10%", width: "42%" }}>
        <svg viewBox="0 0 160 190" className="block w-full">
          {/* body */}
          <rect x="44" y="94" width="72" height="72" rx="26" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="80" cy="106" r="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
          {/* head */}
          <circle cx="80" cy="56" r="34" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M46 50 Q50 22 80 22 Q110 22 114 50 Q100 36 80 37 Q60 36 46 50 Z" fill="#4A2E88" />
          <path d="M46 50 Q38 58 42 70 Q50 64 52 54 Z" fill="#4A2E88" />
          <path d="M114 50 Q122 58 118 70 Q110 64 108 54 Z" fill="#4A2E88" />
          {/* squinting → happy eyes */}
          {!done ? (
            <>
              <path d="M60 56 q6 -4 12 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M88 56 q6 -4 12 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M74 72 Q80 69 86 72" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="66" cy="56" r="4" fill="#3B2E5A" />
              <circle cx="94" cy="56" r="4" fill="#3B2E5A" />
              <path d="M68 72 Q80 82 92 72" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
        {/* face drop target */}
        <div ref={faceRef} className="absolute" style={{ left: "30%", top: "4%", width: "34%", height: "34%", borderRadius: "50%" }} aria-hidden />
        {/* glasses worn on face */}
        {worn && (
          <svg viewBox="0 0 90 34" className="absolute" style={{ left: "28%", top: "22%", width: "40%", zIndex: 20, animation: "pop-in .35s ease both" }} aria-hidden>
            <circle cx="24" cy="17" r="13" fill="rgba(255,255,255,0.35)" stroke="#3B2E5A" strokeWidth="3.4" />
            <circle cx="66" cy="17" r="13" fill="rgba(255,255,255,0.35)" stroke="#3B2E5A" strokeWidth="3.4" />
            <path d="M37 17 h16" stroke="#3B2E5A" strokeWidth="3.4" />
            <path d="M11 15 L2 10 M79 15 L88 10" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
      </div>

      {/* teacher desk (front-right) with glasses + apple */}
      <div className="absolute" style={{ right: "8%", bottom: "8%", width: "42%" }}>
        <svg viewBox="0 0 180 100" className="block w-full" aria-hidden>
          <rect x="6" y="34" width="168" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="24" y="48" width="44" height="40" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="112" y="48" width="44" height="40" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="46" cy="66" r="3" fill="#3B2E5A" />
          <circle cx="134" cy="66" r="3" fill="#3B2E5A" />
          <circle cx="152" cy="24" r="13" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M152 11 q2 -6 7 -8" fill="none" stroke="#8C5A2B" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {/* draggable glasses on the desk */}
        {!worn && (
          <div
            ref={glassesRef}
            role="button"
            aria-label={lang === "fa" ? "عینک معلم" : "teacher's glasses"}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: "14%",
              top: "-42%",
              width: "38%",
              touchAction: "none",
              zIndex: dragDelta ? 50 : 40,
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              transform: dragDelta ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
              transition: dragDelta ? "none" : "transform .25s ease",
              animation: dragDelta ? undefined : "bob 2s ease-in-out infinite",
            }}
          >
            <svg viewBox="0 0 90 40" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]">
              <circle cx="24" cy="20" r="14" fill="rgba(255,255,255,0.8)" stroke="#3B2E5A" strokeWidth="3.6" />
              <circle cx="66" cy="20" r="14" fill="rgba(255,255,255,0.8)" stroke="#3B2E5A" strokeWidth="3.6" />
              <path d="M38 20 h14" stroke="#3B2E5A" strokeWidth="3.6" />
              <path d="M10 17 L2 12 M80 17 L88 12" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M14 20 q10 -6 20 0 M56 20 q10 -6 20 0" stroke="#9FE3F0" strokeWidth="2.4" fill="none" opacity="0.8" />
            </svg>
          </div>
        )}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "حالا تخته را می‌بیند!" : "Now she can read the board!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "26%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
