"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 402 — The Footprints. DOCX: «چه کسی آخرین بار وارد اتاق       */
/* شده است؟» / "Who entered the room last?"                            */
/* Mechanic: Footprint Trace Suspect Match (medium). A hallway with a  */
/* honey wooden floor: from the open door a trail of FRESH footprints  */
/* (dark, ROUND, glossy-edged prints) curves to a puddle. Three        */
/* suspects stand on the right with DISTINCT footwear: a grandma with  */
/* pointy curly slippers, a kid with round glossy yellow RAIN BOOTS    */
/* (the match!), and a guard with big rectangular boots. Tapping the   */
/* trail hops a gold magnifier ring print-to-print as an observe aid   */
/* (no penalty, onProgress milestone after enough hops). Tapping the   */
/* wrong suspect → head-shake + sfx.fail + onMistake. Tapping the kid  */
/* → boots sparkle, a dotted gold trace links prints → suspect,        */
/* sparkle → chime → fanfare → onSolved. DIFFERS from L394 (gate       */
/* reflection pick) and L364 (key silhouette): shoe-to-print shape     */
/* comparison with a trace-aid, tap the character.                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

const TRAIL: Array<{ x: number; y: number; flip: boolean }> = [
  { x: 150, y: 386, flip: false },
  { x: 205, y: 356, flip: true },
  { x: 262, y: 336, flip: false },
  { x: 322, y: 324, flip: true },
  { x: 384, y: 322, flip: false },
  { x: 446, y: 328, flip: true },
];
const PUDDLE = { x: 505, y: 340 };
const SUSPECTS = [
  { x: 618, y: 276 },
  { x: 744, y: 276 },
  { x: 862, y: 276 },
];

function GrandmaArt() {
  return (
    <svg viewBox="0 0 120 160" className="block w-full" aria-hidden>
      <circle cx="60" cy="34" r="20" fill="#F5DCC0" stroke="#B98E5A" strokeWidth="3" />
      {/* gray hair: bun + hairline */}
      <circle cx="60" cy="12" r="8" fill="#C7B8D9" stroke="#9E8EC0" strokeWidth="2.5" />
      <path d="M 40 34 Q 40 16 60 15 Q 80 16 80 34 Q 72 25 60 25 Q 48 25 40 34 Z" fill="#C7B8D9" stroke="#9E8EC0" strokeWidth="2.5" strokeLinejoin="round" />
      {/* round glasses + eyes */}
      <circle cx="52" cy="33" r="6.5" fill="none" stroke="#6D4C41" strokeWidth="2.4" />
      <circle cx="68" cy="33" r="6.5" fill="none" stroke="#6D4C41" strokeWidth="2.4" />
      <line x1="58.5" y1="33" x2="61.5" y2="33" stroke="#6D4C41" strokeWidth="2.4" />
      <circle cx="52" cy="33" r="2.4" fill="#4E342E" />
      <circle cx="68" cy="33" r="2.4" fill="#4E342E" />
      {/* nose, smile, blush */}
      <path d="M 59 38 Q 61.5 40 59 42" stroke="#B98E5A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 54 45 Q 60 49 66 45" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="39" r="3" fill="#F8BBD0" opacity="0.8" />
      <circle cx="75" cy="39" r="3" fill="#F8BBD0" opacity="0.8" />
      {/* purple dress with collar + buttons */}
      <path d="M 34 58 Q 30 92 44 122 L 76 122 Q 90 92 86 58 Q 60 50 34 58 Z" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3" />
      <path d="M 50 57 Q 60 63 70 57" stroke="#E1BEE7" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="72" r="2.4" fill="#E1BEE7" />
      <circle cx="60" cy="86" r="2.4" fill="#E1BEE7" />
      <circle cx="60" cy="100" r="2.4" fill="#E1BEE7" />
      {/* pointy curly slippers */}
      <path d="M 38 122 L 34 132 L 52 132 L 48 122 Z" fill="#4E342E" />
      <path d="M 72 122 L 68 132 L 86 132 L 82 122 Z" fill="#4E342E" />
      <path d="M 34 132 Q 28 132 26 126 Q 24 132 30 136 Q 36 136 34 132 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="2" />
      <path d="M 86 132 Q 92 132 94 126 Q 96 132 90 136 Q 84 136 86 132 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="2" />
    </svg>
  );
}

