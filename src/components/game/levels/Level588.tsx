"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 588 — Divide-To-Grow Riddle Pick. DOCX (588):                 */
/* «استاد می‌گوید: من هرچه بیشتر تقسیم شوم، بیشتر می‌شوم. منظور         */
/* چیست؟» solution: «دانش را انتخاب کن.» Mechanic: Divide-To-Grow      */
/* Riddle Pick (easy).                                                 */
/* SCENE: a cozy library — bookshelves backdrop, rug, lamp. The master */
/* (star-hatted owl wizard) stands left with a speech bubble holding   */
/* the riddle. THREE answer cards on the right: «کیک» (cake slice),    */
/* «پول» (coin pouch), «دانش» (glowing book — CORRECT).                */
/* Tapping «دانش» → the book magically splits into TWO bigger glowing  */
/* books + lightbulb pop → win. Tapping cake → the slice cuts into two */
/* SMALLER slices + toast «کیک با تقسیم کوچک می‌شود!»; tapping money   */
/* → the coin pile splits into two thin piles + toast «پول با تقسیم    */
/* کم می‌شود!» — every wrong pick teaches by demonstration.            */
/* hintPulse: the knowledge card (l588-hint).                          */
/* DIFFERS from L574 (darkness riddle, static 4 picks) and L563 hole   */
/* riddle: wrong answers play a live "division demo" animation.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E0A62B", "#FFD154", "#7CB56B"];

const CAKE_TOAST = { fa: "کیک با تقسیم کوچک‌تر می‌شود!", en: "Cake gets smaller when divided!" };
const MONEY_TOAST = { fa: "پول با تقسیم کم می‌شود!", en: "Money gets less when divided!" };

interface Card {
  key: "cake" | "money" | "knowledge";
  label: { fa: string; en: string };
  x: number;
  y: number;
  correct: boolean;
}

const CARDS: Card[] = [
  { key: "cake", label: { fa: "کیک", en: "cake" }, x: 590, y: 125, correct: false },
  { key: "money", label: { fa: "پول", en: "money" }, x: 590, y: 330, correct: false },
  { key: "knowledge", label: { fa: "دانش", en: "knowledge" }, x: 780, y: 228, correct: true },
];

function MasterArt() {
  return (
    <svg viewBox="0 0 200 260" width="100%" height="100%" style={{ display: "block" }} aria-hidden>
      {/* gown */}
      <path d="M100,120 L60,250 L140,250 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="5" strokeLinejoin="round" />
      <path d="M100,120 L84,250 M100,120 L116,250" stroke="#4A2C6D" strokeWidth="3" opacity="0.5" />
      {/* star hat */}
      <path d="M70,66 L130,66 L100,6 Z" fill="#4A2C6D" stroke="#37214F" strokeWidth="4" strokeLinejoin="round" />
      <rect x="62" y="62" width="76" height="12" rx="6" fill="#37214F" />
      <path d="M100,26 l4.4,10.6 L116,38 l-8.8,7.4 L110,57 L100,50.5 L90,57 l2.8,-11.6 L84,38 l11.6,-1.4 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
      {/* head */}
      <circle cx="100" cy="102" r="34" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="4" />
      <circle cx="88" cy="96" r="9" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
      <circle cx="112" cy="96" r="9" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
      <circle cx="88" cy="97" r="4" fill="#2E1A47" />
      <circle cx="112" cy="97" r="4" fill="#2E1A47" />
      <path d="M97,88 L94,82 M103,88 L106,82" stroke="#E0A62B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M100,106 L94,114 L106,114 Z" fill="#FFB84D" stroke="#C97B1D" strokeWidth="2" strokeLinejoin="round" />
      {/* beard */}
      <path d="M78,116 Q100,150 122,116 Q112,128 100,126 Q88,128 78,116" fill="#D8CBAF" stroke="#B8A88C" strokeWidth="2" />
      {/* arms holding a tiny book */}
      <path d="M74,150 Q56,168 66,184" fill="none" stroke="#4A2C6D" strokeWidth="8" strokeLinecap="round" />
      <path d="M126,150 Q144,168 134,184" fill="none" stroke="#4A2C6D" strokeWidth="8" strokeLinecap="round" />
      <g transform="translate(78,176)">
        <path d="M0,0 L22,-4 L22,16 L0,20 Z" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
        <path d="M44,0 L22,-4 L22,16 L44,20 Z" fill="#F2C4D0" stroke="#C62828" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

