"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 545 — The Colored Hats («کلاه‌های رنگی»). DOCX (545):          */
/* «چهار نفر باید کلاه‌های رنگی خود را تشخیص دهند؛ کدام نفر زودتر       */
/* می‌تواند رنگ کلاهش را بداند؟» Adapted into a fully visible lineup:  */
/* 2 red + 2 white hats exist; everyone sees the OTHER three hats only.*/
/* Hats: P1=red P2=red P3=white P4=white. Speech sequence:             */
/* P1 sees R,W,W → «نمی‌دانم» · P2 sees R,W,W → «نمی‌دانم» ·           */
/* P3 sees R,R,W → both reds taken → «کلاه من سفید است!» → P3 speaks   */
/* first, so نفر ۳ is the answer (P4 would know next).                 */
/* Mechanic: Speech-Sequence Hat Deduction (special). Final Trial.     */
/* INTERACTION: watch the speech bubbles, then tap the person chip.    */
/* WIN: P3 jumps + banner + confetti. hintPulse: person 3.             */
/* DIFFERS from the old Photo-Enlarge Hat Inference: sequential speech */
/* testimony + seen-hats strips, no photo inspection.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const RED = "#D8544A";
const WHITE = "#FFFDF5";
const HATS = [RED, RED, WHITE, WHITE];
const PX = [190, 370, 550, 730];
const SHIRTS = ["#6E8B5E", "#B98A3C", "#A5657E", "#7C8FA8"];
/* what each person sees (the other three hats, in a stable order) */
const SEES: string[][] = [
  [HATS[1], HATS[2], HATS[3]],
  [HATS[0], HATS[2], HATS[3]],
  [HATS[0], HATS[1], HATS[3]],
  [HATS[0], HATS[1], HATS[2]],
];

