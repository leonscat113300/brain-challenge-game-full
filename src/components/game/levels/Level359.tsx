"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 359 — The Shadow's Gate. DOCX: «کدام دروازه به قلعه می‌رسد؟»   */
/* / راه‌حل: «سایه برج قلعه را روی زمین دنبال کن؛ دروازه درست در انتهای */
/* آن قرار دارد.» (مشاهده) Castle courtyard at dusk: a tall castle     */
/* tower with a pointed roof stands at the LEFT; a low sun above it.   */
/* On the ground the tower's long shadow stretches right as a dark     */
/* purple silhouette band whose END carries the roof's distinctive     */
/* pointed tip — and the tip lands exactly on the SECOND of three      */
/* wooden gates (banners: red / blue / green, language-neutral). Kid   */
/* traces the shadow visually, then TAPS the gate it reaches (gate 2)  */
/* → doors swing open, a golden path lights up tower→gate, a cute      */
/* guard knight salutes → win. Wrong gate = mistake («سایه به این       */
/* دروازه نمی‌رسد؛ خط سایه را دنبال کن!») + shake, rate-limited. A mid  */
/* onProgress(0.3) fires after ~4s of observation. hintPulse targets   */
/* the shadow tip (dashed gold ring + glow). Differs from L337         */
/* (claim cross-check quiz): pure geometric visual tracing of a        */
/* projected shadow to pick a physical target.                         */
/* ------------------------------------------------------------------ */