function KidArt() {
  return (
    <svg viewBox="0 0 120 160" className="block w-full" aria-hidden>
      <circle cx="60" cy="42" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      {/* messy green hair with fringe */}
      <path d="M 38 24 Q 60 4 82 24 L 82 32 Q 60 24 38 32 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="86" cy="28" rx="10" ry="4.5" fill="#5E9150" />
      {/* eyes with glints */}
      <circle cx="53" cy="38" r="2.8" fill="#4E342E" />
      <circle cx="67" cy="38" r="2.8" fill="#4E342E" />
      <circle cx="54" cy="37" r="1" fill="#FFFFFF" />
      <circle cx="68" cy="37" r="1" fill="#FFFFFF" />
      {/* happy open smile + blush */}
      <path d="M 53 46 Q 60 53 67 46" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="45" r="3.4" fill="#F8BBD0" opacity="0.85" />
      <circle cx="74" cy="45" r="3.4" fill="#F8BBD0" opacity="0.85" />
      {/* yellow shirt with collar + green pocket */}
      <path d="M 42 62 Q 30 96 40 118 L 80 118 Q 90 96 78 62 Q 60 56 42 62 Z" fill="#FFD54F" stroke="#E0B23F" strokeWidth="3" />
      <path d="M 50 61 Q 60 67 70 61" stroke="#E0B23F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="52" y="72" width="16" height="20" rx="6" fill="#7CB56B" />
      {/* round glossy yellow rain boots */}
      <path d="M 46 118 L 44 132 L 62 132 L 60 118 Z" fill="#FFC107" stroke="#E0B23F" strokeWidth="2.6" />
      <path d="M 74 118 L 72 132 L 90 132 L 88 118 Z" fill="#FFC107" stroke="#E0B23F" strokeWidth="2.6" />
      <rect x="43" y="116" width="20" height="5" rx="2.5" fill="#E0B23F" />
      <rect x="71" y="116" width="20" height="5" rx="2.5" fill="#E0B23F" />
      <path d="M 42 132 Q 38 136 44 138 L 64 138 Q 66 134 62 132 Z" fill="#FFD54F" stroke="#E0B23F" strokeWidth="2.6" />
      <path d="M 70 132 Q 66 136 72 138 L 92 138 Q 94 134 90 132 Z" fill="#FFD54F" stroke="#E0B23F" strokeWidth="2.6" />
      <circle cx="50" cy="127" r="2.6" fill="#FFFDF5" />
      <circle cx="78" cy="127" r="2.6" fill="#FFFDF5" />
    </svg>
  );
}

