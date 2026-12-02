"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 412 — The Thief's Shadow. DOCX: «کدام سایه متعلق به دزد       */
/* است؟» / «سایه‌ای را انتخاب کن که با شکل کلاه و کیف یکی از مظنون‌ها   */
/* مطابقت دارد.» / "Which shadow belongs to the thief?" / "Pick the    */
/* shadow that matches the hat and bag of one of the suspects."        */
/* Mechanic: Shadow Silhouette Suspect Match (easy). A lineup under a  */
/* warm spotlight: TOP three suspects at (180,170), (450,170),         */
/* (720,170) — suspect A wears a round WIDE-BRIM hat and carries a     */
/* HANDBAG (the match), suspect B wears a pointed cap + backpack,      */
/* suspect C wears a beret with no bag. BOTTOM on the floor: three     */
/* dark silhouettes at (180,358), (450,358), (720,358): shadow 1 =     */
/* round hat + handbag (under A), shadow 2 = pointed cap + backpack,   */
/* shadow 3 = beret, no bag. Tapping shadow 1 → solved: the            */
/* silhouette lights up into suspect A's colored mini, suspect A hops  */
/* happily, sfx.chime → sparkle → fanfare → pill + confetti →          */
/* onSolved ≈2s. Tapping shadow 2/3 → rate-limited mistake «این سایه   */
/* کلاه و کیف او را ندارد!» + silhouette shake. hintPulse pulses       */
/* suspect A and shadow 1 with gold glow.                              */
/* KEY COORDS: suspects (180,170)/(450,170)/(720,170); shadows         */
/* (180,358)/(450,358)/(720,358); target shadow (180,358).             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#7FCB8F", "#C9A227"];
const SUSPECTS = [
  { x: 180, fa: "مظنون با کلاه گرد و کیف دستی", en: "suspect with round hat and handbag" },
  { x: 450, fa: "مظنون با کلاه نوک‌تیز و کوله‌پشتی", en: "suspect with pointed cap and backpack" },
  { x: 720, fa: "مظنون با کلاه برداری", en: "suspect with a beret" },
];
const SHADOWS = [
  { x: 180, y: 358, fa: "سایهٔ شمارهٔ یک", en: "shadow one" },
  { x: 450, y: 358, fa: "سایهٔ شمارهٔ دو", en: "shadow two" },
  { x: 720, y: 358, fa: "سایهٔ شمارهٔ سه", en: "shadow three" },
];
const TARGET = 0;

function SuspectAArt() {
  return (
    <svg viewBox="0 0 140 160" className="block w-full" aria-hidden>
      {/* body */}
      <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="3.5" />
      <path d="M 48 86 Q 38 100 42 112" stroke="#5D4037" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M 48 86 Q 38 100 42 112" stroke="#6D4C41" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M 58 140 L 58 152 M 82 140 L 82 152" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + round wide-brim hat */}
      <circle cx="70" cy="50" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <ellipse cx="70" cy="32" rx="40" ry="11" fill="#C9A96E" stroke="#8D6E63" strokeWidth="3" />
      <path d="M 52 30 Q 54 12 70 12 Q 86 12 88 30 Z" fill="#D9B87F" stroke="#8D6E63" strokeWidth="3" />
      <rect x="54" y="23" width="32" height="6" rx="3" fill="#B05A3C" />
      {/* face */}
      <circle cx="63" cy="48" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="48" r="2.6" fill="#4E342E" />
      <path d="M 64 56 Q 70 61 76 56" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
      {/* handbag on the arm */}
      <path d="M 92 84 Q 106 92 106 106" stroke="#5D4037" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M 92 84 Q 106 92 106 106" stroke="#6D4C41" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M 98 106 Q 108 99 116 106" stroke="#5D4037" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="94" y="104" width="26" height="19" rx="6" fill="#D76A4A" stroke="#B05A3C" strokeWidth="3" />
      <circle cx="107" cy="112" r="2.6" fill="#FFD154" stroke="#C9A227" strokeWidth="1" />
    </svg>
  );
}

function SuspectBArt() {
  return (
    <svg viewBox="0 0 140 160" className="block w-full" aria-hidden>
      {/* backpack on the back */}
      <rect x="88" y="80" width="28" height="38" rx="10" fill="#7FCB8F" stroke="#4E9455" strokeWidth="3" />
      <rect x="94" y="88" width="16" height="11" rx="4" fill="#4E9455" opacity=".6" />
      {/* body */}
      <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" fill="#E8A26B" stroke="#C98A54" strokeWidth="3.5" />
      <path d="M 48 86 Q 38 100 42 112" stroke="#C98A54" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M 48 86 Q 38 100 42 112" stroke="#E8A26B" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M 58 140 L 58 152 M 82 140 L 82 152" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + pointed cap */}
      <circle cx="70" cy="50" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <path d="M 50 32 L 70 6 L 90 32 Z" fill="#4E9455" stroke="#3E7A45" strokeWidth="3" strokeLinejoin="round" />
      <rect x="50" y="27" width="40" height="8" rx="4" fill="#3E7A45" />
      <circle cx="70" cy="8" r="3" fill="#FFD154" />
      {/* face */}
      <circle cx="63" cy="48" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="48" r="2.6" fill="#4E342E" />
      <path d="M 64 56 Q 70 61 76 56" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
    </svg>
  );
}

