"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 548 — The Scrambled Equation («معادلهٔ به‌هم‌ریخته»).           */
/* DOCX (548): «یک معادله با سه عدد و سه علامت اشتباه نمایش داده       */
/* شده است» — fix it so it becomes true. Adapted to a CYCLE mechanic   */
/* (tap a tile to cycle its value) instead of drag-swap, because       */
/* "Operator-Swap Equation Repair" already exists in an earlier world. */
/* Target: result must become 10. Numbers cycle 2→3→4→2, operators     */
/* cycle −→+→×→−. Live result re-evaluates with × precedence: e.g.     */
/* 4 + 2 × 3 = 10. Any configuration that evaluates to 10 wins.        */
/* Mechanic: Operator-Cycle Equation Fix (medium). Final Trial.        */
/* WIN: result bubble turns gold, banner + confetti. hintPulse: the    */
/* result bubble.                                                      */
/* DIFFERS from drag-based equation repair: cycling taps + live eval.  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const NUM_CYCLE = [2, 3, 4];
const OP_CYCLE = ["−", "+", "×"];

function apply(op: string, x: number, y: number): number {
  return op === "+" ? x + y : op === "−" ? x - y : x * y;
}
function evalEq(a: number, o1: string, b: number, o2: string, c: number): number {
  if (o1 === "×") return apply(o2, a * b, c);
  if (o2 === "×") return apply(o1, a, b * c);
  return apply(o2, apply(o1, a, b), c);
}
function fmt(n: number, fa: boolean): string {
  return n < 0 ? `−${num(-n, fa ? "fa" : "en")}` : num(n, fa ? "fa" : "en");
}

export default function Level548({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [nums, setNums] = useState<number[]>(() => (solved ? [4, 2, 3] : [3, 2, 2]));
  const [ops, setOps] = useState<string[]>(() => (solved ? ["+", "×"] : ["−", "−"]));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [winFired, setWinFired] = useState(() => solved);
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

  /* win is checked inside the tap handlers (event context), not in an effect */
  function checkWin(ns: number[], os: string[]) {
    const r = evalEq(ns[0], os[0], ns[1], os[1], ns[2]);
    if (r === 10 && !winFired) {
      setWinFired(true);
      sfx.pop();
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => win(), 650));
    }
  }

  function cycleNum(i: number) {
    if (solved || celebrate) return;
    const next = [...nums];
    next[i] = NUM_CYCLE[(NUM_CYCLE.indexOf(next[i]) + 1) % NUM_CYCLE.length];
    setNums(next);
    sfx.tick();
    checkWin(next, ops);
  }

  function cycleOp(i: number) {
    if (solved || celebrate) return;
    const next = [...ops];
    next[i] = OP_CYCLE[(OP_CYCLE.indexOf(next[i]) + 1) % OP_CYCLE.length];
    setOps(next);
    sfx.tick();
    checkWin(nums, next);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const result = evalEq(nums[0], ops[0], nums[1], ops[1], nums[2]);
  const isWin = result === 10;

  const slots: Array<{ kind: "n" | "o"; idx: number; x: number; label: string }> = [
    { kind: "n", idx: 0, x: 205, label: String(nums[0]) },
    { kind: "o", idx: 0, x: 288, label: ops[0] },
    { kind: "n", idx: 1, x: 371, label: String(nums[1]) },
    { kind: "o", idx: 1, x: 454, label: ops[1] },
    { kind: "n", idx: 2, x: 537, label: String(nums[2]) },
  ];

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l548-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l548-pulse { 0%,100% { transform: translate(-50%,-50%) scale(1); } 50% { transform: translate(-50%,-50%) scale(1.08); } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
          {/* chalkboard plate */}
          <rect x="120" y="150" width="660" height="150" rx="20" fill="#FFFDF5" stroke="#827717" strokeWidth="5" />
          {/* equals sign */}
          <line x1="566" y1="222" x2="600" y2="222" stroke="#827717" strokeWidth="7" strokeLinecap="round" />
          <line x1="566" y1="234" x2="600" y2="234" stroke="#827717" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </div>

      {/* instruction chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(70)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "روی هر کاشی بزن تا عوض شود؛ معادله باید ۱۰ شود!" : "Tap tiles to cycle them; the equation must make 10!"}
        </span>
      </div>

      {/* number + operator tiles */}
      {slots.map((s) => (
        <button
          key={`${s.kind}${s.idx}`}
          type="button"
          onClick={() => (s.kind === "n" ? cycleNum(s.idx) : cycleOp(s.idx))}
          disabled={frozen}
          aria-label={s.kind === "n" ? (fa ? `کاشی عدد ${s.idx + 1}` : `number tile ${s.idx + 1}`) : fa ? `کاشی علامت ${s.idx + 1}` : `operator tile ${s.idx + 1}`}
          className="absolute block rounded-xl border-0 p-0 transition-transform active:scale-95"
          style={{
            left: `${pctX(s.x)}%`,
            top: `${pctY(225)}%`,
            width: 30,
            height: 30,
            transform: "translate(-50%, -50%)",
            background: s.kind === "n" ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : "#E7E2C8",
            border: "2.5px solid #827717",
            boxShadow: "0 2px 0 #a97f1c",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
          }}
        >
          <span className="block text-center text-[13px] font-black leading-[24px]" style={{ color: "#5d4700" }} dir="ltr">
            {s.kind === "n" ? num(Number(s.label), lang) : s.label}
          </span>
        </button>
      ))}

      {/* result bubble */}
      <div
        className="pointer-events-none absolute flex items-center justify-center rounded-2xl"
        style={{
          left: `${pctX(700)}%`,
          top: `${pctY(225)}%`,
          width: 62,
          height: 36,
          transform: "translate(-50%, -50%)",
          background: isWin ? "#FFD154" : "#FFFDF5",
          border: `2.5px solid ${isWin ? "#C9A227" : "#B8B39B"}`,
          zIndex: 20,
          animation: hl ? "l548-hint 1.1s ease-in-out infinite" : isWin ? "l548-pulse .8s ease-in-out infinite" : undefined,
        }}
        role="status"
        aria-label={fa ? "نتیجه" : "result"}
      >
        <span className="text-[14px] font-black" style={{ color: isWin ? "#5d4700" : "#5a5233" }} dir="ltr">
          {fmt(result, fa)}
        </span>
      </div>

      {/* status line */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(300)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[10px] font-black" style={{ background: isWin ? "#DFF0D0" : "#FFF8E1", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {isWin
            ? fa
              ? `${fmt(nums[0], fa)} ${ops[0]} ${fmt(nums[1], fa)} ${ops[1]} ${fmt(nums[2], fa)} = ۱۰ ✓`
              : `${nums[0]} ${ops[0]} ${nums[1]} ${ops[1]} ${nums[2]} = 10 ✓`
            : fa
              ? "علامت × همیشه اول حساب می‌شود!"
              : "× always comes first!"}
        </span>
      </div>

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
              ? "معادله درست شد؛ آفرین!"
              : "The equation is fixed — well done!"
            : fa
              ? "اعداد و علامت‌ها را بچرخان تا جواب ۱۰ شود."
              : "Cycle numbers and signs until the result is 10."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "معادله درست شد!" : "Equation fixed!"}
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