function GuardArt() {
  return (
    <svg viewBox="0 0 120 160" className="block w-full" aria-hidden>
      {/* service cap with visor + badge */}
      <path d="M 36 30 Q 60 8 84 30 L 84 38 L 36 38 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <rect x="32" y="36" width="56" height="7" rx="3.5" fill="#5D4037" />
      <circle cx="60" cy="22" r="3.5" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.6" />
      <circle cx="60" cy="52" r="18" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      {/* eyes with glints */}
      <circle cx="53" cy="48" r="2.8" fill="#4E342E" />
      <circle cx="67" cy="48" r="2.8" fill="#4E342E" />
      <circle cx="54" cy="47" r="1" fill="#FFFFFF" />
      <circle cx="68" cy="47" r="1" fill="#FFFFFF" />
      {/* friendly mouth */}
      <path d="M 54 58 Q 60 62 66 58" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* uniform with collar, buttons + belt */}
      <path d="M 40 70 Q 28 100 38 120 L 82 120 Q 92 100 80 70 Q 60 64 40 70 Z" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
      <path d="M 52 67 L 60 75 L 68 67" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="52" cy="82" r="2.4" fill="#FFD54F" />
      <circle cx="68" cy="82" r="2.4" fill="#FFD54F" />
      <rect x="39" y="104" width="42" height="6" rx="3" fill="#3E2723" />
      <rect x="56" y="103" width="8" height="8" rx="2" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.4" />
      {/* big rectangular boots */}
      <path d="M 42 120 L 38 140 L 60 140 L 58 120 Z" fill="#4E342E" stroke="#3E2723" strokeWidth="2.6" />
      <path d="M 78 120 L 74 140 L 96 140 L 92 120 Z" fill="#4E342E" stroke="#3E2723" strokeWidth="2.6" />
      <rect x="34" y="138" width="28" height="8" rx="3" fill="#3E2723" />
      <rect x="70" y="138" width="28" height="8" rx="3" fill="#3E2723" />
    </svg>
  );
}

function PrintShape({ flip }: { flip: boolean }) {
  return (
    <g transform={flip ? "scale(-1,1)" : undefined}>
      <ellipse rx="10" ry="13" fill="#4E342E" />
      <circle cy="-15" r="6" fill="#4E342E" />
      <circle cx="-3" cy="-6" r="2" fill="#FFFDF5" opacity="0.8" />
      <circle cx="-4" cy="6" r="1.6" fill="#FFFDF5" opacity="0.7" />
    </g>
  );
}

