"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 299 — The Square Lights. DOCX: همه چراغ‌های میدان باید روشن     */
/* شوند / دکمه اصلی برق را فعال کن و سپس سه کلید چراغ را به ترتیب فشار  */
/* بده. (چندمرحله‌ای) Dusk square, three dark lamp posts. Step 1: flip   */
/* the power box main switch (wires glow). Step 2: press the three pole */
/* switches in order left→right; each press lights one lamp. Wrong      */
/* order / no power = mistake. All lit → fountain sparkles → win.       */
/* Differs from L287 (two-step clear+doors) and L280 (fetch+give): a    */
/* gated 4-step ordered sequence with per-lamp lighting.                */
/* ------------------------------------------------------------------ */

export default function Level299({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [power, setPower] = useState(false);
  const [lit, setLit] = useState([false, false, false]);
  const [nextIdx, setNextIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [shakeBox, setShakeBox] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const flipPower = () => {
    if (power || solved || doneRef.current) return;
    setPower(true);
    sfx.unlock();
    onProgress(0.3);
  };

  const pressSwitch = (idx: number) => {
    if (solved || doneRef.current) return;
    if (!power) {
      sfx.fail();
      setShakeBox((s) => s + 1);
      onMistake({
        fa: "اول برق اصلی را وصل کن!",
        en: "First turn on the main power!",
      });
      return;
    }
    if (idx !== nextIdx) {
      sfx.fail();
      setShakeBox((s) => s + 1);
      onMistake({
        fa: "به ترتیب از چپ به راست بزن!",
        en: "Press them in order, left to right!",
      });
      return;
    }
    sfx.chime();
    const nextLit = [...lit];
    nextLit[idx] = true;
    setLit(nextLit);
    const count = nextLit.filter(Boolean).length;
    setNextIdx(count);
    onProgress(0.3 + count * 0.22);
    if (count === 3) {
      timers.current.push(setTimeout(() => sfx.sparkle(), 400));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1700)
      );
    }
  };

  const hintTarget = !power ? "box" : nextIdx < 3 ? `lamp${nextIdx}` : null;

  return (
    <Scene bg={done ? "linear-gradient(180deg,#5E4A6E 0%,#8A6B8E 45%,#B98CA0 100%)" : "linear-gradient(180deg,#4E3D5E 0%,#7A5B7E 45%,#A67C8E 100%)"}>
      {/* stars */}
      {[
        { l: "8%", t: "8%", d: 0 }, { l: "22%", t: "16%", d: 0.4 }, { l: "38%", t: "6%", d: 0.8 },
        { l: "55%", t: "13%", d: 0.2 }, { l: "72%", t: "7%", d: 0.6 }, { l: "88%", t: "15%", d: 1 },
        { l: "14%", t: "26%", d: 0.9 }, { l: "92%", t: "28%", d: 0.3 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.6%", opacity: done ? 1 : 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${s.d}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* fountain (center) */}
      <div className="absolute" style={{ left: "42%", top: "58%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 80 90" className="block w-full">
          <ellipse cx="40" cy="72" rx="34" ry="14" fill="#B0A895" stroke="#7A7155" strokeWidth="4" />
          <ellipse cx="40" cy="70" rx="26" ry="9" fill={done ? "#8FD4F0" : "#5F7A8E"} />
          <rect x="36" y="44" width="8" height="24" rx="4" fill="#B0A895" />
          {done && (
            <>
              <path d="M40 44 q-10 -16 0 -26" fill="none" stroke="#8FD4F0" strokeWidth="4" strokeLinecap="round" style={{ animation: "breathe 1s ease-in-out infinite" }} />
              <path d="M40 44 q10 -16 0 -26" fill="none" stroke="#8FD4F0" strokeWidth="4" strokeLinecap="round" style={{ animation: "breathe 1s .2s ease-in-out infinite" }} />
            </>
          )}
        </svg>
      </div>

      {/* wires from power box to lamps */}
      <svg viewBox="0 0 400 120" className="pointer-events-none absolute inset-x-0" style={{ bottom: "4%", width: "100%", height: "26%" }} aria-hidden>
        <path d="M60 96 C 110 40, 180 40, 200 96" fill="none" stroke={power ? "#FFD54F" : "#4E4034"} strokeWidth="4" strokeDasharray="8 7" style={power ? { animation: "breathe 1s ease-in-out infinite" } : undefined} />
        <path d="M60 96 C 150 20, 280 20, 340 96" fill="none" stroke={power ? "#FFD54F" : "#4E4034"} strokeWidth="4" strokeDasharray="8 7" style={power ? { animation: "breathe 1.1s .2s ease-in-out infinite" } : undefined} />
      </svg>

      {/* three lamp posts with switches (ltr so switch 1 = visually left) */}
      <div dir="ltr" className="absolute inset-x-0 flex justify-between" style={{ left: "10%", right: "6%", top: "14%", height: "62%" }}>
        {[0, 1, 2].map((idx) => {
          const isLit = lit[idx];
          const hl = hintTarget === `lamp${idx}`;
          return (
            <div key={idx} className="relative flex flex-col items-center" style={{ width: "18%" }}>
              {/* lamp head */}
              <svg viewBox="0 0 80 120" className="block w-full" aria-hidden>
                <rect x="36" y="34" width="8" height="80" fill="#5D5342" />
                <path d="M40 34 L40 20 M28 26 L52 26" stroke="#5D5342" strokeWidth="6" strokeLinecap="round" />
                <path d="M22 38 Q40 14 58 38 L52 44 Q40 26 28 44 Z" fill="#6E6250" stroke="#4E4636" strokeWidth="3" />
                <circle cx="40" cy="44" r="12" fill={isLit ? "#FFF59D" : "#3E3830"} stroke={isLit ? "#F9A825" : "#2E2A22"} strokeWidth="3.5" />
                {isLit && (
                  <>
                    <circle cx="40" cy="44" r="18" fill="#FFF59D" opacity="0.35" style={{ animation: "breathe 1.3s ease-in-out infinite" }} />
                    {[{ x1: 40, y1: 52, x2: 22, y2: 78 }, { x1: 40, y1: 52, x2: 58, y2: 78 }].map((l, k) => (
                      <line key={k} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#FFE082" strokeWidth="4" strokeLinecap="round" opacity="0.7" style={{ animation: `breathe ${1 + k * 0.25}s ease-in-out infinite` }} />
                    ))}
                  </>
                )}
              </svg>
              {/* pole switch */}
              <button
                onClick={() => pressSwitch(idx)}
                disabled={isLit || solved}
                aria-label={fa ? `کلید چراغ ${idx + 1}` : `lamp switch ${idx + 1}`}
                className="relative mt-1 cursor-pointer rounded-full border-none"
                style={{
                  width: "46%",
                  aspectRatio: "1 / 1",
                  maxWidth: 52,
                  background: isLit ? "#66BB6A" : "#8D8070",
                  border: "4px solid #4E4636",
                  animation: shakeBox > 0 && !power && idx === 0 ? "shake-hard .4s ease" : undefined,
                  filter: hl && !isLit ? "drop-shadow(0 0 14px #FFD154)" : undefined,
                }}
              >
                <span className="block" style={{ width: "38%", height: "38%", margin: "0 auto", borderRadius: 6, background: isLit ? "#FFF9C4" : "#E8DCCE", transform: isLit ? "translateY(2px)" : "translateY(-2px)" }} aria-hidden />
              </button>
              {isLit && (
                <span className="mt-0.5 text-[10px] font-black" style={{ color: "#FFE082" }} aria-hidden>
                  ✓
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* power box (bottom-left) */}
      <div className="absolute" style={{ left: "3%", bottom: "7%", width: "17%" }}>
        <button
          onClick={flipPower}
          disabled={power || solved}
          aria-label={fa ? "جعبهٔ برق اصلی" : "main power box"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hintTarget === "box" ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 90 110" className="block w-full">
            <rect x="8" y="18" width="74" height="84" rx="12" fill="#8D8070" stroke="#4E4636" strokeWidth="5" />
            <rect x="20" y="30" width="50" height="26" rx="6" fill={power ? "#A5D6A7" : "#5F564A"} stroke="#4E4636" strokeWidth="3" />
            {/* bolt icon */}
            <path d="M45 34 l-6 10 h5 l-3 9 8 -12 h-5 l4 -7 z" fill={power ? "#2E7D32" : "#B8AC9C"} />
            {/* lever */}
            <rect x="38" y="62" width="14" height="26" rx="6" fill="#3E3830" />
            <circle cx="45" cy="84" r="10" fill={power ? "#66BB6A" : "#EF5350"} stroke="#2E2A22" strokeWidth="3.5" style={{ transform: power ? "translateY(-18px)" : undefined, transition: "transform .3s ease" }} />
          </svg>
          {!power && (
            <span className="absolute left-1/2 bottom-full mb-1 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white" style={{ background: "#EF5350" }} aria-hidden>
              {fa ? "کلید اصلی" : "MAIN"}
            </span>
          )}
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "22%", bottom: "2%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3E4D0]">
          {done
            ? fa ? "میدان روشن شد!" : "The square is lit!"
            : !power
              ? fa ? "اول کلید اصلی برق را بزن." : "First flip the main power switch."
              : nextIdx === 0
                ? fa ? "حالا کلید چراغ‌ها را از چپ به راست بزن." : "Now press the lamp switches, left to right."
                : nextIdx < 3
                  ? fa ? `${3 - nextIdx} چراغ دیگر مانده است!` : `${3 - nextIdx} lamp${3 - nextIdx > 1 ? "s" : ""} to go!`
                  : ""}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#F9A825", color: "#4E342E", border: "3px solid #B07B00", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "همهٔ چراغ‌ها روشن شدند!" : "All lamps are lit!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFF59D", "#FFE082", "#FFD54F", "#FFF3D6"][i]} stroke="#B07B00" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
