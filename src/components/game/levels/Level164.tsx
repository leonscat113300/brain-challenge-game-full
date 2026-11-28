"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 164 — Which Shape Is Different? DOCX: کدام شکل با بقیه        */
/* متفاوت است؟ / شکلی را انتخاب کن که تعداد ضلع‌هایش با بقیه فرق دارد. */
/* Four chalk shapes on a green blackboard: square, rectangle,        */
/* diamond (all 4 sides) and a triangle (3 sides). Tap the triangle.  */
/* ------------------------------------------------------------------ */

type ShapeKind = "square" | "rectangle" | "diamond" | "triangle";

const SHAPES: { kind: ShapeKind; sides: number }[] = [
  { kind: "square", sides: 4 },
  { kind: "rectangle", sides: 4 },
  { kind: "diamond", sides: 4 },
  { kind: "triangle", sides: 3 },
];

function ShapeSvg({ kind, win, dead, shake }: { kind: ShapeKind; win: boolean; dead: boolean; shake: boolean }) {
  const stroke = { stroke: "#FAFAFA", strokeWidth: 5, strokeLinejoin: "round" as const, fill: "rgba(255,255,255,0.08)" };
  return (
    <svg viewBox="0 0 100 100" className="block w-full" style={shake ? { animation: "shake-hard .4s ease-in-out" } : undefined}>
      {kind === "square" && <rect x="22" y="22" width="56" height="56" rx="8" {...stroke} />}
      {kind === "rectangle" && <rect x="12" y="30" width="76" height="40" rx="8" {...stroke} />}
      {kind === "diamond" && <path d="M50 16 L84 50 L50 84 L16 50 Z" {...stroke} />}
      {kind === "triangle" && <path d="M50 18 L86 78 L14 78 Z" {...stroke} />}
      {/* chalk face */}
      <g opacity={dead ? 0.25 : 1} style={{ transition: "opacity .3s ease" }}>
        <circle cx="42" cy="47" r="3.4" fill={win ? "#FFD154" : "#FAFAFA"} />
        <circle cx="58" cy="47" r="3.4" fill={win ? "#FFD154" : "#FAFAFA"} />
        {win ? (
          <path d="M40 58 Q50 68 60 58" fill="none" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" />
        ) : (
          <path d="M42 60 Q50 55 58 60" fill="none" stroke="#FAFAFA" strokeWidth="3.4" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

export default function Level164({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<ShapeKind | null>(null);
  const [shakeOf, setShakeOf] = useState<ShapeKind | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = (kind: ShapeKind) => {
    if (solved || doneRef.current) return;
    if (kind === "triangle") {
      doneRef.current = true;
      setPicked("triangle");
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.fanfare(), 500));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1500)
      );
    } else {
      sfx.pop();
      setShakeOf(kind);
      timers.current.push(setTimeout(() => setShakeOf(null), 450));
      onMistake(lang === "fa" ? { fa: "این شکل هم ۴ ضلع دارد!", en: "This shape has 4 sides too!" } : undefined);
    }
  };

  const fadeOthers = (k: ShapeKind) => done || (picked !== null && picked !== k);

  return (
    <Scene bg="linear-gradient(180deg,#2E5E4E 0%,#24503F 100%)">
      {/* blackboard frame */}
      <div className="absolute rounded-[1.4rem] border-[8px] border-[#8C5A2B] bg-[#2E5E4E] shadow-inner" style={{ inset: "4% 5% 5% 5%" }} />
      {/* chalk dust decorations */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-30" aria-hidden>
        <path d="M10 12 q4 -3 8 0 M78 16 q3 3 7 1 M20 86 q5 2 9 -1" stroke="#FAFAFA" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>

      {/* 2x2 chalk shapes */}
      <div className="absolute grid grid-cols-2 gap-3" style={{ inset: "10% 10% 12% 10%" }}>
        {SHAPES.map((s) => {
          const dim = fadeOthers(s.kind);
          return (
            <button
              key={s.kind}
              aria-label={`${lang === "fa" ? "شکل" : "shape"} ${s.kind}`}
              onClick={() => tap(s.kind)}
              disabled={solved}
              className="relative rounded-2xl p-1 transition-all duration-300"
              style={{
                opacity: dim ? 0.18 : 1,
                transform: picked === s.kind ? "scale(1.14)" : undefined,
                filter: hintPulse > 0 && !solved && s.kind === "triangle" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                cursor: "pointer",
              }}
            >
              <ShapeSvg kind={s.kind} win={picked === "triangle" && s.kind === "triangle"} dead={dim} shake={shakeOf === s.kind} />
            </button>
          );
        })}
      </div>

      {/* chalk ledge */}
      <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="absolute inset-x-0" style={{ bottom: "2%", height: "7%" }} aria-hidden>
        <rect x="0" y="4" width="400" height="18" rx="8" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
        <rect x="36" y="8" width="42" height="9" rx="4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" />
        <rect x="300" y="8" width="34" height="9" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "مثلث فقط ۳ ضلع دارد!" : "The triangle has only 3 sides!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${22 + i * 18}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
