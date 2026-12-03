"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 598 — The Symbol Census («شمارش نمادها»). DOCX (598):          */
/* «تمام معماهای قبلی را به خاطر بیاور؛ کدام نماد بیشترین تکرار را در   */
/* جهان‌های قبلی داشته است؟» solution: «نمادها را بشمار و نمادی را که   */
/* بیشترین تکرار را در صفحه نمایش داده‌شده دارد انتخاب کن.»             */
/* Mechanic: Symbol Frequency Census (medium).                          */
/* SCENE: a big cork notice board (gold corner pins) covered with 25    */
/* hand-placed tokens at fixed deterministic positions, some slightly   */
/* rotated: star×7, leaf×6, bolt×5, moon×4, heart×3 (sum 25 ✓). Below   */
/* the board sit FIVE answer chips (star / leaf / bolt / moon / heart)  */
/* with NO counts shown.                                                */
/* INTERACTION: tap a chip → every copy of that symbol lights up with   */
/* a gold ring pulse + scale, a big count pill pops over the board      */
/* center («ستاره ۷ بار!» / "Star ×7"). Star (7) is correct → sparkle   */
/* + win. Any other pick → wrong toast after 500ms telling the count,   */
/* highlights reset after 1900ms.                                       */
/* DIFFERS from L521 letter counting and L~250 size-compare picks:      */
/* frequency census across a scattered board with reveal counts.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#7FD8A0", "#E0A62B", "#E0507C"];

type Sym = "star" | "leaf" | "bolt" | "moon" | "heart";

/* fixed hand-written scatter (no Math.random) — counts: 7/6/5/4/3 = 25 */
const TOKENS: Array<{ t: Sym; x: number; y: number; r: number }> = [
  { t: "star", x: 118, y: 76, r: -8 }, { t: "leaf", x: 274, y: 72, r: 6 }, { t: "bolt", x: 418, y: 80, r: 10 }, { t: "moon", x: 568, y: 74, r: -6 }, { t: "heart", x: 724, y: 80, r: 8 },
  { t: "bolt", x: 126, y: 128, r: -10 }, { t: "moon", x: 286, y: 122, r: 7 }, { t: "star", x: 430, y: 130, r: -9 }, { t: "leaf", x: 582, y: 124, r: 8 }, { t: "star", x: 722, y: 130, r: 5 },
  { t: "moon", x: 148, y: 180, r: 8 }, { t: "heart", x: 296, y: 172, r: -7 }, { t: "leaf", x: 444, y: 180, r: 10 }, { t: "star", x: 590, y: 174, r: -5 }, { t: "bolt", x: 738, y: 180, r: 7 },
  { t: "leaf", x: 130, y: 222, r: -9 }, { t: "star", x: 282, y: 220, r: 6 }, { t: "heart", x: 436, y: 222, r: -8 }, { t: "bolt", x: 580, y: 222, r: 9 }, { t: "moon", x: 726, y: 222, r: -6 },
  { t: "star", x: 168, y: 266, r: 8 }, { t: "leaf", x: 312, y: 268, r: -8 }, { t: "bolt", x: 462, y: 262, r: 6 }, { t: "star", x: 606, y: 268, r: -9 }, { t: "leaf", x: 748, y: 264, r: 10 },
];

const COUNTS: Record<Sym, number> = { star: 7, leaf: 6, bolt: 5, moon: 4, heart: 3 };
const CHIP_ORDER: Sym[] = ["star", "leaf", "bolt", "moon", "heart"];
const CHIP_X = [222, 336, 450, 564, 678];
const CHIP_CY = 370;

const LABELS: Record<Sym, { fa: string; en: string; ring: string }> = {
  star: { fa: "ستاره", en: "Star", ring: "#C9A227" },
  leaf: { fa: "برگ", en: "Leaf", ring: "#2E7D5B" },
  bolt: { fa: "صاعقه", en: "Bolt", ring: "#B26A00" },
  moon: { fa: "ماه", en: "Moon", ring: "#7A4E9E" },
  heart: { fa: "قلب", en: "Heart", ring: "#B23A5C" },
};

