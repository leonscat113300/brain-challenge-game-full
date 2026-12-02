"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 535 — The Tricky Subtraction («تفریق تله‌دار»). DOCX:           */
/* «چند بار می‌توان عدد ۵ را از ۲۵ کم کرد؟»                            */
/* Solution: only once — after the first subtraction it is no longer 25.*/
/* Mechanic: Single-Press Insight (medium). Trap Hall.                 */
/* SCENE: a cute machine: big display with tiles «۲۵», a fat red «−۵»  */
/* button, a presses counter chip and a decoy «۵ بار» chip.            */
/* INTERACTION: pressing «−۵» once is legal (25→20, counter 1, submit  */
/* chip appears). Pressing it again = mistake (the number is not 25    */
/* anymore). The decoy chip and the submit chip route the answer.      */
/* WIN: submit → banner «پاسخ: یک بار!» + confetti.                    */
/* hintPulse: the red «−۵» button.                                     */
/* DIFFERS from L515 rotary dial trap: a press-once lockout machine —  */
/* new mechanism.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

export default function Level535({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [value, setValue] = useState(() => (solved ? 20 : 25));
  const [presses, setPresses] = useState(() => (solved ? 1 : 0));
  const [submitting, setSubmitting] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [shake, setShake] = useState(0);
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
    setShake((s) => s + 1);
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

  function pressMinus() {
    if (solved || celebrate || submitting) return;
    if (presses === 0) {
      setPresses(1);
      setValue(20);
      sfx.pop();
      sfx.whoosh();
      if (!solved) onProgress(0.5);
      setToast({
        fa: "دیگر عدد ۲۵ نیست! حالا پاسخ را ثبت کن.",
        en: "It is not 25 anymore! Now submit the answer.",
      });
      timers.current.push(window.setTimeout(() => setToast(null), 2200));
      return;
    }
    wrong({
      fa: "از عدد ۲۵ فقط یک بار می‌شود کم کرد؛ الان دیگر ۲۵ وجود ندارد!",
      en: "You can only subtract from 25 once — there is no 25 anymore!",
    });
  }

  function pressDecoy() {
    if (solved || celebrate || submitting) return;
    wrong({
      fa: "تله! بعد از اولین کم‌کردن، دیگر عدد ۲۵ نیست.",
      en: "Trap! After the first subtraction there is no 25 left.",
    });
  }

  function submit() {
    if (solved || celebrate || presses !== 1) return;
    setSubmitting(true);
    sfx.chime();
    timers.current.push(window.setTimeout(() => win(), 500));
  }

  const frozen = solved || celebrate;
  const hlMinus = hintPulse > 0 && !frozen && presses === 0;
  const hlSubmit = hintPulse > 0 && !frozen && presses === 1;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l535-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l535-shake { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 25% { transform: translate(calc(-50% - 7px), -50%) rotate(-2deg); } 75% { transform: translate(calc(-50% + 7px), -50%) rotate(2deg); } }
        @keyframes l535-pop { 0% { transform: translate(-50%, -50%) scale(.6); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        @keyframes l535-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* machine chassis */}
          <rect x="110" y="84" width="680" height="296" rx="26" fill="#F9FCF7" stroke="#1B5E20" strokeWidth="6" />
          <rect x="110" y="84" width="680" height="40" rx="26" fill="#CFE6D2" stroke="#1B5E20" strokeWidth="5" />
          <circle cx="146" cy="104" r="7" fill="#7CB56B" />
          <circle cx="172" cy="104" r="7" fill="#FFD154" />
        </svg>
      </div>

      {/* display tiles */}
      <div
        key={`disp${shake}`}
        className="absolute flex gap-3"
        style={{ left: `${pctX(420)}%`, top: `${pctY(195)}%`, transform: "translate(-50%, -50%)", zIndex: 16, animation: shake > 0 ? "l535-shake .45s ease" : undefined }}
        role="status"
        aria-label={fa ? `عدد روی صفحه: ${num(value, lang)}` : `Display: ${value}`}
      >
        {String(value)
          .split("")
          .map((ch, i) => (
            <div key={`dg${i}`} className="rounded-2xl" style={{ width: 64, height: 80, background: "#1B5E20", border: "4px solid #103a13", boxShadow: "inset 0 4px 0 rgba(255,255,255,.12)" }}>
              <span className="block text-center text-3xl font-black leading-[70px]" style={{ color: "#D9F2DC" }} dir="ltr">
                {fa ? num(Number(ch), "fa") : ch}
              </span>
            </div>
          ))}
      </div>

      {/* presses counter */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(400)}%`, top: `${pctY(104)}%`, transform: "translate(-50%, -50%)", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `کم‌کردن‌ها: ${num(presses, lang)}` : `Subtractions: ${presses}`}
        </span>
      </div>

      {/* big red minus button */}
      <button
        type="button"
        onClick={pressMinus}
        disabled={frozen}
        aria-label={fa ? "پنج تا کم کن" : "Subtract five"}
        className="absolute block rounded-full border-0 p-0 transition-transform active:scale-90"
        style={{
          left: `${pctX(680)}%`,
          top: `${pctY(200)}%`,
          width: 88,
          height: 88,
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle at 34% 30%, #FF7B6B, #C0392B 62%)",
          boxShadow: "0 6px 0 #7C1A10, inset 0 3px 0 rgba(255,255,255,.35)",
          zIndex: 18,
          cursor: frozen ? "default" : "pointer",
          animation: hlMinus ? "l535-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <span className="block text-center text-xl font-black leading-[74px]" style={{ color: "#FFFDF5" }} dir="ltr">
          −{fa ? num(5, "fa") : 5}
        </span>
      </button>

      {/* decoy chip */}
      <button
        type="button"
        onClick={pressDecoy}
        disabled={frozen}
        className="absolute block rounded-full border-0 p-0 transition-transform active:scale-95"
        style={{
          left: `${pctX(240)}%`,
          top: `${pctY(330)}%`,
          width: 116,
          height: 36,
          transform: "translate(-50%, -50%)",
          background: "#FFF3CD",
          border: "3px solid #C9A227",
          zIndex: 18,
          cursor: frozen ? "default" : "pointer",
        }}
      >
        <span className="block text-center text-[11px] font-black leading-[27px]" style={{ color: "#7a5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `۵ بار می‌شود!` : "five times!"}
        </span>
      </button>

      {/* submit chip (after first press) */}
      {(presses === 1 || frozen) && (
        <button
          type="button"
          onClick={submit}
          disabled={frozen}
          className="absolute block rounded-full border-0 p-0 transition-transform active:scale-95"
          style={{
            left: `${pctX(610)}%`,
            top: `${pctY(330)}%`,
            width: 150,
            height: 40,
            transform: "translate(-50%, -50%)",
            background: "#7CB56B",
            border: "3px solid #35604B",
            boxShadow: "0 4px 0 #2b4f3c",
            zIndex: 18,
            cursor: frozen ? "default" : "pointer",
            animation: `${presses === 1 && !frozen ? "l535-pop .3s ease both, " : ""}${hlSubmit ? "l535-hint 1.1s ease-in-out infinite" : "l535-glow 1.4s ease-in-out infinite"}`,
          }}
        >
          <span className="block text-center text-[11px] font-black leading-[32px]" style={{ color: "#FFFDF5" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `ثبت پاسخ: ${num(1, lang)} بار` : "Submit: once"}
          </span>
        </button>
      )}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `چند بار می‌توان عدد ${num(5, lang)} را از ${num(25, lang)} کم کرد؟` : "How many times can you subtract 5 from 25?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "84%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "فقط یک بار! بعد از آن دیگر عدد ۲۵ وجود نداشت."
              : "Just once! After that, the number 25 was gone."
            : fa
              ? "دکمهٔ قرمز را بزن و خوب فکر کن!"
              : "Press the red button and think hard!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `پاسخ: فقط ${num(1, lang)} بار!` : "Answer: just once!"}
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
