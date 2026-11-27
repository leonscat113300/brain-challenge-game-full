"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { DragState } from "./shared";
import { Scene, Pulse, useDragMove, overElement, sfx } from "./shared";
import type { Lang, LevelProps } from "@/lib/game/types";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 130 — The Size Parade: four animal chips in a tray must be    */
/* dragged into four numbered slots whose widths grow left→right.      */
/* Correct order: slot1=mouse, slot2=cat, slot3=dog, slot4=bear.       */
/* Wrong full line-up shakes the row and returns every chip to tray.   */
/* ------------------------------------------------------------------ */

type ChipId = "mouse" | "cat" | "dog" | "bear";

const CORRECT: ChipId[] = ["mouse", "cat", "dog", "bear"];
const TRAY_ORDER: ChipId[] = ["cat", "bear", "mouse", "dog"];
const SLOT_W = ["w-[16%]", "w-[19%]", "w-[22%]", "w-[25%]"];

function MouseSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* tail */}
      <path d="M16 74 Q2 68 8 56" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      {/* big round ears */}
      <circle cx="32" cy="26" r="14" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="68" cy="26" r="14" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="32" cy="26" r="6.5" fill="#FFB3C1" />
      <circle cx="68" cy="26" r="6.5" fill="#FFB3C1" />
      {/* head */}
      <ellipse cx="50" cy="58" rx="32" ry="28" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* eyes */}
      <circle cx="40" cy="52" r="3.6" fill="#3B2E5A" />
      <circle cx="60" cy="52" r="3.6" fill="#3B2E5A" />
      {/* nose + smile */}
      <circle cx="50" cy="62" r="3.4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
      <path d="M44 70 Q50 75 56 70" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M30 60 L18 56 M30 66 L18 68" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M70 60 L82 56 M70 66 L82 68" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function CatSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* tail */}
      <path d="M84 74 Q97 68 92 54" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      {/* ears */}
      <path d="M26 26 L22 8 L40 16 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M74 26 L78 8 L60 16 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M27 21 L26 14 L33 17 Z" fill="#FFB3C1" />
      <path d="M73 21 L74 14 L67 17 Z" fill="#FFB3C1" />
      {/* head */}
      <circle cx="50" cy="52" r="30" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* stripes */}
      <path d="M50 24 L50 32 M38 27 L40 34 M62 27 L60 34" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* eyes */}
      <circle cx="40" cy="50" r="3.8" fill="#3B2E5A" />
      <circle cx="60" cy="50" r="3.8" fill="#3B2E5A" />
      {/* nose + mouth */}
      <path d="M47 58 L53 58 L50 62 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round" />
      <path d="M50 62 Q50 67 45 67 M50 62 Q50 67 55 67" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M28 56 L16 54 M28 62 L16 64" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M72 56 L84 54 M72 62 L84 64" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function DogSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* floppy ears */}
      <path d="M24 24 Q10 30 14 52 Q16 62 26 58 Q32 54 30 40 Z" fill="#B97E42" stroke="#3B2E5A" strokeWidth="3.5" />
      <path d="M76 24 Q90 30 86 52 Q84 62 74 58 Q68 54 70 40 Z" fill="#B97E42" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* head */}
      <circle cx="50" cy="50" r="30" fill="#C68B59" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* muzzle */}
      <ellipse cx="50" cy="62" rx="14" ry="10" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="3" />
      {/* eyes */}
      <circle cx="40" cy="46" r="3.8" fill="#3B2E5A" />
      <circle cx="60" cy="46" r="3.8" fill="#3B2E5A" />
      {/* nose + mouth */}
      <ellipse cx="50" cy="58" rx="5" ry="4" fill="#3B2E5A" />
      <path d="M50 62 L50 66 M50 66 Q46 70 43 68 M50 66 Q54 70 57 68" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* collar + tag */}
      <path d="M30 74 Q50 84 70 74" fill="none" stroke="#FF5A5F" strokeWidth="7" strokeLinecap="round" />
      <circle cx="50" cy="82" r="4.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.2" />
    </svg>
  );
}

function BearSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* round ears */}
      <circle cx="26" cy="24" r="13" fill="#B97E42" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="74" cy="24" r="13" fill="#B97E42" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="26" cy="24" r="5.5" fill="#D9A05B" />
      <circle cx="74" cy="24" r="5.5" fill="#D9A05B" />
      {/* head */}
      <circle cx="50" cy="52" r="31" fill="#B97E42" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* muzzle */}
      <ellipse cx="50" cy="62" rx="16" ry="12" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="3" />
      {/* eyes */}
      <circle cx="39" cy="46" r="3.8" fill="#3B2E5A" />
      <circle cx="61" cy="46" r="3.8" fill="#3B2E5A" />
      {/* nose + smile */}
      <ellipse cx="50" cy="58" rx="5.5" ry="4.2" fill="#3B2E5A" />
      <path d="M50 62 L50 66 M50 66 Q45 71 41 68 M50 66 Q55 71 59 68" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

