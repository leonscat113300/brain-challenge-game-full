"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 525 — The Odd Die («تاس ناسازگار»). DOCX:                     */
/* «کدام تاس با الگوی روبه‌رو ناسازگار است؟» — a real die's opposite    */
/* faces sum to 7; one die breaks that rule.                          */
/* Mechanic: Opposite-Face Spin Check (medium). Mind Lab.             */
/* SCENE: lab bench; four dice in cradles at x 240/380/520/660 (y 270),*/
/* each showing TOP + FRONT faces as pip-pairs; a small «چرخش» button */
/* under each die tumbles it 90° to reveal the other visible pair.    */
/* Dice data (top,front / other pair):                                */
/*   die 0: (1,6)✓ / (2,5)✓   die 1: (3,4)✓ / (6,1)✓                  */
/*   die 2 (ODD): (6,2)✗ / (4,3)✓   die 3: (5,2)? 5+2=7 ✓ / (1,6)✓    */
/* INTERACTION: tap a die's spin button → tumble animation + new pair;*/
/* tap the die ITSELF to accuse it: odd die → win; real die → mistake.*/
/* hintPulse: the spin buttons until the odd die is accused.           */
/* KEY LAYOUT: dice x 240..660 y 270 (w 13%); spin buttons y 380.      */
/* DIFFERS from L505 (card spin to read a digit): here spinning reveals*/
/* hidden face PAIRS for sum-to-7 logic — new mechanism & theme.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const DICE_X = [240, 380, 520, 660];
const DICE_Y = 270;
const ODD = 2;
/* [topFace, frontFace] pairs; pairs[0] shown first, spin toggles */
const PAIRS: [number, number][][] = [
  [
    [1, 6],
    [2, 5],
  ],
  [
    [3, 4],
    [6, 1],
  ],
  [
    [6, 2],
    [4, 3],
  ],
  [
    [5, 2],
    [1, 6],
  ],
];

const PIP_POS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

function DieFace({ top, front }: { top: number; front: number }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* top face (diamond) */}
      <polygon points="50,4 92,26 50,48 8,26" fill="#FFFDF5" stroke="#8C9BB0" strokeWidth="3.5" />
      {PIP_POS[top]?.map(([px, py], i) => (
        <circle key={`t${i}`} cx={50 + (px - 50) * 0.42} cy={26 + (py - 50) * 0.2} r="4.4" fill="#4E342E" />
      ))}
      {/* front face */}
      <rect x="8" y="48" width="84" height="66" rx="10" fill="#FFFDF5" stroke="#8C9BB0" strokeWidth="3.5" />
      {PIP_POS[front]?.map(([px, py], i) => (
        <circle key={`f${i}`} cx={8 + (px / 100) * 84} cy={48 + (py / 100) * 66} r="6" fill="#4E342E" />
      ))}
      {/* side hint */}
      <polygon points="92,26 92,114 50,114 50,48" fill="#E8EEF5" stroke="#8C9BB0" strokeWidth="3" />
    </svg>
  );
}

