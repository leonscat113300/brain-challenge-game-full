"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 334 — The Ring Contest. DOCX: کدام سیاره حلقه‌های بیشتری      */
/* دارد؟ / تصویر سیارات را مقایسه کن و سیاره دارای حلقه‌های مشخص‌تر    */
/* را انتخاب کن. (مشاهده) Four cute planets, ALL of them ringed, but  */
/* with different ring counts (teal 2, orange 3, pink 4, purple 6).   */
/* Rings are drawn as distinct countable arcs. Tap the planet with    */
/* the MOST rings (purple, 6) → win. Wrong pick = mistake + shake.    */
/* Differs from L310 (spot the ONLY ringed planet among bare ones)    */
/* and L303 (diameter scan): here every planet is ringed and the      */
/* solver must count and compare to pick the maximum.                 */
/* ------------------------------------------------------------------ */

type Planet = {
  id: string;
  x: number; y: number; r: number;
  body: string; dark: string;
  rings: number;
  ringColor: string;
  cheek: string;
};

const PLANETS: Planet[] = [
  { id: "teal", x: 160, y: 200, r: 62, body: "#4DB6AC", dark: "#00796B", rings: 2, ringColor: "#B2DFDB", cheek: "#00695C" },
  { id: "orange", x: 420, y: 150, r: 52, body: "#FFB74D", dark: "#C98820", rings: 3, ringColor: "#FFE0B2", cheek: "#A85F10" },
  { id: "pink", x: 660, y: 210, r: 58, body: "#F48FB1", dark: "#C24B78", rings: 4, ringColor: "#FCE4EC", cheek: "#A33863" },
  { id: "purple", x: 460, y: 380, r: 66, body: "#CE93D8", dark: "#8E44AD", rings: 6, ringColor: "#EFD9F5", cheek: "#6A2D8F" },
];

export default function Level334({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (p: Planet) => {
    if (solved || doneRef.current) return;
    if (p.rings === 6) {
      doneRef.current = true;
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      setPicked(p.id);
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: `${p.rings === 2 ? "دو" : p.rings === 3 ? "سه" : "چهار"} حلقه فقط! یکی‌یکی بشمار و بیشترین را پیدا کن.`,
        en: `Only ${p.rings} rings! Count one by one and find the most.`,
      });
      setShakeId(p.id);
      timers.current.push(setTimeout(() => setShakeId(null), 500));
    }
  };

  const hlPurple = hintPulse > 0 && !picked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#101A38 0%,#1C2A52 55%,#0E1730 100%)">
      {/* stars */}
      {[
        { l: "5%", t: "10%" }, { l: "16%", t: "5%" }, { l: "31%", t: "13%" }, { l: "57%", t: "7%" },
        { l: "73%", t: "4%" }, { l: "90%", t: "9%" }, { l: "9%", t: "70%" }, { l: "84%", t: "68%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 500" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {PLANETS.map((p) => {
            const hl = (p.id === "purple" && hlPurple) || picked === p.id;
            return (
              <g
                key={p.id}
                transform={`translate(${p.x} ${p.y})`}
                style={{
                  animation: shakeId === p.id ? "shake-hard .45s ease-in-out" : undefined,
                  filter: hl ? "drop-shadow(0 0 16px #FFD154)" : picked === p.id ? "drop-shadow(0 0 18px #A5D6A7)" : undefined,
                }}
              >
                {/* rings behind (upper half, drawn under body) */}
                {[...Array(p.rings)].map((_, i) => (
                  <ellipse key={`b${i}`} cx="0" cy="0" rx={p.r + 14 + i * 13} ry={(p.r + 14 + i * 13) * 0.34}
                    fill="none" stroke={p.ringColor} strokeWidth="7" opacity="0.95"
                    transform="rotate(-14)" strokeLinecap="round" clipPath={`url(#ringback-${p.id})`} />
                ))}
                <clipPath id={`ringback-${p.id}`}>
                  <rect x={-p.r - 110} y={-p.r - 110} width={p.r * 2 + 220} height={p.r + 110} />
                </clipPath>
                {/* body */}
                <circle cx="0" cy="0" r={p.r} fill={p.body} stroke={p.dark} strokeWidth="6" />
                <path d={`M ${-p.r * 0.55} ${-p.r * 0.5} q ${p.r * 0.4} -${p.r * 0.35} ${p.r * 0.8} -${p.r * 0.1}`} fill="none" stroke={p.dark} strokeWidth="6" opacity="0.55" strokeLinecap="round" />
                {/* cute face */}
                <circle cx={-p.r * 0.32} cy={-p.r * 0.15} r="7" fill="#26343B" />
                <circle cx={p.r * 0.32} cy={-p.r * 0.15} r="7" fill="#26343B" />
                <circle cx={-p.r * 0.32 + 2.4} cy={-p.r * 0.15 - 2.4} r="2.4" fill="#fff" />
                <circle cx={p.r * 0.32 + 2.4} cy={-p.r * 0.15 - 2.4} r="2.4" fill="#fff" />
                <path d={`M ${-p.r * 0.18} ${p.r * 0.28} q ${p.r * 0.18} ${p.r * 0.2} ${p.r * 0.36} 0`} fill="none" stroke="#26343B" strokeWidth="5" strokeLinecap="round" />
                <circle cx={-p.r * 0.55} cy={p.r * 0.12} r="6" fill={p.cheek} opacity="0.5" />
                <circle cx={p.r * 0.55} cy={p.r * 0.12} r="6" fill={p.cheek} opacity="0.5" />
                {/* rings front (lower half over body) */}
                {[...Array(p.rings)].map((_, i) => (
                  <ellipse key={`f${i}`} cx="0" cy="0" rx={p.r + 14 + i * 13} ry={(p.r + 14 + i * 13) * 0.34}
                    fill="none" stroke={p.ringColor} strokeWidth="7"
                    transform="rotate(-14)" strokeLinecap="round"
                    clipPath={`url(#ringfront-${p.id})`} />
                ))}
                <clipPath id={`ringfront-${p.id}`}>
                  <rect x={-p.r - 110} y="0" width={p.r * 2 + 220} height={p.r + 110} />
                </clipPath>
              </g>
            );
          })}
        </svg>
      </div>

      {/* invisible tap targets aligned with planets */}
      {PLANETS.map((p) => (
        <button
          key={p.id}
          onClick={() => pick(p)}
          disabled={!!picked || solved}
          className="absolute rounded-full"
          style={{
            left: `${(p.x / 900) * 96 + 2}%`,
            top: `${(p.y / 500) * 82 + 2}%`,
            width: `${(p.r * 2 / 900) * 96}%`,
            aspectRatio: "1 / 1",
            transform: "translate(-50%,-50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? `سیاره با ${p.rings} حلقه` : `planet with ${p.rings} rings`}
        />
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سیارهٔ بنفش ۶ حلقه داشت؛ قهرمان حلقه‌ها!" : "The purple planet had 6 rings; the ring champion!"
            : fa ? "حلقه‌های هر سیاره را بشمار و بیشترین را انتخاب کن." : "Count each planet's rings and pick the most."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "درست بود! 🪐" : "Correct! 🪐"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#CE93D8", "#7FCB8F", "#F48FB1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
