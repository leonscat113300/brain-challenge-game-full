"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 169 — The Distracted Student. DOCX: دانش‌آموز نمی‌تواند       */
/* تمرکز کند. / اسباب‌بازی روی میز را داخل کشو قرار بده. Drag the     */
/* wobbling robot toy into the desk drawer: the drawer closes, the    */
/* scattered thought bubbles merge into one calm bubble and the       */
/* student smiles. Dropping the toy anywhere else is a mistake.       */
/* ------------------------------------------------------------------ */

function RobotSvg() {
  return (
    <svg viewBox="0 0 60 70" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
      <rect x="18" y="4" width="24" height="14" rx="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M26 4 v-2 M34 4 v-2" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="12" y="18" width="36" height="26" rx="8" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="24" cy="30" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="36" cy="30" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="24" cy="30" r="1.8" fill="#3B2E5A" />
      <circle cx="36" cy="30" r="1.8" fill="#3B2E5A" />
      <rect x="24" y="44" width="12" height="12" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="14" y="56" width="10" height="10" rx="4" fill="#8B84A3" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="36" y="56" width="10" height="10" rx="4" fill="#8B84A3" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="4" y="22" width="8" height="16" rx="4" fill="#8B84A3" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="48" y="22" width="8" height="16" rx="4" fill="#8B84A3" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

export default function Level169({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number } | null>(null);
  const [toyGone, setToyGone] = useState(false);
  const [drawerAnim, setDrawerAnim] = useState<"open" | "closed" | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const toyRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onToyDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || toyGone) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragDelta({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onToyMove = (e: React.PointerEvent) => {
    if (!dragDelta) return;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onToyUp = () => {
    if (!dragDelta) return;
    /* rects include the live transform, so the visual position is tested */
    const t = toyRef.current?.getBoundingClientRect();
    const d = drawerRef.current?.getBoundingClientRect();
    const hit =
      t && d && t.left + t.width / 2 >= d.left - 8 && t.left + t.width / 2 <= d.right + 8 && t.top + t.height / 2 >= d.top - 8 && t.top + t.height / 2 <= d.bottom + 8;
    setDragDelta(null);
    if (hit) {
      putAway();
    } else {
      sfx.fail();
      onMistake(lang === "fa" ? { fa: "این‌جا جای اسباب‌بازی نیست؛ بگذارش توی کشو!", en: "Not here! Put the toy in the drawer!" } : undefined);
    }
  };

  const putAway = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setToyGone(true);
    setDrawerAnim("open");
    sfx.unlock();
    onProgress(0.7);
    timers.current.push(
      setTimeout(() => {
        setDrawerAnim("closed");
        sfx.pop();
      }, 650)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1200));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2200)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3F0FA 0%,#E4DEF2 100%)">
      {/* student behind the desk */}
      <div className="absolute" style={{ left: "12%", top: "4%", width: "40%" }}>
        <svg viewBox="0 0 160 130" className="block w-full">
          {/* scattered thought bubbles (pre) vs single calm bubble (post) */}
          {!done ? (
            <g>
              <circle cx="30" cy="26" r="13" fill="#E4E1EE" stroke="#8B84A3" strokeWidth="2.4" />
              <path d="M24 26 h12 M30 20 v12" stroke="#8B84A3" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="74" cy="14" r="10" fill="#E4E1EE" stroke="#8B84A3" strokeWidth="2.4" />
              <circle cx="74" cy="14" r="3.4" fill="#8B84A3" />
              <circle cx="108" cy="30" r="12" fill="#E4E1EE" stroke="#8B84A3" strokeWidth="2.4" />
              <path d="M102 34 l12 -8" stroke="#8B84A3" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="58" cy="44" r="5" fill="#E4E1EE" stroke="#8B84A3" strokeWidth="2" />
              <circle cx="86" cy="46" r="4" fill="#E4E1EE" stroke="#8B84A3" strokeWidth="2" />
            </g>
          ) : (
            <g>
              <circle cx="70" cy="26" r="17" fill="#DFF3E1" stroke="#4CAF50" strokeWidth="3" />
              <path d="M62 26 l6 6 l11 -12" fill="none" stroke="#4CAF50" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="46" cy="48" r="5" fill="#DFF3E1" stroke="#4CAF50" strokeWidth="2" />
              <circle cx="54" cy="57" r="3.4" fill="#DFF3E1" stroke="#4CAF50" strokeWidth="2" />
            </g>
          )}
          {/* head */}
          <circle cx="80" cy="84" r="24" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M58 80 Q62 60 80 60 Q98 60 102 80 Q92 70 80 71 Q68 70 58 80 Z" fill="#8C5A2B" />
          {done ? (
            <>
              <path d="M70 84 q4 -4 8 0" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M86 84 q4 -4 8 0" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M74 94 Q80 99 86 94" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="72" cy="84" r="3" fill="#3B2E5A" />
              <circle cx="90" cy="84" r="3" fill="#3B2E5A" />
              <path d="M74 95 Q80 92 86 95" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            </>
          )}
        </svg>
      </div>

      {/* desk with drawer */}
      <div className="absolute" style={{ left: "8%", right: "8%", bottom: "7%", height: "44%" }}>
        {/* drawer (drop target) */}
        <div
          ref={drawerRef}
          className="absolute rounded-xl border-4 border-[#3B2E5A]"
          style={{ left: "26%", width: "48%", top: "44%", bottom: "0%", background: drawerAnim === "open" ? "#B57748" : "#C98A5B", transition: "background .3s ease" }}
        >
          <div
            className="absolute rounded-lg border-[3px] border-[#3B2E5A]"
            style={{
              inset: "12% 8%",
              background: "#E8A81C",
              transform: drawerAnim === "open" ? "translateY(46%)" : "translateY(0)",
              transition: "transform .5s ease",
              zIndex: 5,
            }}
          >
            <div className="absolute left-1/2 top-1/2 h-3.5 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154]" />
          </div>
          {toyGone && drawerAnim === "open" && (
            <div className="absolute left-1/2 z-10" style={{ top: "8%", width: "44%", transform: "translateX(-50%)", animation: "drop-fall .5s ease-in both" }}>
              <RobotSvg />
            </div>
          )}
        </div>
        {/* desktop */}
        <div className="absolute inset-x-0 top-0 h-[22%] rounded-xl border-4 border-[#3B2E5A] bg-[#A97142]" />
        {/* open book on the desktop */}
        <svg viewBox="0 0 90 40" className="absolute" style={{ left: "8%", top: "-16%", width: "34%" }} aria-hidden>
          <path d="M8 34 Q24 26 45 32 Q66 26 82 34 L82 12 Q66 4 45 10 Q24 4 8 12 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M45 10 v22" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M14 18 h22 M14 24 h20 M52 18 h22 M52 24 h18" stroke="#8B84A3" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {/* toy on the desktop (draggable) */}
        {!toyGone && (
          <div
            ref={toyRef}
            role="button"
            aria-label={lang === "fa" ? "اسباب‌بازی ربات" : "robot toy"}
            onPointerDown={onToyDown}
            onPointerMove={onToyMove}
            onPointerUp={onToyUp}
            onPointerCancel={onToyUp}
            className="absolute cursor-grab"
            style={{
              right: "10%",
              top: "-38%",
              width: "26%",
              touchAction: "none",
              zIndex: dragDelta ? 50 : 30,
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              transform: dragDelta ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
              transition: dragDelta ? "none" : "transform .25s ease",
              animation: dragDelta ? undefined : "wobble 1.6s ease-in-out infinite",
            }}
          >
            <RobotSvg />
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
            <span className="text-sm font-black">{lang === "fa" ? "حالا می‌تواند تمرکز کند!" : "Now he can focus!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "24%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
