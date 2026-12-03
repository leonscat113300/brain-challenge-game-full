"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 552 — The Odd Symbol Out («نماد ناهم‌جهت»). DOCX (552):        */
/* «یک صفحه پر از نمادهای تکراری است؛ نماد متفاوت را پیدا کن — نمادی   */
/* که جهت آن با بقیه تفاوت دارد.»                                      */
/* Adapted: every pinwheel spins CLOCKWISE except ONE that spins       */
/* COUNTER-clockwise — same size, same color; direction is the only    */
/* clue, so observation must follow motion, not a static picture.      */
/* Mechanic: Counter-Rotation Outlier Tap (easy). Final Trial.         */
/* SCENE: 5×4 grid of spinning pinwheels (20 cells, odd = cell 13).    */
/* INTERACTION: tap the counter-rotating pinwheel; wrong taps shake.   */
/* WIN: odd pinwheel glows gold, the rest dim, banner + confetti.      */
/* hintPulse: the odd cell ring.                                       */
/* DIFFERS from the three static "Spot Odd" levels: the outlier is     */
/* defined by live rotation direction, not shape/color.                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const COLS = [170, 305, 440, 575, 710];
const ROWS = [140, 210, 280, 350];
const ODD = 13;

function Pinwheel({ dim, gold }: { dim: boolean; gold: boolean }) {
  return (
    <svg viewBox="0 0 72 72" className="h-[36px] w-[36px]" style={{ opacity: dim ? 0.32 : 1, transition: "opacity .5s" }} aria-hidden>
      <g style={{ transformOrigin: "36px 36px" }}>
        {[0, 90, 180, 270].map((a) => (
          <ellipse key={a} cx="36" cy="19" rx="10" ry="15" fill={gold ? "#E0A62B" : "#827717"} stroke={gold ? "#C9A227" : "#6d5c00"} strokeWidth="2.5" transform={`rotate(${a} 36 36)`} />
        ))}
        <circle cx="36" cy="36" r="7.5" fill={gold ? "#FFD154" : "#C9A227"} stroke="#a97f1c" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

export default function Level552({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function pick(i: number) {
    if (solved || celebrate) return;
    if (i === ODD) {
      sfx.pop();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 800));
    } else {
      setShakeIdx(i);
      timers.current.push(window.setTimeout(() => setShakeIdx(null), 380));
      wrong({
        fa: "این یکی هم‌جهت بقیه می‌چرخد؛ به سمتِ چرخش خیره شو!",
        en: "This one spins the same way; watch the direction of rotation!",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const cells = Array.from({ length: 20 }, (_, i) => i);

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l552-spin { to { transform: rotate(360deg); } }
        @keyframes l552-spin-rev { to { transform: rotate(-360deg); } }
        @keyframes l552-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l552-shake { 0%,100% { transform: translate(-50%,-50%) rotate(0); } 25% { transform: translate(-50%,-50%) rotate(-7deg); } 75% { transform: translate(-50%,-50%) rotate(7deg); } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
        </svg>
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(62)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "همهٔ آسیاب‌بادی‌ها یک‌جهت می‌چرخند… همه؟!" : "All pinwheels spin one way… all of them?!"}
        </span>
      </div>

      {/* pinwheel grid */}
      {cells.map((i) => {
        const x = COLS[i % 5];
        const y = ROWS[Math.floor(i / 5)];
        const isOdd = i === ODD;
        const dim = celebrate && !isOdd;
        const gold = celebrate && isOdd;
        return (
          <button
            key={`pw${i}`}
            type="button"
            onClick={() => pick(i)}
            disabled={frozen}
            aria-label={fa ? `آسیاب ${num(i + 1, "fa")}` : `pinwheel ${i + 1}`}
            className="absolute block rounded-full border-0 bg-transparent p-0"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(y)}%`,
              width: 44,
              height: 44,
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              cursor: frozen ? "default" : "pointer",
              animation: shakeIdx === i ? "l552-shake .32s ease" : hl && isOdd ? "l552-hint 1.1s ease-in-out infinite" : undefined,
              boxShadow: gold ? "0 0 0 5px #FFD154, 0 0 22px #FFD154" : undefined,
              borderRadius: 999,
            }}
          >
            <span
              className="block"
              style={{
                animation: celebrate ? undefined : isOdd ? "l552-spin-rev 6s linear infinite" : "l552-spin 6s linear infinite",
                display: "inline-block",
              }}
            >
              <Pinwheel dim={dim} gold={gold} />
            </span>
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "86%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "94.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "آسیابِ خلاف‌جهت را پیدا کردی؛ چشمِ تیزبینی داری!"
              : "You spotted the counter-rotating pinwheel — sharp eyes!"
            : fa
              ? "جهتِ چرخش هر آسیاب را زیر نظر بگیر."
              : "Watch the spin direction of each pinwheel."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جهتِ مخالف را پیدا کردی!" : "You found the odd direction!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