const ANIMALS: Record<ChipId, { fa: string; en: string; scale: number; Art: ComponentType }> = {
  mouse: { fa: "موش", en: "mouse", scale: 0.4, Art: MouseSvg },
  cat: { fa: "گربه", en: "cat", scale: 0.55, Art: CatSvg },
  dog: { fa: "سگ", en: "dog", scale: 0.7, Art: DogSvg },
  bear: { fa: "خرس", en: "bear", scale: 0.9, Art: BearSvg },
};

function SunSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 90" className={className} aria-hidden>
      <g stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round">
        <path d="M45 6 V15 M45 75 V84 M6 45 H15 M75 45 H84 M17 17 L24 24 M66 66 L73 73 M73 17 L66 24 M24 66 L17 73" />
      </g>
      <circle cx="45" cy="45" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="39" cy="42" r="2.4" fill="#3B2E5A" />
      <circle cx="51" cy="42" r="2.4" fill="#3B2E5A" />
      <path d="M39 50 Q45 55 51 50" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function CloudSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden>
      <ellipse cx="42" cy="34" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="76" cy="40" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
    </svg>
  );
}

function FlowerSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 56" className={className} aria-hidden>
      <line x1="20" y1="26" x2="20" y2="52" stroke="#4CAF50" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="12" cy="36" rx="7" ry="4.5" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-24 12 36)" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="20" cy="12" rx="6" ry="8.5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" transform={`rotate(${a} 20 18)`} />
      ))}
      <circle cx="20" cy="18" r="5.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

function NoteSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 30" className={className} aria-hidden>
      <ellipse cx="8" cy="24" rx="5.4" ry="4.2" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="2" />
      <line x1="13.2" y1="24" x2="13.2" y2="6" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M13.2 6 Q20.5 8.5 18 15.5 Q17.5 10.5 13.2 10 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function PlacedAnimal({ id, hop }: { id: ChipId; hop: boolean }) {
  const { Art, scale } = ANIMALS[id];
  return (
    <div
      className="flex h-full w-full items-center justify-center pb-[5%]"
      style={{ animation: hop ? "bob .7s ease-in-out infinite" : "pop-in .35s ease-out both" }}
    >
      <div style={{ height: `${scale * 100}%`, width: "100%" }}>
        <Art />
      </div>
    </div>
  );
}

function Chip({
  id,
  lang,
  placed,
  solved,
  hint,
  onDrop,
  slotRefs,
}: {
  id: ChipId;
  lang: Lang;
  placed: boolean;
  solved: boolean;
  hint: boolean;
  onDrop: (id: ChipId, slot: number, api: { reset: () => void }) => void;
  slotRefs: { current: Array<HTMLDivElement | null> };
}) {
  const boxRef = useRef<HTMLButtonElement>(null);
  const drag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        let over = -1;
        for (let k = 0; k < 4; k++) {
          if (overElement(boxRef, { current: slotRefs.current[k] }, 14)) {
            over = k;
            break;
          }
        }
        onDrop(id, over, api);
      },
      [id, onDrop, slotRefs]
    )
  );

  if (placed) return null;
  const { Art, scale, fa, en } = ANIMALS[id];
  return (
    <Pulse active={hint} className="w-[19%]">
      <button
        type="button"
        ref={boxRef}
        {...drag.bind}
        disabled={solved}
        aria-label={lang === "fa" ? fa : en}
        className="relative block w-full cursor-grab rounded-2xl border-[3px] border-[#3B2E5A] bg-white shadow-[0_4px_0_rgba(59,46,90,0.22)] active:cursor-grabbing"
        style={{
          touchAction: "none",
          aspectRatio: "1 / 1",
          zIndex: drag.dragging ? 50 : 1,
          transform: `translate(${drag.x}px, ${drag.y}px)`,
          transition: drag.dragging ? "none" : "transform .5s cubic-bezier(0.34,1.6,0.64,1)",
        }}
      >
        <div className="flex h-full w-full items-center justify-center p-[6%]">
          <div className="h-full w-full" style={{ animation: "pop-in .4s ease-out both" }}>
            <div style={{ height: `${scale * 100}%`, width: "100%" }}>
              <Art />
            </div>
          </div>
        </div>
      </button>
    </Pulse>
  );
}

