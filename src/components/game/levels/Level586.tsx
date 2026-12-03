"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 586 — Dual-Dial Mirror-Diff Tuning. DOCX (586):               */
/* «یک عدد دو رقمی داریم؛ مجموع ارقام آن ۹ است و اگر ارقام جابه‌جا      */
/* شوند، عدد ۲۷ واحد بیشتر می‌شود. عدد چیست؟» solution: «عدد ۳۶ را     */
/* وارد کن؛ عدد وارونه ۶۳ است و اختلاف آن‌ها ۲۷ است.»                  */
/* Mechanic: Dual-Dial Mirror-Diff Tuning (medium).                    */
/* SCENE: a big mint-and-cream NUMBER MACHINE on a workshop wall: two  */
/* digit dials (tens / units) with ▲▼ steppers, a window showing the   */
/* current number, and a MIRROR window that shows the reversed number  */
/* (digits visually swap). Two live badges: «مجموع رقم‌ها = ۹» and     */
/* «وارونه − عدد = ۲۷» glow green exactly when their condition holds.  */
/* Only 36 satisfies both (3+6=9, 63−36=27). Reaching both-green →     */
/* auto win (gears whirl, lights pop, confetti). The brass «بررسی»     */
/* bell is the wrong-action: pressing it while a badge is still red →  */
/* specific hint toast («مجموع رقم‌ها ۹ نیست!» / «وارونه‌اش ۲۷ تا       */
/* بیشتر نمی‌شود!») + bell wobble. hintPulse: the tens dial.           */
/* DIFFERS from L544/L555 keypad entries and L513 tile drags: live     */
/* dial tuning with continuously-updating constraint badges.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#2FA898", "#FFD154", "#E8A8B8"];

const SUM_TOAST = { fa: "مجموع رقم‌ها ۹ نیست! دوباره فکر کن.", en: "The digit sum is not 9! Think again." };
const DIFF_TOAST = { fa: "وارونه‌اش ۲۷ تا بیشتر نمی‌شود!", en: "Its mirror is not 27 bigger!" };

function Wheel({ value, onUp, onDown, min, max, label, hint }: { value: number; onUp: () => void; onDown: () => void; min: number; max: number; label: { fa: string; en: string }; hint: boolean }) {
  const faBtn = "flex items-center justify-center rounded-xl text-base font-black";
  return (
    <div
      className="flex flex-col items-center rounded-2xl p-2"
      style={{
        background: "#FFFDF5",
        border: `3.5px solid ${hint ? "#E0A62B" : "#B2C9C2"}`,
        boxShadow: hint ? "0 0 16px rgba(255,209,84,.8)" : "0 3px 0 rgba(0,0,0,.12)",
        minWidth: 108,
      }}
    >
      <span className="mb-1 text-[10px] font-black" style={{ color: "#6d5200" }} dir="rtl">
        {label.fa}
        <span className="sr-only">{label.en}</span>
      </span>
      <button type="button" aria-label="increase digit" onClick={onUp} disabled={value >= max} className={`${faBtn} w-full`} style={{ background: "#DFF0EB", color: "#22524C", border: "2.5px solid #2FA898", height: 30, cursor: value >= max ? "default" : "pointer" }}>
        ▲
      </button>
      <div className="my-1 flex items-center justify-center rounded-xl" style={{ width: 58, height: 56, background: "#22524C", border: "3px solid #173B36" }}>
        <span className="text-3xl font-black text-[#FFFDF5]">{num(value, "fa")}</span>
      </div>
      <button type="button" aria-label="decrease digit" onClick={onDown} disabled={value <= min} className={`${faBtn} w-full`} style={{ background: "#DFF0EB", color: "#22524C", border: "2.5px solid #2FA898", height: 30, cursor: value <= min ? "default" : "pointer" }}>
        ▼
      </button>
    </div>
  );
}

export default function Level586({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [tens, setTens] = useState(5);
  const [units, setUnits] = useState(2);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [bellWobble, setBellWobble] = useState(false);
  const everMovedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  const n = tens * 10 + units;
  const mirror = units * 10 + tens;
  const dSum = tens + units;
  const dDiff = mirror - n;
  const sumOk = dSum === 9;
  const diffOk = dDiff === 27;
  const allOk = sumOk && diffOk;

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setBellWobble(true);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setBellWobble(false);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function bumpWheel(kind: "tens" | "units", delta: number) {
    if (solved || celebrate) return;
    if (!everMovedRef.current) {
      everMovedRef.current = true;
      onProgress(0.4);
    }
    sfx.tick();
    if (kind === "tens") setTens((v) => Math.min(9, Math.max(1, v + delta)));
    else setUnits((v) => Math.min(9, Math.max(0, v + delta)));
  }

  function checkBell() {
    if (solved || celebrate || allOk) return;
    if (!sumOk) wrong(SUM_TOAST);
    else if (!diffOk) wrong(DIFF_TOAST);
  }

  useEffect(() => {
    if (allOk && !celebrate && !solved) {
      timers.current.push(window.setTimeout(() => win(), 350));
    }
  }, [allOk]);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  const badgeStyle = (ok: boolean): React.CSSProperties => ({
    background: ok ? "#CDEBDD" : "#FBE3E3",
    border: `3px solid ${ok ? "#43AA8B" : "#E57373"}`,
    color: ok ? "#1F5C44" : "#8E2C2C",
    boxShadow: ok ? "0 0 14px rgba(67,170,139,.55)" : undefined,
  });

  return (
    <Scene bg="#22524C">
      <style>{`
        @keyframes l586-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l586-gear { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes l586-wobble { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-8deg); } 75% { transform: rotate(8deg); } }
        @keyframes l586-swap { 0% { transform: scaleX(1); } 50% { transform: scaleX(-1); } 100% { transform: scaleX(1); } }
        @keyframes l586-light { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes l586-pop { 0% { transform: scale(0); } 70% { transform: scale(1.25); } 100% { transform: scale(1); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2B6159" stroke="#8E3B46" strokeWidth="7" />
          {/* rotating decorative gears */}
          <g transform="translate(120,90)" style={{ animation: "l586-gear 9s linear infinite", transformOrigin: "0px 0px" }}>
            <circle r="26" fill="none" stroke="#3E7B70" strokeWidth="7" strokeDasharray="10 7" />
            <circle r="10" fill="#3E7B70" />
          </g>
          <g transform="translate(790,340)" style={{ animation: "l586-gear 7s linear infinite reverse", transformOrigin: "0px 0px" }}>
            <circle r="34" fill="none" stroke="#3E7B70" strokeWidth="8" strokeDasharray="12 8" />
            <circle r="12" fill="#3E7B70" />
          </g>
          <g transform="translate(805,105)" style={{ animation: "l586-gear 11s linear infinite", transformOrigin: "0px 0px" }}>
            <circle r="20" fill="none" stroke="#3E7B70" strokeWidth="6" strokeDasharray="8 6" />
            <circle r="8" fill="#3E7B70" />
          </g>
        </svg>
      </div>

      {/* machine body */}
      <div className="absolute rounded-3xl" style={{ left: "6%", right: "6%", top: "9%", bottom: "15%", background: "linear-gradient(180deg,#F6EFE2,#EFE4D2)", border: "6px solid #2FA898", boxShadow: "0 6px 0 rgba(0,0,0,.25)", zIndex: 20 }}>
        {/* marquee */}
        <div className="absolute flex justify-center" style={{ left: 0, right: 0, top: -16 }}>
          <span className="rounded-full px-4 py-1 text-xs font-black" style={{ background: "#22524C", color: "#FFFDF5", border: "3px solid #FFD154" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "ماشین وارونه‌کنندهٔ اعداد" : "The Number Mirror Machine"}
          </span>
        </div>

        {/* LEFT zone: windows + dials */}
        <div className="absolute flex flex-col items-center" style={{ left: "3%", width: "46%", top: "9%", bottom: "9%", justifyContent: "space-evenly" }} dir={fa ? "rtl" : "ltr"}>
          {/* number + mirror windows */}
          <div className="flex w-full items-center justify-center gap-1.5">
            <div className="flex flex-1 flex-col items-center rounded-2xl" style={{ background: "#22524C", border: "3px solid #173B36", padding: "5px 0" }}>
              <span className="text-[9px] font-black" style={{ color: "#9CC8BF" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? "عدد تو" : "your number"}
              </span>
              <span className="text-2xl font-black text-[#FFD154]">{num(n, fa ? "fa" : "en")}</span>
            </div>
            <div className="flex flex-col items-center" aria-hidden>
              <svg viewBox="0 0 26 26" width="20" height="20" style={{ animation: "l586-swap 2.4s ease-in-out infinite" }}>
                <path d="M4,13 h16 M13,6 l7,7 l-7,7" fill="none" stroke="#2FA898" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-1 flex-col items-center rounded-2xl" style={{ background: "#173B36", border: "3px dashed #2FA898", padding: "5px 0" }}>
              <span className="text-[9px] font-black" style={{ color: "#9CC8BF" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? "وارونه‌اش" : "its mirror"}
              </span>
              <span className="text-2xl font-black text-[#9CC8BF]">{num(mirror, fa ? "fa" : "en")}</span>
            </div>
          </div>
          {/* dials */}
          <div className="flex items-end justify-center gap-2.5">
            <Wheel value={tens} min={1} max={9} onUp={() => bumpWheel("tens", 1)} onDown={() => bumpWheel("tens", -1)} label={{ fa: "رقم ده‌گان", en: "tens" }} hint={hl} />
            <Wheel value={units} min={0} max={9} onUp={() => bumpWheel("units", 1)} onDown={() => bumpWheel("units", -1)} label={{ fa: "رقم یکان", en: "units" }} hint={false} />
          </div>
        </div>

        {/* RIGHT zone: equation + badges + bell */}
        <div className="absolute flex flex-col items-stretch justify-center" style={{ right: "3%", width: "46%", top: "9%", bottom: "9%", gap: 7 }}>
          {/* live equation */}
          <div className="flex justify-center">
            <span className="rounded-full px-3 py-1 text-sm font-black" style={{ background: "#FFFDF5", border: "2.5px solid #B2C9C2", color: "#22524C", whiteSpace: "nowrap" }} dir="ltr">
              {num(mirror, fa ? "fa" : "en")} − {num(n, fa ? "fa" : "en")} = <b style={{ color: diffOk ? "#1F5C44" : "#8E2C2C" }}>{num(dDiff, fa ? "fa" : "en")}</b>
            </span>
          </div>
          {/* constraint badges */}
          <div className="flex flex-col items-stretch gap-1.5" dir={fa ? "rtl" : "ltr"}>
            <span className="rounded-full px-3 py-1.5 text-[11px] font-black text-center" style={badgeStyle(sumOk)} dir={fa ? "rtl" : "ltr"}>
              {fa ? "مجموع رقم‌ها = ۹" : "digit sum = 9"} {sumOk ? "✓" : "✗"}
            </span>
            <span className="rounded-full px-3 py-1.5 text-[11px] font-black text-center" style={badgeStyle(diffOk)} dir={fa ? "rtl" : "ltr"}>
              {fa ? "وارونه − عدد = ۲۷" : "mirror − number = 27"} {diffOk ? "✓" : "✗"}
            </span>
          </div>
          {/* check bell */}
          <button
            type="button"
            onClick={checkBell}
            disabled={frozen}
            className="mx-auto flex items-center justify-center rounded-full"
            style={{
              width: 54,
              height: 54,
              background: "#E0A62B",
              border: "4px solid #C9A227",
              boxShadow: "0 4px 0 rgba(0,0,0,.25)",
              cursor: frozen ? "default" : "pointer",
              animation: bellWobble ? "l586-wobble .5s ease both" : undefined,
            }}
            aria-label={fa ? "بررسی" : "check"}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
              <path d="M12,3 a6,6 0 0 1 6,6 v4 l2,3 H4 l2,-3 V9 a6,6 0 0 1 6,-6" fill="#FFFDF5" stroke="#6d5200" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="12" cy="19.5" r="2" fill="#6d5200" />
            </svg>
          </button>
        </div>

        {/* win lights */}
        {allOk && (
          <div className="pointer-events-none absolute flex gap-2" style={{ right: "5%", top: "2%" }} aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={`lt${i}`} className="block h-4 w-4 rounded-full" style={{ background: "#FFD154", border: "2px solid #C9A227", animation: `l586-light .7s ${i * 0.15}s ease-in-out infinite` }} />
            ))}
          </div>
        )}
      </div>

      {/* both-green pop */}
      {allOk && !celebrate && (
        <div className="pointer-events-none absolute z-30" style={{ left: 0, right: 0, top: "4%", margin: "0 auto", width: "fit-content", animation: "l586-pop .5s ease both" }} aria-hidden>
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "هر دو شرط سبز شدند!" : "Both conditions green!"}
          </span>
        </div>
      )}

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
        <p className="text-center text-xs font-black text-[#CDEBDD]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "عدد جادویی هر دو شرط را با هم درست کرد!"
              : "The magic number satisfied both conditions at once!"
            : fa
              ? "دستگاه به‌طور زنده وارونهٔ عددت را حساب می‌کند؛ دو چرخ‌دنده را طوری بچرخان که هر دو نشان سبز شوند."
              : "The machine computes the mirror of your number live; turn both dials until every badge glows green."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(36, fa ? "fa" : "en")} پیدا شد: وارونه‌اش ۲۷ تا بیشتر است!` : `Found ${num(36, fa ? "fa" : "en")}: its mirror is 27 bigger!`}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
