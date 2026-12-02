"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 387 — The Spell Candles. DOCX: «طلسم قلعه باید شکسته شود.» /   */
/* راه‌حل: «سه شمع را مطابق ترتیب رنگ‌های روی دیوار خاموش کن.»           */
/* Mechanic: Candle Color-Order Blow-out Sequence (medium). Castle     */
/* stone room (soft lilac-gray blocks): TOP-CENTER — a wooden plaque   */
/* with three painted badges in fixed order RED → AMBER → GREEN, each  */
/* a cream rounded square with a bold paint swash + 1/2/3 pips (the    */
/* "numbered look"), bouncing in on mount. BOTTOM — three tall candles */
/* on a golden candelabra with colored flames (red/amber/green) and a  */
/* matching color ring at each base. The player TAPS the candles in    */
/* the wall order: correct-next puffs out with a curling smoke wisp    */
/* (sfx.whoosh, onProgress 0.4/0.7); out-of-order taps are sfx.fail +  */
/* candelabra shake + rate-limited mistake and the blown set RESETS    */
/* (candles relight, progress → 0); already-blown taps are inert.      */
/* All three out in order → the purple spell lock + chains above the   */
/* candelabra crack and shatter with sparkles (sfx.fanfare) →          */
/* onSolved(). Wall badges are inert clicks. Differs from L362         */
/* (ordered ingredient POUR) and L353 (symbol dials): pure tap-ORDER   */
/* by COLOR sequence read off the wall. hintPulse glows the next       */
/* candle to blow.                                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const BADGE_X = [358, 450, 542];
const BADGE_COLORS = ["#EF5350", "#FFD54F", "#66BB6A"];
const BADGE_DARK = ["#C62828", "#C9A227", "#2E7D32"];
const CANDLE_X = [330, 450, 570];
const CANDLE_NAMES_FA = ["شمع قرمز", "شمع کهربایی", "شمع سبز"];
const CANDLE_NAMES_EN = ["red candle", "amber candle", "green candle"];
const COLOR_FA = ["قرمز", "کهربایی", "سبز"];
const COLOR_EN = ["red", "amber", "green"];
const SHARDS = [
  { x: 432, y: 178, s: 13 }, { x: 452, y: 196, s: 16 }, { x: 470, y: 180, s: 12 },
  { x: 440, y: 210, s: 11 }, { x: 466, y: 214, s: 14 },
];

export default function Level387({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [blown, setBlown] = useState<boolean[]>([false, false, false]);
  const [breaking, setBreaking] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeT, setShakeT] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const blownCount = blown.filter(Boolean).length;
  const hlCandle = (i: number) => hintPulse > 0 && !blown[i] && i === blownCount && !breaking && !done && !solved;

  function wrong(nextIdx: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeT(Date.now());
    onMistake({
      fa: `اول شمع ${COLOR_FA[nextIdx]} را خاموش کن!`,
      en: `Blow out the ${COLOR_EN[nextIdx]} candle first!`,
    });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setBreaking(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.cheer(), 750));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        sfx.fanfare();
      }, 1150)
    );
    timers.current.push(
      setTimeout(() => {
        onSolved();
      }, 1800)
    );
  }

  function tapCandle(i: number) {
    if (solved || doneRef.current || breaking) return;
    if (blown[i]) {
      sfx.click();
      return;
    }
    if (i === blownCount) {
      const nb = [...blown];
      nb[i] = true;
      setBlown(nb);
      sfx.whoosh();
      const n = nb.filter(Boolean).length;
      if (n >= 3) {
        winSeq();
      } else {
        onProgress(n === 1 ? 0.4 : 0.7);
      }
    } else {
      /* out of order: the pressed set resets and candles relight */
      setBlown([false, false, false]);
      onProgress(0);
      wrong(blownCount);
    }
  }

  return (
    <Scene bg="#F3E8F7">
      {/* castle stone room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* soft lilac-gray stone blocks */}
          <rect x="0" y="0" width="900" height="404" fill="#B9ABC8" />
          <g stroke="#A292B4" strokeWidth="3">
            {[64, 132, 200, 268, 336].map((y) => (
              <line key={y} x1="0" y1={y} x2="900" y2={y} />
            ))}
            {[110, 250, 390, 530, 670, 810].map((x) => (
              <line key={`a${x}`} x1={x} y1="0" x2={x} y2="64" />
            ))}
            {[40, 180, 320, 460, 600, 740, 880].map((x) => (
              <line key={`b${x}`} x1={x} y1="64" x2={x} y2="132" />
            ))}
            {[110, 250, 390, 530, 670, 810].map((x) => (
              <line key={`c${x}`} x1={x} y1="132" x2={x} y2="200" />
            ))}
            {[40, 180, 320, 460, 600, 740, 880].map((x) => (
              <line key={`d${x}`} x1={x} y1="200" x2={x} y2="268" />
            ))}
            {[110, 250, 390, 530, 670, 810].map((x) => (
              <line key={`e${x}`} x1={x} y1="268" x2={x} y2="336" />
            ))}
          </g>
          {/* stone floor */}
          <rect x="0" y="404" width="900" height="56" fill="#8E7C9E" />
          <rect x="0" y="404" width="900" height="6" fill="#7C6B8E" />
          {/* wall sconces */}
          {[80, 820].map((x) => (
            <g key={x}>
              <rect x={x - 6} y="212" width="12" height="26" rx="5" fill="#4E342E" />
              <g style={{ animation: "breathe .9s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                <path d={`M ${x} 214 Q ${x + 9} 202 ${x} 188 Q ${x - 9} 202 ${x} 214 Z`} fill="#FFB300" stroke="#EF6C00" strokeWidth="2" />
              </g>
            </g>
          ))}
          {/* wooden plaque for the badges */}
          <rect x="296" y="50" width="308" height="88" rx="14" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <circle cx="312" cy="94" r="4" fill="#5D4037" />
          <circle cx="588" cy="94" r="4" fill="#5D4037" />
        </svg>
      </div>
      {/* floor strip continuation below the svg band */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: 0, height: "16%", background: "#8E7C9E" }} aria-hidden />

      {/* painted wall badges (inert clicks) — bounce in on mount;
          centering stays on the outer div, pop-in runs on the inner div
          so the keyframes can never override the translate */}
      {BADGE_X.map((x, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: `${pctX(x)}%`,
            top: `${pctY(96)}%`,
            width: "10%",
            minWidth: 58,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 14,
          }}
        >
          <button
            type="button"
            aria-label={fa ? `نشان ${COLOR_FA[i]}` : `${COLOR_EN[i]} badge`}
            onClick={() => sfx.click()}
            className="absolute inset-0 border-none bg-transparent p-0"
            style={{
              cursor: "default",
              animation: `pop-in .5s ${i * 0.16}s ease both`,
            }}
          >
          <svg viewBox="0 0 60 60" className="block w-full" aria-hidden>
            <rect x="4" y="4" width="52" height="52" rx="12" fill="#FFF8E1" stroke={BADGE_DARK[i]} strokeWidth="4" />
            <path d="M 14 32 Q 26 16 45 27" stroke={BADGE_COLORS[i]} strokeWidth="8" fill="none" strokeLinecap="round" />
            <circle cx="45" cy="27" r="4" fill={BADGE_COLORS[i]} />
            {i === 0 && <circle cx="30" cy="46" r="3.2" fill="#4E342E" />}
            {i === 1 && (
              <>
                <circle cx="24" cy="46" r="3.2" fill="#4E342E" />
                <circle cx="36" cy="46" r="3.2" fill="#4E342E" />
              </>
            )}
            {i === 2 && (
              <>
                <circle cx="20" cy="46" r="3.2" fill="#4E342E" />
                <circle cx="30" cy="46" r="3.2" fill="#4E342E" />
                <circle cx="40" cy="46" r="3.2" fill="#4E342E" />
              </>
            )}
          </svg>
          </button>
        </div>
      ))}

      {/* spell lock + chains + candelabra + candles */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <g
            key={shakeT}
            style={shakeT ? { animation: "shake-hard .5s ease-in-out", transformBox: "fill-box", transformOrigin: "50% 50%" } : undefined}
          >
            {/* spell chains from the plaque down to the lock */}
            <g style={{ opacity: done ? 0 : 1, transition: "opacity .4s ease" }}>
              <path d="M 318 136 Q 360 168 432 176" stroke="#7B1FA2" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="0.5 11" />
              <path d="M 582 136 Q 540 168 468 176" stroke="#7B1FA2" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="0.5 11" />
              {/* purple spell lock */}
              <g
                style={{
                  opacity: done ? 0 : 1,
                  transition: "opacity .4s ease",
                  ...(breaking && !done ? { animation: "wobble .6s ease-in-out infinite" } : {}),
                }}
              >
                <path d="M 436 176 Q 436 154 450 154 Q 464 154 464 176" stroke="#7B1FA2" strokeWidth="7" fill="none" strokeLinecap="round" />
                <rect x="424" y="174" width="52" height="42" rx="9" fill="#7B1FA2" stroke="#4A2E88" strokeWidth="3" />
                <circle cx="450" cy="192" r="5.5" fill="#FFD154" />
                <rect x="447" y="196" width="6" height="12" rx="3" fill="#FFD154" />
                {breaking && !done && <path d="M 436 184 L 446 192 L 440 200 L 452 206" stroke="#FFD154" strokeWidth="3" fill="none" strokeLinecap="round" />}
              </g>
            </g>
            {/* shattering shards */}
            {done &&
              SHARDS.map((s, i) => (
                <path
                  key={i}
                  d={`M 0 -${s.s / 2} L ${s.s / 2} -${s.s / 4} L ${s.s / 3} ${s.s / 2} L -${s.s / 3} ${s.s / 2.5} Z`}
                  transform={`translate(${s.x} ${s.y})`}
                  fill={i % 2 ? "#AB47BC" : "#7B1FA2"}
                  style={{ animation: `float-up 1.1s ${i * 0.08}s ease-in forwards` }}
                />
              ))}
            {done &&
              [
                { x: 414, y: 164 }, { x: 490, y: 170 }, { x: 452, y: 150 },
              ].map((p, i) => (
                <path key={`sp${i}`} d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z" transform={`translate(${p.x} ${p.y})`} fill="#FFE082" style={{ animation: `star-pop .5s ${0.15 + i * 0.12}s ease both` }} />
              ))}
            {/* candelabra */}
            <ellipse cx="450" cy="426" rx="60" ry="12" fill="#C9A227" stroke="#8A6D1B" strokeWidth="3.5" />
            <rect x="441" y="268" width="18" height="154" rx="7" fill="#C9A227" stroke="#8A6D1B" strokeWidth="3" />
            <path d="M 450 316 Q 344 322 330 276" stroke="#C9A227" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M 450 316 Q 556 322 570 276" stroke="#C9A227" strokeWidth="9" fill="none" strokeLinecap="round" />
            {/* candle holders + candles + flames */}
            {CANDLE_X.map((x, i) => (
              <g key={i}>
                <rect x={x - 16} y="158" width="32" height="110" rx="9" fill="#FFF6DF" stroke="#D9C08A" strokeWidth="3" />
                <path d={`M ${x - 16} 168 q 4 10 0 18`} stroke="#E8D9B8" strokeWidth="3" fill="none" strokeLinecap="round" />
                <rect x={x - 17} y="246" width="34" height="13" rx="6.5" fill={BADGE_COLORS[i]} stroke={BADGE_DARK[i]} strokeWidth="2.5" />
                <rect x={x - 15} y="260" width="30" height="12" rx="4" fill="#C9A227" stroke="#8A6D1B" strokeWidth="2.5" />
                <line x1={x} y1="160" x2={x} y2="150" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
                {blown[i] ? (
                  <>
                    <circle cx={x} cy="152" r="3.5" fill="#6D4C41" />
                    <path
                      d={`M ${x} 150 q 9 -8 0 -16 q -9 -8 0 -16 q 9 -8 3 -17`}
                      stroke="#A1887F"
                      strokeWidth="4"
                      fill="none"
                      strokeLinecap="round"
                      opacity="0.75"
                      style={{ animation: `float-up 2.2s ${i * 0.25}s ease-in-out infinite`, transformBox: "fill-box", transformOrigin: "50% 100%" }}
                    />
                  </>
                ) : (
                  <g style={{ animation: "breathe .85s ease-in-out infinite", animationDelay: `${i * 0.18}s`, transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                    <path d={`M ${x} 152 C ${x + 12} 144 ${x + 14} 130 ${x} 114 C ${x - 14} 130 ${x - 12} 144 ${x} 152 Z`} fill={BADGE_COLORS[i]} stroke={BADGE_DARK[i]} strokeWidth="2.5" />
                    <path d={`M ${x} 148 C ${x + 5.5} 142 ${x + 6} 133 ${x} 124 C ${x - 6} 133 ${x - 5.5} 142 ${x} 148 Z`} fill="#FFF8E1" opacity="0.95" />
                  </g>
                )}
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* candle tap buttons */}
      {CANDLE_X.map((x, i) => (
        <button
          key={i}
          type="button"
          aria-label={fa ? CANDLE_NAMES_FA[i] : CANDLE_NAMES_EN[i]}
          disabled={solved || done || breaking}
          onClick={() => tapCandle(i)}
          className="absolute border-none bg-transparent p-0"
          style={{
            left: `${pctX(x)}%`,
            top: `${pctY(196)}%`,
            width: "11%",
            minWidth: 64,
            aspectRatio: "60 / 230",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            cursor: solved || done || breaking ? "default" : "pointer",
            filter: hlCandle(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        />
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p dir={fa ? "rtl" : "ltr"} className="text-center text-xs font-black text-[#4A3660]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "طلسم شکست و قلعه آزاد شد!"
              : "The spell is broken and the castle is free!"
            : blownCount === 0
              ? fa
                ? "به ترتیب نشان‌های رنگی روی دیوار، شمع‌ها را خاموش کن!"
                : "Blow out the candles in the wall badge order!"
              : fa
                ? "آفرین! ادامه بده، به ترتیب نشان‌ها."
                : "Well done! Keep going in the badge order."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span dir={fa ? "rtl" : "ltr"} className="text-sm font-black">
              {fa ? "طلسم شکست! 🔓✨" : "The spell is broken! 🔓✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
