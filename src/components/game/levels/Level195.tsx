"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 195 — Order the Pencils. DOCX: باید پنج مداد رنگی را به ترتیب */
/* بچینی / مرتب‌سازی. Five pencils (yellow, orange, red, purple, dark  */
/* brown) must be dragged into the 5 tray slots from LIGHTEST to       */
/* DARKEST. RTL game: slot 0 (lightest) is the RIGHTMOST slot, with a  */
/* light→dark gradient strip under the tray to make direction clear.   */
/* ------------------------------------------------------------------ */

interface PencilSpec {
  id: number;
  body: string;
  dark: string;
  fa: string;
  en: string;
}

const PENCILS: PencilSpec[] = [
  { id: 0, body: "#FFE082", dark: "#E8B940", fa: "زرد", en: "yellow" },
  { id: 1, body: "#FFB74D", dark: "#D98E2B", fa: "نارنجی", en: "orange" },
  { id: 2, body: "#EF5350", dark: "#C62828", fa: "قرمز", en: "red" },
  { id: 3, body: "#8E24AA", dark: "#6A1B7A", fa: "بنفش", en: "purple" },
  { id: 4, body: "#5D4037", dark: "#3E2723", fa: "قهوه‌ای تیره", en: "dark brown" },
];

function PencilSvg({ p }: { p: PencilSpec }) {
  return (
    <svg viewBox="0 0 24 64" className="block w-full" aria-hidden>
      <rect x="4" y="6" width="16" height="40" rx="5" fill={p.body} stroke="#3B2E5A" strokeWidth="3" />
      <path d="M4 46 L12 60 L20 46 Z" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M9 55 L12 60 L15 55 Z" fill="#3B2E5A" />
      <rect x="4" y="2" width="16" height="9" rx="4" fill={p.dark} stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

export default function Level195({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ id: number; dx: number; dy: number } | null>(null);
  const [placed, setPlaced] = useState<number[]>([]); // pencil ids already snapped, by slot order
  const [wrongSlot, setWrongSlot] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, id: number) => {
    if (solved || doneRef.current || placed.includes(id)) return;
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
    const id = drag.id;
    const b = dragRef.current?.getBoundingClientRect();
    let hit = -1;
    slotRefs.current.forEach((s, i) => {
      if (!s || !b) return;
      const r = s.getBoundingClientRect();
      const cx = b.left + b.width / 2;
      const cy = b.top + b.height / 2;
      if (cx >= r.left - 16 && cx <= r.right + 16 && cy >= r.top - 22 && cy <= r.bottom + 22) hit = i;
    });
    setDrag(null);
    if (hit >= 0 && hit === id) {
      const next = [...placed, id];
      setPlaced(next);
      sfx.chime();
      onProgress(next.length / 5);
      if (next.length === 5 && !doneRef.current) {
        doneRef.current = true;
        timers.current.push(setTimeout(() => sfx.sparkle(), 500));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 1700)
        );
      }
    } else if (hit >= 0) {
      sfx.fail();
      setWrongSlot(hit);
      timers.current.push(setTimeout(() => setWrongSlot(null), 600));
      onMistake(
        fa
          ? { fa: "ترتیب از روشن به تیره است؛ این مداد اینجا نیست!", en: "Order is lightest to darkest — this pencil does not go here!" }
          : undefined
      );
    } else {
      sfx.fail();
    }
  };

  const slotLabel = (i: number) => PENCILS[i];

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* scattered pencils (not yet placed) */}
      {PENCILS.map((p, i) => {
        if (placed.includes(p.id)) return null;
        const isDragging = drag?.id === p.id;
        return (
          <div
            key={p.id}
            ref={isDragging ? dragRef : undefined}
            role="button"
            aria-label={fa ? `مداد ${p.fa}` : `${p.en} pencil`}
            onPointerDown={(e) => onDown(e, p.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: `${7 + i * 19}%`,
              top: i % 2 === 0 ? "4%" : "20%",
              width: "7.5%",
              touchAction: "none",
              zIndex: isDragging ? 50 : 30,
              transform: isDragging ? `translate(${drag!.dx}px, ${drag!.dy}px) rotate(${i % 2 === 0 ? -6 : 7}deg)` : `rotate(${i % 2 === 0 ? -6 : 7}deg)`,
              transition: isDragging ? "none" : "transform .25s ease",
              animation: isDragging ? undefined : "bob 2.4s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <PencilSvg p={p} />
          </div>
        );
      })}

      {/* pencil tray with 5 slots — slot 0 (lightest) on the RIGHT (RTL order) */}
      <div className="absolute inset-x-0" style={{ bottom: "4%" }}>
        <div className="mx-auto flex w-[92%] flex-row-reverse items-end justify-center gap-[2.5%]" dir="ltr">
          {PENCILS.map((_, i) => {
            const occupant = placed.includes(i) ? PENCILS[i] : null;
            const spec = slotLabel(i);
            return (
              <div
                key={i}
                ref={(el) => {
                  slotRefs.current[i] = el;
                }}
                className="relative flex-1"
                style={{ animation: wrongSlot === i ? "shake-hard .5s ease" : undefined }}
              >
                <svg viewBox="0 0 60 58" className="block w-full" aria-hidden>
                  <rect x="3" y="16" width="54" height="38" rx="9" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.2" />
                  <rect x="9" y="22" width="42" height="26" rx="6" fill="#8C5A2B" opacity="0.45" />
                  <rect x="0" y="10" width="60" height="11" rx="5.5" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
                </svg>
                {/* placed pencil stands in the slot */}
                {occupant && (
                  <div className="absolute inset-x-[26%]" style={{ bottom: "10%", animation: "star-pop .4s ease both" }} aria-hidden>
                    <PencilSvg p={occupant} />
                  </div>
                )}
                {/* slot position marker: dot matching target shade */}
                {!occupant && (
                  <div className="absolute inset-x-0 flex justify-center" style={{ bottom: "18%" }} aria-hidden>
                    <div className="h-3 w-3 rounded-full" style={{ background: spec.body, border: "2px solid #3B2E5A", opacity: 0.6 }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* light→dark guide strip (light on the RIGHT, matching RTL slot order) */}
        <div className="mx-auto mt-[1.5%] w-[64%]" aria-hidden>
          <div className="h-2.5 rounded-full" style={{ background: "linear-gradient(90deg,#3E2723 0%,#8E24AA 25%,#EF5350 50%,#FFB74D 75%,#FFE082 100%)", border: "2px solid #3B2E5A" }} />
          <div className="mt-0.5 flex justify-between text-[9px] font-black text-[#3B2E5A]">
            <span>{fa ? "تیره‌ترین" : "darkest"}</span>
            <span>{fa ? "روشن‌ترین" : "lightest"}</span>
          </div>
        </div>
      </div>

      {/* desk surface hint */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC4" />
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
            <span className="text-sm font-black">{fa ? "ترتیب مدادها عالی شد!" : "Perfect pencil order!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFE082", "#FFB74D", "#EF5350", "#8E24AA"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
