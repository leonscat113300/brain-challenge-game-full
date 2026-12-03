"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 577 — The Number Outcast («عدد ناهم‌خانواده»). DOCX (577):      */
/* «استاد چهار عدد نمایش می‌دهد: ۲، ۳، ۵، ۹. کدام عدد با بقیه متفاوت   */
/* است؟» — solution: tap ۹; ۲، ۳، ۵ are prime while ۹ = ۳ × ۳ is the   */
/* only composite, so it is the outcast of the family.                  */
/* Mechanic: Composite-Number Outlier Tap (easy).                       */
/* SCENE: starry math space (#1A2438 outer, #222F4C inner frame with    */
/* #9575CD stroke), 10 staggered twinkling sparkles, a faint chalk      */
/* constellation of the digits ۲ ۳ ۵ ۹ linked by dashed lines, and a    */
/* silent master mini-avatar (round head, purple hat, tiny glasses)     */
/* at the top-left — the riddle chip carries the question alone.        */
/* TILES: four 120×120 floating number tiles (۲ ۳ ۵ ۹ left→right) at    */
/* y 235, HTML digits for crisp text, gentle l577-float with stagger.   */
/* INTERACTION: tapping ۹ (correct) cracks it open — two clipped face   */
/* halves scale up then spin apart (l577-crackL/R) revealing «۳ × ۳»    */
/* chips; the three prime tiles pop gold «اول» ✓ badges (l577-pop) and  */
/* the outcast dims to .55 → win(). Tapping a prime tile shakes it      */
/* (l577-shake) and warns: «۹ تنها عددی است که اول نیست!».              */
/* onProgress(.5) on first tile tap ever (everTappedRef); win sets 1.   */
/* hintPulse: the ۹ tile (l577-hint).                                   */
/* DIFFERS from L552 rotation-direction outlier and the L19/41/164      */
/* picture odd-one-outs: a NUMERIC primality outlier — flat cute        */
/* number tiles, crack-reveal of the multiplication fact.               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#2A5C5A", "#FFD154", "#B39DDB", "#7CB56B"];

const TILE_Y = 235;
const TILES: Array<{ n: number; x: number; prime: boolean }> = [
  { n: 2, x: 170, prime: true },
  { n: 3, x: 356, prime: true },
  { n: 5, x: 543, prime: true },
  { n: 9, x: 730, prime: false },
];

const STARS: Array<[number, number, number, number]> = [
  [60, 120, 7, 0],
  [150, 60, 5, 0.4],
  [260, 105, 8, 0.8],
  [420, 55, 6, 1.2],
  [585, 95, 7, 1.6],
  [690, 50, 5, 2],
  [835, 115, 8, 2.4],
  [95, 330, 6, 1],
  [800, 345, 7, 1.8],
  [450, 395, 5, 2.2],
];

const sparkle = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;

const HALF_FACE: React.CSSProperties = {
  background: "#E2EFED",
  border: "3px solid #2A5C5A",
  pointerEvents: "none",
  zIndex: 2,
};

export default function Level577({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [cracked, setCracked] = useState(() => solved);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const initialSolvedRef = useRef(solved);
  const everTappedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const shakeTimerRef = useRef(0);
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

  function tapTile(i: number) {
    if (frozen) return;
    sfx.tick();
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (TILES[i].prime) {
      window.clearTimeout(shakeTimerRef.current);
      setShakeIdx(i);
      shakeTimerRef.current = window.setTimeout(() => setShakeIdx(null), 700);
      timers.current.push(shakeTimerRef.current);
      wrong({
        fa: `${num(9, "fa")} تنها عددی است که اول نیست!`,
        en: "9 is the only one that isn't prime!",
      });
      return;
    }
    // the composite outcast: crack it open and celebrate
    setCracked(true);
    win();
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const showHalves = cracked && !initialSolvedRef.current;

  return (
    <Scene bg="#1A2438">
      <style>{`
        @keyframes l577-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l577-tw { 0%,100% { opacity: .9; } 50% { opacity: .25; } }
        @keyframes l577-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes l577-shake { 0%,100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-7px) rotate(-3deg); } 40% { transform: translateX(7px) rotate(3deg); } 60% { transform: translateX(-5px) rotate(-2deg); } 80% { transform: translateX(5px) rotate(2deg); } }
        @keyframes l577-crackL { 0% { transform: scale(1) rotate(0deg) translateX(0); opacity: 1; } 25% { transform: scale(1.08) rotate(-2deg) translateX(0); opacity: 1; } 100% { transform: scale(1) rotate(-16deg) translateX(-30px); opacity: 0; } }
        @keyframes l577-crackR { 0% { transform: scale(1) rotate(0deg) translateX(0); opacity: 1; } 25% { transform: scale(1.08) rotate(2deg) translateX(0); opacity: 1; } 100% { transform: scale(1) rotate(16deg) translateX(30px); opacity: 0; } }
        @keyframes l577-pop { 0% { transform: scale(0); } 70% { transform: scale(1.25); } 100% { transform: scale(1); } }
      `}</style>

      {/* starry math space */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#222F4C" stroke="#9575CD" strokeWidth="7" />
          {/* chalk-style constellation of digits */}
          <g opacity=".12">
            <text x="118" y="402" fontSize="80" fontWeight="900" fill="#B39DDB" fontFamily="Tahoma, Arial, sans-serif">۲</text>
            <text x="292" y="372" fontSize="80" fontWeight="900" fill="#B39DDB" fontFamily="Tahoma, Arial, sans-serif">۳</text>
            <text x="458" y="400" fontSize="80" fontWeight="900" fill="#B39DDB" fontFamily="Tahoma, Arial, sans-serif">۵</text>
            <text x="628" y="366" fontSize="80" fontWeight="900" fill="#B39DDB" fontFamily="Tahoma, Arial, sans-serif">۹</text>
            <path d="M155 368 L 330 338 L 495 366 L 668 330" fill="none" stroke="#B39DDB" strokeWidth="2.5" strokeDasharray="7 9" />
            {[[155, 368], [330, 338], [495, 366], [668, 330]].map(([nx, ny], i) => (
              <circle key={`cn${i}`} cx={nx} cy={ny} r="6" fill="none" stroke="#B39DDB" strokeWidth="2.5" />
            ))}
          </g>
          {/* twinkling stars */}
          {STARS.map(([sx, sy, sr, sd], i) => (
            <path
              key={`st${i}`}
              d={sparkle(sx, sy, sr)}
              fill={i % 2 === 0 ? "#FFD154" : "#B39DDB"}
              style={{ animation: `l577-tw 2.4s ${sd}s ease-in-out infinite` }}
            />
          ))}
          {/* silent master mini-avatar (round head + purple hat) */}
          <g>
            <ellipse cx="110" cy="124" rx="30" ry="6" fill="rgba(149,117,205,.18)" />
            <path d="M 88 78 A 22 22 0 0 1 132 78 Z" fill="#7E57C2" stroke="#4A2C6D" strokeWidth="3" />
            <rect x="80" y="73" width="60" height="9" rx="4.5" fill="#5E35B1" stroke="#4A2C6D" strokeWidth="2.5" />
            <path d={sparkle(110, 52, 5.5)} fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
            <circle cx="110" cy="98" r="23" fill="#FBE3C8" stroke="#3A2C4F" strokeWidth="3" />
            <circle cx="101" cy="96" r="7.5" fill="none" stroke="#3A2C4F" strokeWidth="2" />
            <circle cx="119" cy="96" r="7.5" fill="none" stroke="#3A2C4F" strokeWidth="2" />
            <line x1="108.5" y1="96" x2="111.5" y2="96" stroke="#3A2C4F" strokeWidth="2" />
            <circle cx="101" cy="96" r="2.6" fill="#3A2C4F" />
            <circle cx="119" cy="96" r="2.6" fill="#3A2C4F" />
            <path d="M 103 107 Q 110 112 117 107" fill="none" stroke="#3A2C4F" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="94" cy="103" r="3" fill="#F2A98F" opacity=".6" />
            <circle cx="126" cy="103" r="3" fill="#F2A98F" opacity=".6" />
          </g>
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #9575CD", color: "#4a3a63" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "کدام عدد با بقیه متفاوت است؟" : "Which number is the odd one out?"}
          </span>
        </div>
      )}

      {/* number tiles */}
      {TILES.map((t, i) => (
        <button
          type="button"
          key={`tile${i}`}
          onClick={() => tapTile(i)}
          disabled={frozen}
          aria-label={fa ? `کاشی عدد ${num(t.n, "fa")}` : `Tile number ${t.n}`}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(t.x)}%`,
            top: `${pctY(TILE_Y)}%`,
            width: "19%",
            height: "25%",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            borderRadius: 24,
            cursor: frozen ? "default" : "pointer",
            animation: hl && !t.prime ? "l577-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <div
            className="relative flex items-center justify-center rounded-3xl"
            style={{
              width: "100%",
              height: "100%",
              background: cracked && !t.prime ? "#FFF3CD" : "#E2EFED",
              border: "3px solid #2A5C5A",
              boxShadow: "0 5px 0 rgba(42,92,90,.35)",
              opacity: cracked && !t.prime ? 0.55 : 1,
              transition: "background .35s ease, opacity .35s ease",
              animation: shakeIdx === i ? "l577-shake .6s ease" : `l577-float 2.6s ${i * 0.2}s ease-in-out infinite`,
            }}
          >
            {cracked && !t.prime ? (
              <div className="flex items-center gap-1" dir="ltr">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg text-sm font-black" style={{ background: "#FFD154", border: "2px solid #C9A227", color: "#5a4300" }}>
                  {num(3, "fa")}
                </span>
                <span className="text-sm font-black" style={{ color: "#8A7A4A" }}>×</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-lg text-sm font-black" style={{ background: "#FFD154", border: "2px solid #C9A227", color: "#5a4300" }}>
                  {num(3, "fa")}
                </span>
              </div>
            ) : (
              <span className="text-4xl font-black" style={{ color: "#1F4A46" }}>{num(t.n, "fa")}</span>
            )}

            {/* crack halves fly apart revealing ۳ × ۳ */}
            {showHalves && !t.prime && (
              <>
                <div className="absolute inset-0 flex items-center justify-center rounded-3xl" style={{ ...HALF_FACE, clipPath: "inset(0 50% 0 0)", animation: "l577-crackL .8s ease-in both" }} aria-hidden>
                  <span className="text-4xl font-black" style={{ color: "#1F4A46" }}>{num(t.n, "fa")}</span>
                </div>
                <div className="absolute inset-0 flex items-center justify-center rounded-3xl" style={{ ...HALF_FACE, clipPath: "inset(0 0 0 50%)", animation: "l577-crackR .8s ease-in both" }} aria-hidden>
                  <span className="text-4xl font-black" style={{ color: "#1F4A46" }}>{num(t.n, "fa")}</span>
                </div>
              </>
            )}

            {/* gold «اول» badge on the prime tiles */}
            {cracked && t.prime && (
              <div
                className="absolute flex items-center gap-0.5 rounded-full"
                style={{
                  top: -12,
                  right: -10,
                  background: "#FFD154",
                  border: "2px solid #C9A227",
                  color: "#5a4300",
                  padding: "1px 7px",
                  zIndex: 3,
                  animation: initialSolvedRef.current ? undefined : "l577-pop .45s .45s ease both",
                }}
                dir={fa ? "rtl" : "ltr"}
              >
                <span className="text-[10px] font-black leading-[15px]">✓</span>
                <span className="text-[10px] font-black leading-[15px]">{fa ? "اول" : "prime"}</span>
              </div>
            )}
          </div>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9D6F2]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? `سه عدد اول: ${num(2, "fa")}، ${num(3, "fa")}، ${num(5, "fa")} — و یک عدد ناهم‌خانواده: ${num(9, "fa")}.`
              : "Three primes: 2, 3, 5 — and one outcast: 9."
            : fa
              ? "به ضرب‌پذیری عدد‌ها فکر کن."
              : "Think about which numbers can be split into equal groups."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#3A2C4F", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(9, "fa")} اول نیست؛ ${num(9, "fa")} = ${num(3, "fa")}×${num(3, "fa")}` : "9 isn't prime — 9 = 3×3"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#9575CD" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
