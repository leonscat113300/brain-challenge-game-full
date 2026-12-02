"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 382 — The Sleeping Guard. DOCX: «نگهبان قلعه خوابیده است؛     */
/* او را بیدار کن.» / راه‌حل: «زنگ کوچک کنار تخت را به صدا دربیاور.»   */
/* Mechanic: Bell Swing Triple Ring. Cozy guard tower room at night:   */
/* a guard sleeps on the bed center-right (armor helmet with feather,  */
/* nightcap over it, floating Zzz, breathing chest). A SMALL GOLDEN    */
/* BELL hangs from a bracket left of the bed — the tappable button.    */
/* Ring 1: guard mumbles — Zzz 3→2, helmet tilts (sfx.boing, 1/3).     */
/* Ring 2: frown + nightcap wiggle — Zzz 2→1 (sfx.boing, 2/3).         */
/* Ring 3: guard JUMPS awake — sits up, eyes open, feather springs,    */
/* salute arm, sparkles → win. Tapping the sleeping guard directly is  */
/* a rate-limited mistake; other room objects are inert (sfx.click).   */
/* After 3 rings further bell taps do nothing. hintPulse glows the     */
/* bell.                                                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

export default function Level382({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rings, setRings] = useState(0);
  const [ringT, setRingT] = useState(0);
  const [awake, setAwake] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBell = hintPulse > 0 && !awake && !done && !solved;

  function wrong(faMsg: string, enMsg: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: faMsg, en: enMsg });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setAwake(true);
    sfx.boing();
    timers.current.push(setTimeout(() => sfx.sparkle(), 300));
    timers.current.push(setTimeout(() => sfx.cheer(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1700)
    );
  }

  function ringBell() {
    if (solved || doneRef.current || awake) return;
    if (rings >= 3) return;
    const n = rings + 1;
    setRings(n);
    setRingT(Date.now());
    sfx.chime();
    if (n < 3) {
      timers.current.push(setTimeout(() => sfx.boing(), 260));
      onProgress(n / 3);
    } else {
      winSeq();
    }
  }

  function guardTap() {
    if (solved || doneRef.current || awake) return;
    wrong("بگذار صدای زنگ خودش بیدارش کند!", "Let the bell wake him up!");
  }

  return (
    <Scene bg="linear-gradient(180deg,#26314E 0%,#2F3E5C 55%,#3A4A66 100%)">
      {/* drifting dust motes */}
      {[
        { x: 90, y: 90 },
        { x: 300, y: 60 },
        { x: 520, y: 80 },
        { x: 760, y: 70 },
        { x: 200, y: 300 },
        { x: 680, y: 340 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.5, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}
          aria-hidden
        >
          <circle cx="6" cy="6" r="3.6" fill="#FFE9A8" />
        </svg>
      ))}

      {/* tower room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* stone wall */}
          <rect x="0" y="0" width="900" height="380" fill="#333F5C" />
          <g stroke="#2B3750" strokeWidth="3">
            {[66, 132, 198, 264, 330].map((y) => (
              <line key={y} x1="0" y1={y} x2="900" y2={y} />
            ))}
            {[120, 260, 400, 540, 680, 820].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="66" />
            ))}
            {[190, 330, 470, 610, 750].map((x) => (
              <line key={x} x1={x} y1="66" x2={x} y2="132" />
            ))}
          </g>
          {/* moonbeam from the window */}
          <polygon points="70,100 180,100 300,380 30,380" fill="#FFF3C4" opacity="0.07" />
          {/* window with moon + stars */}
          <rect x="60" y="88" width="130" height="152" rx="12" fill="#5D4037" stroke="#4E342E" strokeWidth="5" />
          <rect x="72" y="100" width="106" height="128" rx="8" fill="#1A2440" />
          <circle cx="150" cy="134" r="21" fill="#FFF3C4" />
          <circle cx="143" cy="129" r="4.5" fill="#F5E1A4" />
          <circle cx="157" cy="141" r="3.4" fill="#F5E1A4" />
          <path d="M 92 118 l 1.6 4 4 0.5 -3 2.8 0.8 4 -3.4 -2 -3.4 2 0.8 -4 -3 -2.8 4 -0.5 Z" fill="#FFE9A8" />
          <path d="M 96 176 l 1.6 4 4 0.5 -3 2.8 0.8 4 -3.4 -2 -3.4 2 0.8 -4 -3 -2.8 4 -0.5 Z" fill="#FFE9A8" opacity="0.8" />
          <line x1="125" y1="100" x2="125" y2="228" stroke="#5D4037" strokeWidth="6" />
          <line x1="72" y1="164" x2="178" y2="164" stroke="#5D4037" strokeWidth="6" />
          {/* wooden floor + rug */}
          <rect x="0" y="380" width="900" height="80" fill="#5D4037" />
          <rect x="0" y="380" width="900" height="7" fill="#4E342E" />
          {[150, 330, 510, 690, 870].map((x) => (
            <line key={x} x1={x - 70} y1="418" x2={x + 70} y2="418" stroke="#4E342E" strokeWidth="3" />
          ))}
          <ellipse cx="400" cy="428" rx="150" ry="20" fill="#00695C" stroke="#004D40" strokeWidth="4" />
          <ellipse cx="400" cy="428" rx="110" ry="13" fill="none" stroke="#4DB6AC" strokeWidth="3" opacity="0.7" />
          {/* bed */}
          <rect x="682" y="204" width="26" height="118" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="486" y="240" width="22" height="82" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="500" y="312" width="12" height="16" rx="4" fill="#5D4037" />
          <rect x="666" y="312" width="12" height="16" rx="4" fill="#5D4037" />
          <rect x="492" y="272" width="206" height="40" rx="14" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3.5" />
          <path d="M 492 272 L 640 272 Q 660 274 660 292 L 660 312 L 492 312 Z" fill="#00897B" stroke="#00695C" strokeWidth="4" />
          <circle cx="530" cy="290" r="3" fill="#4DB6AC" />
          <circle cx="570" cy="298" r="3" fill="#4DB6AC" />
          <circle cx="610" cy="288" r="3" fill="#4DB6AC" />
          <ellipse cx="660" cy="278" rx="24" ry="12" fill="#FFE082" stroke="#D9C08A" strokeWidth="3" />
          {/* bell bracket on the wall */}
          <rect x="428" y="212" width="40" height="12" rx="5" fill="#5D4037" stroke="#4E342E" strokeWidth="3" />
          <rect x="440" y="224" width="12" height="24" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <circle cx="446" cy="252" r="4" fill="none" stroke="#C9A227" strokeWidth="3" />
          {/* wall torch sconce */}
          <g transform="translate(815 175)">
            <circle r="40" fill="#FFB300" opacity="0.16" />
            <rect x="-7" y="6" width="14" height="30" rx="5" fill="#3E2E28" />
            <g style={{ animation: "breathe .9s ease-in-out infinite" }}>
              <path d="M 0 6 Q 11 -8 0 -26 Q -11 -8 0 6 Z" fill="#FFB300" stroke="#EF6C00" strokeWidth="2.5" />
              <path d="M 0 0 Q 5 5 0 11 Q -5 5 0 0 Z" fill="#FFE082" />
            </g>
          </g>
        </svg>
      </div>

      {/* inert window button */}
      <button
        type="button"
        aria-label={fa ? "پنجره" : "window"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(125)}%`, top: `${pctY(164)}%`, width: "15%", aspectRatio: "130 / 152", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* inert torch sconce button */}
      <button
        type="button"
        aria-label={fa ? "مشعل دیواری" : "wall torch"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(815)}%`, top: `${pctY(180)}%`, width: "9%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* the sleeping guard (tap = gentle mistake while asleep) */}
      <button
        type="button"
        aria-label={fa ? "نگهبان خواب" : "sleeping guard"}
        disabled={solved || done}
        onClick={guardTap}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(600)}%`, top: `${pctY(272)}%`, width: "22%", minWidth: 170, transform: "translate(-50%, -50%)", zIndex: 10, cursor: awake ? "default" : "pointer" }}
      >
        <svg viewBox="0 -20 220 170" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }} aria-hidden>
          <GuardArt rings={rings} awake={awake} />
        </svg>
      </button>

      {/* the small golden bell (the real button) */}
      <button
        type="button"
        aria-label={fa ? "زنگ کوچک" : "small bell"}
        disabled={solved || done || awake}
        onClick={ringBell}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(446)}%`, top: `${pctY(262)}%`, width: "7%", minWidth: 54, transform: "translate(-50%, -50%)", zIndex: 12, cursor: awake ? "default" : "pointer", filter: hlBell ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
      >
        <svg viewBox="-14 0 98 84" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }} aria-hidden>
          <line x1="35" y1="0" x2="35" y2="14" stroke="#C9A227" strokeWidth="4" />
          <circle cx="35" cy="16" r="5.5" fill="none" stroke="#C9A227" strokeWidth="3.5" />
          <g
            key={ringT}
            style={ringT ? { animation: "wobble .7s ease-in-out", transformBox: "fill-box", transformOrigin: "50% 0%" } : undefined}
          >
            <path d="M 14 58 Q 14 28 35 22 Q 56 28 56 58 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
            <rect x="10" y="56" width="50" height="9" rx="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            <path d="M 22 36 Q 26 29 33 27" stroke="#FFF8E1" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
            <circle cx="35" cy="70" r="5.5" fill="#C9A227" stroke="#8A6D1B" strokeWidth="2.5" />
          </g>
          {ringT > 0 && (
            <g key={`arc${ringT}`} style={{ animation: "float-up .8s ease-out both" }} opacity="0.9">
              <path d="M 62 34 Q 72 46 62 58" stroke="#FFE082" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M 8 34 Q -2 46 8 58" stroke="#FFE082" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </g>
          )}
        </svg>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done ? (fa ? "نگهبان بیدار شد!" : "The guard is awake!") : fa ? "نگهبان خوابیده؛ او را بیدار کن!" : "The guard fell asleep; wake him up!"}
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
            <span className="text-sm font-black">{fa ? "نگهبان بیدار شد! 🔔✨" : "The guard is awake! 🔔✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* the guard: sleeping pose escalates with rings (1: helmet tilt + Zzz 3→2,
   2: frown + nightcap wiggle + Zzz→1, 3/awake: sitting salute pose) */