function SuspectCArt() {
  return (
    <svg viewBox="0 0 140 160" className="block w-full" aria-hidden>
      {/* body */}
      <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" fill="#7EA8D8" stroke="#587FA6" strokeWidth="3.5" />
      <path d="M 48 86 Q 38 100 42 112" stroke="#587FA6" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M 58 140 L 58 152 M 82 140 L 82 152" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + beret, no bag */}
      <circle cx="70" cy="50" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <ellipse cx="60" cy="30" rx="24" ry="11" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3" transform="rotate(-6 60 30)" />
      <circle cx="60" cy="20" r="3" fill="#7B1FA2" />
      {/* face */}
      <circle cx="63" cy="48" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="48" r="2.6" fill="#4E342E" />
      <path d="M 64 56 Q 70 61 76 56" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="54" r="3" fill="#F8BBD0" opacity=".85" />
    </svg>
  );
}

function ShadowArt({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 140 160" className="block h-full w-full" aria-hidden>
      <g fill="#3A3129" opacity=".95">
        {i === 0 && (
          <>
            <ellipse cx="70" cy="32" rx="40" ry="11" />
            <path d="M 52 30 Q 54 12 70 12 Q 86 12 88 30 Z" />
            <circle cx="70" cy="50" r="20" />
            <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" />
            <path d="M 92 84 Q 106 92 106 106 L 97 106 Q 97 92 88 86 Z" />
            <rect x="94" y="104" width="26" height="19" rx="6" />
          </>
        )}
        {i === 1 && (
          <>
            <path d="M 50 32 L 70 6 L 90 32 Z" />
            <circle cx="70" cy="50" r="20" />
            <rect x="88" y="80" width="28" height="38" rx="10" />
            <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" />
          </>
        )}
        {i === 2 && (
          <>
            <ellipse cx="60" cy="30" rx="24" ry="11" transform="rotate(-6 60 30)" />
            <circle cx="70" cy="50" r="20" />
            <path d="M 46 78 Q 40 120 50 140 L 90 140 Q 100 120 94 78 Q 70 70 46 78 Z" />
          </>
        )}
      </g>
    </svg>
  );
}

