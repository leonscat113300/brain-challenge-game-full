"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 113 — «کرم اعداد» / Number Caterpillar: an even-numbers       */
/* caterpillar lost one segment. Tap the number that completes the     */
/* pattern 2, 4, 6, ?, 10.                                             */
/* ------------------------------------------------------------------ */

const SEG_NUMS = [2, 4, 6, 8, 10];
const SEG_FILLS = ["#4CAF50", "#57B257", "#6BC36B", "#4CAF50", "#57B257"];
const ANSWERS = [7, 8, 9];

function HeadSvg() {
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full" aria-hidden>
      {/* antennae with ball tips */}
      <path d="M42 22 Q35 12 28 7" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 22 Q65 12 72 7" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="26" cy="6.5" r="5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="74" cy="6.5" r="5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <circle cx="50" cy="57" r="35" fill="#7ED491" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* big eyes with white highlight */}
      <circle cx="38" cy="51" r="6" fill="#3B2E5A" />
      <circle cx="40.2" cy="48.8" r="2" fill="#FAFAFA" />
      <circle cx="62" cy="51" r="6" fill="#3B2E5A" />
      <circle cx="64.2" cy="48.8" r="2" fill="#FAFAFA" />
      {/* smile */}
      <path d="M42 65 Q50 72 58 65" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      {/* blush */}
      <circle cx="30" cy="63" r="4.5" fill="#FF9FB2" opacity="0.85" />
      <circle cx="70" cy="63" r="4.5" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

export default function Level113({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [busy, setBusy] = useState(false); // win animation in progress
  const [filled, setFilled] = useState(false); // missing segment got its 8
  const [hearts, setHearts] = useState(false);
  const [wrong, setWrong] = useState<{ n: number; k: number } | null>(null);
  const [wobK, setWobK] = useState(0);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapAnswer = useCallback(
    (n: number) => {
      if (solved || busy || filled) return;
      if (n === 8) {
        setFilled(true);
        setHearts(true);
        setWobK((k) => k + 1);
        setBusy(true);
        sfx.chime();
        sfx.sparkle();
        onProgress(0.5);
        timers.current.push(
          setTimeout(() => {
            sfx.cheer();
            finish();
          }, 1300)
        );
      } else {
        setWrong((w) => ({ n, k: (w && w.n === n ? w.k : 0) + 1 }));
        sfx.fail();
        onMistake({
          fa: "۶ بعد از خودش ۲ تا فاصله دارد؛ دوباره فکر کن!",
          en: "Six is 2 away from its neighbour; think again!",
        });
        timers.current.push(setTimeout(() => setWrong(null), 700));
      }
    },
    [solved, busy, filled, onProgress, onMistake, finish]
  );

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#C9E8BF 60%,#A8DF9C 100%)">
      {/* decor: two tiny flowers + a leaf */}
      <div className="pointer-events-none absolute bottom-[7%] left-[9%] w-[6%]" aria-hidden>
        <svg viewBox="0 0 50 40">
          <circle cx="25" cy="16" r="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="25" cy="5" rx="3.6" ry="5.4" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="2.2" transform={`rotate(${a} 25 16)`} />
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute bottom-[12%] right-[11%] w-[5%]" aria-hidden>
        <svg viewBox="0 0 50 40">
          <circle cx="25" cy="16" r="6" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="2.6" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="25" cy="5" rx="3.6" ry="5.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" transform={`rotate(${a} 25 16)`} />
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute bottom-[4%] left-[46%] w-[8%]" aria-hidden>
        <svg viewBox="0 0 70 30">
          <path d="M4 26 Q20 4 40 12 Q58 18 66 26 Q44 30 24 28 Q12 27 4 26 Z" fill="#57B257" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M10 25 Q30 14 60 24" fill="none" stroke="#3B8C3F" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>

      {/* floating hearts on success */}
      {hearts &&
        [
          { l: "40%", t: "20%", d: 0 },
          { l: "49%", t: "16%", d: 0.18 },
          { l: "57%", t: "23%", d: 0.36 },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, top: p.t, animation: `float-up 1.3s ${p.d}s ease-out infinite` }}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}

      {/* the caterpillar */}
      <div className="absolute left-1/2 top-[30%] w-[min(96%,430px)] -translate-x-1/2">
        <div key={`wob-${wobK}`} style={{ animation: wobK > 0 ? "wobble .8s ease-in-out" : undefined }}>
          <div className="flex items-center justify-center">
            {/* head */}
            <div className="z-10 w-[18%] shrink-0" style={{ animation: "bob 2.8s ease-in-out infinite" }}>
              <HeadSvg />
            </div>
            {/* 5 body segments: 2, 4, 6, ?, 10 */}
            {SEG_NUMS.map((n, i) => {
              const missing = i === 3 && !filled;
              const wrongHere = wrong !== null;
              return (
                <div key={n} className="-ml-[2%] w-[17%] shrink-0" style={{ animation: `bob 2.8s ${i * 0.22}s ease-in-out infinite` }}>
                  <div className="relative aspect-square">
                    {missing ? (
                      <Pulse active={hintPulse > 0 && !solved && !filled} className="h-full w-full">
                        <div
                          key={`miss-${wrong ? wrong.k : "s"}`}
                          className="flex h-full w-full items-center justify-center rounded-full border-4 border-dashed border-white bg-white/30"
                          style={{ animation: wrongHere ? "shake-hard .5s ease-in-out" : "breathe 2s ease-in-out infinite" }}
                        >
                          <span className="text-2xl font-black text-white">?</span>
                        </div>
                      </Pulse>
                    ) : (
                      <div
                        className={`flex h-full w-full items-center justify-center rounded-full border-[3.5px] border-[#3B2E5A] ${i === 3 ? "bg-[#4CAF50]" : ""}`}
                        style={{ background: i === 3 ? undefined : SEG_FILLS[i], animation: i === 3 ? "pop-in .45s ease-out" : undefined }}
                      >
                        <span className="text-lg font-black text-white">{num(n, lang)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* three chunky answer buttons */}
      <div className="absolute left-1/2 top-[62%] flex -translate-x-1/2 gap-5">
        {ANSWERS.map((n) => {
          const isWrong = wrong !== null && wrong.n === n;
          const wrongK = isWrong && wrong ? wrong.k : "s";
          return (
            <button
              key={n}
              type="button"
              onClick={() => tapAnswer(n)}
              disabled={solved || busy || filled}
              aria-label={lang === "fa" ? `پاسخ ${num(n, lang)}` : `answer ${num(n, lang)}`}
              className="flex h-16 w-16 items-center justify-center rounded-full border-[3.5px] border-[#3B2E5A] bg-white text-2xl font-black text-[#3B2E5A] shadow-[0_6px_0_rgba(59,46,90,0.35)] transition-transform active:translate-y-1 disabled:opacity-60"
            >
              <span key={`ans-${n}-${wrongK}`} className="block" style={{ animation: isWrong ? "shake-hard .5s ease-in-out" : undefined }}>
                {num(n, lang)}
              </span>
            </button>
          );
        })}
      </div>
    </Scene>
  );
}
