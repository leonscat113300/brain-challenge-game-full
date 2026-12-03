"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 574 — The More You Have («هرچه بیشتر، کمتر می‌بینی»). DOCX      */
/* (574): «استاد می‌گوید: هرچه بیشتر داشته باشی، کمتر می‌بینی. منظور    */
/* چیست؟» — a conceptual riddle whose answer is DARKNESS (the more of   */
/* it you have, the less you see).                                      */
/* Mechanic: Have-More-See-Less Riddle Pick (easy).                     */
/* SCENE: cozy dim study at dusk (#241D33 outer, #2E2745 room framed in */
/* purple). Decor: starlit window with crescent moon top-right, dark    */
/* bookshelf silhouette bottom-left, soft twinkling stars. The master   */
/* (round head, white beard, purple robe, l574-bob idle bob) speaks the */
/* riddle from a cream speech bubble («استاد می‌گوید:»). FOUR answer    */
/* cards at y≈380: عینک/Glasses, تاریکی/Darkness (correct), دود/Smoke,  */
/* نور/Light — each with its own flat inline-SVG icon.                  */
/* INTERACTION: first card tap → onProgress(.5) once (everTappedRef);   */
/* a wrong card wobbles (l574-shake) + wrong("این نیست! دوباره فکر      */
/* کن."); tapping «تاریکی» pops, gilds the card, and a dark veil with   */
/* staggered twinkling stars fades over the study (the room literally   */
/* goes dark!) while the master nods happily (l574-nod) → win.          */
/* hintPulse: the darkness card (l574-hint).                            */
/* DIFFERS from L560 truth-lie key drag and L572 mirror-beam routing:   */
/* a pure conceptual riddle pick — one tap on the abstract answer card, */
/* no dragging, no beam state machine, plus the veil-reveal payoff.     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CHIP_POS: React.CSSProperties = { left: 0, right: 0, margin: "0 auto", width: "fit-content" };
const CONFETTI_COLORS = ["#3A2E52", "#9575CD", "#FFD154", "#B39DDB"];

const THINK = { fa: "این نیست! دوباره فکر کن.", en: "Not this one! Think again." };

type CardId = "glasses" | "darkness" | "smoke" | "light";
const CORRECT: CardId = "darkness";

const CARDS: Array<{ id: CardId; x: number; fa: string; en: string; bg: string; stroke: string; word: string }> = [
  { id: "glasses", x: 140, fa: "عینک", en: "Glasses", bg: "#E8EAF0", stroke: "#B0BEC5", word: "#455A64" },
  { id: "darkness", x: 346, fa: "تاریکی", en: "Darkness", bg: "#3A2E52", stroke: "#9575CD", word: "#EFE9FF" },
  { id: "smoke", x: 553, fa: "دود", en: "Smoke", bg: "#EFEDE8", stroke: "#B0AFA6", word: "#5F5E56" },
  { id: "light", x: 760, fa: "نور", en: "Light", bg: "#FFF3CD", stroke: "#E0A62B", word: "#8A6A00" },
];

/** four-point star path (same helper style as L560) */
const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