export default function Level545({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [step, setStep] = useState(() => (solved ? 3 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (solved) return;
    timers.current.push(window.setTimeout(() => { setStep(1); sfx.tick(); }, 500));
    timers.current.push(window.setTimeout(() => { setStep(2); sfx.tick(); }, 2000));
    timers.current.push(window.setTimeout(() => { setStep(3); sfx.pop(); }, 3500));
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [solved]);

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

  function pick(i: number) {
    if (solved || celebrate || step < 3) return;
    if (i === 2) {
      sfx.pop();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 800));
    } else {
      wrong({
        fa: "آن هنوز دو کلاه قرمز و یک سفید می‌بیند؟ به نوار «می‌بیند» زیر هر نفر نگاه کن!",
        en: "Look at the «sees» strip: who already spots two reds and one white?",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const bubbleText = [
    { fa: "نمی‌دانم…", en: "I don't know…" },
    { fa: "من هم نمی‌دانم…", en: "Me neither…" },
    { fa: "کلاه من سفید است!", en: "My hat is white!" },
  ];

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l545-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l545-jump { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-16px); } }
        @keyframes l545-in { 0% { transform: translate(-50%,0) scale(.4); opacity: 0; } 100% { transform: translate(-50%,0) scale(1); opacity: 1; } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
          {/* stage floor */}
          <rect x="30" y="322" width="840" height="96" rx="20" fill="#E9E3C4" />
          {/* podium numbers */}
          {PX.map((x, i) => (
            <g key={`pd${i}`}>
              <circle cx={x} cy={338} r="17" fill="#827717" />
              <text x={x} y={345} fontSize="17" fontWeight="900" fill="#FFF7DE" textAnchor="middle">{num(i + 1, fa ? "fa" : "en")}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* rule chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(48)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "دو کلاه سفید و دو کلاه قرمز؛ هر کس فقط کلاه بقیه را می‌بیند" : "2 white + 2 red hats; each person sees only the others"}
        </span>
      </div>

      {/* persons */}
      {HATS.map((hat, i) => (
        <div key={`p${i}`} className="absolute" style={{ left: `${pctX(PX[i])}%`, top: `${pctY(205)}%`, transform: "translate(-50%, -50%)", zIndex: 18 }}>
          {/* speech bubble */}
          {step > i && i < 3 && (
            <div
              className="absolute"
              style={{ left: "50%", bottom: 44, background: i === 2 ? "#FFD154" : "#FFFDF5", border: "2px solid #827717", borderRadius: 8, padding: "1px 5px", whiteSpace: "nowrap", animation: "l545-in .35s ease both", zIndex: 30 }}
              role="status"
            >
              <span className="text-[8px] font-black" style={{ color: i === 2 ? "#5d4700" : "#5a5233" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? bubbleText[i].fa : bubbleText[i].en}
              </span>
            </div>
          )}
          <div
            className="flex flex-col items-center rounded-xl px-1.5 pt-1.5"
            style={{
              background: "#FFFDF5",
              border: "2.5px solid #827717",
              boxShadow: hl && i === 2 ? undefined : "0 2px 0 #c9c39b",
              animation: hl && i === 2 ? "l545-hint 1.1s ease-in-out infinite" : celebrate && i === 2 ? "l545-jump .5s ease 2" : undefined,
              width: 64,
            }}
          >
            {/* hat */}
            <div className="rounded-t-full" style={{ width: 30, height: 13, background: hat, border: `2px solid ${hat === WHITE ? "#B8B39B" : "#A33830"}` }} aria-hidden />
            {/* face */}
            <div className="relative -mt-0.5 flex h-7 w-7 items-center justify-center rounded-full" style={{ background: "#F5D3A8", border: "2px solid #C9A227" }} aria-hidden>
              <span className="absolute flex gap-1" style={{ top: 8 }}>
                <span className="h-1 w-1 rounded-full bg-[#4E342E]" />
                <span className="h-1 w-1 rounded-full bg-[#4E342E]" />
              </span>
              <span className="absolute rounded-full border-b border-[#4E342E]" style={{ width: 8, height: 5, top: 14 }} />
            </div>
            {/* body */}
            <div className="mt-0.5 rounded-t-lg" style={{ width: 32, height: 20, background: SHIRTS[i], border: "2px solid #827717" }} aria-hidden />
            {/* sees strip */}
            <div className="flex w-full flex-col items-center gap-0.5 pb-1.5 pt-0.5" aria-label={fa ? "کلاه‌هایی که می‌بیند" : "hats they see"}>
              <span className="flex gap-0.5">
                {SEES[i].map((h, j) => (
                  <span key={`s${j}`} className="inline-block h-2 w-2 rounded-full" style={{ background: h, border: `1px solid ${h === WHITE ? "#B8B39B" : "#A33830"}` }} aria-hidden />
                ))}
              </span>
            </div>
          </div>
        </div>
      ))}

      {/* answer chips */}
      {HATS.map((_, i) => (
        <button
          key={`c${i}`}
          type="button"
          onClick={() => pick(i)}
          disabled={frozen || step < 3}
          aria-label={fa ? `نفر ${num(i + 1, "fa")}` : `person ${i + 1}`}
          className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-105"
          style={{
            left: `${pctX(PX[i])}%`,
            top: `${pctY(415)}%`,
            width: 56,
            height: 26,
            transform: "translate(-50%, -50%)",
            background: "#FFFDF5",
            border: "2.5px solid #C9A227",
            boxShadow: "0 2px 0 #a97f1c",
            zIndex: 22,
            cursor: frozen || step < 3 ? "default" : "pointer",
            opacity: step < 3 ? 0.55 : 1,
            animation: hl && i === 2 ? "l545-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <span className="block text-center text-[9px] font-black leading-[19px]" style={{ color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `نفر ${num(i + 1, "fa")}` : `No. ${num(i + 1, "en")}`}
          </span>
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
      <div className="absolute" style={{ left: "20%", top: "94.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "نفر سوم با دو «نمی‌دانم» و دیدن دو قرمز، اول فهمید!"
              : "Person 3 spoke first — two «don't knows» plus two visible reds!"
            : step < 3
              ? fa
                ? "به حرف‌های بچه‌ها گوش بده…"
                : "Listen to what they say…"
              : fa
                ? "حالا انتخاب کن: کدام نفر اول رنگ کلاهش را فهمید؟"
                : "Now pick: who knew their hat color first?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "نفر سوم اول فهمید!" : "Person 3 knew first!"}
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
