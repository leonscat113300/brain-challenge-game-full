"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 234 — Orange Maker. DOCX: کدام ترکیب رنگی نارنجی می‌سازد؟ /    */
/* رنگ قرمز و زرد را با هم ترکیب کن. (Mix — Jars)                      */
/* Three paint jars on a shelf; a big mixing pot below. Drag jars onto */
/* the pot. red+yellow → orange → win. red+blue → purple (mistake),    */
/* yellow+blue → green (mistake), same jar twice → mistake.            */
/* ------------------------------------------------------------------ */

type JarId = "red" | "yellow" | "blue";
const JARS: Array<{ id: JarId; fill: string; label: { fa: string; en: string } }> = [
  { id: "red", fill: "#EF5350", label: { fa: "قرمز", en: "red" } },
  { id: "yellow", fill: "#FFD154", label: { fa: "زرد", en: "yellow" } },
  { id: "blue", fill: "#4FA3E3", label: { fa: "آبی", en: "blue" } },
];

const MIX: Record<string, string | null> = {
  "red+yellow": "#FF9838",
  "yellow+red": "#FF9838",
  "red+blue": "#8E44AD",
  "blue+red": "#8E44AD",
  "yellow+blue": "#7CB342",
  "blue+yellow": "#7CB342",
  "red+red": null,
  "yellow+yellow": null,
  "blue+blue": null,
};

export default function Level234({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [poured, setPoured] = useState<JarId[]>([]);
  const [potColor, setPotColor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const jarRefs: Record<JarId, React.RefObject<HTMLDivElement | null>> = {
    red: useRef<HTMLDivElement | null>(null),
    yellow: useRef<HTMLDivElement | null>(null),
    blue: useRef<HTMLDivElement | null>(null),
  };
  const potRef = useRef<HTMLDivElement | null>(null);

  const hooks: Record<JarId, ReturnType<typeof useDragMove>> = {
    red: useDragMove(),
    yellow: useDragMove(),
    blue: useDragMove(),
  };

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1700)
    );
  };

  const pour = (id: JarId) => () => {
    const h = hooks[id];
    if (!h.dragging) return;
    if (doneRef.current || solved) return;
    if (overElement(jarRefs[id], potRef, 18)) {
      const next = [...poured, id];
      // first jar: a valid intermediate step — the pot shows that color
      if (next.length === 1) {
        setPoured(next);
        setPotColor(JARS.find((j) => j.id === id)!.fill);
        sfx.whoosh();
        onProgress(0.45);
        h.reset();
        return;
      }
      const result = MIX[next.join("+")] ?? null;
      if (result === "#FF9838") {
        setPoured(next);
        setPotColor(result);
        sfx.whoosh();
        onProgress(0.8);
        h.reset();
        timers.current.push(setTimeout(() => sfx.pop(), 350));
        timers.current.push(setTimeout(finish, 900));
        return;
      }
      // wrong pair or duplicate jar — reset the pot
      sfx.fail();
      if (next[0] === next[1]) {
        onMistake({
          fa: "یک شیشه دوبار ریخته نمی‌شود!",
          en: "You can't pour the same jar twice!",
        });
      } else {
        onMistake({
          fa: result === "#8E44AD" ? "بنفش نشد؛ این ترکیب نارنجی نمی‌سازد!" : "سبز نشد؛ این ترکیب نارنجی نمی‌سازد!",
          en: result === "#8E44AD" ? "That made purple, not orange!" : "That made green, not orange!",
        });
      }
      setPoured([]);
      setPotColor(null);
      h.reset();
      return;
    }
    h.reset();
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* shelf */}
      <div className="absolute" style={{ left: "8%", top: "12%", width: "84%" }} aria-hidden>
        <div className="flex items-end justify-around px-[4%]">
          {JARS.map((j) => {
            const used = poured.includes(j.id);
            return (
              <div key={j.id} className="relative" style={{ width: "26%" }}>
                <div
                  ref={jarRefs[j.id]}
                  {...hooks[j.id].bind}
                  onPointerUp={pour(j.id)}
                  className="cursor-grab touch-none"
                  style={{
                    transform: `translate(${hooks[j.id].x}px, ${hooks[j.id].y}px)`,
                    visibility: used ? "hidden" : "visible",
                    filter: hintPulse > 0 && !solved && j.id !== "blue" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                  }}
                  role="button"
                  aria-label={fa ? `شیشهٔ رنگ ${j.label.fa}` : `${j.label.en} jar`}
                >
                  <svg viewBox="0 0 80 96" className="block w-full">
                    <rect x="24" y="4" width="32" height="12" rx="4" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
                    <rect x="16" y="16" width="48" height="72" rx="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
                    <rect x="22" y="42" width="36" height="40" rx="8" fill={j.fill} />
                    <path d="M22 48 q18 8 36 0" fill="none" stroke="#3B2E5A" strokeWidth="2" opacity="0.5" />
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
        <svg viewBox="0 0 400 12" preserveAspectRatio="none" className="block w-full">
          <rect width="400" height="10" rx="4" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* mixing pot */}
      <div ref={potRef} className="absolute" style={{ left: "30%", top: "52%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 160 120" className="block w-full">
          <rect x="66" y="0" width="28" height="14" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="80" cy="18" rx="56" ry="12" fill="#BDBDBD" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M24 18 L38 108 a8 8 0 0 0 8 6 h68 a8 8 0 0 0 8 -6 L136 18" fill="#9E9E9E" stroke="#3B2E5A" strokeWidth="3.4" />
          {potColor && (
            <path d="M32 24 L44 104 a6 6 0 0 0 6 4 h60 a6 6 0 0 0 6 -4 L128 24 Z" fill={potColor} style={{ animation: done ? "breathe 1s ease-in-out infinite" : undefined }} />
          )}
          {done && (
            <g style={{ animation: "breathe 1.2s ease-in-out infinite" }}>
              <circle cx="62" cy="16" r="7" fill="#FFB74D" opacity="0.85" />
              <circle cx="84" cy="8" r="9" fill="#FFCC80" opacity="0.8" />
              <circle cx="104" cy="14" r="6" fill="#FFB74D" opacity="0.85" />
            </g>
          )}
        </svg>
      </div>

      {/* label under pot */}
      <div className="absolute" style={{ left: "34%", top: "86%", width: "32%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3B2E5A]">
          {done ? (fa ? "نارنجی!" : "orange!") : poured.length === 1 ? (fa ? "یک رنگ ریخته شد" : "one color in") : fa ? "دیگ ترکیب" : "mixing pot"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#FF9838", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "رنگ نارنجی ساخته شد!" : "Orange mixed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#FF9838", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
