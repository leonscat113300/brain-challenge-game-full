"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 594 — The Hybrid Creature («جانور دورگه»). DOCX (594):        */
/* «سه تصویر از یک حیوان دیده می‌شود؛ یکی از آن‌ها در واقع تصویر        */
/* ترکیبی دو حیوان است.» solution: «تصویر دارای بخش‌های ناسازگار بدن   */
/* را انتخاب کن.» Mechanic: Hybrid-Creature Body Spot (easy).          */
/* SCENE: warm plum gallery wall (#4E2C42) with wainscot strip and two */
/* tiny glowing wall lamps. Three gold-framed portraits hang centered  */
/* at x 150 / 450 / 750, y=200 (frame 190×210, gold border, cream mat):*/
/* A left = teal bird (#2FA898) — round body, orange beak, 3-petal     */
/* feather crest, feather wing, fan tail, orange bird feet.            */
/* B middle = THE HYBRID: purple bird body (#9C7BD8) with the same     */
/* orange beak BUT pointy cat ears (pink inner), 3 whiskers each side, */
/* a fluffy curled cat tail and paw feet. Clearly composite.           */
/* C right = green bird (#43AA8B), identical anatomy to A.             */
/* Every frame carries a plaque reading «پرنده» / "Bird" — the joke.   */
/* Tap B → whisker/ear wiggle + «میو!» speech bubble + pop → win       */
/* after 900ms. Tap A/C → frame rattle + toast «این پرنده سر تا پا     */
/* پرنده است!». First tap → onProgress(0.5).                           */
/* hintPulse: dashed gold ring pulse on frame B (l594-hint).           */
/* DIFFERS from L502 odd-shape pick and L587 flipped-piece:            */
/* cross-species body-part inconsistency detection.                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#9C7BD8", "#FFD154", "#E0A62B", "#43AA8B"];

const FRAMES: Array<{ x: number; body: string; dark: string; hybrid: boolean }> = [
  { x: 150, body: "#2FA898", dark: "#1E6E60", hybrid: false }, // teal bird
  { x: 450, body: "#9C7BD8", dark: "#6B4FA8", hybrid: true }, // THE HYBRID
  { x: 750, body: "#43AA8B", dark: "#2E7A64", hybrid: false }, // green bird
];
const CORRECT_IDX = 1;

const ALLBIRD_TOAST = { fa: "این پرنده سر تا پا پرنده است!", en: "This one is all bird!" };

function BirdPortrait({ body, dark, hybrid }: { body: string; dark: string; hybrid: boolean }) {
  return (
    <svg viewBox="0 0 140 150" preserveAspectRatio="xMidYMid meet" className="block h-full w-full" aria-hidden>
      {/* tail */}
      {hybrid ? (
        <g fill="none" strokeLinecap="round">
          <path d="M100,96 C128,92 132,62 110,58 C96,56 94,72 105,74" stroke={dark} strokeWidth="10" />
          <path d="M100,96 C128,92 132,62 110,58 C96,56 94,72 105,74" stroke={body} strokeWidth="5" />
          <circle cx="103" cy="59" r="5" fill={dark} />
        </g>
      ) : (
        <g fill={body} stroke={dark} strokeWidth="3">
          <ellipse cx="28" cy="108" rx="8" ry="20" transform="rotate(-38 28 108)" />
          <ellipse cx="25" cy="94" rx="8" ry="22" transform="rotate(-18 25 94)" />
          <ellipse cx="27" cy="82" rx="8" ry="22" transform="rotate(-2 27 82)" />
        </g>
      )}
      {/* cat ears (hybrid only) */}
      {hybrid && (
        <g stroke={dark} strokeWidth="3" strokeLinejoin="round">
          <path d="M50,36 L43,9 L66,25 Z" fill={body} />
          <path d="M52,31 L48,15 L61,25 Z" fill="#F2A9C4" stroke="none" />
          <path d="M90,36 L97,9 L74,25 Z" fill={body} />
          <path d="M88,31 L92,15 L79,25 Z" fill="#F2A9C4" stroke="none" />
        </g>
      )}
      {/* feather crest (birds only) */}
      {!hybrid && (
        <g fill={body} stroke={dark} strokeWidth="2.5">
          <ellipse cx="59" cy="27" rx="5" ry="11" transform="rotate(-24 59 27)" />
          <ellipse cx="70" cy="22" rx="5" ry="12" />
          <ellipse cx="81" cy="27" rx="5" ry="11" transform="rotate(24 81 27)" />
        </g>
      )}
      {/* body + head blob */}
      <ellipse cx="70" cy="90" rx="33" ry="31" fill={body} stroke={dark} strokeWidth="3.5" />
      <ellipse cx="70" cy="100" rx="17" ry="15" fill="#FFFDF5" opacity="0.55" />
      <circle cx="70" cy="50" r="25" fill={body} stroke={dark} strokeWidth="3.5" />
      {/* beak (shared!) */}
      <path d="M70,52 L88,59 L70,66 Z" fill="#F29B38" stroke="#C97B1D" strokeWidth="2.5" strokeLinejoin="round" />
      {/* eye */}
      <circle cx="61" cy="45" r="4" fill="#2E2430" />
      <circle cx="59.5" cy="43.5" r="1.4" fill="#FFFDF5" />
      {/* whiskers (hybrid only) */}
      {hybrid && (
        <g stroke="#FFFDF5" strokeWidth="1.7" strokeLinecap="round" opacity="0.95" fill="none">
          <path d="M49,58 L28,53 M49,62 L27,61 M50,66 L30,69" />
          <path d="M93,58 L114,53 M93,62 L115,61 M92,66 L112,69" />
        </g>
      )}
      {/* wing */}
      <g stroke={dark} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85">
        <path d="M52,80 Q60,90 53,100" />
        <path d="M61,78 Q69,90 62,102" />
        <path d="M70,77 Q78,90 71,102" />
      </g>
      {/* feet */}
      {hybrid ? (
        <g>
          <ellipse cx="61" cy="131" rx="11" ry="7" fill="#E8B4D0" stroke="#B26FA0" strokeWidth="2.5" />
          <ellipse cx="79" cy="131" rx="11" ry="7" fill="#E8B4D0" stroke="#B26FA0" strokeWidth="2.5" />
          <path d="M57,126 L57,133 M65,126 L65,133 M75,126 L75,133 M83,126 L83,133" stroke="#B26FA0" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g stroke="#F29B38" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M62,120 L62,133 M78,120 L78,133" />
          <path d="M62,133 L56,139 M62,133 L68,139 M78,133 L72,139 M78,133 L84,139" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

export default function Level594({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [meow, setMeow] = useState(() => solved);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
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

  function wrong(msg: { fa: string; en: string }, idx: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setWrongIdx(idx);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setWrongIdx(null);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapFrame(i: number) {
    if (solved || celebrate || meow) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (i === CORRECT_IDX) {
      sfx.pop();
      setMeow(true);
      timers.current.push(window.setTimeout(() => win(), 900));
    } else {
      wrong(ALLBIRD_TOAST, i);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#3A2436">
      <style>{`
        @keyframes l594-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 20px #FFD154; } }
        @keyframes l594-rattle { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @keyframes l594-glow { 0%,100% { opacity: .4; } 50% { opacity: 1; } }
        @keyframes l594-wiggle { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
      `}</style>

      {/* gallery backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#4E2C42" stroke="#2E1830" strokeWidth="7" />
          {/* wainscot strip */}
          <rect x="6" y="312" width="888" height="142" rx="6" fill="#3A1F30" />
          <rect x="6" y="306" width="888" height="12" rx="6" fill="#C9A227" opacity="0.75" />
          {[70, 190, 310, 430, 550, 670, 790].map((px) => (
            <line key={`wp${px}`} x1={px} y1="322" x2={px} y2="448" stroke="#2E1830" strokeWidth="4" opacity="0.6" />
          ))}
          {/* wall lamps */}
          {[80, 820].map((lx) => (
            <g key={`lp${lx}`}>
              <rect x={lx - 4} y="96" width="8" height="22" rx="3" fill="#C9A227" />
              <path d={`M ${lx - 16} 96 L ${lx + 16} 96 L ${lx + 9} 78 L ${lx - 9} 78 Z`} fill="#E0A62B" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
              <ellipse cx={lx} cy="88" rx="13" ry="19" fill="#FFB84D" opacity="0.5" style={{ animation: "l594-glow 1.4s ease-in-out infinite" }} />
              <ellipse cx={lx} cy="90" rx="6" ry="10" fill="#FFD154" style={{ animation: "l594-glow 1.1s .2s ease-in-out infinite" }} />
            </g>
          ))}
          {/* tiny hanging rope marks above frames */}
          {[150, 450, 750].map((hx) => (
            <line key={`hr${hx}`} x1={hx} y1="26" x2={hx} y2="48" stroke="#2E1830" strokeWidth="3" opacity="0.7" />
          ))}
        </svg>
      </div>

      {/* the three framed portraits */}
      {FRAMES.map((f, i) => {
        const rattling = wrongIdx === i;
        const isHybridWin = i === CORRECT_IDX && meow;
        return (
          <div
            key={`fr${i}`}
            className="absolute"
            style={{
              left: `${pctX(f.x)}%`,
              top: `${pctY(200)}%`,
              width: "20.3%",
              height: "43.8%",
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              borderRadius: 14,
              animation: hl && i === CORRECT_IDX ? "l594-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <button
              type="button"
              onClick={() => tapFrame(i)}
              disabled={frozen || meow}
              aria-label={fa ? `پرترهٔ ${num(i + 1, "fa")}` : `portrait ${num(i + 1, "en")}`}
              className="block h-full w-full border-0 p-0"
              style={{
                background: "#FFF4DC",
                border: "6px solid #C9A227",
                borderRadius: 10,
                boxShadow: "0 4px 0 rgba(0,0,0,.35)",
                cursor: frozen || meow ? "default" : "pointer",
                padding: "7%",
                animation: rattling ? "l594-rattle .5s ease both" : undefined,
              }}
            >
              <div className="h-full w-full" style={isHybridWin ? { animation: "l594-wiggle .5s ease-in-out 2" } : undefined}>
                <BirdPortrait body={f.body} dark={f.dark} hybrid={f.hybrid} />
              </div>
            </button>
            {/* plaque: all three claim to be birds */}
            <div className="pointer-events-none absolute flex justify-center" style={{ left: 0, right: 0, bottom: -14, zIndex: 6 }} aria-hidden>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#FFF8E1", border: "2.5px solid #C9A227", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? "پرنده" : "Bird"}
              </span>
            </div>
          </div>
        );
      })}

      {/* meow! speech bubble above the hybrid */}
      {meow && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(56)}%`, transform: "translate(-50%, -50%)", zIndex: 34, animation: "pop-in .3s ease both" }} aria-hidden>
          <div className="relative rounded-2xl px-3 py-1.5" style={{ background: "#FFF8E1", border: "3px solid #C9A227", boxShadow: "0 3px 0 rgba(0,0,0,.3)" }}>
            <span className="text-sm font-black text-[#6B3A1E]" dir={fa ? "rtl" : "ltr"}>
              {fa ? "میو!" : "Meow!"}
            </span>
            <span className="absolute" style={{ left: "calc(50% - 7px)", bottom: -8, width: 13, height: 13, background: "#FFF8E1", borderRight: "3px solid #C9A227", borderBottom: "3px solid #C9A227", transform: "rotate(45deg)" }} />
          </div>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "پرترهٔ دورگه گوش و سبیل گربه داشت!"
              : "The hybrid portrait wore cat ears and whiskers!"
            : fa
              ? "به گوش‌ها، سبیل‌ها و دم نگاه کن؛ یک پرتره از دو موجود ساخته شده."
              : "Check ears, whiskers and tails; one portrait is built from two creatures."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #6B4FA8", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دورگه پیدا شد! میو!" : "Hybrid spotted! Meow!"}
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
