"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 517 — The Decimal Duel («نبرد اعشارها»). DOCX:                */
/* «کدام عدد بزرگ‌تر است؟ ۰٫۹ یا ۰٫۸۹؟» — count hundredths, not the    */
/* digit length: 0.9 = 0.90 beats 0.89.                               */
/* Mechanic: Expand-to-Hundredths Compare (special). Candy shop.      */
/* SCENE: cream candy-shop wall + wooden counter; question banner top */
/* (450,70). Two chocolate bars on plates: bar A «۰٫۹» (260,235)      */
/* drawn as a 10x10 mini-square grid with 90 filled squares (9 full   */
/* columns, one empty column); bar B «۰٫۸۹» (640,235) with 89 filled  */
/* (8 full columns + 9 squares of the 9th). Big decimal labels.       */
/* INTERACTION: tapping a collapsed bar EXPANDS it into a big hundred */
/* grid overlay (center stage) with a «۹۰ خانهٔ پر از ۱۰۰» style badge */
/* and a «همین بزرگ‌تر است!» claim button. Once BOTH bars have been    */
/* expanded once (onProgress(.5)), a collapsed tap acts as the ANSWER */
/* claim: the bigger bar (۰٫۹) wins, the smaller (۰٫۸۹) is a trap.    */
/* MISTAKE PATHS: claiming ۰٫۸۹ (collapsed tap or overlay button) →   */
/* mistake + «خانه‌های صدگان را بشمار: ۹۰ در برابر ۸۹!».               */
/* WIN: ۰٫۹ bar lifts, a golden crown drops on it, glow + badge +     */
/* confetti → onSolved.                                               */
/* hintPulse: both bars until both were expanded, then bar A (answer).*/
/* KEY LAYOUT: barA (260,235) w 21%; barB (640,235) w 21%; overlay    */
/* centered 46% wide; crown above bar A.                              */
/* DIFFERS from L496 (magnifier) and L508 (range bar): hundredths     */
/* reveal by bar expansion + claim-the-bigger taps.                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

/* chocolate palette */
const CHOCO = "#5D4037";
const CHOCO_DARK = "#4E342E";
const MILK = "#8D6E63";
const EMPTY_FILL = "#FFFDF5";

type Which = "a" | "b";

/* decimal label: Persian uses ٫ separator, digits via num() */
function decLabel(fa: boolean, which: Which): string {
  if (which === "a") return fa ? `${num(0, "fa")}٫${num(9, "fa")}` : "0.9";
  return fa ? `${num(0, "fa")}٫${num(8, "fa")}${num(9, "fa")}` : "0.89";
}

/* filled square count per column (col 0..9), rows top→bottom 0..9 */
function filledCount(which: Which): number {
  return which === "a" ? 90 : 89;
}

function isFilled(which: Which, col: number, row: number): boolean {
  if (which === "a") return col < 9;
  if (col < 8) return true;
  if (col === 8) return row < 9;
  return false;
}

function BarArt({ which, big }: { which: Which; big?: boolean }) {
  const sq = big ? 32 : 13;
  const gap = big ? 3 : 1.6;
  const pad = big ? 14 : 9;
  const size = sq + gap;
  const w = pad * 2 + size * 10;
  const h = pad * 2 + size * 10;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-full w-full" aria-hidden>
      <rect x="2" y="2" width={w - 4} height={h - 4} rx={big ? 22 : 12} fill={CHOCO} stroke={CHOCO_DARK} strokeWidth={big ? 5 : 3} />
      {Array.from({ length: 10 }).flatMap((_, col) =>
        Array.from({ length: 10 }).map((_, row) => {
          const filled = isFilled(which, col, row);
          const x = pad + col * size;
          const y = pad + row * size;
          return (
            <rect
              key={`c${col}r${row}`}
              x={x}
              y={y}
              width={sq}
              height={sq}
              rx={big ? 6 : 2.5}
              fill={filled ? MILK : EMPTY_FILL}
              stroke={filled ? CHOCO_DARK : "#C9BBA4"}
              strokeWidth={filled ? 1.6 : 1.4}
              strokeDasharray={filled ? undefined : "3 2.4"}
            />
          );
        })
      )}
    </svg>
  );
}

function CrownArt() {
  return (
    <svg viewBox="0 0 90 60" className="block h-full w-full" aria-hidden>
      <path d="M 8 48 L 12 18 L 28 34 L 45 10 L 62 34 L 78 18 L 82 48 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="45" cy="8" r="5" fill="#F48FB1" stroke="#C9A227" strokeWidth="2.4" />
      <rect x="8" y="48" width="74" height="7" rx="3.5" fill="#E6C15A" stroke="#C9A227" strokeWidth="2.4" />
    </svg>
  );
}

