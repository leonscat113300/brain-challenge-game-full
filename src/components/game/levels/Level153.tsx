"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 153 — Erase the Board. DOCX: پاک‌کن را بردار و روی نوشته‌های  */
/* تخته بکش. Grab the eraser and drag it across the board; overlapping */
/* a chalk note wipes it away. Four notes in total. The chalk piece is */
/* a decoy: grabbing it wiggles and costs a mistake.                   */
/* ------------------------------------------------------------------ */

const NOTES = [
  { text: "۲ + ۲ = ؟", left: "12%", top: "14%", size: "clamp(15px,4.6vw,26px)", rot: -1.5 },
  { text: "الف، ب، پ", left: "52%", top: "20%", size: "clamp(13px,4vw,23px)", rot: 1.2 },
  { text: "کتابِ من", left: "16%", top: "48%", size: "clamp(13px,4vw,23px)", rot: -1 },
  { text: "تکلیف: صفحهٔ ۱۲", left: "40%", top: "68%", size: "clamp(11px,3.4vw,18px)", rot: 1.6 },
];

interface Dust {
  key: number;
  left: string;
  top: string;
}

export default function Level153({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [erased, setErased] = useState<boolean[]>([false, false, false, false]);
  const [chalkWob, setChalkWob] = useState(false);
  const [dust, setDust] = useState<Dust[]>([]);
  const [done, setDone] = useState(false);
  const erasedRef = useRef<boolean[]>([false, false, false, false]);
  const doneRef = useRef(false);
  const dustKey = useRef(0);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const eraserRef = useRef<HTMLDivElement | null>(null);
  const noteRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const eraser = useDragMove();

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDone(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.cheer(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(setTimeout(() => onSolved(), 1600));
  };

  /* while dragging: wipe every note the eraser touches */
  useEffect(() => {
    if (!eraser.dragging || doneRef.current) return;
    const er = eraserRef.current?.getBoundingClientRect();
    if (!er) return;
    let changed = false;
    noteRefs.current.forEach((el, i) => {
      if (!el || erasedRef.current[i]) return;
      const r = el.getBoundingClientRect();
      const hit =
        er.left < r.right + 6 && er.right > r.left - 6 && er.top < r.bottom + 6 && er.bottom > r.top - 6;
      if (hit) {
        erasedRef.current[i] = true;
        changed = true;
      }
    });
    if (!changed) return;
    const next = [...erasedRef.current];
    setErased(next);
    const n = next.filter(Boolean).length;
    onProgress(n / 4);
    sfx.tick();
    /* chalk dust burst at the eraser center */
    const scene = sceneRef.current;
    if (scene) {
      const sr = scene.getBoundingClientRect();
      const cx = er.left + er.width / 2 - sr.left;
      const cy = er.top + er.height / 2 - sr.top;
      const burst: Dust[] = [0, 1, 2].map((k) => ({
        key: dustKey.current++,
        left: `${(cx + (Math.random() - 0.5) * 34) / sr.width * 100}%`,
        top: `${(cy + (Math.random() - 0.5) * 26) / sr.height * 100}%`,
      }));
      setDust((d) => [...d, ...burst]);
      timers.current.push(setTimeout(() => setDust((d) => d.filter((x) => !burst.includes(x))), 750));
    }
    if (n === 4) finish();
  }, [eraser.x, eraser.y, eraser.dragging]);

  const grabChalk = () => {
    if (solved || doneRef.current) return;
    sfx.pop();
    setChalkWob(true);
    timers.current.push(setTimeout(() => setChalkWob(false), 500));
    onMistake(lang === "fa" ? { fa: "پاک‌کن را بردار!", en: "Grab the eraser!" } : undefined);
  };

  return (
    <Scene bg="linear-gradient(180deg,#EAF5F9 0%,#D8EDF4 100%)">
      <div ref={sceneRef} className="absolute inset-0">
        {/* wall decorations */}
        <svg viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ left: "3%", top: "4%", width: "13%" }} aria-hidden>
          <circle cx="30" cy="30" r="24" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="30" cy="30" r="18" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M30 30 L30 17 M30 30 L39 34" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 60 70" className="pointer-events-none absolute" style={{ right: "3%", top: "4%", width: "13%" }} aria-hidden>
          <rect x="6" y="6" width="48" height="58" rx="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M14 20 h32 M14 32 h24 M14 44 h32" stroke="#FF6B81" strokeWidth="4" strokeLinecap="round" />
        </svg>

        {/* chalkboard */}
        <div
          className="absolute"
          style={{
            left: "7%",
            right: "7%",
            top: "15%",
            bottom: "25%",
            background: "#8C5A2B",
            borderRadius: 16,
            border: "4px solid #3B2E5A",
            padding: 6,
            filter: done ? "drop-shadow(0 0 14px #9FE3B0)" : undefined,
          }}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[10px]" style={{ background: "linear-gradient(180deg,#2E5D4B,#285443)" }}>
            {NOTES.map((n, i) => (
              <div
                key={i}
                ref={(el) => {
                  noteRefs.current[i] = el;
                }}
                className="pointer-events-none absolute font-black"
                style={{
                  left: n.left,
                  top: n.top,
                  fontSize: n.size,
                  color: "#F2F0FA",
                  opacity: erased[i] ? 0 : 0.92,
                  transform: `rotate(${n.rot}deg)`,
                  textShadow: "0 0 6px rgba(240,240,250,.5)",
                  transition: "opacity .45s ease",
                  whiteSpace: "nowrap",
                }}
              >
                {n.text}
              </div>
            ))}
            {/* faint chalk smudges (decor) */}
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              <ellipse cx="24" cy="86" rx="16" ry="4" fill="#F2F0FA" opacity="0.12" />
              <ellipse cx="78" cy="82" rx="12" ry="3.4" fill="#F2F0FA" opacity="0.1" />
            </svg>
          </div>
        </div>

        {/* chalk tray */}
        <svg viewBox="0 0 200 14" className="absolute" style={{ left: "8%", width: "84%", bottom: "21.5%" }} aria-hidden>
          <rect x="4" y="2" width="192" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
        </svg>

        {/* chalk — decoy grab target */}
        <button
          onPointerDown={grabChalk}
          aria-label={lang === "fa" ? "گچ" : "chalk"}
          className="absolute"
          style={{ left: "22%", bottom: "18.8%", width: "10%", transform: chalkWob ? "rotate(10deg)" : undefined, transition: "transform .18s ease", touchAction: "manipulation" }}
        >
          <svg viewBox="0 0 60 18" className="block w-full">
            <rect x="3" y="4" width="54" height="10" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          </svg>
        </button>

        {/* draggable eraser */}
        <div
          ref={eraserRef}
          {...eraser.bind}
          role="button"
          aria-label={lang === "fa" ? "پاک‌کن" : "eraser"}
          className="absolute cursor-grab"
          style={{
            left: "56%",
            bottom: "17.6%",
            width: "17%",
            touchAction: "none",
            transform: `translate(${eraser.x}px, ${eraser.y}px)`,
            filter: hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            zIndex: 20,
          }}
        >
          <svg viewBox="0 0 100 58" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
            <rect x="4" y="6" width="92" height="30" rx="9" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
            <rect x="8" y="34" width="84" height="18" rx="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
            <path d="M18 16 h30" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
          </svg>
        </div>

        {/* chalk dust */}
        {dust.map((d) => (
          <span
            key={d.key}
            className="pointer-events-none absolute"
            style={{
              left: d.left,
              top: d.top,
              width: 8,
              height: 8,
              marginLeft: -4,
              marginTop: -4,
              borderRadius: 3,
              background: "#F2F0FA",
              border: "1.6px solid #3B2E5A",
              animation: "confetti-fall .7s ease-in forwards",
            }}
            aria-hidden
          />
        ))}

        {/* celebration */}
        {done && (
          <>
            <div
              className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
              style={{ left: "50%", top: "8%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
              role="status"
            >
              <span className="text-sm font-black">{lang === "fa" ? "تخته پاک و تمیز شد!" : "Board squeaky clean!"}</span>
            </div>
            {[0, 1, 2, 3].map((i) => (
              <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.4%]" style={{ left: `${16 + i * 20}%`, top: "26%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
                <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
              </svg>
            ))}
          </>
        )}
      </div>
    </Scene>
  );
}