function CardArt(kind: Card["key"], split: boolean): React.ReactNode {
  if (kind === "cake") {
    return split ? (
      // two smaller slices pushed apart
      <g>
        <g transform="translate(-24,4) scale(.62)">
          <path d="M10,44 L50,10 L50,44 Z" fill="#F2C4D0" stroke="#B06A7E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M10,44 L50,10 L50,20 L14,46 Z" fill="#FFFDF5" stroke="#B06A7E" strokeWidth="2.5" />
          <circle cx="42" cy="16" r="4" fill="#E57373" />
        </g>
        <g transform="translate(30,10) scale(.62)">
          <path d="M10,44 L50,10 L50,44 Z" fill="#F2C4D0" stroke="#B06A7E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M10,44 L50,10 L50,20 L14,46 Z" fill="#FFFDF5" stroke="#B06A7E" strokeWidth="2.5" />
          <circle cx="42" cy="16" r="4" fill="#E57373" />
        </g>
      </g>
    ) : (
      <g>
        <path d="M6,58 L62,14 L62,58 Z" fill="#F2C4D0" stroke="#B06A7E" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M6,58 L62,14 L62,28 L12,60 Z" fill="#FFFDF5" stroke="#B06A7E" strokeWidth="3" />
        <circle cx="52" cy="22" r="6" fill="#E57373" stroke="#C62828" strokeWidth="2" />
        <circle cx="38" cy="34" r="5" fill="#E57373" stroke="#C62828" strokeWidth="2" />
      </g>
    );
  }
  if (kind === "money") {
    return split ? (
      <g>
        <g transform="translate(-22,6)">
          <ellipse cx="34" cy="40" rx="24" ry="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <ellipse cx="34" cy="34" rx="24" ry="12" fill="#FFE082" stroke="#C9A227" strokeWidth="3" />
        </g>
        <g transform="translate(26,10)">
          <ellipse cx="34" cy="40" rx="16" ry="8" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <ellipse cx="34" cy="35" rx="16" ry="8" fill="#FFE082" stroke="#C9A227" strokeWidth="3" />
        </g>
      </g>
    ) : (
      <g>
        <ellipse cx="34" cy="46" rx="28" ry="14" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
        <ellipse cx="34" cy="38" rx="28" ry="14" fill="#FFE082" stroke="#C9A227" strokeWidth="3" />
        <ellipse cx="34" cy="30" rx="28" ry="14" fill="#FFF3CD" stroke="#C9A227" strokeWidth="3" />
        <text x="34" y="36" textAnchor="middle" fontSize="15" fontWeight="900" fill="#8C5A2B" fontFamily="Arial, sans-serif">
          ¤
        </text>
      </g>
    );
  }
  // knowledge book — on win it splits into two bigger books
  return split ? (
    <g>
      <g transform="translate(-30,-2) scale(1.18)">
        <path d="M4,8 L30,2 L30,44 L4,50 Z" fill="#E57373" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
        <path d="M56,8 L30,2 L30,44 L56,50 Z" fill="#F2C4D0" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
        <path d="M30,2 L30,44" stroke="#C62828" strokeWidth="3" />
        <circle cx="16" cy="22" r="5" fill="#FFD154" />
        <circle cx="44" cy="24" r="5" fill="#7CB56B" />
      </g>
      <g transform="translate(34,8) scale(1.18)">
        <path d="M4,8 L30,2 L30,44 L4,50 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />
        <path d="M56,8 L30,2 L30,44 L56,50 Z" fill="#D1C4E9" stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />
        <path d="M30,2 L30,44" stroke="#4A2C6D" strokeWidth="3" />
        <circle cx="16" cy="22" r="5" fill="#FFD154" />
        <circle cx="44" cy="24" r="5" fill="#2FA898" />
      </g>
    </g>
  ) : (
    <g>
      <path d="M6,6 L34,0 L34,48 L6,54 Z" fill="#E57373" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
      <path d="M62,6 L34,0 L34,48 L62,54 Z" fill="#F2C4D0" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34,0 L34,48" stroke="#C62828" strokeWidth="3" />
      <path d="M12,16 L28,13 M12,24 L28,21 M40,13 L56,16 M40,21 L56,24" stroke="#B06A7E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="34" cy="-4" r="9" fill="#FFD154" stroke="#C9A227" strokeWidth="2" style={{ filter: "drop-shadow(0 0 6px #FFD154)" }} />
    </g>
  );
}