export default function Level412({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlSuspect = hintPulse > 0 && !done && !solved && !picked;
  const hlShadow = hintPulse > 0 && !done && !solved && !picked;

  function tapShadow(i: number) {
    if (solved || doneRef.current) return;
    if (i === TARGET) {
      doneRef.current = true;
      setPicked(true);
      onProgress(1);
      sfx.chime();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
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
      fa: "این سایه کلاه و کیف او را ندارد!",
      en: "That shadow lacks the hat and bag!",
    });
  }

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l412-no { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l412-hop { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-12px); } }
        @keyframes l412-hint { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l412-lit { 0% { transform: scale(.5); opacity: 0; } 55% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l412-spark { 0% { transform: translate(-50%,-50%) scale(.2) rotate(-30deg); opacity: 0; } 60% { transform: translate(-50%,-50%) scale(1.2) rotate(15deg); opacity: 1; } 100% { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: .95; } }
      `}</style>

      {/* lineup scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="6" />
          {/* bunting */}
          <line x1="40" y1="46" x2="860" y2="46" stroke="#B98E5A" strokeWidth="3" />
          {[
            { x: 110, c: "#FFD154" },
            { x: 260, c: "#F48FB1" },
            { x: 410, c: "#7FCB8F" },
            { x: 560, c: "#7EA8D8" },
            { x: 710, c: "#FFD154" },
          ].map((f, k) => (
            <path key={`fl${k}`} d={`M ${f.x} 46 L ${f.x + 28} 46 L ${f.x + 14} 72 Z`} fill={f.c} stroke="#C9A227" strokeWidth="2" />
          ))}
          {/* floor */}
          <rect x="25" y="300" width="850" height="135" rx="28" fill="#E3C9A0" />
          {[130, 250, 370, 490, 610, 730, 850].map((x) => (
            <line key={x} x1={x} y1="308" x2={x} y2="428" stroke="#CBA96E" strokeWidth="3" />
          ))}
          <line x1="25" y1="300" x2="875" y2="300" stroke="#B98E5A" strokeWidth="5" />
          {/* spotlight cone */}
          <polygon points="410,26 490,26 655,296 245,296" fill="rgba(255,226,140,.28)" />
          <ellipse cx="180" cy="165" rx="66" ry="80" fill="rgba(255,226,140,.3)" />
          <ellipse cx="450" cy="165" rx="66" ry="80" fill="rgba(255,226,140,.3)" />
          <ellipse cx="720" cy="165" rx="66" ry="80" fill="rgba(255,226,140,.3)" />
          {/* floor pools under shadows */}
          <ellipse cx="180" cy="428" rx="58" ry="9" fill="rgba(58,49,41,.2)" />
          <ellipse cx="450" cy="428" rx="58" ry="9" fill="rgba(58,49,41,.2)" />
          <ellipse cx="720" cy="428" rx="58" ry="9" fill="rgba(58,49,41,.2)" />
        </svg>
      </div>

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div
          key={`sp${i}`}
          className="absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(170)}%`, width: "16%", minWidth: 118, transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          <div
            style={{
              animation: picked && i === TARGET ? "l412-hop .6s ease-in-out 3" : undefined,
              filter: hlSuspect && i === TARGET ? undefined : "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
            }}
          >
            <div style={hlSuspect && i === TARGET ? { animation: "l412-hint 1s ease-in-out infinite", border: "4px dashed #FFD154", borderRadius: 18 } : undefined}>
              {i === 0 && <SuspectAArt />}
              {i === 1 && <SuspectBArt />}
              {i === 2 && <SuspectCArt />}
            </div>
          </div>
        </div>
      ))}

      {/* the three shadow silhouettes on the floor */}
      {SHADOWS.map((sh, i) => (
        <div
          key={`sh${i}`}
          className="absolute"
          style={{ left: `${pctX(sh.x)}%`, top: `${pctY(sh.y)}%`, width: "15%", minWidth: 108, aspectRatio: "140 / 160", transform: "translate(-50%, -50%)", zIndex: 14 }}
        >
          <button
            type="button"
            aria-label={fa ? sh.fa : sh.en}
            onClick={() => tapShadow(i)}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer", opacity: picked && i === TARGET ? 0.18 : 1, transition: "opacity .6s" }}
          >
            <div
              style={{
                animation: shakeIdx === i ? "l412-no .5s ease both" : undefined,
                border: hlShadow && i === TARGET ? "4px dashed #FFD154" : undefined,
                borderRadius: 18,
              }}
            >
              <div style={hlShadow && i === TARGET ? { animation: "l412-hint 1s ease-in-out infinite" } : undefined}>
                <ShadowArt i={i} />
              </div>
            </div>
          </button>
        </div>
      ))}

      {/* shadow 1 lights up into suspect A's colors */}
      {picked && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(SHADOWS[TARGET].x)}%`,
            top: `${pctY(SHADOWS[TARGET].y)}%`,
            width: "15%",
            minWidth: 108,
            aspectRatio: "140 / 160",
            transform: "translate(-50%, -50%)",
            zIndex: 18,
            filter: "drop-shadow(0 0 14px rgba(255,209,84,.95))",
            animation: "l412-lit .55s ease both",
          }}
          aria-hidden
        >
          <SuspectAArt />
        </div>
      )}

      {/* sparkles on the lit shadow */}
      {picked && !done && (
        <>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute z-20 w-[2.8%] min-w-[20px]" style={{ left: `${pctX(130)}%`, top: `${pctY(300)}%`, transform: "translate(-50%, -50%)", animation: "l412-spark .5s .05s ease both" }} aria-hidden>
            <path d="M 12 1 L 14.2 8.2 L 22 10 L 14.2 11.8 L 12 19 L 9.8 11.8 L 2 10 L 9.8 8.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
          </svg>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute z-20 w-[2.8%] min-w-[20px]" style={{ left: `${pctX(232)}%`, top: `${pctY(306)}%`, transform: "translate(-50%, -50%)", animation: "l412-spark .5s .2s ease both" }} aria-hidden>
            <path d="M 12 1 L 14.2 8.2 L 22 10 L 14.2 11.8 L 12 19 L 9.8 11.8 L 2 10 L 9.8 8.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
          </svg>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute z-20 w-[2.8%] min-w-[20px]" style={{ left: `${pctX(182)}%`, top: `${pctY(262)}%`, transform: "translate(-50%, -50%)", animation: "l412-spark .5s .35s ease both" }} aria-hidden>
            <path d="M 12 1 L 14.2 8.2 L 22 10 L 14.2 11.8 L 12 19 L 9.8 11.8 L 2 10 L 9.8 8.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
          </svg>
        </>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "دزد پیدا شد! کلاه گرد و کیف دستی داشت 🕵️✨"
              : "Found the thief! The round hat and handbag gave it away 🕵️✨"
            : picked
              ? fa
                ? "آفرین! سایه رنگ گرفت و دزد را لو داد."
                : "Great! The shadow lit up and revealed the thief."
              : fa
                ? "کدام سایه متعلق به دزد است؟ کلاه و کیف را مقایسه کن!"
                : "Which shadow belongs to the thief? Compare the hat and the bag!"}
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
              {fa ? "دزد پیدا شد! 🕵️✨" : "The thief is found! 🕵️✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
