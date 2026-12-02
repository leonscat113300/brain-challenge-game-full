"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 377 — Crystal Beams. DOCX: «سه کریستال باید نور یکسانی        */
/* داشته باشند.» راه‌حل: «کریستال‌ها را بچرخان تا پرتوهای نور به مرکز   */
/* برسند.» A crystal cave: stalactites, glowing wall gems and a big    */
/* center ORB resting on a stone pedestal. Three crystals sit around   */
/* it (left on a rock ledge, right on a rock ledge, upper-center under */
/* a hanging rock), each a round tappable button with a faceted gem    */
/* that emits a light beam. Tap → the gem rotates 90° clockwise (pop + */
/* tick). Crystal 0 needs 1 tap, crystal 1 needs 2 taps and crystal 2  */
/* needs 3 taps to aim at the orb: aligned = orientation === TARGET[i] */
/* (TARGET = [1,2,3], mod 4). Aligned beams render bright golden-teal  */
/* lines straight into the orb; misaligned ones stay dim and dashed.   */
/* When the aligned count changes: onProgress(aligned/3) (+ chime when */
/* it grows). Tapping an aligned crystal rotates it away again — the   */
/* level stays forgiving. When ALL three align the orb blazes with     */
/* glow rings and prism sparkle rain → win banner. hintPulse glows     */
/* the misaligned crystals.                                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const ORB = { x: 450, y: 262 };
const TARGET = [1, 2, 3];
const BASE = [3, 0, 2]; // BASE[i] + orientation[i] (mod 4) = beam direction; 0 right, 1 down, 2 left, 3 up
const DIRS: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const CRYSTALS = [
  { x: 170, y: 262, gem: "#26A69A", gemDark: "#00695C", fa: "کریستال فیروزه‌ای", en: "teal crystal" },
  { x: 730, y: 262, gem: "#66BB6A", gemDark: "#2E7D32", fa: "کریستال سبز", en: "green crystal" },
  { x: 450, y: 112, gem: "#FFD154", gemDark: "#C9A227", fa: "کریستال طلایی", en: "golden crystal" },
];

const PRISM_COLORS = ["#4DD0E1", "#F48FB1", "#FFD154", "#7FCB8F", "#B39DDB", "#FFE082"];

export default function Level377({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [orient, setOrient] = useState<number[]>([0, 0, 0]);
  const [blaze, setBlaze] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const alignedCount = orient.filter((v, i) => v === TARGET[i]).length;
  const isAligned = (i: number) => orient[i] === TARGET[i];

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setBlaze(true);
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1000));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2400)
    );
  }

  function tapCrystal(i: number) {
    if (solved || doneRef.current || blaze) return;
    const next = orient.map((v, k) => (k === i ? (v + 1) % 4 : v));
    const before = alignedCount;
    const after = next.filter((v, k) => v === TARGET[k]).length;
    setOrient(next);
    sfx.pop();
    sfx.tick();
    if (after > before) sfx.chime();
    onProgress(after / 3);
    if (after === 3) winSeq();
  }

  return (
    <Scene bg="linear-gradient(180deg,#15333F 0%,#1D4A4A 55%,#275F56 100%)">
      <style>{`@keyframes l377-ripple { 0% { transform: scale(.5); opacity: .85; } 100% { transform: scale(1.9); opacity: 0; } }`}</style>

      {/* cave scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="l377-orb" cx="0.38" cy="0.32" r="0.9">
              <stop offset="0%" stopColor="#FFF8E1" />
              <stop offset="45%" stopColor="#FFD154" />
              <stop offset="100%" stopColor="#00897B" />
            </radialGradient>
          </defs>

          {/* cave walls + stalactites */}
          <path d="M 60 0 L 96 74 L 132 0 Z" fill="#12302F" />
          <path d="M 200 0 L 226 52 L 252 0 Z" fill="#12302F" />
          <path d="M 340 0 L 378 90 L 416 0 Z" fill="#12302F" />
          <path d="M 500 0 L 528 46 L 556 0 Z" fill="#12302F" />
          <path d="M 640 0 L 682 96 L 724 0 Z" fill="#12302F" />
          <path d="M 800 0 L 828 60 L 856 0 Z" fill="#12302F" />
          <path d="M 0 130 Q 60 150 70 260 Q 76 350 30 460 L 0 460 Z" fill="#12302F" opacity="0.85" />
          <path d="M 900 120 Q 838 150 830 262 Q 826 352 872 460 L 900 460 Z" fill="#12302F" opacity="0.85" />

          {/* small glowing wall gems */}
          {[
            [110, 200, "#26A69A"],
            [210, 300, "#66BB6A"],
            [760, 190, "#FFD154"],
            [810, 300, "#26A69A"],
            [330, 120, "#66BB6A"],
            [620, 110, "#FFD154"],
          ].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(45)`} style={{ animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}>
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill={c as string} opacity="0.75" />
            </g>
          ))}

          {/* ground + pebbles */}
          <rect x="0" y="402" width="900" height="58" fill="#123039" />
          <rect x="0" y="402" width="900" height="6" fill="#0D2630" />
          {[
            [140, 430],
            [300, 444],
            [520, 436],
            [700, 446],
            [830, 428],
          ].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="16" ry="6" fill="#1B4048" />
          ))}

          {/* rock ledges for the side crystals */}
          <ellipse cx="170" cy="314" rx="56" ry="15" fill="#2B4A50" stroke="#1E3A40" strokeWidth="4" />
          <ellipse cx="730" cy="314" rx="56" ry="15" fill="#2B4A50" stroke="#1E3A40" strokeWidth="4" />
          {/* hanging rock above the top crystal */}
          <path d="M 404 26 Q 450 6 496 26 L 484 70 Q 450 82 416 70 Z" fill="#2B4A50" stroke="#1E3A40" strokeWidth="4" />

          {/* beams (drawn from orientation state) */}
          {CRYSTALS.map((c, i) => {
            const dir = (BASE[i] + orient[i]) % 4;
            const [dx, dy] = DIRS[dir];
            const aligned = isAligned(i);
            const sx = c.x + dx * 46;
            const sy = c.y + dy * 46;
            const ex = aligned ? ORB.x - dx * 48 : c.x + dx * 168;
            const ey = aligned ? ORB.y - dy * 48 : c.y + dy * 168;
            return (
              <g key={i}>
                <line
                  x1={sx}
                  y1={sy}
                  x2={ex}
                  y2={ey}
                  stroke={aligned ? "#FFD154" : "#7FCB8F"}
                  strokeWidth={aligned ? 6 : 4}
                  opacity={aligned ? 0.95 : 0.3}
                  strokeDasharray={aligned ? undefined : "5 9"}
                  strokeLinecap="round"
                  style={aligned ? { filter: "drop-shadow(0 0 6px rgba(255,209,84,.9))" } : undefined}
                />
                {aligned && <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#FFF8E1" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />}
                {aligned && <circle cx={ex + dx * 6} cy={ey + dy * 6} r="6" fill="#FFF8E1" opacity="0.9" style={{ animation: "breathe 1s ease-in-out infinite" }} />}
              </g>
            );
          })}

          {/* stone pedestal */}
          <rect x="424" y="298" width="52" height="94" rx="8" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
          <line x1="432" y1="330" x2="468" y2="330" stroke="#37474F" strokeWidth="3" opacity="0.6" />
          <line x1="432" y1="360" x2="468" y2="360" stroke="#37474F" strokeWidth="3" opacity="0.6" />
          <ellipse cx="450" cy="300" rx="42" ry="11" fill="#78909C" stroke="#37474F" strokeWidth="4" />
          <ellipse cx="450" cy="388" rx="46" ry="9" fill="#1B4048" opacity="0.8" />

          {/* the center orb */}
          <circle
            cx={ORB.x}
            cy={ORB.y}
            r="36"
            fill="url(#l377-orb)"
            stroke="#C9A227"
            strokeWidth="3"
            style={{ filter: `drop-shadow(0 0 ${8 + alignedCount * 6}px rgba(255,209,84,${0.35 + alignedCount * 0.2}))`, transition: "filter .4s ease" }}
          />
          <ellipse cx="438" cy="248" rx="10" ry="6" fill="#FFFFFF" opacity="0.75" transform="rotate(-24 438 248)" />
        </svg>
      </div>

      {/* blaze glow behind the orb */}
      {blaze && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(ORB.x)}%`,
            top: `${pctY(ORB.y)}%`,
            width: "30%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,209,84,.4), rgba(255,209,84,0) 70%)",
            animation: "breathe 1.4s ease-in-out infinite",
            zIndex: 28,
          }}
          aria-hidden
        />
      )}

      {/* expanding glow rings */}
      {blaze &&
        [0, 1].map((k) => (
          <div
            key={k}
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(ORB.x)}%`,
              top: `${pctY(ORB.y)}%`,
              width: "17%",
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              border: "5px solid rgba(255,209,84,.8)",
              borderRadius: "50%",
              animation: `l377-ripple 1.1s ${k * 0.35}s ease-out infinite`,
              zIndex: 30,
            }}
            aria-hidden
          />
        ))}

      {/* prism sparkle rain */}
      {blaze &&
        PRISM_COLORS.map((c, i) => (
          <svg key={i} viewBox="0 0 14 14" className="pointer-events-none absolute z-30" style={{ left: `${24 + i * 10}%`, top: "10%", width: "1.9%", animation: `confetti-fall 1.7s ${i * 0.15}s ease-in forwards` }} aria-hidden>
            <path d="M7 1 L12 7 L7 13 L2 7 Z" fill={c} stroke="#C9A227" strokeWidth="1" />
          </svg>
        ))}

      {/* the three crystal tap buttons */}
      {CRYSTALS.map((c, i) => (
        <div key={i} className="absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(c.y)}%`, width: "9.5%", transform: "translate(-50%, -50%)", zIndex: 10 }}>
          <button
            type="button"
            aria-label={fa ? c.fa : c.en}
            disabled={solved || done || blaze}
            onClick={() => tapCrystal(i)}
            className="relative block w-full rounded-full border-none bg-transparent p-0"
            style={{ cursor: solved || done || blaze ? "default" : "pointer", aspectRatio: "1 / 1", filter: !isAligned(i) && hintPulse > 0 && !done && !solved ? "drop-shadow(0 0 12px #FFD154)" : isAligned(i) ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined }}
          >
            {/* static socket plate */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 block w-full" aria-hidden>
              <circle cx="50" cy="50" r="46" fill="rgba(10,32,34,.6)" stroke="#3D6B62" strokeWidth="3" />
            </svg>
            {/* rotating gem */}
            <span className="relative block w-full" style={{ display: "block", transform: `rotate(${orient[i] * 90}deg)`, transition: "transform .35s cubic-bezier(.4,1.3,.6,1)" }}>
              <GemArt color={c.gem} dark={c.gemDark} />
            </span>
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#DFF2EC]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "نور کریستال‌ها کامل شد!"
              : "The crystal light is complete!"
            : alignedCount === 2
              ? fa
                ? "فقط یک کریستال مانده! آن را هم به سوی گوی بچرخان."
                : "Just one crystal left! Rotate it toward the orb too."
              : fa
                ? "سه کریستال باید نور یکسانی داشته باشند؛ بچرخان تا پرتوها به گوی مرکزی برسند!"
                : "The three crystals must match their light; rotate them until the beams reach the center orb!"}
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
            <span className="text-sm font-black">{fa ? "نور کریستال‌ها کامل شد! 💎✨" : "The crystal light is complete! 💎✨"}</span>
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

/* faceted gem with a gold direction marker */
function GemArt({ color, dark }: { color: string; dark: string }) {
  return (
    <svg viewBox="0 0 100 100" className="block w-full" aria-hidden>
      <g transform="translate(50 50)">
        <polygon points="0,-28 24,-8 14,26 -14,26 -24,-8" fill={color} stroke={dark} strokeWidth="4" strokeLinejoin="round" />
        <path d="M 0 -28 L 0 26" stroke={dark} strokeWidth="2" opacity="0.5" fill="none" />
        <path d="M -24 -8 L 24 -8" stroke={dark} strokeWidth="2" opacity="0.5" fill="none" />
        <path d="M -10 -16 Q -3 -20 4 -16" stroke="#FFFFFF" strokeWidth="3" opacity="0.7" fill="none" strokeLinecap="round" />
        <circle cx="0" cy="-34" r="5" fill="#FFE082" stroke="#C9A227" strokeWidth="2" />
      </g>
    </svg>
  );
}
