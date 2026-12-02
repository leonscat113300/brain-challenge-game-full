"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 388 — The Fortune-Telling Wizard. DOCX: «کدام جادوگر از       */
/* آینده خبر دارد؟» / راه‌حل: «جادوگری را انتخاب کن که پیش‌بینی‌اش با   */
/* نشانه‌های تصویر هماهنگ است.»                                        */
/* Mechanic: Prediction-Clue Inference Pick. A sky diorama window      */
/* (top-center, rounded frame) holds the CLUES: dark heavy clouds,     */
/* several rain drops already falling, one lightning bolt, and a       */
/* hedgehog sheltering under a tiny leaf umbrella. Below stand three   */
/* kawaii wizard candidates (orange / red / green hats), each with a   */
/* crystal ball and a speech-bubble prediction: 1 «فردا آفتابی است!»   */
/* 2 «امشب باران می‌بارد.» 3 «برف می‌بارد!». CORRECT = red wizard (2): */
/* rain matches the dark clouds + falling drops. Tapping the window    */
/* (clues) is inert (sfx.click). Correct pick → crystal ball glows     */
/* purple, clouds flash, wizard jumps, sparkles, sfx.fanfare → win.    */
/* Wrong pick → sfx.fail + that wizard shakes + onMistake.             */
/* DIFFERS from L347/L359/L378 (liars/shadows/torch verify): this is   */
/* a prediction-vs-scene inference pick, no hidden reveal step.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const CORRECT = 1;

const WIZARDS = [
  { x: 165, hat: "#FF7043", dark: "#D84315", nameFa: "جادوگر نارنجی", nameEn: "orange wizard", bubbleFa: "فردا آفتابی است!", bubbleEn: "It will be sunny tomorrow!" },
  { x: 450, hat: "#EF5350", dark: "#C62828", nameFa: "جادوگر قرمز", nameEn: "red wizard", bubbleFa: "امشب باران می‌بارد.", bubbleEn: "It will rain tonight." },
  { x: 735, hat: "#66BB6A", dark: "#2E7D32", nameFa: "جادوگر سبز", nameEn: "green wizard", bubbleFa: "برف می‌بارد!", bubbleEn: "Snow will fall!" },
];

const RAIN_X = [320, 352, 388, 424, 470, 508, 540];

export default function Level388({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [winner, setWinner] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<{ idx: number; t: number } | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* observation milestone */
  useEffect(() => {
    timers.current.push(
      setTimeout(() => {
        if (!doneRef.current) onProgress(0.3);
      }, 4000)
    );
  }, [onProgress]);

  const hlWizard = (i: number) => hintPulse > 0 && i === CORRECT && winner === null && !done && !solved;

  function wrongPick(i: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "پیش‌بینی این جادوگر با نشانه‌های آسمان جور نیست!",
      en: "This wizard's prediction doesn't match the sky's clues!",
    });
    setWrong({ idx: i, t: now });
    timers.current.push(setTimeout(() => setWrong(null), 800));
  }

  function pick(i: number) {
    if (solved || doneRef.current || winner !== null) return;
    if (i !== CORRECT) {
      wrongPick(i);
      return;
    }
    doneRef.current = true;
    onProgress(1);
    setWinner(i);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.cheer(), 800));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1900)
    );
  }

  return (
    <Scene bg="#F3E8F7">
      <style>{`
        @keyframes l388-rain { 0% { transform: translateY(-10px); opacity: 0; } 25% { opacity: .9; } 100% { transform: translateY(56px); opacity: 0; } }
        @keyframes l388-bolt { 0%, 86%, 100% { opacity: .3; } 90%, 95% { opacity: 1; } }
        @keyframes l388-jump { 0%, 100% { transform: translateY(0); } 30% { transform: translateY(-30px); } 55% { transform: translateY(0); } 75% { transform: translateY(-16px); } }
        @keyframes l388-flash { 0% { opacity: 0; } 30% { opacity: .85; } 100% { opacity: 0; } }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* soft lilac wall + wooden floor */}
          <rect x="0" y="0" width="900" height="380" fill="#EFE4F7" />
          {[110, 250, 680, 830].map((x) => (
            <circle key={x} cx={x} cy={40 + (x % 60)} r="5" fill="#E0CFEE" />
          ))}
          <rect x="0" y="380" width="900" height="80" fill="#A1887F" />
          <rect x="0" y="380" width="900" height="7" fill="#8D6E63" />
          {[140, 340, 540, 740].map((x) => (
            <line key={x} x1={x - 60} y1="420" x2={x + 60} y2="420" stroke="#8D6E63" strokeWidth="3" strokeLinecap="round" />
          ))}
          {/* purple rug under the wizards */}
          <ellipse cx="450" cy="432" rx="310" ry="24" fill="#CDA3E3" stroke="#AB47BC" strokeWidth="3.5" opacity="0.85" />
          <ellipse cx="450" cy="432" rx="230" ry="15" fill="none" stroke="#AB47BC" strokeWidth="2.5" opacity="0.5" />

          {/* sky diorama window */}
          <rect x="280" y="30" width="340" height="180" rx="20" fill="#8D6E63" stroke="#4E342E" strokeWidth="6" />
          <rect x="294" y="44" width="312" height="152" rx="12" fill="#A494C2" />
          <rect x="294" y="172" width="312" height="24" rx="8" fill="#8E7FA8" />
          <rect x="270" y="208" width="360" height="12" rx="6" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          {/* dark heavy clouds */}
          <g fill="#776B94" stroke="#61567F" strokeWidth="3">
            <ellipse cx="352" cy="80" rx="44" ry="20" />
            <ellipse cx="386" cy="68" rx="30" ry="16" />
            <ellipse cx="446" cy="66" rx="36" ry="18" />
            <ellipse cx="484" cy="78" rx="40" ry="18" />
            <ellipse cx="546" cy="86" rx="34" ry="15" />
          </g>
          {/* lightning bolt */}
          <polygon
            points="472,96 458,122 468,122 456,148 484,116 471,116 483,96"
            fill="#FFD54F"
            stroke="#C9A227"
            strokeWidth="2.5"
            strokeLinejoin="round"
            style={{ animation: "l388-bolt 2.1s linear infinite" }}
          />
          {/* rain drops already falling */}
          {RAIN_X.map((x, i) => (
            <line
              key={i}
              x1={x}
              y1="94"
              x2={x - 4}
              y2="106"
              stroke="#CFC4E6"
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{ transformBox: "fill-box", animation: `l388-rain ${0.9 + (i % 3) * 0.18}s ${i * 0.16}s linear infinite` }}
            />
          ))}
          {/* hedgehog with tiny leaf umbrella */}
          <line x1="566" y1="168" x2="566" y2="140" stroke="#5D4037" strokeWidth="3" />
          <path d="M 546 142 Q 566 116 586 142 Q 566 132 546 142 Z" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
          <line x1="556" y1="137" x2="566" y2="128" stroke="#2E7D32" strokeWidth="2" />
          <line x1="576" y1="137" x2="566" y2="128" stroke="#2E7D32" strokeWidth="2" />
          <path d="M 548 174 L 554 158 L 560 172 L 566 154 L 572 170 L 578 156 L 584 172 L 590 160 L 596 174 Z" fill="#5D4037" />
          <ellipse cx="572" cy="182" rx="26" ry="13" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
          <circle cx="593" cy="179" r="10" fill="#D7A98C" stroke="#5D4037" strokeWidth="3" />
          <circle cx="596" cy="176" r="1.8" fill="#4E342E" />
          <circle cx="602" cy="180" r="2.2" fill="#4E342E" />
          <path d="M 596 184 Q 599 186 602 184" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="588" cy="182" r="2.4" fill="#F8BBD0" opacity="0.7" />
          {/* clouds flash when the rain wizard is chosen */}
          {winner !== null && <rect x="294" y="44" width="312" height="152" rx="12" fill="#FFF8E1" style={{ animation: "l388-flash 1.2s ease 2" }} />}
        </svg>
      </div>

      {/* inert window / clue button */}
      <button
        type="button"
        aria-label={fa ? "آسمان و نشانه‌ها" : "sky and clues"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(120)}%`, width: "39%", aspectRatio: "340 / 190", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* three wizard candidates */}
      {WIZARDS.map((w, i) => (
        <button
          key={`w${i}-${wrong && wrong.idx === i ? wrong.t : 0}`}
          type="button"
          aria-label={fa ? w.nameFa : w.nameEn}
          disabled={solved || done || winner !== null}
          onClick={() => pick(i)}
          className="absolute flex flex-col items-center border-none bg-transparent p-0"
          style={{
            left: `${pctX(w.x)}%`,
            top: `${pctY(352)}%`,
            width: "20.5%",
            minWidth: 170,
            transform: "translate(-50%, -50%)",
            zIndex: 10,
            cursor: solved || done || winner !== null ? "default" : "pointer",
            opacity: winner !== null && winner !== i ? 0.55 : 1,
            transition: "opacity .4s ease",
            filter: hlWizard(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            animation: winner === i ? "l388-jump 1s ease" : wrong && wrong.idx === i ? "shake-hard .55s ease" : undefined,
          }}
        >
          {/* speech bubble with the prediction — wraps + per-index vertical
              stagger so neighbouring bubbles can never cover each other */}
          <div
            className="relative z-10 w-max max-w-[130%]"
            style={{
              background: "#FFFDF7",
              border: `3px solid ${w.dark}`,
              borderRadius: 14,
              padding: "3px 10px",
              color: "#4E342E",
              fontWeight: 800,
              fontSize: "clamp(10px, 2.1vw, 15px)",
              textAlign: "center",
              lineHeight: 1.35,
              whiteSpace: "normal",
              marginLeft: "-15%",
              marginRight: "-15%",
              transform: `translateY(${[0, 26, 0][i]}px)`,
            }}
            dir={fa ? "rtl" : "ltr"}
          >
            {fa ? w.bubbleFa : w.bubbleEn}
            <div
              className="absolute"
              style={{ left: "50%", bottom: -8, width: 12, height: 12, marginLeft: -6, background: "#FFFDF7", borderRight: `3px solid ${w.dark}`, borderBottom: `3px solid ${w.dark}`, transform: "rotate(45deg)" }}
            />
          </div>
          <div className="w-full" style={{ marginTop: -4, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))" }}>
            <WizardArt hat={w.hat} dark={w.dark} glow={winner === i} />
          </div>
        </button>
      ))}

      {/* sparkles around the winning wizard */}
      {winner !== null &&
        [0, 1, 2, 3, 4].map((k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 16 16"
            className="pointer-events-none absolute z-20 w-[2.6%]"
            style={{ left: `${pctX(WIZARDS[winner].x + (k % 2 === 0 ? -60 : 58))}%`, top: `${pctY(268 + (k % 3) * 34)}%`, animation: `star-pop .5s ${k * 0.14}s ease both` }}
            aria-hidden
          >
            <path d="M 8 1 L 9.8 6.2 L 15 8 L 9.8 9.8 L 8 15 L 6.2 9.8 L 1 8 L 6.2 6.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done ? (fa ? "جادوگر باران درست می‌گفت!" : "The rain wizard was right!") : fa ? "کدام جادوگر از آینده خبر دارد؟" : "Which wizard truly knows the future?"}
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
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جادوگر باران درست می‌گفت! 🌧️✨" : "The rain wizard was right! 🌧️✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#AB47BC", "#FFD154", "#66BB6A"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* kawaii wizard: pointed hat, dot eyes, blush, white beard, crystal ball */
function WizardArt({ hat, dark, glow }: { hat: string; dark: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 170 168" className="block w-full" aria-hidden>
      {/* robe */}
      <path d="M 85 88 Q 45 92 30 150 Q 85 164 140 150 Q 125 92 85 88 Z" fill={hat} stroke={dark} strokeWidth="4" />
      <path d="M 62 108 Q 85 116 108 108" stroke={dark} strokeWidth="2.5" fill="none" opacity="0.6" />
      {/* hands */}
      <circle cx="38" cy="120" r="7" fill="#FFE0B2" stroke={dark} strokeWidth="3" />
      <circle cx="132" cy="120" r="7" fill="#FFE0B2" stroke={dark} strokeWidth="3" />
      {/* crystal ball on a stand */}
      <rect x="73" y="148" width="24" height="9" rx="4" fill="#8D6E63" stroke="#4E342E" strokeWidth="2.5" />
      <circle
        cx="85"
        cy="132"
        r="16"
        fill={glow ? "#E9D6FA" : "#EFE7FA"}
        stroke={glow ? "#AB47BC" : "#B9A3D6"}
        strokeWidth="3.5"
        style={glow ? { filter: "drop-shadow(0 0 12px rgba(171,71,188,.95))" } : undefined}
      />
      {glow ? (
        <path d="M 85 124 L 87.4 129.6 L 93 132 L 87.4 134.4 L 85 140 L 82.6 134.4 L 77 132 L 82.6 129.6 Z" fill="#AB47BC" style={{ animation: "breathe 1s ease-in-out infinite" }} />
      ) : (
        <ellipse cx="79" cy="126" rx="5" ry="3.4" fill="#FFFFFF" opacity="0.85" transform="rotate(-24 79 126)" />
      )}
      {/* beard */}
      <path d="M 68 82 Q 85 104 102 82 Q 98 98 85 102 Q 72 98 68 82 Z" fill="#FFF8E1" stroke="#E3D3A6" strokeWidth="2.5" />
      {/* face */}
      <circle cx="85" cy="68" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
      <circle cx="77" cy="64" r="2.7" fill="#4E342E" />
      <circle cx="93" cy="64" r="2.7" fill="#4E342E" />
      <path d="M 79 74 Q 85 79 91 74" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="71" cy="71" r="3.4" fill="#F8BBD0" opacity="0.75" />
      <circle cx="99" cy="71" r="3.4" fill="#F8BBD0" opacity="0.75" />
      {/* pointed hat with a star */}
      <ellipse cx="85" cy="54" rx="34" ry="9" fill={dark} />
      <path d="M 58 52 Q 74 10 96 6 Q 112 22 112 50 Q 85 40 58 52 Z" fill={hat} stroke={dark} strokeWidth="4" strokeLinejoin="round" />
      <path d="M 92 22 L 94.4 27.6 L 100 30 L 94.4 32.4 L 92 38 L 89.6 32.4 L 84 30 L 89.6 27.6 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.6" />
    </svg>
  );
}