export default function Level130({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Array<ChipId | null>>([null, null, null, null]);
  const [won, setWon] = useState(false);
  const [rowShake, setRowShake] = useState(false);
  const placedRef = useRef<Array<ChipId | null>>([null, null, null, null]);
  const wonRef = useRef(false);
  const busyRef = useRef(false);
  const doneRef = useRef(false);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const checkAll = useCallback(() => {
    const cur = placedRef.current;
    if (cur.some((c) => c === null)) return;
    if (cur.every((c, k) => c === CORRECT[k])) {
      wonRef.current = true;
      setWon(true);
      sfx.fanfare();
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          if (!doneRef.current) {
            doneRef.current = true;
            onSolved();
          }
        }, 1300)
      );
    } else {
      busyRef.current = true;
      setRowShake(true);
      sfx.fail();
      onMistake({
        fa: "ترتیب هنوز درست نیست! از کوچک به بزرگ: کیست؟",
        en: "The order isn't right yet! Who comes smallest to biggest?",
      });
      timers.current.push(
        setTimeout(() => {
          setRowShake(false);
          placedRef.current = [null, null, null, null];
          setPlaced([null, null, null, null]);
          busyRef.current = false;
        }, 450)
      );
    }
  }, [onMistake, onProgress, onSolved]);

  const handleDrop = useCallback(
    (id: ChipId, slot: number, api: { reset: () => void }) => {
      if (solved || wonRef.current || busyRef.current) {
        api.reset();
        return;
      }
      if (slot < 0) {
        api.reset();
        return;
      }
      if (placedRef.current[slot] !== null) {
        /* occupied slot: chip returns gently to the tray, no mistake */
        sfx.whoosh();
        api.reset();
        return;
      }
      const next = [...placedRef.current];
      next[slot] = id;
      placedRef.current = next;
      setPlaced(next);
      api.reset();
      sfx.pop();
      const count = next.reduce((n, c) => (c !== null ? n + 1 : n), 0);
      onProgress((count / 4) * 0.9);
      if (count === 4) timers.current.push(setTimeout(checkAll, 350));
    },
    [solved, onProgress, checkAll]
  );

  const hintOn = hintPulse > 0 && !solved && !won;

  return (
    <Scene bg="linear-gradient(180deg,#DFF3FB 0%,#E9F6DB 100%)">
      {/* sun + clouds */}
      <SunSvg className="absolute left-[4%] top-[3%] w-[14%]" />
      <CloudSvg className="absolute right-[6%] top-[5%] w-[20%] opacity-90" />
      <CloudSvg className="absolute left-[28%] top-[2%] w-[13%] opacity-75" />

      {/* the four dashed slots, growing left → right */}
      <div
        dir="ltr"
        className="absolute left-1/2 top-[24%] flex w-[88%] -translate-x-1/2 items-stretch"
        style={{ gap: "2%", animation: rowShake ? "shake-hard .4s ease-in-out" : undefined }}
      >
        {[0, 1, 2, 3].map((k) => {
          const c = placed[k];
          return (
            <Pulse key={k} active={hintOn && k === 0} className={SLOT_W[k]}>
              <div
                ref={(el) => {
                  slotRefs.current[k] = el;
                }}
                className={`relative flex h-[72px] w-full items-center justify-center rounded-2xl border-[3px] bg-white/60 transition-colors duration-200 ${
                  c !== null ? "border-solid border-[#4CAF50]" : "border-dashed border-[#8B84A3]"
                }`}
              >
                <span className="absolute -left-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#3B2E5A] bg-[#FFD154] text-[11px] font-black text-[#3B2E5A]">
                  {num(k + 1, lang)}
                </span>
                {c !== null && <PlacedAnimal id={c} hop={won} />}
              </div>
            </Pulse>
          );
        })}
      </div>

      {/* meadow flowers */}
      <FlowerSvg className="pointer-events-none absolute left-[7%] top-[56%] w-[8%]" />
      <FlowerSvg className="pointer-events-none absolute right-[6%] top-[60%] w-[7%]" />

      {/* grass strip */}
      <svg viewBox="0 0 400 64" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[15%] w-full" aria-hidden>
        <path
          d="M0 34 Q20 14 40 34 Q60 14 80 34 Q100 14 120 34 Q140 14 160 34 Q180 14 200 34 Q220 14 240 34 Q260 14 280 34 Q300 14 320 34 Q340 14 360 34 Q380 14 400 34 L400 64 L0 64 Z"
          fill="#8BC34A"
        />
        <path
          d="M0 34 Q20 14 40 34 Q60 14 80 34 Q100 14 120 34 Q140 14 160 34 Q180 14 200 34 Q220 14 240 34 Q260 14 280 34 Q300 14 320 34 Q340 14 360 34 Q380 14 400 34"
          fill="none"
          stroke="#3B2E5A"
          strokeWidth="4"
        />
        <path d="M60 54 Q70 38 80 54 M190 58 Q200 42 210 58 M310 56 Q320 40 330 56" fill="none" stroke="#7CB342" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <FlowerSvg className="pointer-events-none absolute bottom-[1%] left-[1.5%] w-[7%]" />
      <FlowerSvg className="pointer-events-none absolute bottom-[2%] right-[1.5%] w-[6%]" />

      {/* tray of draggable chips on the grass */}
      <div dir="ltr" className="absolute bottom-[3%] left-1/2 flex w-[92%] -translate-x-1/2 justify-center" style={{ gap: "2.5%" }}>
        {TRAY_ORDER.map((id) => (
          <Chip
            key={id}
            id={id}
            lang={lang}
            placed={placed.includes(id)}
            solved={solved}
            hint={hintOn && id === "mouse"}
            onDrop={handleDrop}
            slotRefs={slotRefs}
          />
        ))}
      </div>

      {/* victory: music notes float up over the line-up */}
      {won &&
        [
          { l: "18%", t: "28%", d: 0 },
          { l: "46%", t: "20%", d: 0.22 },
          { l: "72%", t: "30%", d: 0.44 },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, top: p.t, animation: `float-up 1.4s ${p.d}s ease-out infinite` }}
            aria-hidden
          >
            <NoteSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
