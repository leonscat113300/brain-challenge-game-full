"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 165 — The Teacher's Apples. DOCX: معلم سه سیب دارد و دو سیب   */
/* به دانش‌آموز می‌دهد؛ چند سیب برایش می‌ماند؟ / پاسخ ۱ است؛ دو سیب    */
/* را از دست معلم جدا کن. Drag any two of the three apples into the   */
/* student's basket; one stays with the teacher and the level solves. */
/* Trying to give away the last remaining apple is a mistake.          */
/* ------------------------------------------------------------------ */

/* module-scope component: defining it inside the render body would remount
   the svg on every drag update and silently drop the active pointer capture */
function AppleSvg({ golden = false }: { golden?: boolean }) {
  return (
    <svg viewBox="0 0 40 42" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
      <circle cx="20" cy="24" r="15" fill={golden ? "#FFD154" : "#FF6B81"} stroke="#3B2E5A" strokeWidth="3" />
      <path d="M20 9 q1 -5 5 -7" fill="none" stroke="#8C5A2B" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M20 9 q-6 -3 -9 1 q5 3 9 -1 Z" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2" />
      <circle cx="15" cy="21" r="2.4" fill="#FAFAFA" />
    </svg>
  );
}

export default function Level165({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [given, setGiven] = useState<boolean[]>([false, false, false]); // apples in basket
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [appleShake, setAppleShake] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const basketRef = useRef<HTMLDivElement | null>(null);
  const appleRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const givenCount = given.filter(Boolean).length;
  const remaining = 3 - givenCount;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.fanfare(), 450));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1500)
    );
  };

  const onAppleDown = (i: number) => (e: React.PointerEvent) => {
    if (solved || doneRef.current || given[i]) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragIdx(i);
    setDragDelta({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onAppleMove = (e: React.PointerEvent) => {
    if (dragIdx === null) return;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onAppleUp = () => {
    if (dragIdx === null) return;
    const i = dragIdx;
    setDragIdx(null);
    /* rects include the live transform, so the visual position is tested */
    const a = appleRefs.current[i]?.getBoundingClientRect();
    const b = basketRef.current?.getBoundingClientRect();
    const hit =
      a && b && a.left + a.width / 2 >= b.left && a.left + a.width / 2 <= b.right && a.top + a.height / 2 >= b.top - 18 && a.top + a.height / 2 <= b.bottom + 18;
    if (!hit) {
      /* back to the teacher's hand — no penalty */
      sfx.whoosh();
      return;
    }
    if (remaining === 1) {
      /* the player tried to hand over the last apple too */
      setAppleShake(i);
      timers.current.push(setTimeout(() => setAppleShake(null), 480));
      sfx.pop();
      onMistake(lang === "fa" ? { fa: "نه! فقط دو سیب را بده؛ همه را نه!", en: "No! Give only two apples, not all!" } : undefined);
      return;
    }
    const next = given.slice();
    next[i] = true;
    setGiven(next);
    sfx.coin();
    onProgress(0.5 + (givenCount + 1) * 0.25);
    if (givenCount + 1 === 2) finish();
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FBE3DC 100%)">
      {/* floor */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "11%" }} aria-hidden>
        <rect width="400" height="50" fill="#D9CFC4" />
        <path d="M0 3 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* teacher (left) */}
      <div className="absolute" style={{ left: "6%", top: "10%", width: "34%" }}>
        <svg viewBox="0 0 140 190" className="block w-full">
          {/* body */}
          <rect x="40" y="86" width="60" height="66" rx="22" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* head */}
          <circle cx="70" cy="52" r="30" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M42 46 Q46 22 70 22 Q94 22 98 46 Q86 34 70 35 Q54 34 42 46 Z" fill="#4A2E88" />
          {/* glasses */}
          <circle cx="59" cy="52" r="8.4" fill="none" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="81" cy="52" r="8.4" fill="none" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M67.4 52 h5.2" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="59" cy="52" r="2.4" fill="#3B2E5A" />
          <circle cx="81" cy="52" r="2.4" fill="#3B2E5A" />
          {/* smile changes with progress */}
          <path d={done ? "M58 68 Q70 80 82 68" : remaining < 3 ? "M60 68 Q70 75 80 68" : "M60 66 Q70 72 80 66"} fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          {/* arms holding apples */}
          <path d="M44 100 Q20 112 26 136" fill="none" stroke="#6C4AB6" strokeWidth="12" strokeLinecap="round" />
          <path d="M96 100 Q120 112 114 136" fill="none" stroke="#6C4AB6" strokeWidth="12" strokeLinecap="round" />
          <circle cx="26" cy="138" r="9" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="114" cy="138" r="9" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        {/* three draggable apples in hands */}
        {([0, 1, 2] as const).map((i) =>
          given[i] ? null : (
            <div
              key={i}
              ref={(el) => {
                appleRefs.current[i] = el;
              }}
              role="button"
              aria-label={`${lang === "fa" ? "سیب" : "apple"} ${i + 1}`}
              onPointerDown={onAppleDown(i)}
              onPointerMove={onAppleMove}
              onPointerUp={onAppleUp}
              onPointerCancel={onAppleUp}
              className="absolute cursor-grab"
              style={{
                width: "26%",
                touchAction: "none",
                zIndex: dragIdx === i ? 50 : 30,
                filter: hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                left: `${14 + i * 26}%`,
                top: `${i % 2 === 0 ? 66 : 84}%`,
                transform: dragIdx === i ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
                transition: dragIdx === i ? "none" : "transform .25s ease",
                animation: appleShake === i ? "shake-hard .45s ease-in-out" : undefined,
              }}
            >
              <AppleSvg />
            </div>
          )
        )}
      </div>

      {/* student (right) with basket */}
      <div className="absolute" style={{ right: "8%", top: "16%", width: "30%" }}>
        <svg viewBox="0 0 120 170" className="block w-full">
          <rect x="32" y="70" width="56" height="60" rx="20" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="60" cy="44" r="26" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M36 40 Q40 18 60 18 Q80 18 84 40 Q72 30 60 31 Q48 30 36 40 Z" fill="#8C5A2B" />
          {done ? (
            <>
              <path d="M48 46 Q52 41 56 46" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M64 46 Q68 41 72 46" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="52" cy="45" r="2.8" fill="#3B2E5A" />
              <circle cx="68" cy="45" r="2.8" fill="#3B2E5A" />
            </>
          )}
          <path d={done ? "M50 57 Q60 66 70 57" : "M53 57 Q60 61 67 57"} fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {/* basket drop target */}
        <div ref={basketRef} className="relative mx-auto" style={{ width: "78%", marginTop: "-8%" }}>
          {/* apples that landed in the basket (peeking above the rim) */}
          {given.some(Boolean) && (
            <div className="pointer-events-none absolute inset-x-0" style={{ top: "-30%", zIndex: 5 }}>
              <div className="flex justify-center gap-0.5">
                {given.map((g, i) => (
                  <div key={i} className="w-1/4" style={{ opacity: g ? 1 : 0, animation: g ? "pop-in .4s ease both" : undefined }}>
                    <AppleSvg golden />
                  </div>
                ))}
              </div>
            </div>
          )}
          <svg viewBox="0 0 100 60" className="block w-full">
            <path d="M8 18 L92 18 L82 54 Q80 58 74 58 L26 58 Q20 58 18 54 Z" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
            <path d="M8 18 Q50 2 92 18" fill="none" stroke="#8C5A2B" strokeWidth="6" strokeLinecap="round" />
            <path d="M30 24 L34 52 M50 24 L50 54 M70 24 L66 52" stroke="#8C5A2B" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          </svg>
        </div>
      </div>

      {/* answer chip */}
      <div className="absolute left-1/2 z-30" style={{ top: "3%", transform: "translateX(-50%)" }}>
        <div
          className="rounded-full border-[3px] border-[#3B2E5A] px-4 py-1.5 text-base font-black"
          style={{
            background: done ? "#4CAF50" : "#FAFAFA",
            color: done ? "#fff" : "#3B2E5A",
            animation: done ? "pop-in .4s ease both" : undefined,
            whiteSpace: "nowrap",
          }}
          role="status"
          aria-live="polite"
        >
          {lang === "fa" ? (done ? "۱ سیب برای معلم ماند!" : `سیب‌های باقی‌مانده: ${["۳", "۲", "۱"][givenCount]}`) : done ? "1 apple left!" : `Apples left: ${3 - givenCount}`}
        </div>
      </div>

      {/* celebration */}
      {done &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "22%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