export default function Level588({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [demo, setDemo] = useState<string | null>(null); // card being split-demoed (wrong)
  const [winSplit, setWinSplit] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [bulb, setBulb] = useState(false);
  const everTappedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }, key: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setDemo(key);
    setToast(msg);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setDemo(null);
    }, 2400));
    onMistake(msg);
  }

  function win() {
    setWinSplit(true);
    setBulb(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapCard(c: Card) {
    if (solved || celebrate) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (c.correct) {
      sfx.pop();
      win();
    } else {
      wrong(c.key === "cake" ? CAKE_TOAST : MONEY_TOAST, c.key);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#2E2440">
      <style>{`
        @keyframes l588-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l588-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes l588-split { 0% { transform: translateX(0); } 50% { transform: translateX(0) scale(1.06); } 100% { transform: translateX(0); } }
        @keyframes l588-bulb { 0% { transform: scale(0) rotate(-20deg); } 70% { transform: scale(1.3) rotate(8deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes l588-spark { 0%,100% { opacity: .25; transform: scale(1); } 50% { opacity: .9; transform: scale(1.3); } }
        @keyframes l588-glow { 0%,100% { opacity: .4; } 50% { opacity: 1; } }
      `}</style>

      {/* library backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2F52" stroke="#8E3B46" strokeWidth="7" />
          {/* bookshelves */}
          {[60, 470].map((bx) => (
            <g key={`sh${bx}`}>
              <rect x={bx} y="40" width="370" height="270" rx="12" fill="#5D493F" stroke="#3E2E26" strokeWidth="6" />
              {[92, 172, 252].map((sy) => (
                <rect key={`lf${bx}-${sy}`} x={bx + 8} y={sy} width="354" height="66" rx="6" fill="#4E3B33" stroke="#3E2E26" strokeWidth="4" />
              ))}
              {[0, 1, 2].map((row) =>
                Array.from({ length: 7 }, (_, k) => {
                  const colors = ["#E57373", "#7CB56B", "#FFB84D", "#9575CD", "#2FA898", "#F2C4D0", "#FFD154"];
                  const col = colors[(row * 3 + k) % 7];
                  const h = 34 + ((row * 7 + k) % 3) * 6;
                  return <rect key={`bk${bx}-${row}-${k}`} x={bx + 18 + k * 48} y={252 - row * 80 - h + 62} width="34" height={h} rx="4" fill={col} stroke="rgba(0,0,0,.25)" strokeWidth="2" />;
                })
              )}
            </g>
          ))}
          {/* rug */}
          <ellipse cx="450" cy="416" rx="330" ry="34" fill="#8E3B46" opacity="0.55" />
          <ellipse cx="450" cy="416" rx="250" ry="24" fill="#B0525F" opacity="0.5" />
          {/* floating sparks around master */}
          <circle cx="330" cy="120" r="4" fill="#FFD154" style={{ animation: "l588-spark 2s ease-in-out infinite" }} />
          <circle cx="350" cy="220" r="3.5" fill="#FFD154" style={{ animation: "l588-spark 2s .5s ease-in-out infinite" }} />
          <circle cx="316" cy="180" r="3" fill="#E0A62B" style={{ animation: "l588-spark 2.6s 1s ease-in-out infinite" }} />
        </svg>
      </div>

      {/* master + speech bubble */}
      <div className="absolute" style={{ left: `${pctX(120)}%`, top: `${pctY(155)}%`, width: "20%", aspectRatio: "200 / 260", transform: "translate(-50%, -50%)", zIndex: 20 }}>
        <div style={{ animation: "l588-bob 3s ease-in-out infinite" }}>
          <MasterArt />
        </div>
      </div>
      <div className="absolute" style={{ left: `${pctX(325)}%`, top: `${pctY(110)}%`, width: "26%", zIndex: 20 }}>
        <div className="rounded-2xl p-3" style={{ background: "#FFFDF5", border: "4px solid #E0A62B", boxShadow: "0 4px 0 rgba(0,0,0,.25)", animation: celebrate ? "l588-glow 1s ease-in-out infinite" : undefined }} dir={fa ? "rtl" : "ltr"}>
          <p className="text-[13px] font-black leading-5" style={{ color: "#4A2C6D" }}>
            {fa ? "«من هرچه بیشتر تقسیم شوم، بیشتر می‌شوم. من چیستم؟»" : "“The more I am divided, the more I grow. What am I?”"}
          </p>
        </div>
        <svg viewBox="0 0 30 24" width="26" height="21" style={{ marginTop: -6, marginRight: fa ? undefined : 26, marginLeft: fa ? 26 : undefined, transform: fa ? "scaleX(-1)" : undefined }} aria-hidden>
          <path d="M2,2 L28,2 L14,22 Z" fill="#FFFDF5" stroke="#E0A62B" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      </div>

      {/* answer cards */}
      {CARDS.map((c) => {
        const demoing = demo === c.key;
        const winning = c.correct && winSplit;
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => tapCard(c)}
            disabled={frozen}
            aria-label={fa ? c.label.fa : c.label.en}
            className="absolute flex flex-col items-center rounded-2xl"
            style={{
              left: `${pctX(c.x)}%`,
              top: `${pctY(c.y)}%`,
              width: "17.5%",
              height: "34%",
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              background: "#FFFDF5",
              border: `3.5px solid ${c.correct ? "#E0A62B" : "#B8A88C"}`,
              boxShadow: "0 4px 0 rgba(0,0,0,.28)",
              cursor: frozen ? "default" : "pointer",
              animation: hl && c.correct ? "l588-hint 1.1s ease-in-out infinite" : demoing ? "l588-split .7s ease both" : "l588-bob 3.4s ease-in-out infinite",
              outline: hl && c.correct ? "4px dashed #FFD154" : undefined,
              outlineOffset: 4,
            }}
          >
            <svg viewBox="0 0 70 64" width="70%" height="62%" style={{ display: "block", marginTop: 6 }} aria-hidden>
              {CardArt(c.key, demoing || winning)}
            </svg>
            <span className="mt-1 text-sm font-black" style={{ color: "#3E2E26" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? c.label.fa : c.label.en}
            </span>
          </button>
        );
      })}

      {/* win bulb */}
      {bulb && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(810)}%`, top: `${pctY(96)}%`, transform: "translateX(-50%)", zIndex: 30, animation: "l588-bulb .6s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 48" width="40" height="48">
            <circle cx="20" cy="18" r="14" fill="#FFD154" stroke="#C9A227" strokeWidth="3" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />
            <path d="M14,18 l4,4 l8,-8" fill="none" stroke="#6d5200" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="15" y="32" width="10" height="8" rx="2" fill="#C9A227" />
            <path d="M10,40 h20" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "64%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دانش با بخش‌دادن بیشتر می‌شود؛ راز استاد حل شد!"
              : "Knowledge grows when shared; the master's riddle is solved!"
            : fa
              ? `روی هر ${num(3, fa ? "fa" : "en")} کارت بزن و ببین تقسیم‌شدن چه اتفاقی برایش می‌اندازد.`
              : `Tap each of the ${num(3, fa ? "fa" : "en")} cards and watch what dividing really does to it.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پاسخ استاد: دانش!" : "The master's answer: knowledge!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
