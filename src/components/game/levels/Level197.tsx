"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 197 — Which Book Is Thicker? DOCX: کتاب‌ها را روی هم قرار     */
/* بده و تعداد صفحات نمایان‌شده را مقایسه کن / مشاهده. Three books     */
/* with EQUAL covers (red 6 pages, green 10, purple 16). Drag each     */
/* onto the stack pad — stacked books reveal their page-edge lines.    */
/* Tap the thickest (purple) to answer; tapping a thin one = mistake.  */
/* ------------------------------------------------------------------ */

interface BookSpec {
  id: "red" | "green" | "purple";
  cover: string;
  spine: string;
  pages: number;
  fa: string;
  en: string;
}

const BOOKS: BookSpec[] = [
  { id: "red", cover: "#E15A74", spine: "#C24760", pages: 6, fa: "قرمز", en: "red" },
  { id: "green", cover: "#66BB6A", spine: "#4E9B52", pages: 10, fa: "سبز", en: "green" },
  { id: "purple", cover: "#8E5AC8", spine: "#7440A8", pages: 16, fa: "بنفش", en: "purple" },
];

function BookSvg({ b, stacked }: { b: BookSpec; stacked: boolean }) {
  if (stacked) {
    /* side-view slab: slab height grows with page count (thickness) */
    const h = 6 + b.pages; // svg units; viewBox height = slab height so no dead click area
    return (
      <svg viewBox={`0 0 120 ${h}`} className="block w-full" aria-hidden>
        <rect x="6" y="0" width="108" height={h} rx={Math.min(6, h / 2)} fill={b.cover} stroke="#3B2E5A" strokeWidth="2.6" />
        <rect x="12" y={h * 0.32} width="96" height={Math.max(3, h * 0.34)} rx={Math.max(1.5, h * 0.16)} fill="#FAFAFA" opacity="0.9" />
        {Array.from({ length: Math.min(10, b.pages) }).map((_, i) => (
          <path key={i} d={`M${18 + i * 9} ${h * 0.42} v${Math.max(2, h * 0.16)}`} stroke="#C9C3D8" strokeWidth="1.4" strokeLinecap="round" />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 46" className="block w-full" aria-hidden>
      <rect x="8" y="10" width="108" height="32" rx="7" fill={b.cover} stroke="#3B2E5A" strokeWidth="3" />
      <rect x="12" y="16" width="100" height="8" rx="4" fill={b.spine} opacity="0.85" />
      <rect x="16" y="30" width="52" height="6" rx="3" fill="#FAFAFA" opacity="0.7" />
    </svg>
  );
}

export default function Level197({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ id: BookSpec["id"]; dx: number; dy: number } | null>(null);
  const [stack, setStack] = useState<BookSpec["id"][]>([]); // drop order, bottom → top
  const [done, setDone] = useState(false);
  const [wrongShake, setWrongShake] = useState<BookSpec["id"] | null>(null);
  const doneRef = useRef(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, id: BookSpec["id"]) => {
    if (solved || doneRef.current || stack.includes(id)) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ id, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const b = dragRef.current?.getBoundingClientRect();
    const p = padRef.current?.getBoundingClientRect();
    const hit = b && p && b.left + b.width / 2 >= p.left - 24 && b.left + b.width / 2 <= p.right + 24 && b.top + b.height / 2 >= p.top - 60 && b.top + b.height / 2 <= p.bottom + 24;
    const id = drag.id;
    setDrag(null);
    if (hit && !stack.includes(id)) {
      const next = [...stack, id];
      setStack(next);
      sfx.chime();
      onProgress(next.length / 3);
      if (next.length === 3) timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    } else {
      sfx.fail();
    }
  };

  const answer = (id: BookSpec["id"]) => {
    if (solved || doneRef.current) return;
    if (id === "purple") {
      doneRef.current = true;
      sfx.unlock();
      onProgress(0.7);
      timers.current.push(setTimeout(() => sfx.chime(), 650));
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
      setWrongShake(id);
      timers.current.push(setTimeout(() => setWrongShake(null), 650));
      onMistake(
        fa
          ? { fa: "خط‌های صفحه‌اش کمتر است؛ ضخیم‌تر را پیدا کن!", en: "It shows fewer page lines — find the thicker one!" }
          : undefined
      );
    }
  };

  // scattered (unstacked) book positions
  const scatter: Record<BookSpec["id"], { left: string; top: string; rot: number }> = {
    red: { left: "6%", top: "30%", rot: -5 },
    green: { left: "34%", top: "40%", rot: 4 },
    purple: { left: "62%", top: "28%", rot: -3 },
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* question ribbon */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "3.5%" }} aria-hidden>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-black text-[#3B2E5A]" style={{ border: "3px solid #3B2E5A", whiteSpace: "nowrap" }}>
          {fa ? "اول روی هم بچین، بعد ضخیم‌ترین را لمس کن!" : "Stack them first, then tap the thickest!"}
        </span>
      </div>

      {/* stack pad + stacked books */}
      <div className="absolute" style={{ left: "18%", bottom: "12%", width: "64%" }}>
        <div ref={padRef} className="relative" style={{ height: 0 }} aria-hidden />
        {stack.map((id, idx) => {
          const b = BOOKS.find((x) => x.id === id)!;
          return (
            <button
              key={id}
              onClick={() => answer(id)}
              disabled={solved}
              aria-label={fa ? `کتاب ${b.fa}` : `${b.en} book`}
              className="absolute block w-full cursor-pointer"
              style={{
                bottom: `${idx * 21}px`,
                left: `${idx % 2 === 0 ? 0 : 2}%`,
                zIndex: 10 + idx,
                animation: wrongShake === id ? "shake-hard .5s ease" : "pop-in .35s ease both",
                animationDelay: wrongShake === id ? undefined : `${idx * 0.05}s`,
                filter: idx === stack.length - 1 && stack.length === 3 && hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <BookSvg b={b} stacked />
            </button>
          );
        })}
        {/* the pad itself */}
        <svg viewBox="0 0 300 30" preserveAspectRatio="none" className="absolute block w-full" style={{ bottom: "-8%" }} aria-hidden>
          <rect x="10" y="6" width="280" height="18" rx="9" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M30 15 h240" stroke="#8C5A2B" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </svg>
        {stack.length < 3 && (
          <div className="absolute inset-x-0 text-center" style={{ bottom: "-38%" }} aria-hidden>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2px solid #3B2E5A" }}>
              {fa ? "اینجا روی هم بچین" : "stack here"}
            </span>
          </div>
        )}
      </div>

      {/* scattered books (draggable until stacked) */}
      {BOOKS.map((b) => {
        if (stack.includes(b.id)) return null;
        const isDragging = drag?.id === b.id;
        const sc = scatter[b.id];
        return (
          <div
            key={b.id}
            ref={isDragging ? dragRef : undefined}
            role="button"
            aria-label={fa ? `کتاب ${b.fa}` : `${b.en} book`}
            onPointerDown={(e) => onDown(e, b.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: sc.left,
              top: sc.top,
              width: "30%",
              touchAction: "none",
              zIndex: isDragging ? 50 : 30,
              transform: isDragging ? `translate(${drag!.dx}px, ${drag!.dy}px)` : `rotate(${sc.rot}deg)`,
              transition: isDragging ? "none" : "transform .25s ease",
              animation: isDragging ? undefined : "bob 2.6s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <BookSvg b={b} stacked={false} />
          </div>
        );
      })}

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
            <span className="text-sm font-black">{fa ? "کتاب بنفش ضخیم‌ترین است!" : "The purple book is the thickest!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#E15A74", "#FFD154", "#1EC8CF", "#8E5AC8"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
