"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 531 — The Heaviest Box («سنگین‌ترین جعبه»). DOCX:             */
/* «سه جعبه با وزن‌های متفاوت داریم؛ بدون ترازو سنگین‌ترین را پیدا     */
/* کن.» — compare pairwise WITHOUT a scale: push each box with an     */
/* identical impulse; the lighter one slides farther.                 */
/* Mechanic: Push-Distance Weight Compare (medium). Mind Lab.         */
/* SCENE: lab floor with three boxes on a track: box0 (weights 9) at  */
/* (250,300) SMALL size, box1 (w 5) at (450,300) LARGE, box2 (w 2) at */
/* (650,300) MEDIUM — sizes deliberately do NOT match weights. A      */
/* «هل بده» (push) button under each box.                             */
/* INTERACTION: tap a box's push button → the box slides by 160/weight*/
/* px (9→18, 5→32, 2→80) with a slide animation; slides are capped at */
/* the track edge. After pushing (any boxes, any number of times), tap*/
/* a BOX to declare the heaviest: correct = the least-sliding one     */
/* (box0, small). Wrong → mistake. Track shows distance marks.        */
/* hintPulse: push buttons until all pushed, then free.               */
/* KEY LAYOUT: boxes (250/450/650, 300); buttons y 392; track y 300.   */
/* DIFFERS from L432 (drag boxes onto a scale): identical-impulse     */
/* push physics — new mechanism.                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const WEIGHTS = [9, 5, 2];
const SIZES = [62, 96, 78]; /* scene px — deliberately mismatched */
const BASE_X = [250, 450, 650];
const HEAVIEST = 0;
const IMPULSE = 240; /* distance = IMPULSE / weight */

export default function Level531({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [slide, setSlide] = useState<number[]>(() => [0, 0, 0]);
  const [pushed, setPushed] = useState<boolean[]>(() => [solved, solved, solved]);
  const [accused, setAccused] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function push(i: number) {
    if (solved || celebrate || accused !== null) return;
    const d = Math.round(IMPULSE / WEIGHTS[i]);
    setSlide((s) => s.map((v, k) => (k === i ? Math.min(v + d, 190) : v)));
    setPushed((p) => {
      const next = [...p];
      next[i] = true;
      if (!next.every(Boolean) && !pushed[i]) {
        /* first push overall reveals progress */
      }
      return next;
    });
    sfx.whoosh();
    if (!pushed[0] && !pushed[1] && !pushed[2]) onProgress(0.5);
  }

  function accuse(i: number) {
    if (solved || celebrate || accused !== null) return;
    if (!pushed.every(Boolean)) {
      sfx.pop();
      setToast({ fa: "اول هر سه جعبه را هل بده تا مقایسه کنی!", en: "Push all three boxes first to compare!" });
      timers.current.push(window.setTimeout(() => setToast(null), 2000));
      return;
    }
    if (i === HEAVIEST) {
      setAccused(i);
      win();
      return;
    }
    wrong({
      fa: "این جعبه دورتر لغزید؛ سبک‌تر است!",
      en: "This one slid farther; it is lighter!",
    });
  }

  const frozen = solved || celebrate;
  const allPushed = pushed.every(Boolean);
  const hlButtons = hintPulse > 0 && !frozen && !allPushed;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l531-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l531-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
      `}</style>

      {/* backdrop: floor + track + distance marks */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* track */}
          <rect x="70" y="345" width="780" height="14" rx="7" fill="#C9B0C2" stroke="#9C6B8E" strokeWidth="3.5" />
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={`mk${i}`} x1={150 + i * 70} y1="345" x2={150 + i * 70} y2="359" stroke="#9C6B8E" strokeWidth="2.5" />
          ))}
        </svg>
      </div>

      {/* boxes + push buttons */}
      {BASE_X.map((bx, i) => {
        const size = SIZES[i] / 900;
        const wPct = `${(SIZES[i] / 900) * 96 + 0.6}%`;
        void size;
        const curX = bx + slide[i];
        const isHeavy = accused === i;
        return (
          <div key={`bx${i}`} className="absolute" style={{ left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 20 }}>
            <button
              type="button"
              onClick={() => accuse(i)}
              disabled={frozen || accused !== null}
              aria-label={fa ? `جعبهٔ ${num(i + 1, "fa")}` : `box ${i + 1}`}
              className="absolute block border-0 bg-transparent p-0"
              style={{
                left: `${pctX(curX)}%`,
                top: `${pctY(300)}%`,
                width: wPct,
                aspectRatio: "1 / 0.82",
                transform: "translate(-50%, -50%)",
                zIndex: 20,
                cursor: frozen || accused !== null ? "default" : "pointer",
                pointerEvents: "auto",
                transition: "left .8s cubic-bezier(.2,.8,.3,1)",
                animation: isHeavy ? "l531-glow 1.2s ease-in-out infinite" : undefined,
              }}
            >
              <svg viewBox="0 0 100 82" className="block h-full w-full" aria-hidden>
                <rect x="6" y="8" width="88" height="66" rx="10" fill={COLORS_BG[i]} stroke="#5D4037" strokeWidth="4" />
                <line x1="6" y1="30" x2="94" y2="30" stroke="#5D4037" strokeWidth="3" opacity="0.5" />
                <text x="50" y="58" textAnchor="middle" fontSize="17" fontWeight={900} fill="#FFF8E1">
                  {num(i + 1, "fa")}
                </text>
              </svg>
            </button>
            <button
              type="button"
              onClick={() => push(i)}
              disabled={frozen || accused !== null}
              aria-label={fa ? `هل بده جعبهٔ ${num(i + 1, "fa")}` : `push box ${i + 1}`}
              className="absolute block rounded-full border-0"
              style={{
                left: `${pctX(bx)}%`,
                top: `${pctY(398)}%`,
                transform: "translate(-50%, -50%)",
                width: 74,
                height: 40,
                background: "#FFD154",
                border: "3px solid #C9A227",
                color: "#4E342E",
                fontSize: 13,
                fontWeight: 900,
                cursor: frozen || accused !== null ? "default" : "pointer",
                pointerEvents: "auto",
                zIndex: 21,
                animation: hlButtons && !pushed[i] ? `l531-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <span dir={fa ? "rtl" : "ltr"}>{fa ? "هل بده" : "PUSH"}</span>
            </button>
          </div>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "بدون ترازو: هر جعبه را هل بده و سنگین‌ترین را اعلام کن!" : "No scale: push each box and declare the heaviest!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "64%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "جعبهٔ کم‌حرکت سنگین‌ترین بود!"
              : "The least-moving box was the heaviest!"
            : fa
              ? "جعبهٔ سبک‌تر با همان نیرو دورتر می‌لغزد."
              : "With the same push, the lighter box slides farther."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `جعبهٔ ${num(HEAVIEST + 1, "fa")} سنگین‌ترین است!` : `Box ${HEAVIEST + 1} is the heaviest!`}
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

const COLORS_BG = ["#9C6B8E", "#C77B3B", "#7A8B3F"];
