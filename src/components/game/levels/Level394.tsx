"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 394 — The Mirror Gate. DOCX: «کدام دروازه به دنیای واقعی       */
/* می‌رسد؟» / "Which gate leads to the real world?"                    */
/* Mechanic: Gate Reflection Spot Choice (medium). A stone portal hall  */
/* (dark warm gray-brown panel #3E2E26) with THREE tall arched gates    */
/* side by side, each shimmering silver-gray. INSIDE each gate an       */
/* animated reflection: gate A shows a DREAM world upside-down (trees   */
/* growing downward, purple sky, inverted clouds), gate B shows the     */
/* REAL world (bright warm sky, upright tree, kawaii sun, green grass), */
/* gate C another dream (floating fish in the sky, sleepy moon). The    */
/* player TAPS the gate whose reflection is upright: tapping B → the    */
/* gate glows warm gold, sparkles, stepping stones light up into it,    */
/* sfx.sparkle → chime → fanfare, onProgress(1), onSolved after ~2s.    */
/* Tapping A or C → the gate shakes + briefly shows its inverted        */
/* content more clearly, sfx.fail + rate-limited onMistake «این دروازه  */
/* به جهان رؤیایی معکوس می‌رود!». Local keyframes l394-shimmer /        */
/* l394-shake / l394-hint. hintPulse gives the middle gate a dashed     */
/* gold outline + gentle scale pulse.                                   */
/* DIFFERS from Level359 (shadow door pick) and L398: observation of    */
/* mirrored/inverted content inside 3 gates, tap-only.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const GATE_X = [215, 450, 685];
const GATE_Y = 222;
const SKY = ["#5E4470", "#FFE9B8", "#3E3150"];
const GATE_FA = ["دروازهٔ رؤیای چپ", "دروازهٔ میانی", "دروازهٔ رؤیای راست"];
const GATE_EN = ["left dream gate", "middle gate", "right dream gate"];
const CONFETTI_COLORS = ["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"];

function GateArt({ i, lit, flash }: { i: number; lit: boolean; flash: boolean }) {
  const arch = "M 12 250 L 12 88 Q 12 12 85 12 Q 158 12 158 88 L 158 250 Z";
  const frame = i === 1 && lit ? "#FFD154" : "#A99D8C";
  return (
    <svg viewBox="0 0 170 250" className="block h-full w-full" aria-hidden>
      <defs>
        <clipPath id={`l394-clip${i}`}>
          <path d={arch} />
        </clipPath>
      </defs>
      <path d={arch} fill={SKY[i]} />
      <g clipPath={`url(#l394-clip${i})`} style={{ opacity: flash ? 1 : 0.88, transition: "opacity .35s ease" }}>
        {i === 0 && (
          <g>
            {/* upside-down dream: ground on top, trees growing downward */}
            <rect x="0" y="0" width="170" height="48" fill="#55705A" />
            <line x1="48" y1="46" x2="48" y2="118" stroke="#4E3A2C" strokeWidth="8" strokeLinecap="round" />
            <circle cx="48" cy="142" r="24" fill="#6B8F6B" stroke="#55734F" strokeWidth="3" />
            <line x1="118" y1="46" x2="118" y2="106" stroke="#4E3A2C" strokeWidth="7" strokeLinecap="round" />
            <circle cx="118" cy="126" r="19" fill="#6B8F6B" stroke="#55734F" strokeWidth="3" />
            <circle cx="85" cy="56" r="5" fill="#E48FB9" />
            <circle cx="28" cy="62" r="4" fill="#E48FB9" />
            <circle cx="142" cy="62" r="4" fill="#E48FB9" />
            <ellipse cx="44" cy="212" rx="26" ry="9" fill="#B9A8D6" />
            <ellipse cx="120" cy="196" rx="22" ry="8" fill="#B9A8D6" />
            <circle cx="85" cy="228" r="12" fill="#D9C8E8" />
          </g>
        )}
        {i === 1 && (
          <g>
            {/* the real world: warm sky, kawaii sun, upright tree, grass */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={`ry${a}`} x1="85" y1="54" x2="85" y2="30" stroke="#F0C04A" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 85 54)`} />
            ))}
            <circle cx="85" cy="54" r="21" fill="#FFD54F" stroke="#E8B93E" strokeWidth="3" />
            <circle cx="78" cy="50" r="2.6" fill="#7A5A2E" />
            <circle cx="92" cy="50" r="2.6" fill="#7A5A2E" />
            <path d="M 79 58 Q 85 63 91 58" stroke="#7A5A2E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <rect x="79" y="142" width="12" height="76" rx="5" fill="#8D6E63" stroke="#6D4C41" strokeWidth="2.5" />
            <circle cx="85" cy="132" r="26" fill="#66BB6A" stroke="#4E9455" strokeWidth="2.5" />
            <circle cx="64" cy="144" r="15" fill="#81C784" stroke="#4E9455" strokeWidth="2.5" />
            <circle cx="106" cy="144" r="15" fill="#81C784" stroke="#4E9455" strokeWidth="2.5" />
            <rect x="0" y="214" width="170" height="36" fill="#7FCB8F" />
            <rect x="0" y="214" width="170" height="6" fill="#66B878" />
            <circle cx="40" cy="238" r="3.5" fill="#F48FB1" />
            <circle cx="130" cy="242" r="3.5" fill="#EF9A8E" />
          </g>
        )}
        {i === 2 && (
          <g>
            {/* upside-down dream: floating fish, sleepy moon, inverted sea above */}
            <path d="M 16 20 Q 32 12 48 20 Q 64 28 80 20 Q 96 12 112 20 Q 128 28 144 20" stroke="#7A5C8F" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="85" cy="58" r="20" fill="#FFF3C4" />
            <circle cx="95" cy="50" r="16" fill={SKY[2]} />
            <path d="M 76 58 Q 80 62 84 58" stroke="#8A6D3B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 80 66 Q 84 69 88 66" stroke="#8A6D3B" strokeWidth="2" fill="none" strokeLinecap="round" />
            <ellipse cx="52" cy="152" rx="17" ry="10" fill="#F09A8E" stroke="#C96F62" strokeWidth="2.5" />
            <path d="M 35 152 L 24 138 L 24 166 Z" fill="#F09A8E" stroke="#C96F62" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="58" cy="156" r="2.6" fill="#4E342E" />
            <ellipse cx="118" cy="188" rx="14" ry="8" fill="#F0B08E" stroke="#C98F62" strokeWidth="2.5" />
            <path d="M 104 188 L 95 177 L 95 199 Z" fill="#F0B08E" stroke="#C98F62" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="123" cy="191" r="2.2" fill="#4E342E" />
            {[
              { x: 30, y: 100 },
              { x: 140, y: 90 },
              { x: 52, y: 220 },
              { x: 128, y: 120 },
            ].map((s, k) => (
              <path key={`st${k}`} d={`M ${s.x} ${s.y - 4} L ${s.x + 1.4} ${s.y - 1.4} L ${s.x + 4} ${s.y} L ${s.x + 1.4} ${s.y + 1.4} L ${s.x} ${s.y + 4} L ${s.x - 1.4} ${s.y + 1.4} L ${s.x - 4} ${s.y} L ${s.x - 1.4} ${s.y - 1.4} Z`} fill="#E8DFC8" opacity="0.9" />
            ))}
          </g>
        )}
        {/* flash overlay: the picked dream gate shows its inverted content more clearly */}
        <rect x="0" y="0" width="170" height="250" fill="#6B4E8A" opacity={flash && i !== 1 ? 0.3 : 0} style={{ transition: "opacity .35s ease" }} />
      </g>
      {/* shimmering glass sheen */}
      <path d={arch} fill="#F0EBF7" style={{ animation: `l394-shimmer 2.4s ${i * 0.45}s ease-in-out infinite` }} />
      {/* stone frame */}
      <path d={arch} fill="none" stroke={frame} strokeWidth="8" strokeLinejoin="round" />
      <rect x="4" y="242" width="162" height="8" rx="4" fill="#8A7668" />
      {i === 1 && lit && (
        <g>
          {[{ x: 55, y: 80 }, { x: 118, y: 120 }, { x: 70, y: 180 }].map((p, k) => (
            <path key={`sp${k}`} d={`M ${p.x} ${p.y - 7} L ${p.x + 2} ${p.y - 2} L ${p.x + 7} ${p.y} L ${p.x + 2} ${p.y + 2} L ${p.x} ${p.y + 7} L ${p.x - 2} ${p.y + 2} L ${p.x - 7} ${p.y} L ${p.x - 2} ${p.y - 2} Z`} fill="#FFE082" style={{ animation: `pop-in .45s ${0.15 + k * 0.18}s ease both` }} />
          ))}
        </g>
      )}
    </svg>
  );
}

export default function Level394({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
  const [wrongPick, setWrongPick] = useState<{ i: number; t: number } | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlMid = hintPulse > 0 && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.chime(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  function pickGate(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      winSeq();
      return;
    }
    /* wrong dream gate: it shakes and briefly reveals its inverted world */
    setWrongPick({ i, t: Date.now() });
    timers.current.push(setTimeout(() => setWrongPick(null), 1200));
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) {
      sfx.whoosh();
      return;
    }
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "این دروازه به جهان رؤیایی معکوس می‌رود!",
      en: "This gate leads to the upside-down dream world!",
    });
  }

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l394-shimmer { 0%, 100% { opacity: .08; } 50% { opacity: .3; } }
        @keyframes l394-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(4px); } }
        @keyframes l394-hint { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.045); } }
      `}</style>

      {/* stone portal hall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#3E2E26" stroke="#2A1D16" strokeWidth="6" />
          <rect x="42" y="42" width="816" height="376" rx="20" fill="none" stroke="#54403A" strokeWidth="3" opacity="0.8" />
          {/* stone brick hints */}
          <g stroke="#4A3830" strokeWidth="2.5" opacity="0.55">
            {[120, 190, 260, 330].map((y) => (
              <line key={`h${y}`} x1="40" y1={y} x2="860" y2={y} />
            ))}
            {[190, 320, 450, 580, 710].map((x) => (
              <line key={`a${x}`} x1={x} y1="120" x2={x} y2="190" />
            ))}
            {[125, 255, 385, 515, 645, 775].map((x) => (
              <line key={`b${x}`} x1={x} y1="190" x2={x} y2="260" />
            ))}
            {[190, 320, 450, 580, 710].map((x) => (
              <line key={`c${x}`} x1={x} y1="260" x2={x} y2="330" />
            ))}
          </g>
          {/* warm torches on both walls */}
          {[60, 840].map((x) => (
            <g key={`t${x}`}>
              <rect x={x - 6} y="150" width="12" height="26" rx="5" fill="#4E342E" />
              <g style={{ animation: "breathe .9s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                <path d={`M ${x} 152 Q ${x + 9} 140 ${x} 126 Q ${x - 9} 140 ${x} 152 Z`} fill="#FFB300" stroke="#EF6C00" strokeWidth="2" />
              </g>
            </g>
          ))}
          {/* floor */}
          <rect x="40" y="396" width="820" height="40" fill="#33261E" />
          <rect x="40" y="396" width="820" height="6" fill="#2A1D16" />
          <g stroke="#2A1D16" strokeWidth="2.5" opacity="0.7">
            {[150, 300, 450, 600, 750].map((x) => (
              <line key={`f${x}`} x1={x} y1="402" x2={x} y2="436" />
            ))}
          </g>
          {/* stepping stones light up INTO the real gate */}
          {done &&
            [416, 396, 376, 358].map((y, k) => (
              <ellipse
                key={`stn${k}`}
                cx="450"
                cy={y}
                rx="20"
                ry="9"
                fill="#E8C878"
                stroke="#C9A227"
                strokeWidth="3"
                style={{ animation: `pop-in .4s ${k * 0.18}s ease both`, filter: "drop-shadow(0 0 8px rgba(255,209,84,.9))" }}
              />
            ))}
        </svg>
      </div>

      {/* the three arched gates */}
      {GATE_X.map((gx, i) => (
        <div
          key={`gate${i}`}
          className="absolute"
          style={{ left: `${pctX(gx)}%`, top: `${pctY(GATE_Y)}%`, width: "20%", minWidth: 132, aspectRatio: "170 / 250", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          <button
            type="button"
            aria-label={fa ? GATE_FA[i] : GATE_EN[i]}
            disabled={solved || done}
            onClick={() => pickGate(i)}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{
              cursor: solved || done ? "default" : "pointer",
              borderRadius: 26,
              border: hlMid && i === 1 ? "4px dashed #FFD154" : undefined,
              filter: i === 1 && done ? "drop-shadow(0 0 16px rgba(255,209,84,.95))" : undefined,
            }}
          >
            <div
              key={`sh${i}-${wrongPick && wrongPick.i === i ? wrongPick.t : 0}`}
              style={{ height: "100%", width: "100%", animation: wrongPick && wrongPick.i === i ? "l394-shake .5s ease-in-out" : undefined }}
            >
              <div style={{ height: "100%", width: "100%", animation: hlMid && i === 1 ? "l394-hint 1s ease-in-out infinite" : undefined }}>
                <GateArt i={i} lit={done} flash={!!wrongPick && wrongPick.i === i} />
              </div>
            </div>
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "دروازهٔ واقعی باز شد!"
              : "The real gate is open!"
            : fa
              ? "کدام دروازه به دنیای واقعی می‌رسد؟ انعکاس‌ها را خوب نگاه کن!"
              : "Which gate reaches the real world? Look closely at the reflections!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2E1F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازهٔ واقعی باز شد!" : "The real gate is open!"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