/** flat inline-SVG icon for each answer card */
function cardIcon(id: CardId) {
  if (id === "glasses") {
    return (
      <svg viewBox="0 0 56 26" width={34} height={16} aria-hidden>
        <path d="M6,12 L1,8" stroke="#546E7A" strokeWidth="3" strokeLinecap="round" />
        <path d="M50,12 L55,8" stroke="#546E7A" strokeWidth="3" strokeLinecap="round" />
        <circle cx="15" cy="14" r="9" fill="#FFFFFF" stroke="#546E7A" strokeWidth="3" />
        <circle cx="41" cy="14" r="9" fill="#FFFFFF" stroke="#546E7A" strokeWidth="3" />
        <path d="M24,12 Q28,8 32,12" fill="none" stroke="#546E7A" strokeWidth="3" strokeLinecap="round" />
        <path d="M11,11 L15,9" stroke="#B0BEC5" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M37,11 L41,9" stroke="#B0BEC5" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "darkness") {
    return (
      <svg viewBox="0 0 56 36" width={34} height={22} aria-hidden>
        <circle cx="45" cy="9" r="7" fill="#FFD154" />
        <circle cx="48" cy="6" r="6" fill="#3A2E52" />
        <path d={star(10, 8, 3)} fill="#B39DDB" />
        <path d={star(22, 5, 2.5)} fill="#FFD154" />
        <path d="M8,30 Q3,30 4,24 Q5,18 12,19 Q13,11 23,12 Q33,9 37,17 Q45,16 45,23 Q47,30 39,30 Z" fill="#1F1935" stroke="#9575CD" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "smoke") {
    return (
      <svg viewBox="0 0 56 38" width={32} height={22} aria-hidden>
        <ellipse cx="20" cy="27" rx="11" ry="8" fill="#CFCEC6" stroke="#8D8D85" strokeWidth="2.5" />
        <ellipse cx="33" cy="16" rx="9" ry="7" fill="#DBDAD2" stroke="#8D8D85" strokeWidth="2.5" />
        <circle cx="45" cy="8" r="4.5" fill="#E7E6DF" stroke="#8D8D85" strokeWidth="2.5" />
        <path d="M14,27 q5,-7 12,-3" fill="none" stroke="#8D8D85" strokeWidth="2" strokeLinecap="round" />
        <path d="M29,17 q5,-5 10,-1" fill="none" stroke="#8D8D85" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 56 40" width={32} height={23} aria-hidden>
      <circle cx="28" cy="20" r="17" fill="#FFE792" opacity="0.45" style={{ animation: "l574-glow 2.2s ease-in-out infinite" }} />
      <line x1="28" y1="2" x2="28" y2="7" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M16,19 L40,19 L33,8 L23,8 Z" fill="#FFD154" stroke="#E0A62B" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="28" cy="23" r="4.5" fill="#FFF8E1" stroke="#E0A62B" strokeWidth="2" />
      <line x1="28" y1="30" x2="28" y2="35" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="17" y1="28" x2="13" y2="32" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="39" y1="28" x2="43" y2="32" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="11" y1="20" x2="6" y2="17" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="45" y1="20" x2="50" y2="17" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const ROOM_STARS: Array<[number, number, number]> = [
  [250, 70, 5],
  [350, 54, 4],
  [628, 60, 4.5],
];

const VEIL_STARS: Array<{ l: number; t: number; s: number; d: number; c: string }> = [
  { l: 10, t: 16, s: 16, d: 0, c: "#FFD154" },
  { l: 26, t: 9, s: 11, d: 0.25, c: "#B39DDB" },
  { l: 45, t: 20, s: 18, d: 0.5, c: "#E1D9F5" },
  { l: 63, t: 11, s: 12, d: 0.15, c: "#FFD154" },
  { l: 81, t: 18, s: 16, d: 0.4, c: "#B39DDB" },
  { l: 88, t: 48, s: 12, d: 0.6, c: "#E1D9F5" },
  { l: 16, t: 52, s: 14, d: 0.35, c: "#FFD154" },
  { l: 36, t: 62, s: 12, d: 0.7, c: "#B39DDB" },
  { l: 58, t: 55, s: 15, d: 0.55, c: "#FFD154" },
  { l: 74, t: 68, s: 10, d: 0.85, c: "#E1D9F5" },
];

export default function Level574({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [picked, setPicked] = useState<CardId | null>(() => (solved ? CORRECT : null));
  const [shakeId, setShakeId] = useState<CardId | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everTappedRef = useRef(false);
  const lastWrongRef = useRef(0);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function pickCard(id: CardId) {
    if (solved || celebrate || picked) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (id === CORRECT) {
      sfx.pop();
      setPicked(CORRECT);
      // let the veil fade in before the celebration kicks off
      timers.current.push(window.setTimeout(() => win(), 750));
    } else {
      setShakeId(id);
      timers.current.push(window.setTimeout(() => setShakeId(null), 650));
      wrong(THINK);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#241D33">
      <style>{`
        @keyframes l574-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l574-bob { 0%,100% { transform: translateY(2px); } 50% { transform: translateY(-3px); } }
        @keyframes l574-nod { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(7deg); } 55% { transform: rotate(-6deg); } 80% { transform: rotate(4deg); } }
        @keyframes l574-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px) rotate(-2deg); } 40% { transform: translateX(7px) rotate(2deg); } 60% { transform: translateX(-5px) rotate(-1.5deg); } 80% { transform: translateX(5px) rotate(1.5deg); } }
        @keyframes l574-twinkle { 0%,100% { opacity: .2; } 50% { opacity: 1; } }
        @keyframes l574-glow { 0%,100% { opacity: .3; } 50% { opacity: .65; } }
      `}</style>

      {/* dim study scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2745" stroke="#9575CD" strokeWidth="7" />
          {/* floor line */}
          <line x1="24" y1="264" x2="876" y2="264" stroke="#4A3A63" strokeWidth="3" strokeLinecap="round" opacity="0.55" />

          {/* bookshelf silhouette (bottom-left) */}
          <g>
            <rect x="26" y="240" width="86" height="190" rx="8" fill="#221B38" stroke="#4A3A63" strokeWidth="4" />
            <rect x="34" y="264" width="10" height="30" rx="2" fill="#7E57C2" />
            <rect x="46" y="268" width="9" height="26" rx="2" fill="#9575CD" />
            <rect x="57" y="266" width="11" height="28" rx="2" fill="#5C4E7E" />
            <rect x="70" y="264" width="9" height="30" rx="2" fill="#B39DDB" transform="rotate(9 74.5 294)" />
            <rect x="30" y="294" width="78" height="6" fill="#4A3A63" />
            <rect x="34" y="318" width="11" height="32" rx="2" fill="#6A5B8C" />
            <rect x="47" y="322" width="9" height="28" rx="2" fill="#7E57C2" />
            <rect x="58" y="318" width="10" height="32" rx="2" fill="#9575CD" />
            <rect x="70" y="320" width="9" height="30" rx="2" fill="#5C4E7E" transform="rotate(-8 74.5 350)" />
            <rect x="30" y="350" width="78" height="6" fill="#4A3A63" />
            <rect x="34" y="388" width="10" height="38" rx="2" fill="#9575CD" />
            <rect x="46" y="384" width="11" height="42" rx="2" fill="#5C4E7E" />
            <rect x="59" y="390" width="9" height="36" rx="2" fill="#7E57C2" />
          </g>

          {/* starlit window with crescent moon (top-right) */}
          <g>
            <rect x="744" y="40" width="116" height="106" rx="12" fill="#3A2E52" stroke="#9575CD" strokeWidth="5" />
            <line x1="802" y1="42" x2="802" y2="144" stroke="#9575CD" strokeWidth="3" />
            <line x1="746" y1="93" x2="858" y2="93" stroke="#9575CD" strokeWidth="3" />
            <circle cx="824" cy="70" r="20" fill="#FFD154" opacity="0.15" style={{ animation: "l574-glow 3s ease-in-out infinite" }} />
            <circle cx="822" cy="70" r="12" fill="#FFD154" />
            <circle cx="827" cy="65" r="10" fill="#3A2E52" />
            <path d={star(768, 64, 4)} fill="#B39DDB" style={{ animation: "l574-twinkle 2.2s ease-in-out infinite" }} />
            <path d={star(770, 118, 3.5)} fill="#FFD154" style={{ animation: "l574-twinkle 2.6s .5s ease-in-out infinite" }} />
            <path d={star(838, 120, 4)} fill="#E1D9F5" style={{ animation: "l574-twinkle 2.4s 1s ease-in-out infinite" }} />
            <rect x="738" y="146" width="128" height="9" rx="4.5" fill="#4A3A63" />
          </g>

          {/* soft room stars */}
          {ROOM_STARS.map(([sx, sy, sr], i) => (
            <path
              key={`rs${i}`}
              d={star(sx, sy, sr)}
              fill={i % 2 ? "#E1D9F5" : "#B39DDB"}
              style={{ animation: `l574-twinkle ${2 + i * 0.4}s ${i * 0.5}s ease-in-out infinite` }}
            />
          ))}

          {/* master ground shadow */}
          <ellipse cx="160" cy="256" rx="46" ry="8" fill="rgba(0,0,0,.28)" />
        </svg>
      </div>

      {/* master character (overlay so his happy nod stays visible above the win veil) */}
      <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(160)}%`, top: `${pctY(205)}%`, transform: "translate(-50%, -50%)", zIndex: 32 }}>
        <svg
          viewBox="0 0 120 170"
          style={{
            display: "block",
            width: "13%",
            height: "auto",
            transformOrigin: "50% 88%",
            animation: picked ? "l574-nod .95s ease-in-out infinite" : "l574-bob 2.8s ease-in-out infinite",
          }}
        >
          {/* robe */}
          <path d="M26,159 L38,85 Q60,69 82,85 L94,159 Z" fill="#9575CD" stroke="#6A4C93" strokeWidth="4" strokeLinejoin="round" />
          <rect x="42" y="117" width="36" height="7" rx="3.5" fill="#6A4C93" />
          {/* arms + hands */}
          <path d="M38,93 C26,99 18,109 16,119" fill="none" stroke="#8A6FC0" strokeWidth="9" strokeLinecap="round" />
          <path d="M82,93 C94,99 102,109 104,119" fill="none" stroke="#8A6FC0" strokeWidth="9" strokeLinecap="round" />
          <circle cx="16" cy="121" r="6.5" fill="#F5D7B5" stroke="#8D6E63" strokeWidth="2.5" />
          <circle cx="104" cy="121" r="6.5" fill="#F5D7B5" stroke="#8D6E63" strokeWidth="2.5" />
          {/* head */}
          <circle cx="60" cy="37" r="31" fill="#F5D7B5" stroke="#8D6E63" strokeWidth="3.5" />
          {/* cap */}
          <path d="M29,29 A31,26 0 0 1 91,29 Z" fill="#6A4C93" stroke="#4A2C6D" strokeWidth="3" />
          <circle cx="60" cy="10" r="4" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          {/* face */}
          <path d="M42,31 Q48,27 54,31" fill="none" stroke="#8D6E63" strokeWidth="3" strokeLinecap="round" />
          <path d="M66,31 Q72,27 78,31" fill="none" stroke="#8D6E63" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="38" r="4.2" fill="#2E1A47" />
          <circle cx="70" cy="38" r="4.2" fill="#2E1A47" />
          <circle cx="44" cy="47" r="3.5" fill="#F0B9A0" opacity="0.75" />
          <circle cx="76" cy="47" r="3.5" fill="#F0B9A0" opacity="0.75" />
          {/* white beard + mustache + smile */}
          <path d="M36,49 Q36,79 60,81 Q84,79 84,49 Q76,61 60,61 Q44,61 36,49 Z" fill="#FFFDF5" stroke="#D9D2C4" strokeWidth="2.5" />
          <path d="M49,57 Q60,51 71,57" fill="none" stroke="#FFFDF5" strokeWidth="5" strokeLinecap="round" />
          <path d="M54,65 Q60,71 66,65" fill="none" stroke="#B08968" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* speech bubble: the master says the riddle */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(470)}%`, top: `${pctY(132)}%`, transform: "translate(-50%, -50%)", width: "37%", zIndex: 18 }}>
        <div className="relative rounded-2xl px-2.5 py-1.5 text-center" style={{ background: "#FFF8E1", border: "3px solid #9575CD", boxShadow: "0 3px 0 rgba(0,0,0,.25)" }} dir={fa ? "rtl" : "ltr"} role="status">
          <span className="block text-[9px] font-black" style={{ color: "#8A6FC0" }}>
            {fa ? "استاد می‌گوید:" : "The master says:"}
          </span>
          <span className="block text-[11.5px] font-black leading-snug" style={{ color: "#4a3a63" }}>
            {fa ? "هرچه بیشتر داشته باشی، کمتر می‌بینی." : "The more you have of it, the less you see."}
          </span>
          <span
            style={{
              position: "absolute",
              bottom: -7,
              left: "10%",
              width: 11,
              height: 11,
              background: "#FFF8E1",
              borderLeft: "3px solid #9575CD",
              borderBottom: "3px solid #9575CD",
              transform: "rotate(45deg)",
            }}
          />
        </div>
      </div>

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ ...CHIP_POS, top: "2.6%", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #9575CD", color: "#4a3a63" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "معمای استاد را حل کن" : "Solve the master's riddle"}
        </span>
      </div>

      {/* answer cards */}
      {CARDS.map((c, i) => (
        <button
          key={c.id}
          type="button"
          onClick={() => pickCard(c.id)}
          disabled={frozen}
          aria-label={fa ? `کارت ${num(i + 1, "fa")}: ${c.fa}` : `Card ${i + 1}: ${c.en}`}
          className="absolute block rounded-2xl border-0 p-0"
          style={{
            left: `${pctX(c.x)}%`,
            top: `${pctY(380)}%`,
            width: "20%",
            height: "21.5%",
            transform: "translate(-50%, -50%)",
            background: c.bg,
            border: `3px solid ${c.stroke}`,
            borderRadius: 14,
            boxShadow: picked === c.id ? "0 0 0 5px #FFD154, 0 0 20px rgba(255,209,84,.55)" : "0 4px 0 rgba(0,0,0,.28)",
            zIndex: picked === c.id ? 34 : 22,
            cursor: frozen || picked ? "default" : "pointer",
            animation: hl && c.id === CORRECT ? "l574-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <div className="flex h-full w-full flex-col items-center justify-center gap-0.5" style={shakeId === c.id ? { animation: "l574-shake .55s ease both" } : undefined}>
            {cardIcon(c.id)}
            <span className="text-[11px] font-black" style={{ color: c.word }} dir={fa ? "rtl" : "ltr"}>
              {fa ? c.fa : c.en}
            </span>
          </div>
        </button>
      ))}

      {/* darkness veil — the room itself goes dark when the riddle is solved */}
      <div
        className="pointer-events-none absolute"
        aria-hidden
        style={{
          left: "2%",
          right: "2%",
          top: "2%",
          bottom: "2%",
          borderRadius: 26,
          background: "rgba(26,20,46,.92)",
          opacity: picked ? 1 : 0,
          transition: "opacity .6s ease",
          zIndex: 30,
        }}
      >
        {VEIL_STARS.map((s, i) => (
          <svg key={`vs${i}`} viewBox="-6 -6 12 12" className="absolute" style={{ left: `${s.l}%`, top: `${s.t}%`, width: s.s, height: s.s, animation: `l574-twinkle 2s ${s.d}s ease-in-out infinite` }}>
            <path d={star(0, 0, 5)} fill={s.c} />
          </svg>
        ))}
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ ...CHIP_POS, top: "44%", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%", zIndex: 32 }} aria-hidden>
        <p className="text-center text-xs font-black text-[#D9D2F0]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "تاریکی هرچه بیشتر باشد، دنیا تاریک‌تر و دید کمتر!"
              : "The more darkness there is, the darker the world and the less you see!"
            : fa
              ? "یک کارت را انتخاب کن."
              : "Pick one card."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ ...CHIP_POS, top: "2.5%", background: "#FFD154", color: "#3A2E52", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "درست است! تاریکی" : "Correct! Darkness"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