const GATES = [
  { cx: 640, banner: "#EF5350", bannerDark: "#B34A42", fa: "قرمز", en: "red" },
  { cx: 745, banner: "#42A5F5", bannerDark: "#2E7CB8", fa: "آبی", en: "blue" },
  { cx: 838, banner: "#66BB6A", bannerDark: "#3E8E4E", fa: "سبز", en: "green" },
];
const RIGHT_GATE = 1; // blue banner, center 745 — where the shadow tip lands

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level359({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [won, setWon] = useState(false);
  const [shakeGate, setShakeGate] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* observation sub-step: reward careful watching after ~4s */
  useEffect(() => {
    timers.current.push(
      setTimeout(() => {
        if (!doneRef.current) onProgress(0.3);
      }, 4000)
    );
  }, []);

  const hlTip = hintPulse > 0 && !won && !done && !solved;

  function pickGate(i: number) {
    if (solved || doneRef.current || won) return;
    if (i === RIGHT_GATE) {
      doneRef.current = true;
      setWon(true);
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
      return;
    }
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "سایه به این دروازه نمی‌رسد؛ خط سایه را دنبال کن!",
      en: "The shadow doesn't reach this gate; trace the shadow line!",
    });
    setShakeGate(i);
    timers.current.push(setTimeout(() => setShakeGate(null), 500));
  }

  return (
    <Scene bg="linear-gradient(180deg,#4A3080 0%,#7E57C2 55%,#9C7BD8 100%)">
      {/* dusk stars */}
      {[
        { x: 330, y: 40 },
        { x: 430, y: 80 },
        { x: 560, y: 46 },
        { x: 700, y: 66 },
        { x: 820, y: 36 },
        { x: 880, y: 110 },
        { x: 480, y: 120 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.65, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* low sun above the tower */}
          <g transform="translate(238 74)">
            {[-0, -45, -90, -135, -180, -225, -270, -315].map((a) => (
              <line key={a} x1="0" y1="-44" x2="0" y2="-58" transform={`rotate(${a})`} stroke="#FFD154" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
            ))}
            <circle r="34" fill="#FFD154" stroke="#FFB74D" strokeWidth="5" style={{ filter: "drop-shadow(0 0 14px rgba(255,209,84,.8))" }} />
            <circle cx="-9" cy="-6" r="5" fill="#FFB74D" opacity="0.7" />
            <circle cx="10" cy="8" r="7" fill="#FFB74D" opacity="0.6" />
          </g>

          {/* courtyard ground */}
          <rect x="0" y="330" width="900" height="130" fill="#6C55A0" />
          <rect x="0" y="330" width="900" height="8" fill="#5A4390" />
          <ellipse cx="320" cy="392" rx="46" ry="10" fill="#5F4A93" />
          <ellipse cx="480" cy="420" rx="52" ry="11" fill="#5F4A93" />
          <ellipse cx="210" cy="430" rx="40" ry="9" fill="#5F4A93" />

          {/* the castle tower (left) with pointed roof */}
          <g>
            <rect x="95" y="155" width="95" height="177" fill="#7E63B5" stroke="#5E4B8B" strokeWidth="6" />
            <line x1="95" y1="215" x2="190" y2="215" stroke="#5E4B8B" strokeWidth="4" />
            <line x1="95" y1="262" x2="190" y2="262" stroke="#5E4B8B" strokeWidth="4" />
            <circle cx="142" cy="196" r="13" fill="#FFD154" stroke="#5E4B8B" strokeWidth="4" style={{ filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))" }} />
            <path d="M 126 332 L 126 300 Q 142 286 158 300 L 158 332 Z" fill="#3E2B58" stroke="#5E4B8B" strokeWidth="4" />
            <path d="M 85 158 L 200 158 L 142 80 Z" fill="#5E4B8B" stroke="#4A3368" strokeWidth="6" strokeLinejoin="round" />
            <line x1="142" y1="80" x2="142" y2="56" stroke="#4A3368" strokeWidth="6" strokeLinecap="round" />
            <path d="M 142 56 L 172 64 L 142 74 Z" fill="#EF5350" stroke="#B34A42" strokeWidth="3" />
          </g>

          {/* three wooden gates (right): banner colors are language-neutral */}
          {GATES.map((g, i) => (
            <g key={i} style={{ animation: shakeGate === i ? "shake-hard .45s ease-in-out" : undefined }}>
              {/* arch interior */}
              <path d={`M ${g.cx - 36} 348 L ${g.cx - 36} 268 Q ${g.cx} 234 ${g.cx + 36} 268 L ${g.cx + 36} 348 Z`} fill="#3A2A60" />
              {/* open glow when the right gate is chosen */}
              {won && i === RIGHT_GATE && (
                <ellipse cx={g.cx} cy="312" rx="26" ry="36" fill="#FFD154" opacity="0.45" style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "center" }} />
              )}
              {/* double doors swing open on win */}
              {[0, 1].map((d) => (
                <rect
                  key={d}
                  x={d === 0 ? g.cx - 36 : g.cx + 1}
                  y="268"
                  width="35"
                  height="80"
                  fill="#A1887F"
                  stroke="#5D4037"
                  strokeWidth="4"
                  style={{
                    transform: won && i === RIGHT_GATE ? "scaleX(.12)" : undefined,
                    transformBox: "fill-box",
                    transformOrigin: d === 0 ? "0% 50%" : "100% 50%",
                    transition: "transform .55s ease",
                  }}
                />
              ))}
              {/* posts */}
              <rect x={g.cx - 54} y="240" width="16" height="108" fill="#8A6D3B" stroke="#5D4037" strokeWidth="4" />
              <rect x={g.cx + 38} y="240" width="16" height="108" fill="#8A6D3B" stroke="#5D4037" strokeWidth="4" />
              {/* banner */}
              <rect x={g.cx - 54} y="222" width="108" height="7" fill="#5D4037" />
              <path d={`M ${g.cx - 46} 229 L ${g.cx + 46} 229 L ${g.cx + 46} 251 L ${g.cx} 244 L ${g.cx - 46} 251 Z`} fill={g.banner} stroke={g.bannerDark} strokeWidth="4" />
            </g>
          ))}

          {/* the tower's long shadow: dark silhouette band ending in the pointed roof tip on gate 2 */}
          <g style={{ filter: hlTip ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <path d="M 100 338 L 190 336 L 692 350 L 745 322 L 745 360 L 190 366 L 100 366 Z" fill="#3A2A60" opacity="0.88" />
          </g>
          {hlTip && (
            <ellipse cx="742" cy="340" rx="42" ry="26" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" style={{ animation: "pulse-ring 1.2s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" }} />
          )}

          {/* golden path lights up on win */}
          {won && (
            <g>
              <path d="M 150 344 C 300 358 500 306 740 340" fill="none" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 18" style={{ animation: "pop-in .5s .15s ease both", transformBox: "fill-box", transformOrigin: "center", filter: "drop-shadow(0 0 8px rgba(255,209,84,.9))" }} />
              {[280, 420, 560, 660].map((x, i) => (
                <g key={i} transform={`translate(${x} ${344 - i * 2})`}>
                  <g style={{ animation: `star-pop .4s ${0.3 + i * 0.12}s ease both` }}>
                    <path d="M0 -9 L2.8 -3 L9 -2.4 L4.4 2.4 L6 9 L0 5.6 L-6 9 L-4.4 2.4 L-9 -2.4 L-2.8 -3 Z" fill="#FFE082" />
                  </g>
                </g>
              ))}
              {/* cute guard knight salutes */}
              <g transform="translate(800 318)">
                <g style={{ animation: "pop-in .45s .5s ease both" }}>
                  <rect x="-17" y="-24" width="34" height="46" rx="9" fill="#90A4AE" stroke="#546E7A" strokeWidth="4" />
                  <circle cx="-6" cy="-4" r="3" fill="#37474F" />
                  <circle cx="6" cy="-4" r="3" fill="#37474F" />
                  <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
                  <rect x="-17" y="-46" width="34" height="26" rx="9" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
                  <line x1="-10" y1="-34" x2="10" y2="-34" stroke="#546E7A" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M 0 -46 L 6 -62 L 12 -46 Z" fill="#EF5350" stroke="#B34A42" strokeWidth="3" />
                  <path d="M 17 -14 Q 30 -24 26 -38" fill="none" stroke="#90A4AE" strokeWidth="8" strokeLinecap="round" />
                  <circle cx="25" cy="-40" r="6" fill="#FFDFB8" stroke="#D9A066" strokeWidth="3" />
                </g>
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* gate tap targets */}
      {GATES.map((g, i) => (
        <button
          key={i}
          onClick={() => pickGate(i)}
          disabled={won || solved || done}
          className="absolute rounded-2xl"
          style={{
            left: `${pctX(g.cx)}%`,
            top: `${pctY(292)}%`,
            width: "14%",
            minWidth: 44,
            aspectRatio: "1 / 1.5",
            transform: "translate(-50%, -50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? `دروازهٔ با پرچم ${g.fa}` : `gate with the ${g.en} banner`}
        />
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "سایه به دروازهٔ آبی می‌رسید!" : "The shadow reached the blue gate!"
            : fa ? "سایهٔ برج را دنبال کن و دروازه‌ای که نوک سایه به آن می‌رسد را لمس کن." : "Trace the tower's shadow and tap the gate its tip touches."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "دروازهٔ قلعه پیدا شد! 🏰" : "Castle gate found! 🏰"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#42A5F5", "#FFD154", "#EF5350", "#B39DDB"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