export default function Level525({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [spinIdx, setSpinIdx] = useState<number[]>(() => [0, 0, 0, 0]);
  const [tumble, setTumble] = useState<{ i: number; k: number } | null>(null);
  const [accused, setAccused] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const spinsRef = useRef(solved ? 1 : 0);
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
    setAccused(ODD);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function spin(i: number) {
    if (solved || celebrate || accused !== null) return;
    setSpinIdx((s) => s.map((v, k) => (k === i ? (v + 1) % 2 : v)));
    setTumble({ i, k: Date.now() });
    timers.current.push(window.setTimeout(() => setTumble(null), 500));
    sfx.tick();
    if (spinsRef.current === 0) {
      spinsRef.current = 1;
      onProgress(0.5);
    }
  }

  function accuse(i: number) {
    if (solved || celebrate || accused !== null) return;
    if (spinsRef.current === 0) {
      sfx.pop();
      setToast({ fa: "اول با دکمهٔ چرخش، جفت‌های روبه‌رو را ببین!", en: "Use the spin buttons to inspect opposite pairs first!" });
      timers.current.push(window.setTimeout(() => setToast(null), 2000));
      return;
    }
    if (i === ODD) {
      win();
      return;
    }
    const [a, b] = PAIRS[i][spinIdx[i]];
    wrong({
      fa: `جفت ${num(a, "fa")} و ${num(b, "fa")} جمعش ${num(a + b, "fa")} است؛ این تاس سالم است!`,
      en: `Pair ${a} and ${b} sums to ${a + b}; this die is fine!`,
    });
  }

  const frozen = solved || celebrate;
  const hlSpins = hintPulse > 0 && !frozen && accused === null;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l525-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l525-tumble { 0% { transform: translate(-50%, -50%) rotateX(0deg); } 50% { transform: translate(-50%, -50%) rotateX(90deg) scale(.92); } 100% { transform: translate(-50%, -50%) rotateX(180deg); } }
        @keyframes l525-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          <rect x="50" y="330" width="800" height="16" rx="8" fill="#C9B0C2" stroke="#9C6B8E" strokeWidth="3.5" />
          {/* cradle shadows */}
          {DICE_X.map((x) => (
            <ellipse key={`cr${x}`} cx={x} cy={322} rx="56" ry="10" fill="#00000012" />
          ))}
        </svg>
      </div>

      {/* the dice */}
      {DICE_X.map((x, i) => {
        const [top, front] = PAIRS[i][spinIdx[i]];
        const sums7 = top + front === 7;
        return (
          <div key={`die`} className="absolute" style={{ left: 0, right: 0, top: 0, bottom: 0, pointerEvents: "none", zIndex: 20 }}>
            <button
              type="button"
              onClick={() => accuse(i)}
              disabled={frozen || accused !== null}
              aria-label={fa ? `تاس ${num(i + 1, "fa")}` : `die ${i + 1}`}
              className="absolute block border-0 bg-transparent p-0"
              style={{
                left: `${pctX(x)}%`,
                top: `${pctY(DICE_Y)}%`,
                width: "12.5%",
                minWidth: 58,
                aspectRatio: "100 / 120",
                transform: "translate(-50%, -50%)",
                zIndex: 20,
                cursor: frozen || accused !== null ? "default" : "pointer",
                pointerEvents: "auto",
                animation: accused === i ? "l525-glow 1.2s ease-in-out infinite" : tumble?.i === i ? "l525-tumble .5s ease both" : undefined,
              }}
            >
              <DieFace top={top} front={front} />
              <span
                className="absolute"
                style={{ left: "50%", top: "-16%", transform: "translateX(-50%)", background: sums7 ? "#E2F4EA" : "#FDE7E7", border: `2.5px solid ${sums7 ? "#7CB56B" : "#E57373"}`, borderRadius: 999, padding: "0 8px", whiteSpace: "nowrap" }}
                aria-hidden
              >
                <span className="text-[11px] font-black" style={{ color: sums7 ? "#2E7D32" : "#BF360C" }} dir="ltr">
                  {num(top, "fa")} + {num(front, "fa")} = {num(top + front, "fa")}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => spin(i)}
              disabled={frozen || accused !== null}
              aria-label={fa ? `چرخش تاس ${num(i + 1, "fa")}` : `spin die ${i + 1}`}
              className="absolute block rounded-full border-0"
              style={{
                left: `${pctX(x)}%`,
                top: `${pctY(392)}%`,
                transform: "translate(-50%, -50%)",
                width: 44,
                height: 44,
                background: "#FFD154",
                border: "3px solid #C9A227",
                color: "#4E342E",
                fontSize: 13,
                fontWeight: 900,
                cursor: frozen || accused !== null ? "default" : "pointer",
                pointerEvents: "auto",
                zIndex: 21,
                animation: hlSpins ? `l525-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <span dir={fa ? "rtl" : "ltr"}>{fa ? "چرخش" : "SPIN"}</span>
            </button>
          </div>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "9%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "جمع دو وجه روبه‌روی تاس واقعی ۷ است؛ کدام تاس ناسازگار است؟" : "A real die's opposite faces sum to 7; which die breaks the rule?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "57%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "تاس‌ها را چرخاندم؛ تاس ناسازگار پیدا شد!"
              : "I spun the dice and found the rule-breaker!"
            : fa
              ? "جفت‌ها را با چرخش ببین، بعد تاس ناسازگار را اعلام کن."
              : "Spin to see the pairs, then accuse the inconsistent die."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `تاس ${num(ODD + 1, "fa")} ناسازگار بود!` : `Die ${ODD + 1} was the odd one!`}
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
