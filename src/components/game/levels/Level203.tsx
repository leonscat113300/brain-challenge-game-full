"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 203 — Too Many Bubbles. DOCX: حباب‌های داخل ظرف بیش از حد      */
/* زیاد شده‌اند / شعله زیر ظرف را کم کن / لمس. A pot boils over with    */
/* tall flame and big bubbles. Tapping the flame knob 3 times lowers   */
/* the heat step by step (bubbles shrink each step). Tapping the       */
/* bubbles or the pot instead is a mistake.                            */
/* ------------------------------------------------------------------ */

const FLAME_STEPS = 3;

export default function Level203({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [flame, setFlame] = useState(FLAME_STEPS);
  const [done, setDone] = useState(false);
  const [potShake, setPotShake] = useState(false);
  const [knobGlow, setKnobGlow] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const tapBubbles = () => {
    if (solved || doneRef.current) return;
    sfx.boing();
    setPotShake(true);
    timers.current.push(setTimeout(() => setPotShake(false), 600));
    onMistake({ fa: "حباب‌ها را لمس نکن! مقصر، شعلهٔ زیر ظرف است.", en: "Do not poke the bubbles! The flame below is the culprit." });
  };

  const turnDown = () => {
    if (solved || doneRef.current) return;
    const next = flame - 1;
    if (next <= 0) {
      doneRef.current = true;
      setFlame(0);
      setKnobGlow(true);
      sfx.unlock();
      onProgress(0.7);
      timers.current.push(setTimeout(() => sfx.sparkle(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
      return;
    }
    setFlame(next);
    sfx.pop();
    onProgress((FLAME_STEPS - next) / (FLAME_STEPS + 1));
  };

  const flameH = 16 + flame * 13; // % of burner block

  return (
    <Scene bg="linear-gradient(180deg,#FDEBDD 0%,#F7DCD2 100%)">
      {/* scientist watching the boil-over */}
      <div className="absolute" style={{ left: "4%", top: "6%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 60 92" className="block w-full">
          <rect x="20" y="66" width="7" height="22" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="33" y="66" width="7" height="22" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="14" y="34" width="32" height="36" rx="13" fill="#00897B" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="19" r="13" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M17 15 Q19 5 30 5 Q41 5 43 15 L43 24 Q36 15 30 15 Q24 15 17 24 Z" fill="#4A2E88" />
          <circle cx="25" cy="20" r="2.3" fill="#3B2E5A" />
          <circle cx="35" cy="20" r="2.3" fill="#3B2E5A" />
          <circle cx="30" cy="27" r="3.2" fill="none" stroke="#3B2E5A" strokeWidth="2" />
        </svg>
      </div>

      {/* the bubbling pot (decoy) */}
      <button
        onClick={tapBubbles}
        disabled={solved || done}
        aria-label={fa ? "ظرف جوشان" : "boiling pot"}
        className="absolute block cursor-pointer"
        style={{ left: "30%", top: "8%", width: "38%", animation: potShake ? "shake-hard .5s ease" : undefined }}
      >
        <svg viewBox="0 0 190 150" className="block w-full" aria-hidden>
          {/* bubbles rising above the rim — fewer and smaller as flame drops */}
          {[
            { cx: 60, r: 9, d: "0s" },
            { cx: 88, r: 12, d: ".4s" },
            { cx: 118, r: 8, d: ".8s" },
            { cx: 140, r: 6, d: "1.2s" },
          ].map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={26 - (i % 2) * 6}
              r={b.r * (0.35 + flame * 0.22)}
              fill="#FFFFFF"
              stroke="#3B2E5A"
              strokeWidth="2.4"
              opacity={flame === 0 ? 0 : 0.95}
              style={{ animation: flame > 0 ? `bob 1.4s ${b.d} ease-in-out infinite` : undefined }}
            />
          ))}
          {/* foam rim */}
          <path d="M30 46 q10 -12 22 0 q10 -12 22 0 q10 -12 22 0 q10 -12 22 0 q10 -12 22 0 q10 -12 20 2 l0 8 l-130 0 Z" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.6" opacity={flame === 0 ? 0.55 : 1} />
          {/* pot body */}
          <rect x="22" y="52" width="146" height="78" rx="18" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3.2" />
          <rect x="34" y="64" width="122" height="52" rx="12" fill="#A1887F" opacity="0.5" />
          <rect x="2" y="66" width="26" height="12" rx="6" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="162" y="66" width="26" height="12" rx="6" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="2.8" />
          <text x="95" y="98" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFF8F0" opacity="0.9">
            {fa ? "بلوب بلوب!" : "blub blub!"}
          </text>
        </svg>
        {potShake && (
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
            {fa ? "شعله را کم کن!" : "the flame!"}
          </span>
        )}
      </button>

      {/* stove + flame + knob (the answer) */}
      <div className="absolute" style={{ left: "30%", bottom: "5%", width: "38%" }}>
        <svg viewBox="0 0 190 110" className="block w-full" aria-hidden>
          {/* flame — height follows knob level */}
          <g style={{ transition: "opacity .4s ease" }} opacity={flame === 0 ? 0 : 1}>
            <path
              d={`M95 ${78 - flameH} q14 ${flameH * 0.5} 0 ${flameH} q-14 ${flameH * 0.5} 0 -${flameH} Z`}
              fill="#FF9800"
              stroke="#3B2E5A"
              strokeWidth="2.6"
              style={{ animation: flame > 1 ? "breathe 1s ease-in-out infinite" : undefined, transformOrigin: "95px 78px" }}
            />
            <path
              d={`M95 ${66 - flameH * 0.55} q8 ${flameH * 0.3} 0 ${flameH * 0.6} q-8 ${flameH * 0.3} 0 -${flameH * 0.6} Z`}
              fill="#FFD154"
            />
          </g>
          {/* burner + stove body */}
          <rect x="34" y="78" width="122" height="12" rx="6" fill="#546E7A" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="46" y="90" width="98" height="16" rx="7" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.8" />
          {/* knob: tap target */}
          <circle cx="150" cy="66" r="15" fill={knobGlow ? "#4CAF50" : "#FF7043"} stroke="#3B2E5A" strokeWidth="3" />
          <rect x="147" y="56" width="6" height="10" rx="3" fill="#3B2E5A" transform={`rotate(${flame * 55} 150 66)`} />
        </svg>
        <button
          onClick={turnDown}
          disabled={solved || done}
          aria-label={fa ? "دستهٔ شعله" : "flame knob"}
          className="absolute cursor-pointer rounded-full"
          style={{
            right: "2%",
            bottom: "36%",
            width: "26%",
            aspectRatio: "1 / 1",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <span className="sr-only">{fa ? "کم‌کردن شعله" : "turn the flame down"}</span>
        </button>
        {flame === 0 && !done && (
          <span className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#4CAF50]" style={{ border: "2.5px solid #3B2E5A", top: "30%", whiteSpace: "nowrap", animation: "pop-in .3s ease both" }} aria-hidden>
            {fa ? "شعله خاموش شد!" : "flame off!"}
          </span>
        )}
      </div>

      {/* shelf decoration */}
      <div className="absolute" style={{ right: "5%", top: "10%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 90 110" className="block w-full">
          <rect x="2" y="8" width="86" height="8" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="8" y="-26" width="20" height="34" rx="8" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="34" y="-36" width="16" height="44" rx="8" fill="#FF8A65" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="56" y="-20" width="22" height="28" rx="9" fill="#AED581" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="2" y="58" width="86" height="8" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="24" cy="46" r="12" fill="#BA68C8" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="52" y="30" width="18" height="28" rx="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
        </svg>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "جوشش تمام شد!" : "The boiling stopped!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
