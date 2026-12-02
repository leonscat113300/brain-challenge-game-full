"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 371 — The Baby Dragon's Trail. DOCX: «اژدهای کوچک گم شده      */
/* است.» / راه‌حل: «رد آتش‌های کوچک را از کنار غار دنبال کن.» (مشاهده) */
/* Dusk meadow map: a worried mother dragon peeks from a cave mouth at */
/* the bottom-left; a big leafy bush sits at the top-right. ONE        */
/* unbroken CORRECT trail of FIVE cute flames winds along an S-curve   */
/* from the cave to the bush; DECOYS: three flames each followed by a  */
/* faded gray companion flame (broken trails) plus two hollow ash      */
/* piles. Kid taps the flames IN SEQUENCE starting from the one nearest */
/* the cave: a correct next flame flares bright and the pre-drawn      */
/* glowing dashed path segment toward the next flame is revealed       */
/* (sfx.pop, progress n/5); a wrong flame / ash pile flickers dark     */
/* with tiny smoke + sfx.fail + rate-limited mistake («این رد قطع شده  */
/* است؛ ردِ پیوستهٔ شعله‌ها را از کنار غار دنبال کن!»). After the 5th:  */
/* the bush shakes, the cute baby dragon pops out and follows the      */
/* glowing trail home point by point, the mother cheers → win.         */
/* hintPulse highlights the next correct flame. NOT L359 (single       */
/* shadow-tip gate pick): an ordered multi-tap trail follow.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const TRAIL = [
  { x: 150, y: 340 },
  { x: 300, y: 270 },
  { x: 450, y: 210 },
  { x: 600, y: 180 },
  { x: 740, y: 150 },
];
const SEGS = [
  "M 150 340 Q 228 292 300 270",
  "M 300 270 Q 378 240 450 210",
  "M 450 210 Q 528 192 600 180",
  "M 600 180 Q 672 162 740 150",
];
const DECOYS = [
  { x: 240, y: 130, cx: 326, cy: 104 },
  { x: 545, y: 315, cx: 630, cy: 346 },
  { x: 95, y: 205, cx: 172, cy: 178 },
];
const ASHES = [
  { x: 420, y: 360 },
  { x: 685, y: 262 },
];

export default function Level371({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [step, setStep] = useState(0);
  const [dragonOut, setDragonOut] = useState(false);
  const [dpos, setDpos] = useState({ x: 740, y: 150 });
  const [motherHappy, setMotherHappy] = useState(false);
  const [bushShakeKey, setBushShakeKey] = useState(0);
  const [wrong, setWrong] = useState<{ key: string; t: number } | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlFlame = (i: number) => hintPulse > 0 && i === step && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setBushShakeKey((k) => k + 1);
    sfx.pop();
    timers.current.push(
      setTimeout(() => {
        setDragonOut(true);
        sfx.sparkle();
      }, 450)
    );
    timers.current.push(
      setTimeout(() => {
        setDpos({ x: 600, y: 180 });
        sfx.pop();
      }, 1000)
    );
    timers.current.push(setTimeout(() => setDpos({ x: 450, y: 210 }), 1550));
    timers.current.push(setTimeout(() => setDpos({ x: 300, y: 270 }), 2100));
    timers.current.push(setTimeout(() => setDpos({ x: 150, y: 340 }), 2650));
    timers.current.push(
      setTimeout(() => {
        setDpos({ x: 128, y: 396 });
        setMotherHappy(true);
        sfx.fanfare();
      }, 3200)
    );
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 3700)
    );
  }

  function wrongTap(key: string) {
    if (solved || doneRef.current) return;
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    setWrong({ key, t: Date.now() });
    timers.current.push(setTimeout(() => setWrong(null), 560));
    onMistake({
      fa: "این رد قطع شده است؛ ردِ پیوستهٔ شعله‌ها را از کنار غار دنبال کن!",
      en: "That trail is broken; follow the unbroken flame trail from the cave!",
    });
  }

  function tapTrail(i: number) {
    if (solved || doneRef.current) return;
    if (i === step) {
      const n = step + 1;
      setStep(n);
      sfx.pop();
      if (n >= 5) {
        winSeq();
      } else {
        onProgress(n / 5);
      }
    } else {
      wrongTap(`t${i}`);
    }
  }

  const flameFx = (key: string, passed: boolean, i: number): React.CSSProperties => ({
    transformBox: "fill-box",
    transformOrigin: "center",
    transform: passed ? "scale(1.14)" : "scale(1)",
    filter: wrong?.key === key ? "brightness(.55) saturate(.4)" : passed ? "drop-shadow(0 0 10px #FFD154)" : hlFlame(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
    transition: "transform .3s ease, filter .3s ease",
  });
  const decoyFx = (key: string): React.CSSProperties => ({
    filter: wrong?.key === key ? "brightness(.55) saturate(.4)" : undefined,
    transition: "filter .3s ease",
  });
  const posOf = (key: string): { x: number; y: number } | null => {
    const m = /^([tda])(\d)$/.exec(key);
    if (!m) return null;
    const n = Number(m[2]);
    if (m[1] === "t") return TRAIL[n];
    if (m[1] === "d") return DECOYS[n];
    return ASHES[n];
  };
  const smokePos = wrong ? posOf(wrong.key) : null;

  return (
    <Scene bg="linear-gradient(180deg,#33254E 0%,#4A3668 45%,#3E5E48 100%)">
      {/* dusk sky twinkles */}
      {[
        { x: 120, y: 60 },
        { x: 260, y: 100 },
        { x: 420, y: 50 },
        { x: 560, y: 90 },
        { x: 820, y: 60 },
        { x: 60, y: 140 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.1%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* meadow scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* low dusk sun + hills */}
          <circle cx="450" cy="62" r="30" fill="#FFB74D" opacity="0.45" />
          <path d="M 0 330 Q 160 258 330 316 Q 520 240 700 310 Q 810 270 900 300 L 900 460 L 0 460 Z" fill="#463A66" opacity="0.9" />
          {/* ground */}
          <rect x="0" y="322" width="900" height="138" fill="#3E5E48" />
          <rect x="0" y="322" width="900" height="8" fill="#35533F" />
          <g stroke="#35533F" strokeWidth="4" strokeLinecap="round">
            <path d="M 340 430 q 4 -12 8 0 M 348 430 q 4 -10 8 0" fill="none" />
            <path d="M 640 440 q 4 -12 8 0 M 648 440 q 4 -10 8 0" fill="none" />
            <path d="M 840 420 q 4 -12 8 0 M 848 420 q 4 -10 8 0" fill="none" />
          </g>

          {/* cave + worried mother dragon */}
          <path d="M 20 455 Q 30 330 140 315 Q 250 330 258 455 Z" fill="#5E5270" stroke="#463C58" strokeWidth="5" />
          <ellipse cx="135" cy="402" rx="60" ry="48" fill="#241C38" stroke="#463C58" strokeWidth="4" />
          <g>
            <path d="M 128 428 Q 122 386 140 362" stroke="#1D7D74" strokeWidth="18" fill="none" strokeLinecap="round" />
            <circle cx="150" cy="350" r="25" fill="#26A69A" stroke="#1D7D74" strokeWidth="4" />
            <ellipse cx="172" cy="357" rx="13" ry="8" fill="#26A69A" stroke="#1D7D74" strokeWidth="3.5" />
            <circle cx="176" cy="355" r="2.2" fill="#1D7D74" />
            <path d="M 138 328 L 134 314 L 146 324 Z" fill="#FFE0B2" stroke="#D9A066" strokeWidth="2.5" />
            <path d="M 154 326 L 156 312 L 164 324 Z" fill="#FFE0B2" stroke="#D9A066" strokeWidth="2.5" />
            <ellipse cx="146" cy="374" rx="12" ry="8" fill="#B2DFDB" opacity="0.8" />
            {motherHappy ? (
              <g>
                <circle cx="141" cy="344" r="5.5" fill="#FFFFFF" stroke="#1D7D74" strokeWidth="2" />
                <circle cx="156" cy="343" r="5.5" fill="#FFFFFF" stroke="#1D7D74" strokeWidth="2" />
                <circle cx="142" cy="345" r="2.4" fill="#263238" />
                <circle cx="157" cy="344" r="2.4" fill="#263238" />
                <path d="M 148 362 Q 156 370 164 360" stroke="#1D7D74" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M 108 330 q 8 -8 16 0 q 8 8 -8 12 q -16 -4 -8 -12 Z" fill="#F48FB1" style={{ animation: "float-up 1s ease-out infinite" }} />
                <path d="M 190 322 q 8 -8 16 0 q 8 8 -8 12 q -16 -4 -8 -12 Z" fill="#F48FB1" style={{ animation: "float-up 1.1s .3s ease-out infinite" }} />
              </g>
            ) : (
              <g>
                <circle cx="141" cy="344" r="5.5" fill="#FFFFFF" stroke="#1D7D74" strokeWidth="2" />
                <circle cx="156" cy="343" r="5.5" fill="#FFFFFF" stroke="#1D7D74" strokeWidth="2" />
                <circle cx="139" cy="342" r="2.4" fill="#263238" />
                <circle cx="154" cy="341" r="2.4" fill="#263238" />
                <path d="M 134 336 L 146 340" stroke="#1D7D74" strokeWidth="3" strokeLinecap="round" />
                <path d="M 163 334 L 152 339" stroke="#1D7D74" strokeWidth="3" strokeLinecap="round" />
                <path d="M 146 362 Q 152 358 158 362" stroke="#1D7D74" strokeWidth="3" fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* glowing dashed trail segments (revealed in order) */}
          {SEGS.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 13" opacity={step > i ? 0.95 : 0} style={{ transition: "opacity .5s ease", filter: "drop-shadow(0 0 6px rgba(255,209,84,.8))" }} />
          ))}

          {/* the five correct flames */}
          {TRAIL.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <g style={flameFx(`t${i}`, step > i, i)}>
                <FlameArt />
              </g>
            </g>
          ))}

          {/* decoy flames with faded gray companions (broken trails) */}
          {DECOYS.map((d, i) => (
            <g key={i}>
              <g transform={`translate(${d.x} ${d.y})`}>
                <g style={decoyFx(`d${i}`)}>
                  <FlameArt />
                </g>
              </g>
              <g transform={`translate(${d.cx} ${d.cy})`}>
                <g opacity="0.5" transform="scale(0.78)">
                  <FlameArt gray />
                </g>
              </g>
            </g>
          ))}

          {/* hollow ash piles */}
          {ASHES.map((a, i) => (
            <g key={i} transform={`translate(${a.x} ${a.y})`} style={decoyFx(`a${i}`)}>
              <ellipse rx="26" ry="12" fill="#6B6470" stroke="#55505C" strokeWidth="3.5" />
              <ellipse rx="12" ry="6" fill="#4A4550" />
              <circle cx="10" cy="-6" r="2" fill="#FF8A65" opacity="0.6" />
              <circle cx="-9" cy="-4" r="1.8" fill="#FF8A65" opacity="0.5" />
            </g>
          ))}

          {/* big leafy bush (shakes when the baby dragon pops out) */}
          <g key={bushShakeKey} style={bushShakeKey > 0 ? { animation: "bob .12s 5" } : undefined}>
            <circle cx="700" cy="150" r="48" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <circle cx="760" cy="120" r="58" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <circle cx="815" cy="155" r="45" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <circle cx="742" cy="104" r="24" fill="#43A047" opacity="0.8" />
            <circle cx="688" cy="132" r="18" fill="#43A047" opacity="0.8" />
            <circle cx="806" cy="140" r="16" fill="#43A047" opacity="0.8" />
            <circle cx="726" cy="150" r="5" fill="#EF5350" />
            <circle cx="788" cy="132" r="5" fill="#EF5350" />
            <circle cx="756" cy="168" r="5" fill="#EF5350" />
          </g>

          {/* baby dragon pops out of the bush and follows the trail home */}
          {dragonOut && (
            <g style={{ transform: `translate(${dpos.x}px, ${dpos.y}px)`, transition: "transform .55s ease-in-out" }}>
              <g style={{ animation: "pop-in .4s ease both" }}>
                <BabyDragonArt />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* trail flame tap buttons */}
      {TRAIL.map((p, i) => (
        <button key={`t${i}`} type="button" aria-label={fa ? "شعلهٔ رد" : "trail flame"} disabled={solved || done} onClick={() => tapTrail(i)} className="absolute rounded-full border-none bg-transparent p-0" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 15, cursor: "pointer" }} />
      ))}

      {/* decoy flame tap buttons (mistake path) */}
      {DECOYS.map((d, i) => (
        <button key={`d${i}`} type="button" aria-label={fa ? "شعله" : "flame"} disabled={solved || done} onClick={() => wrongTap(`d${i}`)} className="absolute rounded-full border-none bg-transparent p-0" style={{ left: `${pctX(d.x)}%`, top: `${pctY(d.y)}%`, width: "8%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 15, cursor: "pointer" }} />
      ))}

      {/* ash pile tap buttons (mistake path) */}
      {ASHES.map((a, i) => (
        <button key={`a${i}`} type="button" aria-label={fa ? "پشتهٔ خاکستر" : "ash pile"} disabled={solved || done} onClick={() => wrongTap(`a${i}`)} className="absolute rounded-full border-none bg-transparent p-0" style={{ left: `${pctX(a.x)}%`, top: `${pctY(a.y)}%`, width: "7.5%", aspectRatio: "1.6 / 1", transform: "translate(-50%, -50%)", zIndex: 15, cursor: "pointer" }} />
      ))}

      {/* tiny smoke on a wrong tap */}
      {wrong && smokePos && (
        <div key={wrong.t} className="pointer-events-none absolute" style={{ left: `${pctX(smokePos.x)}%`, top: `${pctY(smokePos.y)}%`, width: "8%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 25 }}>
          {[0, 1].map((k) => (
            <svg key={k} viewBox="0 0 20 20" className="absolute" style={{ left: `${14 + k * 34}%`, top: "0%", width: "38%", animation: `float-up .6s ${k * 0.1}s ease-out both` }} aria-hidden>
              <circle cx="10" cy="10" r="7" fill="#757575" opacity="0.75" />
            </svg>
          ))}
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={CAPTION_STYLE}>
          {done
            ? fa ? "اژدهای کوچک به خانه رسید! 🐉✨" : "The baby dragon made it home! 🐉✨"
            : dragonOut
              ? fa ? "اژدهای کوچک دنبال رد می‌آید..." : "The baby dragon is following the trail home..."
              : step === 0
                ? fa ? "اژدهای کوچک گم شده است؛ رد شعله‌ها را از کنار غار دنبال کن!" : "The baby dragon is lost; follow the flame trail from the cave!"
                : fa ? "آفرین! شعلهٔ بعدی را در رد پیدا کن." : "Well done! Find the next flame on the trail."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "اژدها به خانه رسید! 🐉" : "The dragon made it home! 🐉"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#26A69A", "#FFD154", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function FlameArt({ gray = false }: { gray?: boolean }) {
  const outer = gray ? "#90A4AE" : "#FF9800";
  const outerStroke = gray ? "#78909C" : "#E65100";
  const inner = gray ? "#B0BEC5" : "#FFEB3B";
  const face = gray ? "#546E7A" : "#4E342E";
  return (
    <g>
      <path d="M 0 -24 Q 14 -8 14 6 Q 14 22 0 22 Q -14 22 -14 6 Q -14 -8 0 -24 Z" fill={outer} stroke={outerStroke} strokeWidth="4" />
      <path d="M 0 -10 Q 8 0 8 8 Q 8 16 0 16 Q -8 16 -8 8 Q -8 0 0 -10 Z" fill={inner} />
      <circle cx="-3.5" cy="6" r="2" fill={face} />
      <circle cx="3.5" cy="6" r="2" fill={face} />
      {gray ? (
        <path d="M -2.5 11 q 2.5 -2.4 5 0" stroke={face} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M -2 10.5 q 2 2.4 4 0" stroke={face} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

function BabyDragonArt() {
  return (
    <g>
      <path d="M -14 4 Q -30 -14 -18 -24 Q -8 -18 -8 -6" fill="#4DB6AC" stroke="#1D7D74" strokeWidth="3" />
      <ellipse cx="0" cy="6" rx="16" ry="13" fill="#26A69A" stroke="#1D7D74" strokeWidth="3.5" />
      <path d="M -16 18 Q -20 26 -12 24" stroke="#1D7D74" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="12" cy="-6" rx="12" ry="11" fill="#26A69A" stroke="#1D7D74" strokeWidth="3.5" />
      <ellipse cx="22" cy="-3" rx="7" ry="5" fill="#26A69A" stroke="#1D7D74" strokeWidth="3" />
      <circle cx="23" cy="-5" r="1.8" fill="#1D7D74" />
      <circle cx="10" cy="-9" r="4.6" fill="#FFFFFF" stroke="#1D7D74" strokeWidth="1.8" />
      <circle cx="11" cy="-8" r="2.2" fill="#263238" />
      <circle cx="9.4" cy="-10.4" r="1" fill="#FFFFFF" />
      <path d="M 4 -16 L 2 -22 L 8 -17 Z" fill="#FFE0B2" stroke="#D9A066" strokeWidth="2" />
      <ellipse cx="-2" cy="10" rx="7" ry="5" fill="#B2DFDB" opacity="0.85" />
      <ellipse cx="-10" cy="19" rx="5" ry="3" fill="#26A69A" stroke="#1D7D74" strokeWidth="2.5" />
      <ellipse cx="6" cy="19" rx="5" ry="3" fill="#26A69A" stroke="#1D7D74" strokeWidth="2.5" />
      <path d="M 14 4 Q 16 6 14 8" stroke="#1D7D74" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  );
}