export default function Level402({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [magIdx, setMagIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function tapTrail() {
    if (solved || doneRef.current) return;
    sfx.click();
    setMagIdx((v) => {
      const next = (v + 1) % (TRAIL.length + 1);
      return next;
    });
    if (!progRef.current && magIdx + 1 >= 3) {
      progRef.current = true;
      onProgress(0.5);
    }
  }

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2000)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(setTimeout(() => setShakeIdx(null), 700));
    onMistake({
      fa: "کفش‌های او با ردپاها جور نیست! ردپاها لبهٔ گرد و براق دارند.",
      en: "Their shoes do not match the prints! The prints have round, shiny edges.",
    });
  }

  const hlTrail = hintPulse > 0 && !done && !solved;
  const hlKid = hintPulse > 0 && !done && !solved;
  const showMag = magIdx > 0 && !done && !solved;

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l402-mag { 0% { transform: scale(.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l402-no { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l402-wave { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-10px); } }
        @keyframes l402-trace { to { stroke-dashoffset: 0; } }
        @keyframes l402-boot { 0%, 100% { filter: drop-shadow(0 0 0 rgba(255,209,84,0)); } 50% { filter: drop-shadow(0 0 12px rgba(255,209,84,.95)); } }
      `}</style>

      {/* hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#E9D3AC" stroke="#B98E5A" strokeWidth="5" />
          {/* floor planks */}
          <rect x="25" y="216" width="850" height="219" rx="28" fill="#DFC08C" />
          {[92, 190, 288, 386, 484, 582, 680, 778].map((x) => (
            <line key={x} x1={x} y1="224" x2={x} y2="428" stroke="#C9A96E" strokeWidth="3" />
          ))}
          <line x1="25" y1="300" x2="875" y2="300" stroke="#CBA96E" strokeWidth="3" opacity="0.7" />
          <line x1="25" y1="368" x2="875" y2="368" stroke="#CBA96E" strokeWidth="3" opacity="0.7" />
          {/* open door on the left */}
          <rect x="34" y="70" width="88" height="150" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="46" y="82" width="64" height="126" rx="6" fill="#A98274" />
          <circle cx="100" cy="150" r="5" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
          <path d="M 122 216 L 122 344 L 156 332 L 156 216 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="4" />
          {/* fresh footprints */}
          {TRAIL.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${i % 2 ? -14 : 12})`} opacity={done ? 1 : 0.92}>
              <PrintShape flip={p.flip} />
            </g>
          ))}
          {/* the puddle at the end */}
          <ellipse cx={PUDDLE.x} cy={PUDDLE.y} rx="34" ry="13" fill="#C7BDB4" stroke="#9E9E9E" strokeWidth="3" />
          <ellipse cx="498" cy="336" rx="10" ry="3.5" fill="#FFFDF5" opacity="0.85" />
          {/* dotted gold trace from puddle to the kid (correct pick) */}
          {picked === 1 && (
            <path
              d={`M ${PUDDLE.x + 30} ${PUDDLE.y} Q 620 240 ${SUSPECTS[1].x - 40} ${SUSPECTS[1].y + 60}`}
              fill="none"
              stroke="#C9A227"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="4 14"
              pathLength={100}
              strokeDashoffset={100}
              style={{ animation: "l402-trace .8s .2s ease forwards" }}
            />
          )}
        </svg>
      </div>

      {/* magnifier ring hopping along the trail */}
      {showMag && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(TRAIL[magIdx - 1].x)}%`, top: `${pctY(TRAIL[magIdx - 1].y)}%`, width: "10%", minWidth: 72, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 16 }}
          aria-hidden
        >
          <div key={magIdx} style={{ animation: "l402-mag .25s ease both" }}>
            <svg viewBox="0 0 60 60" className="block w-full">
              <circle cx="30" cy="30" r="25" fill="rgba(255,209,84,.16)" stroke="#C9A227" strokeWidth="4" strokeDasharray="8 7" />
              <circle cx="30" cy="30" r="4" fill="#C9A227" />
            </svg>
          </div>
        </div>
      )}

      {/* trail observe zone */}
      <button
        type="button"
        aria-label={fa ? "ردپاها را بررسی کن" : "inspect the footprints"}
        onClick={tapTrail}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(300)}%`,
          top: `${pctY(348)}%`,
          width: "38%",
          height: "30%",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: "pointer",
          border: hlTrail ? "4px dashed #FFD154" : undefined,
          borderRadius: 20,
          background: hlTrail ? "rgba(255,209,84,.08)" : undefined,
        }}
      />

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "13%", minWidth: 64, transform: "translate(-50%, -50%)", zIndex: 15 }}
        >
          <button
            type="button"
            aria-label={
              i === 0
                ? fa ? "مادربزرگ با دمپایی" : "grandma with slippers"
                : i === 1
                  ? fa ? "بچه با کفش‌های بارانی" : "kid with rain boots"
                  : fa ? "نگهبان با چکمه" : "guard with big boots"
            }
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              cursor: done || solved ? "default" : "pointer",
              filter: picked === 1 && i === 1 ? "drop-shadow(0 0 14px rgba(255,209,84,.9))" : "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
            }}
          >
            <div
              style={{
                animation:
                  picked === 1 && i === 1
                    ? "l402-wave .7s ease-in-out 2"
                    : shakeIdx === i
                      ? "l402-no .5s ease both"
                      : undefined,
                border: hlKid && i === 1 ? "4px dashed #FFD154" : undefined,
                borderRadius: 18,
              }}
            >
              {i === 0 && <GrandmaArt />}
              {i === 1 && (
                <div style={{ animation: picked === 1 && i === 1 ? "l402-boot 1s ease-in-out 3" : undefined }}>
                  <KidArt />
                </div>
              )}
              {i === 2 && <GuardArt />}
            </div>
          </button>
        </div>
      ))}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رد پاها او را لو داد! 👣✨" : "The footprints gave him away! 👣✨"}
            </span>
          </div>
          {["#FFD54F", "#7CB56B", "#F48FB1", "#E8A26B"].map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
