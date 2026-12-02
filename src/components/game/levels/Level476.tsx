"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 476 — The Reversed Gate («دروازهٔ وارونه») — World 50.         */
/* DOCX question: «کدام دروازه به جهان موازی راه دارد؟» /                */
/* "Which gate leads to the parallel world?"                            */
/* DOCX solution: «دروازه‌ای را انتخاب کن که انعکاس اشیا در آن برعکس     */
/* است.» / "Pick the gate whose reflection of the objects is reversed." */
/* Mechanic: Reflection-Flip Gate Pick (medium).                        */
/* SCENE: three glowing portal arches at (220,250)/(450,250)/(680,250), */
/* each ~26% wide, soft purple/violet bodies with inner glow; a thin    */
/* dashed mirror-line crosses each arch middle. ABOVE the line sits an  */
/* object, BELOW it its reflection: gate 1 heart → IDENTICAL un-flipped */
/* copy (wrong); gate 2 (CORRECT) waving flag on a pole → truly         */
/* horizontally mirrored reflection (pole flips side, flag waves the    */
/* other way); gate 3 arrow pointing right → un-flipped copy (wrong).   */
/* INTERACTION: click gate 2 → portal swirls, sparkles, badge           */
/* «به جهان موازی خوش آمدی!» / "Welcome to the parallel world!" → win.  */
/* Wrong gate → shakes, throttled onMistake + toast                     */
/* «بازتاب این دروازه معکوس نیست!».                                     */
/* hintPulse: 1→glow all three arches · 2→glow the reflection zones     */
/* (lower halves) · 3→glow ONLY gate 2.                                 */
/* KEY LAYOUT: gates (220/450/680, 250) · mirror line mid-arch.         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const GATES: { x: number; tint: string; deep: string; objFa: string; objEn: string }[] = [
  { x: 220, tint: "#E7C7F0", deep: "#A66BC0", objFa: "قلب", objEn: "heart" },
  { x: 450, tint: "#DCA8EC", deep: "#8E4FB0", objFa: "پرچم", objEn: "flag" },
  { x: 680, tint: "#E7C7F0", deep: "#A66BC0", objFa: "پیکان", objEn: "arrow" },
];

function starPath(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* portal arch body with inner glow + faint rotating swirl arcs */
function ArchArt({ tint, deep, bright }: { tint: string; deep: string; bright: boolean }) {
  return (
    <svg viewBox="0 0 240 230" className="absolute inset-0 h-full w-full" aria-hidden>
      <ellipse cx="120" cy="216" rx="92" ry="10" fill="#1A1A2E" opacity="0.3" />
      <path d="M 24 222 L 24 96 Q 24 20 120 20 Q 216 20 216 96 L 216 222 Z" fill={tint} stroke={deep} strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="120" cy="122" rx="78" ry="84" fill="#F7EAFB" opacity="0.5" />
      <g
        style={{
          transformBox: "view-box",
          transformOrigin: "120px 122px",
          animation: `l476-swirl ${bright ? "1.6" : "3.2"}s linear infinite`,
          opacity: bright ? 0.9 : 0.22,
          transition: "opacity .4s ease",
        }}
      >
        <path d="M 120 46 A 62 62 0 0 1 176 106" fill="none" stroke="#B76ECB" strokeWidth="10" strokeLinecap="round" />
        <path d="M 170 168 A 62 62 0 0 1 76 170" fill="none" stroke="#B76ECB" strokeWidth="8" strokeLinecap="round" />
        <path d="M 70 84 A 58 58 0 0 1 118 52" fill="none" stroke="#DCA8EC" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M 24 222 L 24 96 Q 24 20 120 20 Q 216 20 216 96 L 216 222" fill="none" stroke={deep} strokeWidth="6" strokeLinejoin="round" opacity="0.9" />
    </svg>
  );
}

