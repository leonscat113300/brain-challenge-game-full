"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 208 — The Lab Notebook. DOCX: سه ماده باید با هم ترکیب شوند   */
/* / ترتیب. An open notebook lists the recipe: 1 blue, 2 yellow,       */
/* 3 red. Drag the jars into the pot in that exact order; a wrong      */
/* pour washes the pot out (mistake). All three in order → the mix     */
/* turns green and celebrates.                                         */
/* ------------------------------------------------------------------ */

type Sub = "blue" | "yellow" | "red";

const RECIPE: Sub[] = ["blue", "yellow", "red"];

const SUBS: Array<{ id: Sub; fa: string; en: string; fill: string; dark: string }> = [
  { id: "blue", fa: "آبی", en: "blue", fill: "#4DD0E1", dark: "#00838F" },
  { id: "yellow", fa: "زرد", en: "yellow", fill: "#FFD154", dark: "#E8B940" },
  { id: "red", fa: "قرمز", en: "red", fill: "#EF5350", dark: "#C62828" },
];

export default function Level208({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ id: Sub; dx: number; dy: number } | null>(null);
  const [poured, setPoured] = useState<Sub[]>([]);
  const [wash, setWash] = useState(false);
  const [done, setDone] = useState(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const potRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const mixColor = () => {
    if (done || poured.length === RECIPE.length) return "#66BB6A";
    const any = SUBS.find((s) => s.id === poured[poured.length - 1]);
    return any?.dark ?? "#D7CCC8";
  };

  const onDown = (e: React.PointerEvent, id: Sub) => {
    if (solved || doneRef.current || poured.includes(id)) return;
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
    const p = potRef.current?.getBoundingClientRect();
    const hit = b && p && b.left + b.width / 2 >= p.left - 22 && b.left + b.width / 2 <= p.right + 22 && b.top + b.height / 2 >= p.top - 26 && b.top + b.height / 2 <= p.bottom + 22;
    setDrag(null);
    if (!hit) {
      sfx.fail();
      return;
    }
    const expected = RECIPE[poured.length];
    if (id !== expected) {
      sfx.fail();
      setWash(true);
      onMistake({
        fa: `ترتیب را از دفتر ببین! اول ${SUBS.find((s) => s.id === expected)!.fa} ریخته می‌شود.`,
        en: `Check the notebook order! ${SUBS.find((s) => s.id === expected)!.en} comes first.`,
      });
      timers.current.push(
        setTimeout(() => {
          setWash(false);
          setPoured([]);
        }, 900)
      );
      return;
    }
    const next = [...poured, id];
    setPoured(next);
    sfx.chime();
    onProgress(next.length / 4);
    if (next.length === RECIPE.length) {
      doneRef.current = true;
      timers.current.push(setTimeout(() => sfx.sparkle(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
    }
  };

  const mixLevel = Math.min(0.75, poured.length * 0.25);

  return (
    <Scene bg="linear-gradient(180deg,#FDEBDD 0%,#F2E1D5 100%)">
      {/* the open notebook with the recipe */}
      <div className="absolute" style={{ left: "4%", top: "6%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 200 120" className="block w-full">
          <rect x="4" y="4" width="192" height="112" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="96" y="4" width="3" height="112" fill="#3B2E5A" opacity="0.25" />
          <text x="50" y="24" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
            {fa ? "دفتر آزمایش" : "lab notebook"}
          </text>
          {RECIPE.map((s, i) => {
            const sub = SUBS.find((x) => x.id === s)!;
            return (
              <g key={s}>
                <text x="22" y={48 + i * 24} fontSize="14" fontWeight="900" fill="#EF6C00">
                  {`${num(i + 1, lang)}.`}
                </text>
                <circle cx="40" cy={43 + i * 24} r="8" fill={sub.fill} stroke="#3B2E5A" strokeWidth="2.4" />
                <text x="56" y={49 + i * 24} fontSize="13" fontWeight="900" fill="#3B2E5A">
                  {fa ? sub.fa : sub.en}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* the big pot (drop target) */}
      <div className="absolute" style={{ right: "16%", bottom: "10%", width: "34%" }}>
        {/* drop target covers the whole pot so pours onto the visible pot register */}
        <div ref={potRef} className="absolute inset-0" style={{ pointerEvents: "none" }} aria-hidden />
        <svg viewBox="0 0 150 120" className="block w-full" aria-hidden>
          <defs>
            <clipPath id="l208-pot-clip">
              <path d="M20 42 h110 q0 60 -55 60 q-55 0 -55 -60 Z" />
            </clipPath>
          </defs>
          {/* pot body */}
          <path d="M20 42 h110 q0 60 -55 60 q-55 0 -55 -60 Z" fill="#546E7A" stroke="#3B2E5A" strokeWidth="3.2" />
          {/* liquid inside the pot (clipped to the pot silhouette) */}
          <g clipPath="url(#l208-pot-clip)" style={{ transition: "opacity .4s ease", opacity: wash ? 0.25 : 1 }}>
            <rect x="18" y={100 - mixLevel * 46} width="114" height="120" fill={mixColor()} style={{ transition: "y .4s ease" }} />
            {done && <ellipse cx="75" cy={100 - mixLevel * 46 + 4} rx="40" ry="6" fill="#FFFFFF" opacity="0.35" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />}
          </g>
          {/* rim */}
          <rect x="8" y="36" width="134" height="12" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="0" y="52" width="18" height="10" rx="5" fill="#455A64" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="132" y="52" width="18" height="10" rx="5" fill="#455A64" stroke="#3B2E5A" strokeWidth="2.6" />
          {/* wash animation */}
          {wash && (
            <g opacity="0.8">
              <path d="M40 46 q35 14 70 0" stroke="#4DD0E1" strokeWidth="6" fill="none" strokeLinecap="round" style={{ animation: "breathe .8s ease-in-out infinite" }} />
            </g>
          )}
        </svg>
        {wash && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap", animation: "pop-in .25s ease both" }} aria-hidden>
            {fa ? "دور ریختیم!" : "washed out!"}
          </span>
        )}
      </div>

      {/* jars to drag */}
      {SUBS.map((s, i) => {
        if (poured.includes(s.id)) return null;
        const isDragging = drag?.id === s.id;
        return (
          <div
            key={s.id}
            ref={isDragging ? dragRef : undefined}
            role="button"
            aria-label={fa ? `ظرف ${s.fa}` : `${s.en} jar`}
            onPointerDown={(e) => onDown(e, s.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: `${62 + i * 12}%`,
              top: "8%",
              width: "9.5%",
              touchAction: "none",
              zIndex: isDragging ? 50 : 30,
              transform: isDragging ? `translate(${drag!.dx}px, ${drag!.dy}px) rotate(${i % 2 ? 7 : -7}deg)` : `rotate(${i % 2 ? 7 : -7}deg)`,
              transition: isDragging ? "none" : "transform .25s ease",
              animation: isDragging ? undefined : "bob 2.4s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <svg viewBox="0 0 60 74" className="block w-full" aria-hidden>
              <rect x="12" y="16" width="36" height="52" rx="10" fill={s.fill} stroke="#3B2E5A" strokeWidth="3" />
              <rect x="18" y="26" width="24" height="30" rx="6" fill="#FFFFFF" opacity="0.4" />
              <rect x="15" y="4" width="30" height="14" rx="7" fill={s.dark} stroke="#3B2E5A" strokeWidth="2.6" />
            </svg>
          </div>
        );
      })}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مخلوط سبز آماده شد!" : "The green mix is ready!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
