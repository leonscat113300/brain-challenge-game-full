"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 161 — The Hidden Number. DOCX: اعداد را از کوچک به بزرگ       */
/* دنبال کن؛ عددی که در ترتیب جا افتاده پاسخ است. 12 chalk tiles in a  */
/* shuffled grid: 1..6 then "?" then 8..12. Tap ascending 1→6; the "?" */
/* tile unlocks after 6 and reveals the missing 7 (gold burst).        */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** shuffled 4x3 layout: numbers 1-12 minus 7, plus one "?" tile */
const LAYOUT: Array<{ n: number | null; rot: number }> = [
  { n: 3, rot: -1.4 },
  { n: 9, rot: 1.2 },
  { n: 1, rot: -1 },
  { n: 11, rot: 1.6 },
  { n: null, rot: 0 },
  { n: 5, rot: -1.8 },
  { n: 2, rot: 1.1 },
  { n: 10, rot: -1.2 },
  { n: 4, rot: 1.5 },
  { n: 8, rot: -1 },
  { n: 6, rot: 1.3 },
  { n: 12, rot: -1.6 },
];

export default function Level161({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [next, setNext] = useState(1);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [reveal, setReveal] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [wiggleIdx, setWiggleIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = (n: number) => (lang === "fa" ? String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]) : String(n));
  const ready = next > 6;

  const tapNumber = (n: number, idx: number) => {
    if (solved || doneRef.current || reveal) return;
    if (flipped.includes(n)) return;
    if (n === next) {
      const nf = [...flipped, n];
      setFlipped(nf);
      sfx.tick();
      const nn = n + 1;
      setNext(nn);
      onProgress(Math.min(0.92, (n / 7) * 0.92));
    } else {
      sfx.pop();
      setShakeIdx(idx);
      timers.current.push(setTimeout(() => setShakeIdx(null), 480));
      onMistake(lang === "fa" ? { fa: "به ترتیب! از کوچک به بزرگ", en: "In order! Small to big" } : undefined);
    }
  };

  const tapQuestion = (idx: number) => {
    if (solved || doneRef.current || reveal) return;
    if (!ready) {
      /* no penalty yet: just a gentle reminder wiggle */
      sfx.click();
      setWiggleIdx(idx);
      timers.current.push(setTimeout(() => setWiggleIdx(null), 480));
      return;
    }
    doneRef.current = true;
    setReveal(true);
    setDone(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.cheer(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(setTimeout(() => onSolved(), 1600));
  };

  return (
    <Scene bg="linear-gradient(180deg,#2E5D4B 0%,#285443 100%)">
      {/* chalkboard frame */}
      <div className="absolute inset-0 m-[4%] rounded-[18px] border-[6px] border-[#8C5A2B]" style={{ boxShadow: "inset 0 0 40px rgba(0,0,0,.25)" }}>
        {/* tiles grid */}
        <div className="grid h-full w-full grid-cols-4 place-items-center gap-[1.5%] p-[3%]">
          {LAYOUT.map((t, idx) => {
            const isQ = t.n === null;
            const isFlipped = !isQ && flipped.includes(t.n as number);
            const isNext = !isQ && !isFlipped && (t.n as number) === next && !reveal;
            const qHot = isQ && ready && !reveal;
            return (
              <button
                key={idx}
                onClick={() => (isQ ? tapQuestion(idx) : tapNumber(t.n as number, idx))}
                aria-label={isQ ? (lang === "fa" ? "خانهٔ مجهول" : "unknown tile") : lang === "fa" ? `عدد ${fa(t.n as number)}` : `number ${t.n}`}
                className="relative grid aspect-[4/3] w-full place-items-center rounded-xl border-[3px] border-[#3B2E5A]"
                style={{
                  background: isQ ? (qHot ? "#FFD154" : "#F3F0FA") : isFlipped ? "#9FE3B0" : "#FAFAFA",
                  transform: `rotate(${t.rot}deg)`,
                  animation: shakeIdx === idx ? "shake-hard .45s ease-in-out" : wiggleIdx === idx ? "wobble .45s ease-in-out" : undefined,
                  filter: isQ && qHot ? "drop-shadow(0 0 10px #FFF3D6)" : hintPulse > 0 && !solved && !done && (isNext || (isQ && ready)) ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                  transition: "background .3s ease",
                  touchAction: "manipulation",
                }}
              >
                {isQ ? (
                  reveal ? (
                    <span className="font-black text-[#B97E0A]" style={{ fontSize: "clamp(18px,6vw,34px)", animation: "star-pop .6s ease-out both" }} dir="ltr">
                      {fa(7)}
                    </span>
                  ) : (
                    <span className="font-black text-[#8B84A3]" style={{ fontSize: "clamp(16px,5vw,30px)" }}>
                      ؟
                    </span>
                  )
                ) : (
                  <span className="font-black text-[#3B2E5A]" style={{ fontSize: "clamp(16px,5vw,30px)", opacity: isFlipped ? 0.75 : 1 }} dir="ltr">
                    {fa(t.n as number)}
                  </span>
                )}
                {isFlipped && (
                  <svg viewBox="0 0 30 30" className="absolute" style={{ left: "-6px", top: "-6px", width: "34%" }} aria-hidden>
                    <path d="M6 16 L13 23 L25 7" fill="none" stroke="#2FA898" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black text-[#3B2E5A]">{lang === "fa" ? "عدد جاافتاده: ۷!" : "The missing number: 7!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.4%]" style={{ left: `${18 + i * 20}%`, top: "40%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