/* object zone arts (drawn for a 240×92 viewBox) */
function HeartArt() {
  return (
    <svg viewBox="0 0 240 92" className="block h-full w-full" aria-hidden>
      <path d="M 120 66 C 96 46 84 34 88 22 C 92 10 110 10 120 24 C 130 10 148 10 152 22 C 156 34 144 46 120 66 Z" fill="#F48FB1" stroke="#C25E7E" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 96 24 Q 100 18 108 18" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function FlagArt() {
  return (
    <svg viewBox="0 0 240 92" className="block h-full w-full" aria-hidden>
      <circle cx="88" cy="12" r="4.5" fill="#E8A832" stroke="#C98A3E" strokeWidth="2" />
      <line x1="88" y1="14" x2="88" y2="80" stroke="#8A5A38" strokeWidth="5" strokeLinecap="round" />
      <path d="M 92 18 C 112 8 134 10 168 16 L 162 42 C 134 36 112 38 92 44 Z" fill="#7CB56B" stroke="#4E7E43" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 100 28 Q 118 24 138 26 M 104 36 Q 122 32 146 34" fill="none" stroke="#4E7E43" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function ArrowArt() {
  return (
    <svg viewBox="0 0 240 92" className="block h-full w-full" aria-hidden>
      <line x1="62" y1="46" x2="158" y2="46" stroke="#E8654F" strokeWidth="9" strokeLinecap="round" />
      <path d="M 178 46 L 150 30 L 150 62 Z" fill="#E8654F" stroke="#B54A38" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 62 46 L 74 36 M 62 46 L 74 56" stroke="#B54A38" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function ObjectArt({ gate }: { gate: number }) {
  if (gate === 0) return <HeartArt />;
  if (gate === 1) return <FlagArt />;
  return <ArrowArt />;
}

export default function Level476({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeGate, setShakeGate] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const winRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function tapGate(i: number) {
    if (solved || winRef.current || celebrate) return;
    if (i === 1) {
      /* the reversed gate — welcome to the parallel world */
      sfx.whoosh();
      winSequence();
      return;
    }
    setShakeGate(i);
    timers.current.push(window.setTimeout(() => setShakeGate(null), 550));
    wrong({ fa: "بازتاب این دروازه معکوس نیست!", en: "This gate's reflection is not reversed!" });
  }

  const frozen = solved || celebrate;
  const hlAll = !frozen && hintPulse === 1;
  const hlRefl = !frozen && hintPulse === 2;
  const hlGate2 = !frozen && hintPulse === 3;

  return (
    <Scene bg="#2A2148">
      <style>{`
        @keyframes l476-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); transform: scale(1); } 50% { filter: drop-shadow(0 0 10px #FFD154); transform: scale(1.05); } }
        @keyframes l476-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(206,147,216,.7)); } 50% { filter: drop-shadow(0 0 16px #CE93D8); } }
        @keyframes l476-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
        @keyframes l476-swirl { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l476-twinkle { from { opacity: .25; transform: scale(.7); } to { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* scenery: starry cosmos behind the portals */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#33295B" stroke="#8E76B8" strokeWidth="7" />
          {(
            [
              [120, 80, 5],
              [330, 60, 4],
              [560, 90, 5],
              [790, 70, 4],
              [70, 300, 4],
              [850, 320, 5],
              [250, 400, 4],
              [650, 410, 4],
              [450, 55, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#C9B8E8" style={{ animation: `l476-twinkle ${1.3 + (si % 3) * 0.4}s ease-in-out ${(si % 4) * 0.3}s infinite alternate` }} />
          ))}
          {/* parallel-world dotted horizon */}
          <line x1="60" y1="380" x2="840" y2="380" stroke="#8E76B8" strokeWidth="3" strokeDasharray="4 10" opacity="0.7" />
        </svg>
      </div>

      {/* three portal gates */}
      {GATES.map((g, i) => {
        const innerAnim = shakeGate === i ? "l476-shake .45s ease" : hlGate2 && i === 1 ? `l476-hint 1.1s ease-in-out ${hintPulse}` : hlAll ? `l476-hint 1.1s ease-in-out ${hintPulse}` : celebrate && i === 1 ? "l476-glow 1.3s ease-in-out infinite" : undefined;
        return (
          <div
            key={`gt${i}`}
            className="absolute"
            role={frozen ? undefined : "button"}
            aria-label={fa ? `دروازهٔ ${g.objFa}` : `gate of the ${g.objEn}`}
            onClick={() => tapGate(i)}
            style={{
              left: `${pctX(g.x)}%`,
              top: `${pctY(250)}%`,
              width: "26%",
              minWidth: 190,
              aspectRatio: "240 / 230",
              transform: "translate(-50%, -50%)",
              zIndex: 14 + i,
              cursor: frozen ? "default" : "pointer",
            }}
          >
            <div style={{ width: "100%", height: "100%", position: "relative", animation: innerAnim, filter: "drop-shadow(0 0 8px rgba(206,147,216,.45))" }}>
              <ArchArt tint={g.tint} deep={g.deep} bright={celebrate && i === 1} />

              {/* object above the mirror line */}
              <div className="absolute" style={{ left: "10%", width: "80%", top: "6%", height: "40%" }}>
                <ObjectArt gate={i} />
              </div>

              {/* reflection below the line — gate 2 (flag) is truly mirrored */}
              <div
                className="absolute"
                style={{
                  left: "10%",
                  width: "80%",
                  top: "52%",
                  height: "40%",
                  opacity: 0.55,
                  transform: i === 1 ? "scaleX(-1)" : undefined,
                  animation: hlRefl ? `l476-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                }}
              >
                <ObjectArt gate={i} />
              </div>

              {/* thin mirror line */}
              <div className="absolute" style={{ left: "8%", right: "8%", top: "48.5%", borderTop: `3px dashed ${g.deep}`, opacity: 0.85 }} aria-hidden />

              {/* win sparkles on the correct gate */}
              {celebrate && i === 1 &&
                [0, 1, 2, 3, 4, 5].map((k) => (
                  <svg
                    key={`sw${k}`}
                    viewBox="0 0 16 16"
                    className="pointer-events-none absolute"
                    style={{
                      width: "9%",
                      left: `${k % 2 === 0 ? -6 : 96}%`,
                      top: `${4 + Math.floor(k / 2) * 32}%`,
                      animation: `l476-twinkle ${0.9 + k * 0.12}s ease-in-out ${k * 0.1}s infinite alternate`,
                    }}
                    aria-hidden
                  >
                    <path d={starPath(8, 8, 6.5)} fill="#FFD154" stroke="#E8A832" strokeWidth="1" />
                  </svg>
                ))}
            </div>
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#EFE4FA]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دروازهٔ وارونه را پیدا کردم؛ انعکاس پرچم برعکس بود و به جهان موازی رسیدم."
              : "I found the reversed gate; the flag's reflection was mirrored and I reached the parallel world."
            : fa
              ? "کدام دروازه به جهان موازی راه دارد؟"
              : "Which gate leads to the parallel world?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "به جهان موازی خوش آمدی!" : "Welcome to the parallel world!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
