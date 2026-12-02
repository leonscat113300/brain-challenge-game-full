"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 509 — The Tangled Equations («معادله‌های به‌هم‌ریخته»).         */
/* World 53 «تالار منطق» (wine #6D1A36, soft #F4E6EB). A chalkboard    */
/* wall (dark green-slate #31403A, chalk text #F1EBDD) in a wooden     */
/* frame holds three chalk equation rows centered at x 450 (y          */
/* 150/230/310), each dir="ltr" with Persian digits:                   */
/* row0 «۵ + ۳ = ۱۵» (needs ×), row1 «۵ × ۳ = ۸» (needs +),            */
/* row2 «۹ − ۴ = ۵» (already correct).                                 */
/* MECHANIC (Operator-Swap Equation Repair, medium): every operator is */
/* a clickable chalk chip; tap chip A then chip B → the two symbols    */
/* swap with a 0.45s flying-arc animation (two ghost chips animated    */
/* via left/top CSS transitions + the l509-fly arc keyframe), then the */
/* state commits. Truth: EVAL[op](lhs, operand) === result. After the  */
/* first swap rows are graded instantly: false rows get a red chalk    */
/* underline + «؟» tag, true rows a soft green tick. When ALL rows are */
/* true → chalk stars burst, sfx.chime, winSequence 700ms later.       */
/* Swapping is unlimited; tapping the same chip twice deselects.       */
/* PROGRESS: onProgress(0.5) after the first swap.                     */
/* hintPulse: 1→glow all three chips; 2→glow the currently-false rows; */
/* 3→strong glow chips of the currently-false rows (infinite).         */
/* QA PATH: tap chip of row0 (+) → tap chip of row1 (×) → swap →       */
/* «۵ × ۳ = ۱۵» true, «۵ + ۳ = ۸» true → win.                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const LHS = [5, 5, 9];
const OPD = [3, 3, 4];
const RES = [15, 8, 5];
const ROW_Y = [150, 230, 310];
const EVAL: Record<string, (a: number, b: number) => number> = {
  "+": (a, b) => a + b,
  "×": (a, b) => a * b,
  "−": (a, b) => a - b,
};

function starPath(cx: number, cy: number, r: number): string {
  const r2 = r * 0.42;
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r2;
    pts.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

interface Ghost {
  key: number;
  op: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  flip: boolean;
}

export default function Level509({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [ops, setOps] = useState<string[]>(() => (solved ? ["×", "+", "−"] : ["+", "×", "−"]));
  const [selected, setSelected] = useState<number | null>(null);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [ghostGo, setGhostGo] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [burst, setBurst] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const swappedRef = useRef(false);
  const [everSwapped, setEverSwapped] = useState(() => solved);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  const rowIsTrue = (i: number) => EVAL[ops[i]](LHS[i], OPD[i]) === RES[i];
  const falseRows = [0, 1, 2].filter((i) => !rowIsTrue(i));
  const graded = everSwapped || celebrate || burst;

  function tapChip(i: number) {
    if (frozen || swapping) return;
    if (selected === null || selected === i) {
      setSelected(selected === i ? null : i);
      sfx.click();
      return;
    }
    const a = selected;
    const b = i;
    setSelected(null);
    setSwapping(true);
    sfx.pop();
    /* capture the two chip positions → flying ghost chips */
    const sc = boardRef.current?.getBoundingClientRect();
    const ra = chipRefs.current[a]?.getBoundingClientRect();
    const rb = chipRefs.current[b]?.getBoundingClientRect();
    if (sc && ra && rb) {
      const cx = (r: DOMRect) => ((r.left + r.width / 2 - sc.left) / sc.width) * 100;
      const cy = (r: DOMRect) => ((r.top + r.height / 2 - sc.top) / sc.height) * 100;
      setGhosts([
        { key: 0, op: ops[a], x: cx(ra), y: cy(ra), tx: cx(rb), ty: cy(rb), flip: false },
        { key: 1, op: ops[b], x: cx(rb), y: cy(rb), tx: cx(ra), ty: cy(ra), flip: true },
      ]);
      setGhostGo(false);
      timers.current.push(window.setTimeout(() => setGhostGo(true), 40));
    }
    timers.current.push(
      window.setTimeout(() => {
        const next = [...ops];
        next[a] = ops[b];
        next[b] = ops[a];
        setOps(next);
        setGhosts([]);
        setGhostGo(false);
        setSwapping(false);
        if (!swappedRef.current) {
          swappedRef.current = true;
          setEverSwapped(true);
          onProgress(0.5);
        }
        const ok = next.every((op, k) => EVAL[op](LHS[k], OPD[k]) === RES[k]);
        if (ok && !winRef.current) {
          setBurst(true);
          sfx.chime();
          timers.current.push(window.setTimeout(() => winSequence(), 700));
        }
      }, 500)
    );
  }

  function chipHintAnim(i: number): string | undefined {
    if (frozen) return undefined;
    if (hintPulse === 1) return `l509-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3 && falseRows.includes(i)) return "l509-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  return (
    <Scene bg="#31403A">
      <style>{`
        @keyframes l509-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l509-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l509-fly { 0%,100% { transform: translateX(0) scale(1); } 50% { transform: translateX(16px) scale(1.18); } }
        @keyframes l509-twinkle { 0% { transform: scale(.8) rotate(-8deg); opacity: .75; } 100% { transform: scale(1.15) rotate(8deg); opacity: 1; } }
      `}</style>

      <div ref={(el) => { boardRef.current = el; }} className="absolute inset-0">
        {/* scenery: chalkboard in a wooden frame, chalk tray + stars */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="30" fill="#31403A" stroke="#8A6E4F" strokeWidth="12" />
            <rect x="18" y="18" width="864" height="424" rx="22" fill="none" stroke="#6E523A" strokeWidth="4" />
            {/* chalk smudges */}
            <circle cx="180" cy="360" r="26" fill="#F1EBDD" opacity="0.05" />
            <circle cx="700" cy="110" r="30" fill="#F1EBDD" opacity="0.05" />
            <circle cx="480" cy="380" r="22" fill="#F1EBDD" opacity="0.04" />
            {/* tiny chalk stars on the board */}
            <path d={starPath(120, 90, 9)} fill="none" stroke="#F1EBDD" strokeWidth="2.5" strokeLinejoin="round" opacity="0.35" />
            <path d={starPath(790, 300, 11)} fill="none" stroke="#F1EBDD" strokeWidth="2.5" strokeLinejoin="round" opacity="0.3" />
            <path d={starPath(810, 70, 7)} fill="none" stroke="#F1EBDD" strokeWidth="2.5" strokeLinejoin="round" opacity="0.3" />
            {/* chalk tray with chalks */}
            <rect x="60" y="430" width="780" height="16" rx="8" fill="#8A6E4F" stroke="#6E523A" strokeWidth="3" />
            <rect x="120" y="420" width="42" height="10" rx="5" fill="#F1EBDD" />
            <rect x="420" y="420" width="38" height="10" rx="5" fill="#F48FB1" />
            <rect x="720" y="420" width="42" height="10" rx="5" fill="#A8D5B9" />
            <path d={starPath(220, 424, 6)} fill="#FFD154" />
            <path d={starPath(660, 424, 6)} fill="#FFD154" />
          </svg>
        </div>

        {/* three chalk equation rows */}
        {ROW_Y.map((ry, i) => {
          const ok = rowIsTrue(i);
          const hlRow = hintPulse === 2 && !frozen && !ok;
          return (
            <div
              key={`row${i}`}
              className="absolute"
              style={{ left: `${pctX(450)}%`, top: `${pctY(ry)}%`, transform: "translate(-50%, -50%)", zIndex: 20, animation: hlRow ? `l509-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
            >
              <div dir="ltr" className="relative flex items-center gap-2.5">
                <span className="text-3xl font-black text-[#F1EBDD]">{num(LHS[i])}</span>
                <button
                  type="button"
                  aria-label={fa ? `علامت معادلهٔ ${num(i + 1)}` : `operator of equation ${i + 1}`}
                  onClick={() => tapChip(i)}
                  disabled={frozen || swapping}
                  ref={(el) => {
                    chipRefs.current[i] = el;
                  }}
                  className="flex h-[46px] w-[46px] items-center justify-center rounded-xl text-2xl font-black"
                  style={{
                    background: "rgba(241,235,221,.12)",
                    border: selected === i ? "3px solid #FFD154" : "3px solid rgba(241,235,221,.8)",
                    color: "#F1EBDD",
                    transform: selected === i ? "scale(1.12)" : "none",
                    boxShadow: selected === i ? "0 0 12px rgba(255,209,84,.55)" : "none",
                    transition: "transform .2s ease, border-color .2s ease, box-shadow .2s ease",
                    animation: chipHintAnim(i),
                    cursor: frozen || swapping ? "default" : "pointer",
                  }}
                >
                  {ops[i]}
                </button>
                <span className="text-3xl font-black text-[#F1EBDD]">{num(OPD[i])}</span>
                <span className="text-3xl font-black text-[#C9B48E]">=</span>
                <span className="text-3xl font-black text-[#F1EBDD]">{num(RES[i])}</span>
                {/* grade tag (only after the first swap) */}
                {graded &&
                  (ok ? (
                    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                      <circle cx="10" cy="10" r="8.5" fill="none" stroke="#A8D5B9" strokeWidth="2.5" />
                      <path d="M 6 10.5 L 9 13.5 L 14 7" fill="none" stroke="#A8D5B9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-black" style={{ background: "#E57373", color: "#31403A" }} aria-hidden>
                      {fa ? "؟" : "?"}
                    </span>
                  ))}
                {/* red chalk underline for false rows */}
                {!ok && <div className="absolute" style={{ left: "6%", right: "6%", bottom: -11, height: 5, borderRadius: 4, background: "#E57373", opacity: 0.85 }} aria-hidden />}
              </div>
            </div>
          );
        })}

        {/* flying ghost chips while a swap is in transit */}
        {ghosts.map((g) => (
          <div
            key={`gh${g.key}`}
            className="pointer-events-none absolute"
            style={{
              left: `${ghostGo ? g.tx : g.x}%`,
              top: `${ghostGo ? g.ty : g.y}%`,
              transform: "translate(-50%, -50%)",
              zIndex: 36,
              transition: "left .45s cubic-bezier(.45,0,.55,1), top .45s cubic-bezier(.45,0,.55,1)",
            }}
            aria-hidden
          >
            <span
              className="flex h-[46px] w-[46px] items-center justify-center rounded-xl text-2xl font-black"
              style={{
                background: "rgba(241,235,221,.16)",
                border: "3px solid #FFD154",
                color: "#F1EBDD",
                boxShadow: "0 0 14px rgba(255,209,84,.5)",
                animation: ghostGo ? `l509-fly .45s ease-in-out${g.flip ? " reverse" : ""}` : undefined,
              }}
              dir="ltr"
            >
              {g.op}
            </span>
          </div>
        ))}

        {/* chalk stars burst on the win */}
        {burst &&
          [
            [300, 110],
            [600, 110],
            [230, 270],
            [670, 270],
            [390, 80],
            [510, 80],
          ].map(([sx, sy], k) => (
            <svg
              key={`bs${k}`}
              viewBox="0 0 30 30"
              className="pointer-events-none absolute w-[3%]"
              style={{
                left: `${pctX(sx)}%`,
                top: `${pctY(sy)}%`,
                zIndex: 30,
                animation: `pop-in .45s ease ${(k * 0.08).toFixed(2)}s both, l509-twinkle 1.6s ease-in-out ${(0.5 + k * 0.1).toFixed(2)}s infinite alternate`,
              }}
              aria-hidden
            >
              <path d={starPath(15, 15, 13)} fill="#FFD154" stroke="#C9B48E" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          ))}

        {/* toast bubble */}
        {toast && (
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
              {fa ? toast.fa : toast.en}
            </span>
          </div>
        )}

        {/* caption */}
        <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
          <p className="text-center text-xs font-black text-[#F1EBDD]" style={{ textShadow: "0 1px 2px rgba(0,0,0,.6)" }} dir={fa ? "rtl" : "ltr"}>
            {frozen
              ? fa
                ? "علامت‌ها را جابه‌جا کردم؛ حالا همهٔ معادله‌ها درست‌اند!"
                : "I swapped the signs; now every equation is right!"
            : fa
              ? "کدام معادله اشتباه است؟"
              : "Which equation is wrong?"}
          </p>
        </div>

        {/* celebration */}
        {celebrate && (
          <>
            <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#31403A", border: "3px solid #F1EBDD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
                {fa ? "همهٔ معادله‌ها درست شدند!" : "Every equation is right now!"}
              </span>
            </div>
            {Array.from({ length: 12 }).map((_, i) => (
              <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
                <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#F1EBDD" strokeWidth="1.2" />
              </svg>
            ))}
          </>
        )}
      </div>
    </Scene>
  );
}