function SymGlyph({ t }: { t: Sym }) {
  if (t === "star") {
    return <path d="M15,2 L17.9,10 L26.5,10.5 L19.8,15.6 L22,23.8 L15,19.2 L8,23.8 L10.2,15.6 L3.5,10.5 L12.1,10 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />;
  }
  if (t === "leaf") {
    return (
      <g>
        <path d="M5,25 C4,13 13,5 25,5 C23,17 19,22 9,24 C12,19 16,15 20,11" fill="#7FD8A0" stroke="#2E7D5B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M8,23 C12,18 16,14 21,10" fill="none" stroke="#2E7D5B" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }
  if (t === "bolt") {
    return <path d="M17,3 L7,17 L13,17 L11,27 L23,12 L16,12 Z" fill="#E0A62B" stroke="#B26A00" strokeWidth="2" strokeLinejoin="round" />;
  }
  if (t === "moon") {
    return <path d="M19,3 a12,12 0 1 0 8,22 a15,15 0 0 1 -8,-22" fill="#C9A0DC" stroke="#7A4E9E" strokeWidth="2" strokeLinejoin="round" />;
  }
  return <path d="M15,26 C8,20 3,15.5 3,10.5 C3,6.5 6,4 9.5,4 C12,4 14,5.5 15,7.5 C16,5.5 18,4 20.5,4 C24,4 27,6.5 27,10.5 C27,15.5 22,20 15,26 Z" fill="#E0507C" stroke="#B23A5C" strokeWidth="2" strokeLinejoin="round" />;
}

export default function Level598({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [sel, setSel] = useState<Sym | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const progressedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function pick(t: Sym) {
    if (solved || celebrate || sel !== null) return;
    if (!progressedRef.current) {
      progressedRef.current = true;
      onProgress(0.5);
    }
    const now = Date.now();
    if (t !== "star" && now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.tick();
    setSel(t);
    const n = COUNTS[t];
    if (t === "star") {
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => win(), 1200));
    } else {
      const msg = {
        fa: `این نماد ${num(n, "fa")} بار بود؛ تکراری‌تر از این هم هست!`,
        en: `That symbol appears ${n} times — a more frequent one exists!`,
      };
      timers.current.push(window.setTimeout(() => {
        sfx.fail();
        setToast(msg);
        onMistake(msg);
      }, 500));
      timers.current.push(window.setTimeout(() => setSel(null), 1900));
      timers.current.push(window.setTimeout(() => setToast(null), 2700));
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#26202F">
      <style>{`
        @keyframes l598-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l598-hl { 0%,100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(255,209,84,.5)); } 50% { transform: scale(1.28); filter: drop-shadow(0 0 9px #FFD154); } }
      `}</style>

      {/* cork notice board backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2738" stroke="#171320" strokeWidth="7" />
          {/* board frame + cork */}
          <rect x="30" y="30" width="840" height="270" rx="22" fill="#6B431F" stroke="#4A2E18" strokeWidth="6" />
          <rect x="46" y="46" width="808" height="238" rx="14" fill="#8C5A2B" />
          {/* cork speckles */}
          {[[80, 70], [200, 60], [330, 240], [500, 70], [640, 250], [760, 90], [120, 200], [420, 130], [700, 160], [260, 170], [820, 220], [560, 210]].map(([cx, cy], k) => (
            <circle key={`ck${k}`} cx={cx} cy={cy} r={2 + (k % 3)} fill="#6B431F" opacity="0.4" />
          ))}
          {/* gold corner pins */}
          <circle cx="60" cy="50" r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
          <circle cx="58" cy="48" r="2.5" fill="#FFF8E1" />
          <circle cx="840" cy="50" r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
          <circle cx="838" cy="48" r="2.5" fill="#FFF8E1" />
        </svg>
      </div>

      {/* the 25 scattered symbol tokens */}
      {TOKENS.map((tok, i) => (
        <div
          key={`tk${i}`}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(tok.x)}%`, top: `${pctY(tok.y)}%`, width: "3.6%", minWidth: 24, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          <div className="h-full w-full" style={{ transform: `rotate(${tok.r}deg)` }}>
            <svg
              viewBox="0 0 30 30"
              className="block h-full w-full"
              style={sel === tok.t ? { animation: "l598-hl 1s ease-in-out infinite" } : undefined}
              aria-hidden
            >
              <SymGlyph t={tok.t} />
            </svg>
          </div>
        </div>
      ))}

      {/* big count pill popping over the board center */}
      {sel !== null && (
        <div
          className="pointer-events-none absolute z-30 px-4 py-1.5"
          style={{ left: 0, right: 0, top: `${pctY(165)}%`, margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap", boxShadow: "0 4px 0 rgba(0,0,0,.3)" }}
          role="status"
        >
          <span className="text-sm font-black text-[#6d5200]" dir={fa ? "rtl" : "ltr"}>
            {fa ? `${LABELS[sel].fa} ${num(COUNTS[sel], "fa")} بار!` : `${LABELS[sel].en} ×${COUNTS[sel]}`}
          </span>
        </div>
      )}

      {/* the five answer chips */}
      {CHIP_ORDER.map((t, i) => (
        <button
          key={`ch${t}`}
          type="button"
          onClick={() => pick(t)}
          disabled={frozen}
          aria-label={fa ? `شمارش ${LABELS[t].fa}` : `count ${LABELS[t].en}`}
          className="absolute flex items-center justify-center border-0 p-0"
          style={{
            left: `${pctX(CHIP_X[i])}%`,
            top: `${pctY(CHIP_CY)}%`,
            width: "11%",
            minWidth: 92,
            aspectRatio: "96 / 56",
            transform: `translate(-50%, -50%) scale(${sel === t ? 1.08 : 1})`,
            background: "#FFF8E1",
            border: `3px solid ${LABELS[t].ring}`,
            borderRadius: 14,
            boxShadow: "0 3px 0 rgba(0,0,0,.35)",
            cursor: frozen ? "default" : "pointer",
            zIndex: 22,
            animation: hl && t === "star" ? "l598-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden>
            <SymGlyph t={t} />
          </svg>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#D9C7A6]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ستاره با ۷ بار قهرمان تکرار بود!"
              : "The star led with 7 appearances!"
            : fa
              ? "یک نماد را انتخاب کن تا همهٔ نمونه‌هایش روی تخته شمارش شوند."
              : "Pick a symbol to light up and count every copy on the board."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5D3A21", border: "3px solid #B26A00", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ستاره با ۷ بار بیشترین بود!" : "The star led with 7 appearances!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#B26A00" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