function GuardArt({ rings, awake }: { rings: number; awake: boolean }) {
  if (awake) {
    return (
      <g>
        {/* crumpled blanket */}
        <path d="M 16 112 Q 44 98 74 110 Q 104 98 134 112 L 134 124 L 16 124 Z" fill="#00897B" stroke="#00695C" strokeWidth="4" />
        {/* sitting torso */}
        <path d="M 146 64 Q 142 118 172 118 Q 200 116 198 80 Q 196 62 182 58 L 160 58 Q 148 60 146 64 Z" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
        <line x1="150" y1="78" x2="194" y2="78" stroke="#607D8B" strokeWidth="3" />
        <line x1="150" y1="92" x2="196" y2="92" stroke="#607D8B" strokeWidth="3" />
        {/* legs over the bed edge */}
        <path d="M 172 116 Q 196 120 206 130" stroke="#546E7A" strokeWidth="10" fill="none" strokeLinecap="round" />
        <rect x="202" y="126" width="18" height="10" rx="4" fill="#37474F" stroke="#263238" strokeWidth="2.5" />
        {/* salute arm */}
        <path d="M 194 72 Q 212 62 206 44 L 196 48 Q 200 58 188 66 Z" fill="#78909C" stroke="#546E7A" strokeWidth="3.5" />
        <circle cx="203" cy="45" r="6" fill="#FFE0B2" stroke="#546E7A" strokeWidth="3" />
        {/* head with helmet, wide awake */}
        <g style={{ animation: "pop-in .4s ease both" }}>
          <ellipse cx="172" cy="46" rx="14" ry="11" fill="#FFE0B2" stroke="#546E7A" strokeWidth="3" />
          <path d="M 150 40 Q 150 16 172 14 Q 194 16 194 40 Z" fill="#90A4AE" stroke="#546E7A" strokeWidth="4" />
          <rect x="168" y="40" width="8" height="9" rx="3" fill="#78909C" />
          <path d="M 170 14 Q 162 -8 146 -6 Q 158 2 166 16 Z" fill="#EF5350" stroke="#C62828" strokeWidth="2.5" style={{ animation: "star-pop .5s ease both" }} />
          <circle cx="165" cy="46" r="4" fill="#FFFFFF" stroke="#546E7A" strokeWidth="2" />
          <circle cx="179" cy="46" r="4" fill="#FFFFFF" stroke="#546E7A" strokeWidth="2" />
          <circle cx="165.8" cy="46.8" r="1.9" fill="#263238" />
          <circle cx="179.8" cy="46.8" r="1.9" fill="#263238" />
          <path d="M 165 56 Q 172 62 179 56" stroke="#5D4037" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="158" cy="52" r="3" fill="#F8BBD0" opacity="0.7" />
          <circle cx="186" cy="52" r="3" fill="#F8BBD0" opacity="0.7" />
          {/* nightcap pops off to the side */}
          <g transform="translate(216 30) rotate(24)" style={{ animation: "star-pop .45s ease both" }}>
            <path d="M -10 8 Q 2 -14 22 -4 L 30 -10 L 24 10 Z" fill="#7E57C2" stroke="#5E35B1" strokeWidth="2.5" />
            <circle cx="30" cy="-10" r="5" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="2" />
          </g>
        </g>
        {/* sparkles */}
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d="M 0 -6 L 1.8 -1.8 L 6 0 L 1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z" transform={`translate(${132 + k * 24} ${10 + (k % 2) * 16})`} fill="#FFE082" style={{ animation: `star-pop .5s ${k * 0.12}s ease both` }} />
        ))}
      </g>
    );
  }
  return (
    <g>
      {/* body under the blanket */}
      <path d="M 16 108 Q 16 80 44 76 L 152 76 Q 174 78 178 98 L 178 118 L 16 118 Z" fill="#00897B" stroke="#00695C" strokeWidth="4" />
      <circle cx="60" cy="94" r="3" fill="#4DB6AC" />
      <circle cx="92" cy="102" r="3" fill="#4DB6AC" />
      <circle cx="124" cy="92" r="3" fill="#4DB6AC" />
      <ellipse cx="34" cy="106" rx="15" ry="9" fill="#00695C" opacity="0.7" />
      {/* breathing chest */}
      <ellipse cx="112" cy="94" rx="32" ry="13" fill="#4DB6AC" opacity="0.5" style={{ transformBox: "fill-box", transformOrigin: "50% 50%", animation: "breathe 2.4s ease-in-out infinite" }} />
      {/* head + helmet + nightcap (tilts after ring 1) */}
      <g style={{ transform: rings >= 1 ? "rotate(-9deg)" : "rotate(0deg)", transformBox: "fill-box", transformOrigin: "55% 85%", transition: "transform .45s ease" }}>
        <ellipse cx="172" cy="100" rx="15" ry="12" fill="#FFE0B2" stroke="#546E7A" strokeWidth="3" />
        <path d="M 150 92 Q 150 66 172 64 Q 194 66 194 92 Z" fill="#90A4AE" stroke="#546E7A" strokeWidth="4" />
        <rect x="168" y="92" width="8" height="10" rx="3" fill="#78909C" />
        <path d="M 170 64 Q 158 46 144 50 Q 156 56 166 66 Z" fill="#EF5350" stroke="#C62828" strokeWidth="2.5" />
        <g key={`cap${rings}`} style={rings === 2 ? { animation: "wobble .6s ease-in-out", transformBox: "fill-box", transformOrigin: "60% 90%" } : undefined}>
          <path d="M 152 76 Q 168 46 196 60 L 210 52 L 202 74 Z" fill="#7E57C2" stroke="#5E35B1" strokeWidth="3" />
          <circle cx="210" cy="52" r="6" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="2.5" />
        </g>
        {/* sleeping face */}
        <path d="M 163 99 Q 166 102 169 99" stroke="#5D4037" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M 176 99 Q 179 102 182 99" stroke="#5D4037" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {rings >= 2 ? (
          <path d="M 167 110 Q 172 106 177 110" stroke="#5D4037" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        ) : (
          <ellipse cx="172" cy="109" rx="3.4" ry="4.2" fill="#5D4037" />
        )}
        <circle cx="160" cy="104" r="2.6" fill="#F8BBD0" opacity="0.6" />
      </g>
      {/* floating Zzz: 3 → 2 → 1 as the rings escalate */}
      {[0, 1, 2].map((k) =>
        k < 3 - rings ? (
          <text key={`z${k}`} x={190 + k * 9} y={44 - k * 13} fontSize={16 + k * 2} fontWeight={900} fontStyle="italic" fill="#B0BEC5" style={{ animation: `float-up 1.7s ${k * 0.35}s ease-in-out infinite` }}>
            Z
          </text>
        ) : null
      )}
    </g>
  );
}