export default function Level517({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [expanded, setExpanded] = useState<Which | null>(null);
  const [everA, setEverA] = useState(() => solved);
  const [everB, setEverB] = useState(() => solved);
  const [crowned, setCrowned] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const progressRef = useRef(false);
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
    setExpanded(null);
    setCrowned(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  /* claim answer: which bar is bigger? */
  function claim(which: Which) {
    if (solved || celebrate) return;
    if (which === "a") {
      win();
      return;
    }
    wrong({
      fa: "خانه‌های صدگان را بشمار: ۹۰ در برابر ۸۹!",
      en: "Count the hundredths squares: 90 versus 89!",
    });
  }

  /* collapsed tap: first explore (expand), after both seen → answer claim */
  function tapBar(which: Which) {
    if (solved || celebrate || crowned) return;
    const seenBoth = everA && everB;
    if (!seenBoth) {
      setExpanded(which);
      sfx.pop();
      if (which === "a") setEverA(true);
      else setEverB(true);
      if (!progressRef.current && ((which === "a" && everB) || (which === "b" && everA))) {
        progressRef.current = true;
        onProgress(0.5);
      }
      return;
    }
    claim(which);
  }

  const frozen = solved || celebrate;
  const seenBoth = everA && everB;
  const hlBars = hintPulse > 0 && !frozen && !seenBoth;
  const hlBarA = hintPulse > 0 && !frozen && seenBoth && !crowned;

  return (
    <Scene bg="#FAF3E8">
      <style>{`
        @keyframes l517-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l517-crown-drop { 0% { transform: translateY(-34px); opacity: 0; } 60% { transform: translateY(4px); opacity: 1; } 100% { transform: translateY(0); opacity: 1; } }
        @keyframes l517-lift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @keyframes l517-glow { 0%,100% { filter: drop-shadow(0 0 5px #FFD154); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
      `}</style>

      {/* shop scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAF3E8" stroke="#C9B187" strokeWidth="7" />
          {/* wall shelf */}
          <rect x="60" y="66" width="240" height="12" rx="6" fill="#B98A55" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="600" y="66" width="240" height="12" rx="6" fill="#B98A55" stroke="#8C5A2B" strokeWidth="3" />
          {/* candy jars on shelves */}
          <rect x="86" y="34" width="34" height="32" rx="8" fill="#F48FB1" stroke="#C77B3B" strokeWidth="3" />
          <rect x="140" y="38" width="30" height="28" rx="8" fill="#7CB56B" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="640" y="36" width="32" height="30" rx="8" fill="#FFD154" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="700" y="34" width="34" height="32" rx="8" fill="#F48FB1" stroke="#C77B3B" strokeWidth="3" />
          {/* wooden counter */}
          <rect x="40" y="392" width="820" height="44" rx="16" fill="#B98A55" stroke="#8C5A2B" strokeWidth="5" />
          <rect x="40" y="392" width="820" height="12" rx="6" fill="#C77B3B" opacity="0.65" />
        </svg>
      </div>

      {/* question banner */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "12%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-sm font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa
            ? `کدام عدد بزرگ‌تر است؟ ${decLabel(fa, "a")} یا ${decLabel(fa, "b")}؟`
            : "Which number is bigger: 0.9 or 0.89?"}
        </span>
      </div>

      {/* bar A — ۰٫۹ (the answer) */}
      <button
        type="button"
        aria-label={fa ? "شکلات نُه‌صدم" : "the 0.9 bar"}
        onClick={() => tapBar("a")}
        disabled={frozen}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(260)}%`,
          top: `${pctY(235)}%`,
          width: "21%",
          minWidth: 150,
          aspectRatio: "200 / 185",
          transform: `translate(-50%, -50%) translateY(${crowned ? -12 : 0}px)`,
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
          transition: "transform .5s ease",
          animation: crowned
            ? "l517-lift 1.6s ease-in-out infinite"
            : hlBarA || hlBars
              ? `l517-hint 1.1s ease-in-out ${hintPulse}`
              : undefined,
        }}
      >
        <BarArt which="a" />
        {crowned && (
          <span className="absolute" style={{ left: "50%", top: "-24%", width: "52%", aspectRatio: "90 / 60", transform: "translateX(-50%)", animation: "l517-crown-drop .7s ease both" }}>
            <CrownArt />
          </span>
        )}
        <span
          className="absolute"
          style={{ left: "50%", bottom: "-22%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #8D6E63", borderRadius: 999, padding: "1px 10px", whiteSpace: "nowrap" }}
          aria-hidden
        >
          <span className="text-[13px] font-black text-[#5D4037]" dir="ltr">
            {decLabel(fa, "a")}
          </span>
        </span>
        {crowned && <span className="absolute inset-0" style={{ animation: "l517-glow 1.4s ease-in-out infinite" }} />}
      </button>

      {/* bar B — ۰٫۸۹ (the trap) */}
      <button
        type="button"
        aria-label={fa ? "شکلات هشتادونه‌صدم" : "the 0.89 bar"}
        onClick={() => tapBar("b")}
        disabled={frozen}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(640)}%`,
          top: `${pctY(235)}%`,
          width: "21%",
          minWidth: 150,
          aspectRatio: "200 / 185",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
          animation: hlBars ? `l517-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <BarArt which="b" />
        <span
          className="absolute"
          style={{ left: "50%", bottom: "-22%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #8D6E63", borderRadius: 999, padding: "1px 10px", whiteSpace: "nowrap" }}
          aria-hidden
        >
          <span className="text-[13px] font-black text-[#5D4037]" dir="ltr">
            {decLabel(fa, "b")}
          </span>
        </span>
      </button>

      {/* expanded hundred-grid overlay */}
      {expanded && !frozen && (
        <>
          <div
            className="absolute"
            style={{ left: "2%", right: "2%", top: "2%", bottom: "2%", zIndex: 28, background: "rgba(93,64,55,.25)", borderRadius: 28, cursor: "pointer" }}
            onClick={() => {
              setExpanded(null);
              sfx.pop();
            }}
            aria-hidden
          />
          <div
            className="absolute"
            role="dialog"
            aria-label={fa ? "نمای بازشدهٔ شکلات" : "expanded bar view"}
            style={{
              left: 0,
              right: 0,
              top: "17%",
              margin: "0 auto",
              width: "min(88%, 340px)",
              zIndex: 30,
              background: "#FFFDF5",
              border: "5px solid #C9A227",
              borderRadius: 24,
              padding: 14,
              boxShadow: "0 10px 26px rgba(0,0,0,.22)",
              animation: "pop-in .35s ease both",
            }}
          >
            <p className="mb-2 text-center text-xs font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
              {fa
                ? `شکلات ${decLabel(fa, expanded)} — ${num(filledCount(expanded), lang)} خانهٔ پر از ${num(100, lang)}`
                : `The ${decLabel(fa, expanded)} bar — ${filledCount(expanded)} of 100 squares filled`}
            </p>
            <div style={{ width: "62%", margin: "0 auto", aspectRatio: "1 / 1", maxWidth: 250 }}>
              <BarArt which={expanded} big />
            </div>
            <div className="mt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sfx.pop();
                  claim(expanded);
                }}
                className="rounded-full px-4 py-2 text-xs font-black"
                style={{ background: "#FFD154", border: "3px solid #C9A227", color: "#5D4037", cursor: "pointer" }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "همین بزرگ‌تر است!" : "This one is bigger!"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpanded(null);
                  sfx.pop();
                }}
                className="rounded-full px-4 py-2 text-xs font-black"
                style={{ background: "#FFF8E1", border: "3px solid #C9BBA4", color: "#6D4C41", cursor: "pointer" }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "بستن" : "Close"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* guidance tag before both bars were explored */}
      {!frozen && !seenBoth && !expanded && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "84%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} aria-hidden>
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF8E1", border: "2.5px solid #C9BBA4", color: "#6D4C41" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "روی هر شکلات بزن تا خانه‌های صدگانش باز شود." : "Tap each bar to open its hundredths squares."}
          </span>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "27%", top: "94%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "شکلات ۰٫۹ با ۹۰ خانه از شکلات ۰٫۸۹ با ۸۹ خانه بزرگ‌تر بود؛ نُه‌صدم برنده شد!"
              : "The 0.9 bar with 90 squares beat the 0.89 bar with 89; nine-tenths wins!"
            : fa
              ? "شکلات‌ها را باز کن، خانه‌ها را بشمار و بزرگ‌تر را انتخاب کن."
              : "Open the bars, count the squares, and pick the bigger one."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${decLabel(fa, "a")} بزرگ‌تر است!` : "0.9 is bigger!"}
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
