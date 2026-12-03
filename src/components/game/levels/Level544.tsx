"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 544 — The Three-Digit Code («رمز سه‌رقمی»). DOCX (544):        */
/* «عدد سه‌رقمی: رقم اول دو برابر رقم آخر و مجموع ارقام ۱۲» — answer    */
/* ۶۲۴. Adapted constraints so the answer is unique AND consistent:    */
/* first = 3×second, last = 2×second, digit sum = 12 → 6 + 2 + 4.      */
/* Mechanic: Constraint-Lamp Keypad (medium). Final Trial.             */
/* SCENE: a vault with a 3-digit display and three constraint lamps;   */
/* a keypad on the right.                                              */
/* INTERACTION: type digits — lamps evaluate live; ENTER opens the     */
/* vault only for 624; wrong entries report the first broken rule.     */
/* WIN: vault glows + opens, banner + confetti. hintPulse: display.    */
/* DIFFERS from L540 Pattern Keypad Entry: live per-rule lamp check    */
/* instead of a memorized pattern.                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const KEYS: Array<{ k: string; x: number; y: number }> = [
  { k: "1", x: 500, y: 122 }, { k: "2", x: 612, y: 122 }, { k: "3", x: 724, y: 122 },
  { k: "4", x: 500, y: 178 }, { k: "5", x: 612, y: 178 }, { k: "6", x: 724, y: 178 },
  { k: "7", x: 500, y: 234 }, { k: "8", x: 612, y: 234 }, { k: "9", x: 724, y: 234 },
  { k: "C", x: 500, y: 290 }, { k: "0", x: 612, y: 290 }, { k: "=", x: 724, y: 290 },
];

export default function Level544({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [digits, setDigits] = useState<number[]>(() => (solved ? [6, 2, 4] : []));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flash, setFlash] = useState(() => solved);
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

  function press(k: string) {
    if (solved || celebrate) return;
    if (k === "C") {
      setDigits([]);
      sfx.tick();
      return;
    }
    if (k === "=") {
      if (digits.length < 3) {
        wrong({ fa: "کد سه‌رقمی است؛ سه رقم وارد کن!", en: "The code has three digits; enter three!" });
        return;
      }
      const [a, b, c] = digits;
      if (a !== 3 * b) {
        wrong({ fa: "رقم اول باید ۳ برابر رقم دوم باشد!", en: "The first digit must be 3 times the second!" });
        return;
      }
      if (c !== 2 * b) {
        wrong({ fa: "رقم آخر باید ۲ برابر رقم دوم باشد!", en: "The last digit must be 2 times the second!" });
        return;
      }
      if (a + b + c !== 12) {
        wrong({ fa: "مجموع ارقام باید ۱۲ شود!", en: "The digit sum must be 12!" });
        return;
      }
      sfx.pop();
      setFlash(true);
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => win(), 850));
      return;
    }
    if (digits.length < 3) {
      setDigits((d) => [...d, Number(k)]);
      sfx.tick();
    }
  }

  const full = digits.length === 3;
  const lamp1 = full ? digits[0] === 3 * digits[1] : null;
  const lamp2 = full ? digits[2] === 2 * digits[1] : null;
  const lamp3 = full ? digits[0] + digits[1] + digits[2] === 12 : null;
  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const lamps: Array<{ label: { fa: string; en: string }; state: boolean | null }> = [
    { label: { fa: "رقم اول = ۳ برابر رقم دوم", en: "1st digit = 3 × 2nd digit" }, state: lamp1 },
    { label: { fa: "رقم آخر = ۲ برابر رقم دوم", en: "3rd digit = 2 × 2nd digit" }, state: lamp2 },
    { label: { fa: "مجموع ارقام = ۱۲", en: "Digit sum = 12" }, state: lamp3 },
  ];

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l544-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l544-vault { 0%,100% { box-shadow: 0 0 4px rgba(255,209,84,.5); } 50% { box-shadow: 0 0 22px #FFD154; } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F4E4" stroke="#827717" strokeWidth="7" />
          {/* vault body */}
          <rect x="70" y="76" width="300" height="330" rx="26" fill="#E7E2C8" stroke="#827717" strokeWidth="6" />
          <rect x="92" y="98" width="256" height="286" rx="18" fill="#F1EEDD" stroke="#827717" strokeWidth="4" />
          {/* hinge bolts */}
          {[120, 200, 280, 360].map((y) => (
            <circle key={`hb${y}`} cx="86" cy={y} r="7" fill="#827717" />
          ))}
          {/* keypad plate */}
          <rect x="430" y="88" width="372" height="296" rx="22" fill="#E7E2C8" stroke="#827717" strokeWidth="5" />
        </svg>
      </div>

      {/* display + lamps (vault door face) */}
      <div
        className="absolute rounded-2xl"
        style={{
          left: `${pctX(220)}%`,
          top: `${pctY(112)}%`,
          width: 120,
          transform: "translate(-50%, -50%) translateX(0)",
          zIndex: 20,
          animation: hl ? "l544-hint 1.1s ease-in-out infinite" : undefined,
        }}
        role="status"
        aria-label={fa ? "نمایشگر کد" : "code display"}
      >
        {/* digit windows */}
        <div className="flex justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={`dw${i}`}
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{
                background: flash ? "#DFF0D0" : "#4E4632",
                border: `2.5px solid ${flash ? "#4E7A2E" : "#827717"}`,
                transition: "background .3s, border-color .3s",
              }}
            >
              <span className="text-[15px] font-black" style={{ color: flash ? "#2E5B1E" : "#FFD154" }} dir="ltr">
                {digits[i] !== undefined ? num(digits[i], lang) : "–"}
              </span>
            </div>
          ))}
        </div>
        {/* constraint lamps */}
        <div className="mt-2 space-y-1">
          {lamps.map((l, i) => (
            <div key={`lp${i}`} className="flex items-center gap-1.5 rounded-lg px-1.5 py-0.5" style={{ background: "#FFFDF5", border: "2px solid #C9C39B" }}>
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: l.state === null ? "#B8B39B" : l.state ? "#4E9A3A" : "#D8544A", boxShadow: l.state ? "0 0 6px #4E9A3A" : "none", transition: "background .25s" }}
                aria-hidden
              />
              <span className="text-[7.5px] font-black leading-[10px]" style={{ color: "#5a5233" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? l.label.fa : l.label.en}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* keypad */}
      {KEYS.map((key) => {
        const isEnter = key.k === "=";
        const isClear = key.k === "C";
        return (
          <button
            key={key.k}
            type="button"
            onClick={() => press(key.k)}
            disabled={frozen}
            aria-label={isEnter ? (fa ? "تایید" : "enter") : isClear ? (fa ? "پاک کردن" : "clear") : (fa ? `رقم ${key.k}` : `digit ${key.k}`)}
            className="absolute block rounded-xl border-0 p-0 transition-transform active:scale-95"
            style={{
              left: `${pctX(key.x)}%`,
              top: `${pctY(key.y)}%`,
              width: 40,
              height: 18,
              transform: "translate(-50%, -50%)",
              background: isEnter ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : isClear ? "#EFD9D4" : "#FFFDF5",
              border: `2px solid ${isEnter ? "#C9A227" : isClear ? "#C07A6A" : "#827717"}`,
              boxShadow: "0 1.5px 0 #c9c39b",
              zIndex: 22,
              cursor: frozen ? "default" : "pointer",
            }}
          >
            <span className="block text-center text-[10px] font-black leading-[14px]" style={{ color: isEnter ? "#5d4700" : "#5a5233" }} dir="ltr">
              {isEnter ? (fa ? "ورود" : "OK") : isClear ? (fa ? "پاک" : "C") : num(Number(key.k), lang)}
            </span>
          </button>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(46)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "عدد سه‌رقمی‌ای بیاب که هر سه چراغ سبز شود!" : "Find the 3-digit code that lights all three lamps!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "88%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "کد ۶۲۴ درست بود؛ گاوصندوق باز شد!"
              : "The code 624 was right; the vault is open!"
            : fa
              ? "با کلیدها رقم وارد کن؛ چراغ‌ها راهنمای تو هستند."
              : "Type digits; the lamps guide you."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "گاوصندوق باز شد!" : "Vault opened!"}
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
