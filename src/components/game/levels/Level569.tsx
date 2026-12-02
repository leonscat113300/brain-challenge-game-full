"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 569 — The Voice With No Mouth («آوای بی‌دهان»). DOCX (569):     */
/* «من بدون دهان حرف می‌زنم و بدون گوش می‌شنوم.» چیست؟ → پژواک (echo).  */
/* Mechanic: Sound-Wave Riddle Pick (easy).                             */
/* SCENE: mountain valley at dusk (sky #FFE3C2, setting sun in the V    */
/* gap between two cliffs); the master stands bottom-left with a speech */
/* bubble holding the riddle. THREE option cards at the bottom          */
/* (~200×130 at x 190/450/710, y 370): Echo (two mini cliffs + arc      */
/* waves — CORRECT), Radio (boombox with antenna), Book (closed book).  */
/* INTERACTION: tapping a card emits concentric wave arcs (900ms).      */
/* Radio: gray waves + music notes pop, two ticks → wrong. Book: a flat */
/* gray wave fades silently → wrong. Echo: the wave flies right, hits   */
/* the far cliff, returns inverted after 500ms (chime, master nods,     */
/* gold sparkles), then a fainter second return → win.                  */
/* hintPulse: the echo card (l569-hint).                                */
/* DIFFERS from L553 staged-demonstration and L561 letter-position      */
/* riddles: each option demos SOUND WAVES with a true bounce-back       */
/* animation only for the correct one.                                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const CARD_W = "24%";
const CARD_H = "20%";
const CARDS = [
  { id: "echo" as const, cx: 190, labelFa: "پژواک", labelEn: "Echo" },
  { id: "radio" as const, cx: 450, labelFa: "رادیو", labelEn: "Radio" },
  { id: "book" as const, cx: 710, labelFa: "کتاب", labelEn: "Book" },
];
const ONLY_ONE = {
  fa: "فقط یکی بی‌دهان حرف می‌زند و بی‌گوش می‌شنود!",
  en: "Only one speaks without a mouth and hears without ears!",
};
const WAVE_Y = 168;
const WAVE_OUT_X = 650;

export default function Level569({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [activeCard, setActiveCard] = useState<"echo" | "radio" | "book" | null>(null);
  const [echoStage, setEchoStage] = useState(0);
  const [nodTick, setNodTick] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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

  function tapCard(id: "echo" | "radio" | "book") {
    if (solved || celebrate || activeCard !== null || echoStage > 0) return;
    setActiveCard(id);
    if (id === "echo") {
      sfx.tick();
      setEchoStage(1);
      timers.current.push(
        window.setTimeout(() => {
          setEchoStage(2);
          sfx.chime();
          setNodTick((t) => t + 1);
        }, 510)
      );
      timers.current.push(window.setTimeout(() => setEchoStage(3), 960));
      timers.current.push(window.setTimeout(() => win(), 1560));
      return;
    }
    if (id === "radio") {
      sfx.tick();
      timers.current.push(window.setTimeout(() => sfx.tick(), 260));
      timers.current.push(
        window.setTimeout(() => {
          setActiveCard(null);
          wrong(ONLY_ONE);
        }, 950)
      );
      return;
    }
    timers.current.push(
      window.setTimeout(() => {
        setActiveCard(null);
        wrong(ONLY_ONE);
      }, 700)
    );
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  function cardSvg(id: "echo" | "radio" | "book") {
    if (id === "echo") {
      return (
        <svg viewBox="0 0 190 86" width="100%" aria-hidden>
          <path d="M8,22 L42,22 L64,68 L8,68 Z" fill="#B0906B" stroke="#7A5C3D" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M182,22 L148,22 L126,68 L182,68 Z" fill="#B0906B" stroke="#7A5C3D" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M86,30 Q96,43 86,56" stroke="#B87333" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M100,32 Q108,43 100,54" stroke="#B87333" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.7" />
          <path d="M112,34 Q118,43 112,52" stroke="#B87333" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.45" />
        </svg>
      );
    }
    if (id === "radio") {
      return (
        <svg viewBox="0 0 190 86" width="100%" aria-hidden>
          <line x1="148" y1="26" x2="166" y2="8" stroke="#6B4A2B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="166" cy="8" r="3.5" fill="#FFD154" stroke="#8C5A2B" strokeWidth="2" />
          <rect x="45" y="26" width="100" height="48" rx="11" fill="#C98B4B" stroke="#8C5A2B" strokeWidth="3.5" />
          <circle cx="68" cy="50" r="12" fill="#8C5A2B" />
          <circle cx="68" cy="50" r="5" fill="#D8CFC4" />
          <circle cx="122" cy="50" r="12" fill="#8C5A2B" />
          <circle cx="122" cy="50" r="5" fill="#D8CFC4" />
          <rect x="86" y="38" width="18" height="24" rx="4" fill="#FFD154" stroke="#8C5A2B" strokeWidth="2.5" />
          <line x1="60" y1="32" x2="130" y2="32" stroke="#8C5A2B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 190 86" width="100%" aria-hidden>
        <rect x="55" y="20" width="80" height="56" rx="8" fill="#B87333" stroke="#8C5A2B" strokeWidth="3.5" />
        <rect x="125" y="25" width="7" height="46" rx="3" fill="#F7F0E0" />
        <line x1="66" y1="22" x2="66" y2="74" stroke="#8C5A2B" strokeWidth="3" />
        <rect x="88" y="42" width="12" height="14" rx="3" fill="#FFD154" stroke="#8C5A2B" strokeWidth="2.5" />
      </svg>
    );
  }

  return (
    <Scene bg="#4A3245">
      <style>{`
        @keyframes l569-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l569-wave { 0% { transform: translate(-50%, -50%) scale(.3); opacity: .85; } 100% { transform: translate(-50%, -50%) scale(1.7); opacity: 0; } }
        @keyframes l569-flat { 0% { transform: translate(-50%, -50%) scaleX(.6); opacity: .8; } 100% { transform: translate(-50%, -50%) scaleX(1.6); opacity: 0; } }
        @keyframes l569-note { 0% { transform: translateY(8px) scale(.5); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-36px) scale(1.15); opacity: 0; } }
        @keyframes l569-out { from { transform: translate(130px, ${WAVE_Y}px); } to { transform: translate(${WAVE_OUT_X}px, ${WAVE_Y}px); } }
        @keyframes l569-ret { from { transform: translate(${WAVE_OUT_X}px, ${WAVE_Y}px); } to { transform: translate(130px, ${WAVE_Y}px); } }
        @keyframes l569-hit { 0% { transform: scale(.4); opacity: .95; } 100% { transform: scale(1.7); opacity: 0; } }
        @keyframes l569-nod { 0% { transform: rotate(0deg); } 40% { transform: rotate(9deg); } 100% { transform: rotate(0deg); } }
        @keyframes l569-spark { 0% { transform: scale(0); opacity: 1; } 100% { transform: scale(1.6); opacity: 0; } }
      `}</style>

      {/* dusk valley scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFE3C2" stroke="#B87333" strokeWidth="7" />
          {[70, 820, 140, 760].map((x, i) => (
            <circle key={`st${x}`} cx={x} cy={30 + (i % 2) * 26} r="2.6" fill="#FFF3D9" opacity="0.75" />
          ))}
          {/* setting sun sits inside the V gap */}
          <circle cx="450" cy="250" r="48" fill="#FFB74D" stroke="#E8935C" strokeWidth="5" />
          {[620, 260].map((x) => (
            <g key={`cl${x}`} fill="#F6C48E" stroke="#E0A874" strokeWidth="3">
              <ellipse cx={x} cy={x === 620 ? 96 : 78} rx="42" ry="14" />
              <ellipse cx={x + (x === 620 ? 30 : -28)} cy={x === 620 ? 86 : 68} rx="26" ry="11" />
            </g>
          ))}
          <path d="M 560 60 q 8 -8 16 0 q 8 -8 16 0" stroke="#8A6A55" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* cliffs with a V gap */}
          <path d="M12,200 L235,200 L450,358 L12,358 Z" fill="#B0906B" stroke="#7A5C3D" strokeWidth="5" strokeLinejoin="round" />
          <path d="M888,200 L665,200 L450,358 L888,358 Z" fill="#B0906B" stroke="#7A5C3D" strokeWidth="5" strokeLinejoin="round" />
          <path d="M60,236 L120,236 M180,268 L236,268 M300,310 L342,310" stroke="#9A7B57" strokeWidth="4" strokeLinecap="round" />
          <path d="M840,236 L780,236 M720,268 L664,268 M600,310 L558,310" stroke="#9A7B57" strokeWidth="4" strokeLinecap="round" />
          {/* valley floor */}
          <rect x="12" y="352" width="876" height="102" rx="20" fill="#E8C99B" />
          <path d="M 90 400 q 6 -10 12 0 M 420 418 q 6 -10 12 0 M 700 396 q 6 -10 12 0" stroke="#CFA971" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* master on the left cliff */}
          <g key={`master${nodTick}`} style={nodTick > 0 ? { transformBox: "fill-box", transformOrigin: "50% 90%", animation: "l569-nod .6s ease" } : undefined}>
            <rect x="88" y="170" width="28" height="30" rx="10" fill="#B87333" stroke="#8C5A2B" strokeWidth="3" />
            <circle cx="102" cy="160" r="12" fill="#F5C99B" stroke="#8C5A2B" strokeWidth="3" />
            <ellipse cx="102" cy="151" rx="10.5" ry="6.5" fill="#8C5A2B" />
            <circle cx="98" cy="160" r="1.6" fill="#6B4A2B" />
            <circle cx="106" cy="160" r="1.6" fill="#6B4A2B" />
            <path d="M98,165 q4,4 8,0" stroke="#6B4A2B" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
          {/* gold sparkles when the echo comes home */}
          {nodTick > 0 &&
            [
              [96, 138],
              [114, 132],
              [86, 126],
              [124, 144],
              [104, 120],
            ].map(([sx, sy], i) => (
              <circle key={`gsp${i}`} cx={sx} cy={sy} r="4" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l569-spark .65s ${i * 70}ms ease-out both` }} />
            ))}
          {/* outgoing echo wave */}
          {echoStage === 1 && (
            <g key="wo" style={{ animation: "l569-out .5s ease-in both" }}>
              <path d={`M0,-14 Q9,0 0,14`} transform="translate(0,0)" stroke="#B87333" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d={`M-13,-12 Q-5,0 -13,12`} stroke="#B87333" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.6" />
              <path d={`M-25,-10 Q-18,0 -25,10`} stroke="#B87333" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.35" />
            </g>
          )}
          {/* cliff hit flash */}
          {echoStage >= 2 && (
            <circle key={`hit${echoStage}`} cx={WAVE_OUT_X + 14} cy={WAVE_Y} r="15" fill="none" stroke="#FFD154" strokeWidth="4" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l569-hit .55s ease both" }} />
          )}
          {/* inverted returning waves */}
          {echoStage === 2 && (
            <g key="wr1" style={{ animation: "l569-ret .45s ease-out both" }}>
              <path d={`M0,-14 Q-9,0 0,14`} stroke="#B87333" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d={`M13,-12 Q5,0 13,12`} stroke="#B87333" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.6" />
            </g>
          )}
          {echoStage === 3 && (
            <g key="wr2" style={{ animation: "l569-ret .45s ease-out both", opacity: 0.45 }}>
              <path d={`M0,-14 Q-9,0 0,14`} stroke="#B87333" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d={`M13,-12 Q5,0 13,12`} stroke="#B87333" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.6" />
            </g>
          )}
        </svg>
      </div>

      {/* master speech bubble */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(268)}%`, top: `${pctY(132)}%`, transform: "translate(-50%, -50%)", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <div className="relative rounded-2xl px-3 py-1.5" style={{ background: "#FFF8E1", border: "3px solid #B87333" }}>
          <span className="block text-[11px] font-black" style={{ color: "#6B4A2B" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "من بدون دهان حرف می‌زنم و بدون گوش می‌شنوم!" : "I speak without a mouth and hear without ears!"}
          </span>
          <span style={{ position: "absolute", left: 14, bottom: -8, width: 12, height: 12, background: "#FFF8E1", borderRight: "3px solid #B87333", borderBottom: "3px solid #B87333", transform: "rotate(45deg)" }} />
        </div>
      </div>

      {/* three option cards */}
      {CARDS.map((c) => (
        <button
          type="button"
          key={c.id}
          onClick={() => tapCard(c.id)}
          disabled={frozen || activeCard !== null || echoStage > 0}
          aria-label={fa ? `کارت ${c.labelFa}` : `Card: ${c.labelEn}`}
          className="absolute block transition-transform active:scale-105"
          style={{
            left: `${pctX(c.cx)}%`,
            top: `${pctY(370)}%`,
            transform: "translate(-50%, -50%)",
            width: CARD_W,
            height: CARD_H,
            borderRadius: 18,
            background: "#FFF6E8",
            border: "3.5px solid #B87333",
            boxShadow: "0 4px 0 #8C5A2B",
            zIndex: 22,
            cursor: frozen || activeCard !== null || echoStage > 0 ? "default" : "pointer",
            animation: c.id === "echo" && hl ? "l569-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <span className="absolute inset-0 block overflow-visible">
            {cardSvg(c.id)}
            {/* expanding wave arcs on tap */}
            {activeCard === c.id && c.id !== "book" &&
              [0, 1, 2].map((k) => (
                <span
                  key={`wv${k}`}
                  className="absolute rounded-full"
                  style={{
                    left: "50%",
                    top: "44%",
                    width: 96,
                    height: 96,
                    border: `3px solid ${c.id === "echo" ? "#B87333" : "#9E9E9E"}`,
                    animation: `l569-wave .9s ${k * 0.25}s ease-out both`,
                  }}
                />
              ))}
            {activeCard === "book" && (
              <span className="absolute rounded-full" style={{ left: "50%", top: "44%", width: 120, height: 26, background: "rgba(158,158,158,.7)", animation: "l569-flat .6s ease-out both" }} />
            )}
            {/* music notes for the radio */}
            {activeCard === "radio" &&
              [30, 72, 114].map((nx, k) => (
                <span key={`nt${k}`} className="absolute" style={{ left: nx, top: 2, animation: `l569-note .9s ${k * 0.18}s ease-out both` }}>
                  <svg viewBox="0 0 16 22" width="18" height="24" aria-hidden>
                    <circle cx="5" cy="17" r="4" fill="#6B4A2B" />
                    <rect x="7.6" y="3" width="2.2" height="14" fill="#6B4A2B" />
                    <path d="M7.6,3 q7,2 5,9" stroke="#6B4A2B" strokeWidth="2.2" fill="none" />
                  </svg>
                </span>
              ))}
          </span>
          <span className="absolute bottom-1.5 left-0 right-0 text-center text-[13px] font-black" style={{ color: "#6B4A2B" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? c.labelFa : c.labelEn}
          </span>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "18%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A2B]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "پژواک! صدای تو به کوه می‌خورد و برمی‌گردد."
              : "An echo! Your voice bounces off the mountain and comes back."
            : fa
              ? "کدام‌یک بی‌دهان حرف می‌زند و بی‌گوش می‌شنود؟"
              : "Which one speaks with no mouth and hears with no ears?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جواب: پژواک!" : "Answer: an echo!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
