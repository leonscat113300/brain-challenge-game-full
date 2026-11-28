"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 136 — The Bunny Tunnels. A burrow cross-section with three    */
/* forks. Carrot crumbs mark the correct mouth at each fork; the wrong */
/* tunnel is a dark dead end. Correct sequence: TOP, BOTTOM, TOP.      */
/* Wrong taps thud with a mistake; the third correct tap reaches the   */
/* bunny's chamber.                                                    */
/* ------------------------------------------------------------------ */

type Fork = { up: { l: string; t: string }; down: { l: string; t: string } };

const FORKS: Fork[] = [
  { up: { l: "30%", t: "10%" }, down: { l: "30%", t: "52%" } },
  { up: { l: "62%", t: "6%" }, down: { l: "58%", t: "36%" } },
  { up: { l: "76%", t: "34%" }, down: { l: "72%", t: "66%" } },
];
/* correct mouth per fork: 0 = up, 1 = down */
const CORRECT = [0, 1, 0];

function CarrotCrumb({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 16 20" className={className} style={style} aria-hidden>
      <path d="M5 7 L11 7 L9 18 Q8 19.5 7 18 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8 7 L6 2 M8 7 L8 1.5 M8 7 L10 2" stroke="#4CAF50" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function BunnySvg({ waving }: { waving: boolean }) {
  return (
    <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
      <ellipse cx="38" cy="26" rx="9" ry="24" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-10 38 26)" />
      <ellipse cx="58" cy="26" rx="9" ry="24" fill="#FFE9EF" stroke="#3B2E5A" strokeWidth="4" transform="rotate(12 58 26)" />
      <circle cx="50" cy="58" r="26" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="42" cy="54" r="3" fill="#3B2E5A" />
      <circle cx="58" cy="54" r="3" fill="#3B2E5A" />
      <path d="M44 66 Q50 72 56 66" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M50 62 L50 66 M46 62 Q50 65 54 62" fill="none" stroke="#FFB3C1" strokeWidth="2.4" strokeLinecap="round" />
      {waving && <path d="M76 44 Q92 34 90 22" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />}
    </svg>
  );
}

export default function Level136({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stage, setStage] = useState(0); // 0..3 ; 3 = reached bunny
  const [wrongShake, setWrongShake] = useState<0 | 1 | null>(null);
  const doneRef = useRef(false);
  const stageRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pickMouth = useCallback(
    (mouth: 0 | 1) => {
      if (solved || doneRef.current) return;
      const s = stageRef.current;
      if (s >= 3) return;
      if (CORRECT[s] === mouth) {
        sfx.tick();
        const next = s + 1;
        stageRef.current = next;
        setStage(next);
        onProgress(next / 3);
        if (next === 3) {
          doneRef.current = true;
          sfx.fanfare();
          timers.current.push(setTimeout(() => onSolved(), 1300));
        }
      } else {
        sfx.pop();
        setWrongShake(mouth);
        onMistake({ fa: "بن‌بست! تونل تاریک راه به جایی نمی‌برد.", en: "Dead end! The dark tunnel goes nowhere." });
        timers.current.push(setTimeout(() => setWrongShake(null), 480));
      }
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const trailCount = Math.min(stage, 3);

  return (
    <Scene bg="linear-gradient(180deg,#8C5A2B 0%,#5E3E1F 100%)">
      {/* burrow map */}
      <svg viewBox="0 0 360 240" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* tunnels: border pass then dark interior */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* entrance → fork1 */}
          <path d="M0 60 Q60 52 104 62" stroke="#3B2E5A" strokeWidth="34" />
          <path d="M0 60 Q60 52 104 62" stroke="#4E351C" strokeWidth="24" />
          {/* fork1 → up → fork2 */}
          <path d="M104 62 Q150 30 208 34" stroke="#3B2E5A" strokeWidth="34" />
          <path d="M104 62 Q150 30 208 34" stroke="#4E351C" strokeWidth="24" />
          {/* fork1 → down → dead end chamber */}
          <path d="M104 62 Q130 100 150 118 Q170 134 190 128" stroke="#3B2E5A" strokeWidth="30" />
          <path d="M104 62 Q130 100 150 118 Q170 134 190 128" stroke="#2A1D10" strokeWidth="21" />
          {/* fork2 → up → dead end */}
          <path d="M208 34 Q250 14 296 22" stroke="#3B2E5A" strokeWidth="30" />
          <path d="M208 34 Q250 14 296 22" stroke="#2A1D10" strokeWidth="21" />
          {/* fork2 → down → fork3 */}
          <path d="M208 34 Q236 66 254 96 Q268 118 288 122" stroke="#3B2E5A" strokeWidth="34" />
          <path d="M208 34 Q236 66 254 96 Q268 118 288 122" stroke="#4E351C" strokeWidth="24" />
          {/* fork3 → up → bunny chamber */}
          <path d="M288 122 Q316 108 326 84 Q334 66 330 48" stroke="#3B2E5A" strokeWidth="34" />
          <path d="M288 122 Q316 108 326 84 Q334 66 330 48" stroke="#4E351C" strokeWidth="24" />
          {/* fork3 → down → dead end */}
          <path d="M288 122 Q306 148 328 152" stroke="#3B2E5A" strokeWidth="30" />
          <path d="M288 122 Q306 148 328 152" stroke="#2A1D10" strokeWidth="21" />
          {/* bunny chamber */}
          <circle cx="316" cy="40" r="34" fill="#3B2E5A" />
          <circle cx="316" cy="40" r="26" fill="#5E3E1F" />
          {/* dead-end rocks */}
          <ellipse cx="196" cy="126" rx="22" ry="14" fill="#6B6584" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="304" cy="22" rx="20" ry="12" fill="#6B6584" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="336" cy="152" rx="20" ry="12" fill="#6B6584" stroke="#3B2E5A" strokeWidth="3.4" />
        </g>
      </svg>

      {/* entrance label */}
      <div className="absolute left-[2%] top-[18%] rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154] px-2 py-0.5 text-[11px] font-black text-[#3B2E5A]">
        {lang === "fa" ? "ورودی" : "START"}
      </div>

      {/* carrot crumb trail along the correct path (revealed by progress) */}
      {[
        { l: "34%", t: "22%" },
        { l: "43%", t: "18%" },
        { l: "52%", t: "14%" },
        { l: "58%", t: "44%" },
        { l: "66%", t: "54%" },
        { l: "72%", t: "60%" },
        { l: "80%", t: "56%" },
        { l: "84%", t: "46%" },
      ]
        .slice(0, trailCount * 3)
        .map((p, i) => (
          <CarrotCrumb key={i} className="pointer-events-none absolute z-10 w-[3.2%]" style={{ left: p.l, top: p.t, animation: `pop-in .35s ${i * 0.08}s ease-out both` }} />
        ))}

      {/* tunnel mouth buttons — only the current fork glows */}
      {FORKS.map((fork, fi) =>
        ([0, 1] as const).map((mouth) => {
          const active = fi === stage && stage < 3;
          const isWrongShaking = wrongShake === mouth && fi === stage;
          const isHinted = active && hintPulse > 0 && CORRECT[fi] === mouth;
          return (
            <button
              key={`${fi}-${mouth}`}
              type="button"
              onClick={() => pickMouth(mouth)}
              disabled={solved || !active}
              aria-label={`${lang === "fa" ? "تونل" : "tunnel"} ${fi + 1}-${mouth === 0 ? (lang === "fa" ? "بالا" : "top") : lang === "fa" ? "پایین" : "bottom"}`}
              className="absolute z-20 grid h-[13%] w-[13%] place-items-center rounded-full border-[3px] border-dashed transition-opacity"
              style={{
                left: mouth === 0 ? fork.up.l : fork.down.l,
                top: mouth === 0 ? fork.up.t : fork.down.t,
                borderColor: active ? (mouth === CORRECT[fi] && hintPulse > 0 ? "#FFD154" : "#FFB84D") : "#8A7A66",
                background: active ? "rgba(255,184,77,.28)" : "rgba(0,0,0,.25)",
                opacity: active ? 1 : 0.25,
                animation: isWrongShaking ? "shake-hard .45s ease-in-out" : active ? "pulse-ring 1.6s ease-in-out infinite" : undefined,
                cursor: active ? "pointer" : "default",
              }}
            >
              {active && mouth === CORRECT[fi] && <CarrotCrumb className="w-[40%]" />}
            </button>
          );
        })
      )}

      {/* bunny in the chamber */}
      <div className="absolute z-10 w-[14%]" style={{ left: "80.5%", top: "12%", animation: stage === 3 ? "breathe .9s ease-in-out infinite" : undefined, opacity: stage === 3 ? 1 : 0.35, transition: "opacity .5s" }}>
        <BunnySvg waving={stage === 3} />
      </div>

      {/* hearts on success */}
      {stage === 3 &&
        [0, 1].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[7%]" style={{ left: `${74 + i * 9}%`, top: "8%", animation: `float-up 1.4s ${i * 0.25}s ease-out infinite` }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}
    </Scene>
  );
}
