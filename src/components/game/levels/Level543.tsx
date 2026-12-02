"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 543 — The Electric Train («قطار برقی»). DOCX (543):            */
/* «یک قطار برقی به سمت شمال می‌رود؛ دود آن به کدام سمت می‌رود؟» —      */
/* answer: an electric train has no smoke at all.                       */
/* Mechanic: Electric-Train Trick Choice (easy). Final Trial.           */
/* SCENE: warm landscape with rails; a cute electric train (pantograph  */
/* up, lightning badge, spinning sparkles) sits mid-scene while rail    */
/* dashes flow to fake motion. Three answer chips at the bottom.        */
/* INTERACTION: tap the right chip — only «دود ندارد» is true.          */
/* WIN: sparkle burst over the pantograph, banner + confetti.           */
/* hintPulse: the correct chip.                                         */
/* DIFFERS from L535 Single-Press Insight: animated scene + explicit    */
/* 3-choice trap question with direction options.                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const CHIPS: Array<{ id: number; fa: string; en: string; x: number }> = [
  { id: 0, fa: "رو به عقب", en: "Trails behind", x: 185 },
  { id: 1, fa: "رو به جلو", en: "Pushes ahead", x: 450 },
  { id: 2, fa: "دود ندارد!", en: "No smoke!", x: 715 },
];

export default function Level543({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [glint, setGlint] = useState(() => solved);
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

  function pick(id: number) {
    if (solved || celebrate) return;
    if (id === 2) {
      sfx.pop();
      setGlint(true);
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 850));
    } else if (id === 0) {
      wrong({
        fa: "قطار جلو می‌رود ولی دودش عقب؟ مگر دودی هست که جهت داشته باشد؟!",
        en: "Smoke trailing behind? But is there any smoke at all?!",
      });
    } else {
      wrong({
        fa: "دودی در کار نیست که رو به جلو برود؛ یک بار دیگر به سقف قطار نگاه کن!",
        en: "No smoke exists to push ahead; look at the roof of the train again!",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l543-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l543-rail { to { stroke-dashoffset: -44; } }
        @keyframes l543-spark { 0%,100% { opacity: .15; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* landscape */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF9E8" stroke="#827717" strokeWidth="7" />
          {/* sun */}
          <circle cx="790" cy="86" r="34" fill="#FFD154" stroke="#C9A227" strokeWidth="5" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line key={`sr${i}`} x1={790 + Math.cos(a) * 44} y1={86 + Math.sin(a) * 44} x2={790 + Math.cos(a) * 56} y2={86 + Math.sin(a) * 56} stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
            );
          })}
          {/* ground + rails */}
          <rect x="6" y="318" width="888" height="136" rx="24" fill="#E3E9C8" />
          <line x1="30" y1="352" x2="870" y2="352" stroke="#8B7B45" strokeWidth="9" strokeLinecap="round" />
          <line x1="30" y1="352" x2="870" y2="352" stroke="#5E5327" strokeWidth="9" strokeLinecap="round" strokeDasharray="26 18" style={{ animation: "l543-rail .7s linear infinite" }} />
          {/* sleepers */}
          {[80, 200, 320, 440, 560, 680, 800].map((x) => (
            <rect key={`sl${x}`} x={x - 9} y="342" width="18" height="20" rx="4" fill="#A08C52" />
          ))}
          {/* train */}
          <g>
            {/* pantograph */}
            <path d="M 428 176 L 452 148 L 476 176" fill="none" stroke="#5E5327" strokeWidth="7" strokeLinecap="round" />
            <line x1="420" y1="180" x2="484" y2="180" stroke="#5E5327" strokeWidth="8" strokeLinecap="round" />
            {/* engine */}
            <rect x="360" y="184" width="184" height="118" rx="26" fill="#E0704A" stroke="#A34A2C" strokeWidth="6" />
            <rect x="378" y="202" width="70" height="52" rx="14" fill="#FFF9E8" stroke="#A34A2C" strokeWidth="5" />
            <rect x="462" y="202" width="56" height="52" rx="14" fill="#FFF9E8" stroke="#A34A2C" strokeWidth="5" />
            {/* lightning badge */}
            <path d="M 442 250 L 458 250 L 448 274 L 470 248 L 452 248 L 462 228 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
            {/* coupler + wagon */}
            <rect x="544" y="222" width="26" height="14" rx="6" fill="#5E5327" />
            <rect x="570" y="196" width="140" height="106" rx="22" fill="#F0A868" stroke="#A34A2C" strokeWidth="6" />
            <rect x="590" y="216" width="44" height="40" rx="10" fill="#FFF9E8" stroke="#A34A2C" strokeWidth="4" />
            <rect x="646" y="216" width="44" height="40" rx="10" fill="#FFF9E8" stroke="#A34A2C" strokeWidth="4" />
            {/* wheels */}
            {[396, 452, 512, 608, 668].map((x) => (
              <g key={`wh${x}`}>
                <circle cx={x} cy="308" r="17" fill="#5E5327" stroke="#3E371A" strokeWidth="4" />
                <circle cx={x} cy="308" r="6" fill="#C9A227" />
              </g>
            ))}
            {/* sparkles over pantograph */}
            {glint &&
              [[430, 138, 9], [452, 118, 12], [474, 140, 8]].map(([sx, sy, r], i) => (
                <path
                  key={`sp${i}`}
                  d={`M ${sx} ${sy - r} L ${sx + r * 0.32} ${sy - r * 0.32} L ${sx + r} ${sy} L ${sx + r * 0.32} ${sy + r * 0.32} L ${sx} ${sy + r} L ${sx - r * 0.32} ${sy + r * 0.32} L ${sx - r} ${sy} L ${sx - r * 0.32} ${sy - r * 0.32} Z`}
                  fill="#FFD154"
                  stroke="#C9A227"
                  strokeWidth="2"
                  style={{ animation: `l543-spark 1.3s ${i * 0.22}s ease-in-out infinite`, transformOrigin: `${sx}px ${sy}px` }}
                />
              ))}
            {/* explicitly no chimney / no smoke */}
            <text x="330" y="238" fontSize="30" fill="#B7A85E" fontWeight="900">؟</text>
          </g>
        </svg>
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(52)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "قطار برقی رو به شمال می‌رود؛ دودش به کدام سمت می‌رود؟" : "The electric train heads north — where does its smoke go?"}
        </span>
      </div>

      {/* answer chips */}
      {CHIPS.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => pick(c.id)}
          disabled={frozen}
          aria-label={fa ? c.fa : c.en}
          className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-105"
          style={{
            left: `${pctX(c.x)}%`,
            top: `${pctY(408)}%`,
            width: 88,
            height: 34,
            transform: "translate(-50%, -50%)",
            background: celebrate && c.id === 2 ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : "#FFFDF5",
            border: "3px solid #C9A227",
            boxShadow: "0 3px 0 #a97f1c",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
            animation: hl && c.id === 2 ? "l543-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <span className="block text-center text-[9.5px] font-black leading-[26px]" style={{ color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? c.fa : c.en}
          </span>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "94.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قطار برقی برق می‌کشد؛ دودی ندارد که جهت بگیرد!"
              : `Electric trains draw power — no smoke at all! (${num(0, fa ? "fa" : "en")} smoke)`
            : fa
              ? "چیپ درست را انتخاب کن."
              : "Tap the right answer chip."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قطار برقی دود ندارد!" : "Electric trains have no smoke!"}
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
