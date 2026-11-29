"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 198 — The Crumpled Paper. DOCX: کاغذ مچاله‌شده را به شکل اصلی  */
/* برگردان / Multi-touch. Progress 0..1 grows by RUBBING a finger      */
/* across the paper OR by spreading two fingers apart (real two-       */
/* pointer gesture). Creases fade, the jagged silhouette relaxes into  */
/* a flat sheet and Sayna's sun drawing appears at 100%.               */
/* ------------------------------------------------------------------ */

/** crumpled outline: 14 points around the sheet (percent coords) */
const CRUMPLED: Array<[number, number]> = [
  [8, 30], [16, 10], [34, 18], [52, 6], [70, 16], [90, 8], [95, 34],
  [86, 55], [94, 76], [72, 88], [50, 78], [30, 92], [10, 80], [4, 52],
];
/** flat outline at the same 14 anchors (relaxed sheet) */
const FLAT: Array<[number, number]> = [
  [4, 22], [12, 8], [50, 6], [88, 8], [96, 22], [97, 36], [96, 78],
  [88, 92], [50, 94], [12, 92], [4, 78], [3, 50], [3.5, 36], [3.5, 22],
];

const CREASES: Array<[number, number, number, number]> = [
  [10, 26, 44, 50], [44, 50, 82, 22], [44, 50, 30, 88], [60, 40, 90, 62],
  [24, 66, 70, 74], [70, 74, 88, 40], [50, 14, 60, 40],
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function outlinePoints(t: number): string {
  const pts = CRUMPLED.map(([cx, cy], i) => {
    const [fx, fy] = FLAT[i % FLAT.length];
    return { x: lerp(cx, fx, t), y: lerp(cy, fy, t) };
  });
  return pts.map((p) => `${p.x},${p.y}`).join(" ");
}

export default function Level198({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const progRef = useRef(0);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const spreadBase = useRef<{ dist: number } | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const bump = (amount: number) => {
    if (doneRef.current) return;
    const next = Math.min(1, progRef.current + amount);
    progRef.current = next;
    setProgress(next);
    if (next >= 1 && !doneRef.current) {
      doneRef.current = true;
      sfx.sparkle();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1250));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1950)
      );
    } else if (next >= 0.34 && next - amount < 0.34) {
      sfx.pop();
    } else if (next >= 0.67 && next - amount < 0.67) {
      sfx.tick();
    }
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      spreadBase.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && spreadBase.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const delta = dist - spreadBase.current.dist;
      spreadBase.current = { dist };
      if (delta > 0) bump(delta / 320); // spreading fingers apart smooths the paper
    } else {
      // single finger rub: accumulate path length
      const len = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      if (len > 0) bump(len / 2600);
    }
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) spreadBase.current = null;
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const t = progress;
  const creaseOpacity = Math.max(0, 1 - t * 1.25);
  const drawingOpacity = Math.max(0, (t - 0.82) / 0.18);
  const scale = lerp(0.82, 1, t);
  const wobbleDeg = lerp(-5, 0, t);

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* Sayna holding her breath next to the mess */}
      <div className="absolute" style={{ left: "5%", top: "8%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 60 90" className="block w-full">
          <rect x="26" y="70" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
          <rect x="15" y="44" width="30" height="32" rx="12" fill="#E15A74" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="22" r="14" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M16 18 Q18 5 30 5 Q42 5 44 18 L44 30 Q40 22 30 22 Q24 22 16 30 Z" fill="#4A2E88" />
          <path d="M22 21 Q25 17 28 21 M32 21 Q35 17 38 21" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="30" cy="29" r="3" fill="none" stroke="#3B2E5A" strokeWidth="2.2" />
        </svg>
      </div>

      {/* the paper field */}
      <div
        ref={fieldRef}
        role="application"
        aria-label={fa ? "کاغذ مچاله؛ برای صاف کردن بکش" : "crumpled paper; rub to smooth"}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute cursor-grab"
        style={{
          left: "50%",
          top: "46%",
          width: "62%",
          aspectRatio: "1 / 0.82",
          transform: `translate(-50%, -50%) rotate(${wobbleDeg}deg) scale(${scale})`,
          touchAction: "none",
          filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 100 100" className="block w-full" aria-hidden style={{ filter: "drop-shadow(0 6px 8px rgba(59,46,90,0.25))" }}>
          {/* the sheet itself */}
          <polygon points={outlinePoints(t)} fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" opacity={t < 1 ? 0.97 : 1} />
          {/* creases fade out */}
          <g opacity={creaseOpacity * 0.8}>
            {CREASES.map(([x1, y1, x2, y2], i) => (
              <path key={i} d={`M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 4} ${x2} ${y2}`} fill="none" stroke="#B9B3C9" strokeWidth="2.4" strokeLinecap="round" />
            ))}
            <ellipse cx="34" cy="34" rx="9" ry="6" fill="#C9C3D8" opacity="0.5" />
            <ellipse cx="68" cy="66" rx="10" ry="7" fill="#C9C3D8" opacity="0.5" />
          </g>
          {/* hidden drawing revealed on top as it flattens */}
          <g opacity={drawingOpacity}>
            <circle cx="50" cy="46" r="22" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            {Array.from({ length: 8 }).map((_, i) => {
              const ang = (i * Math.PI) / 4;
              const x1 = 50 + Math.cos(ang) * 26;
              const y1 = 46 + Math.sin(ang) * 26;
              const x2 = 50 + Math.cos(ang) * 34;
              const y2 = 46 + Math.sin(ang) * 34;
              return <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#FFB300" strokeWidth="3" strokeLinecap="round" />;
            })}
            <circle cx="43" cy="42" r="2.6" fill="#3B2E5A" />
            <circle cx="57" cy="42" r="2.6" fill="#3B2E5A" />
            <path d="M44 52 Q50 57 56 52" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M14 88 Q30 78 50 86 Q70 78 86 88" fill="none" stroke="#66BB6A" strokeWidth="3.4" strokeLinecap="round" />
          </g>
        </svg>
        {/* progress meter */}
        <div className="absolute inset-x-0 flex justify-center" style={{ bottom: "-14%" }} aria-hidden>
          <div className="h-3 w-3/5 rounded-full" style={{ background: "#E4DEF2", border: "2.5px solid #3B2E5A" }}>
            <div className="h-full rounded-full transition-all duration-200" style={{ width: `${t * 100}%`, background: "linear-gradient(90deg,#1EC8CF,#8BC34A)" }} />
          </div>
        </div>
      </div>

      {/* hint chip */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "4%" }} aria-hidden>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-black text-[#3B2E5A]" style={{ border: "3px solid #3B2E5A", whiteSpace: "nowrap" }}>
          {fa ? "کاغذ را صاف کن: بکش، یا دو انگشت را باز کن" : "Smooth it: rub, or spread two fingers"}
        </span>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "12%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "کاغذ صاف شد؛ نقاشی آفتاب!" : "All smooth — a sunny drawing!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FF6B81", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
