"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 540 — The Number Stairs («پله‌های عدد»). DOCX:                  */
/* «کدام عدد در جای خالی قرار می‌گیرد؟ ۲، ۵، ۱۰، ۱۷، ۲۶، ؟»             */
/* Solution: 37 (gaps 3,5,7,9,11 grow by two).                          */
/* Mechanic: Pattern Keypad Entry (medium). Trap Hall.                 */
/* SCENE: six number tiles strung on a rope; the last is a dashed "?"  */
/* slot. A 12-key calculator pad (4x3) sits below: digits, clear and   */
/* submit.                                                             */
/* INTERACTION: tap digits to build the answer in the "?" tile;        */
/* «پاک» clears; «ثبت» checks — 37 wins. Wrong entry = mistake.        */
/* WIN: gap labels (+۳ +۵ +۷ +۹ +۱۱) pop above the rope, then banner   */
/* «۳۷!» + confetti. hintPulse: the "?" tile.                          */
/* DIFFERS from L513 digit-tile drag: a full numeric keypad entry —    */
/* new mechanism.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const SEQ = [2, 5, 10, 17, 26];
const GAPS = [3, 5, 7, 9, 11];
const TILE_X = [150, 270, 390, 510, 630, 750];
const TILE_Y = 140;
const KEYS: Array<Array<number | "del" | "ok">> = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 0, "del", "ok"],
];

export default function Level540({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [typed, setTyped] = useState("");
  const [gapsShown, setGapsShown] = useState(() => solved);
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

  function pressKey(k: number | "del" | "ok") {
    if (solved || celebrate) return;
    if (k === "del") {
      setTyped((t) => t.slice(0, -1));
      sfx.tick();
      return;
    }
    if (k === "ok") {
      if (typed === "") {
        wrong({ fa: "اول یک عدد وارد کن!", en: "Enter a number first!" });
        return;
      }
      if (typed === "37") {
        sfx.pop();
        if (!solved) onProgress(0.6);
        setGapsShown(true);
        timers.current.push(window.setTimeout(() => win(), 1500));
      } else {
        wrong({
          fa: "به اختلاف پله‌ها نگاه کن: ۳، ۵، ۷، ۹ … بعدی چند است؟",
          en: "Watch the steps: 3, 5, 7, 9 … what comes next?",
        });
      }
      return;
    }
    if (typed.length < 3) {
      setTyped((t) => (t + String(k)).slice(0, 3));
      sfx.tick();
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const answer = typed === "" ? null : Number(typed);

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l540-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l540-gap { 0% { transform: translate(-50%, -30%) scale(.4); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        @keyframes l540-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* rope */}
          <path d="M 90 150 Q 450 128 810 150" fill="none" stroke="#8C5A2B" strokeWidth="5" />
          <circle cx="90" cy="150" r="8" fill="#C9A227" stroke="#8a6d1a" strokeWidth="3" />
          <circle cx="810" cy="150" r="8" fill="#C9A227" stroke="#8a6d1a" strokeWidth="3" />
          {/* pad chassis */}
          <rect x="222" y="238" width="456" height="206" rx="20" fill="#F9FCF7" stroke="#1B5E20" strokeWidth="5" />
        </svg>
      </div>

      {/* gap labels (on win) */}
      {gapsShown &&
        GAPS.map((g, i) => (
          <div key={`gap${i}`} className="pointer-events-none absolute" style={{ left: `${pctX((TILE_X[i] + TILE_X[i + 1]) / 2)}%`, top: `${pctY(96)}%`, transform: "translate(-50%, -50%)", zIndex: 20, whiteSpace: "nowrap", animation: `l540-gap .3s ${i * 0.12}s ease both` }} aria-hidden>
            <span className="block rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#7a5c00" }} dir="ltr">
              +{fa ? num(g, "fa") : g}
            </span>
          </div>
        ))}

      {/* number tiles */}
      {SEQ.map((v, i) => (
        <div
          key={`tile${i}`}
          className="absolute rounded-2xl"
          style={{ left: `${pctX(TILE_X[i])}%`, top: `${pctY(TILE_Y)}%`, width: 52, height: 40, transform: "translate(-50%, -50%)", background: "#1B5E20", border: "3px solid #103a13", zIndex: 16 }}
          aria-hidden
        >
          <span className="block text-center text-[15px] font-black leading-[32px]" style={{ color: "#D9F2DC" }} dir="ltr">
            {fa ? num(v, "fa") : v}
          </span>
        </div>
      ))}
      {/* "?" tile */}
      <div
        className="absolute rounded-2xl"
        style={{
          left: `${pctX(TILE_X[5])}%`,
          top: `${pctY(TILE_Y)}%`,
          width: 52,
          height: 40,
          transform: "translate(-50%, -50%)",
          background: answer !== null ? "#7CB56B" : "#FFFDF5",
          border: `3px ${answer !== null ? "solid #35604B" : "dashed #1B5E20"}`,
          zIndex: 16,
          animation: hl && answer === null ? "l540-hint 1.1s ease-in-out infinite" : celebrate ? "l540-glow 1.3s ease-in-out infinite" : undefined,
        }}
        role="status"
        aria-label={fa ? "جای خالی" : "empty slot"}
      >
        <span className="block text-center text-[15px] font-black leading-[32px]" style={{ color: answer !== null ? "#FFFDF5" : "#1B5E20" }} dir="ltr">
          {answer !== null ? (fa ? num(answer, "fa") : String(answer)) : fa ? "؟" : "?"}
        </span>
      </div>

      {/* keypad */}
      <div className="absolute flex flex-col" style={{ left: `${pctX(450)}%`, top: `${pctY(344)}%`, transform: "translate(-50%, -50%)", gap: 5, zIndex: 18 }}>
        {KEYS.map((row, r) => (
          <div key={`row${r}`} className="flex" style={{ gap: 5 }}>
            {row.map((k) => (
              <button
                key={`k${String(k)}`}
                type="button"
                onClick={() => pressKey(k)}
                disabled={frozen}
                aria-label={k === "del" ? (fa ? "پاک کردن" : "clear") : k === "ok" ? (fa ? "ثبت" : "submit") : String(k)}
                className="block rounded-xl border-0 p-0 transition-transform active:scale-95"
                style={{
                  width: 46,
                  height: 28,
                  background: k === "ok" ? "#7CB56B" : k === "del" ? "#FFF3CD" : "#FFFDF5",
                  border: `2.5px solid ${k === "ok" ? "#35604B" : k === "del" ? "#C9A227" : "#7BAF80"}`,
                  cursor: frozen ? "default" : "pointer",
                }}
              >
                <span
                  className="block text-center text-[12px] font-black leading-[22px]"
                  style={{ color: k === "ok" ? "#FFFDF5" : k === "del" ? "#7a5c00" : "#1B5E20" }}
                  dir="ltr"
                >
                  {k === "del" ? (fa ? "پاک" : "del") : k === "ok" ? (fa ? "ثبت" : "OK") : fa ? num(k, "fa") : k}
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "4.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام عدد در جای خالی قرار می‌گیرد؟" : "Which number completes the pattern?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "20%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "پله‌ها ۳، ۵، ۷، ۹ و ۱۱ بودند؛ پاسخ ۳۷!"
              : "The steps were 3, 5, 7, 9, 11 — the answer is 37!"
            : fa
              ? "با صفحه‌کلید عدد را وارد کن و «ثبت» بزن."
              : "Type the number on the keypad and submit."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status" dir="ltr">
            <span className="text-sm font-black">{fa ? `${num(37, "fa")} را پیدا کردی!` : "37 — you got it!"}</span>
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
