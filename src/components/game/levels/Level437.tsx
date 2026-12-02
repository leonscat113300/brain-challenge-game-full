"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 437 — The Empty Display Case («ویترین خالی»). DOCX:           */
/* «یک شیء از موزه ناپدید شده؛ کدام جای خالی مربوط به آن است؟» —       */
/* "A museum object vanished; which empty spot belongs to it?"         */
/* Solution: match the dark silhouette inside the empty display case   */
/* with the object images.                                             */
/* Mechanic: Silhouette Case Matching (medium). Museum wall with three */
/* rounded display cases on a maroon velvet backing: case 1 holds a    */
/* golden crown (fits), case 2 a tall narrow vase (fits), case 3 is    */
/* EMPTY with a dark wide amphora-shaped silhouette shadow (the missing*/
/* object). Below, a pedestal row shows four objects: a wide two-      */
/* handled amphora (MATCH), a tall candlestick, a small ring, a folded */
/* scroll.                                                             */
/* INTERACTION: tap the amphora → it flies into the empty case (left/  */
/* top transition ~.9s), the silhouette fades away, glass sparkles pop */
/* → onProgress(1) → success badge («شیء گمشده پیدا شد!») → onSolved.  */
/* Wrong taps → rate-limited onMistake + wobble of the tapped object.  */
/* hintPulse: the empty case silhouette pulses; nothing after solve.   */
/* KEY COORDS: cases at x 185/450/715 (y 62-250); pedestal row x 150/  */
/* 348/546/744 (pedestal top y 322); amphora pedestal spot (150,262),  */
/* fly target (715,152).                                               */
/* DIFFERS from the other matching levels: the reference is a NEGATIVE */
/* shape (a shadow silhouette inside the case) rather than a picture,  */
/* and the match triggers a flight animation into the scene.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#C98A54", "#F48FB1", "#7CB56B"];

const CASE_X = [185, 450, 715];
const PED_X = [150, 348, 546, 744];
/* pedestal object 0 = amphora (correct), 1 = candlestick, 2 = ring, 3 = scroll */
const OBJ_POS = [
  { x: 150, y: 262 },
  { x: 348, y: 250 },
  { x: 546, y: 293 },
  { x: 744, y: 289 },
];
const OBJ_W = ["13%", "6.5%", "6.5%", "10%"];
const OBJ_MIN = [96, 44, 48, 72];
const OBJ_AR = ["96 / 100", "44 / 110", "60 / 60", "76 / 56"];
const FLY_TO = { x: 715, y: 152 };
const SPARKS = [
  { x: 660, y: 110, d: 0 },
  { x: 770, y: 100, d: 0.1 },
  { x: 655, y: 190, d: 0.2 },
  { x: 775, y: 195, d: 0.3 },
  { x: 715, y: 70, d: 0.4 },
];

function AmphoraArt({ landed }: { landed: boolean }) {
  return (
    <svg viewBox="0 0 96 100" className="block w-full" aria-hidden>
      <rect x="30" y="4" width="36" height="12" rx="5" fill="#C98A54" stroke="#A96F3E" strokeWidth="3" />
      <rect x="40" y="14" width="16" height="14" fill="#C98A54" stroke="#A96F3E" strokeWidth="3" />
      <path d="M 40 26 C 20 34 14 52 14 60 C 14 82 30 92 48 92 C 66 92 82 82 82 60 C 82 52 76 34 56 26 Z" fill="#C98A54" stroke="#A96F3E" strokeWidth="3" />
      <path d="M 15 42 C 3 42 3 62 16 62" fill="none" stroke="#A96F3E" strokeWidth="6" strokeLinecap="round" />
      <path d="M 81 42 C 93 42 93 62 80 62" fill="none" stroke="#A96F3E" strokeWidth="6" strokeLinecap="round" />
      <rect x="38" y="90" width="20" height="8" rx="3" fill="#B97B44" stroke="#A96F3E" strokeWidth="2.5" />
      <rect x="17" y="56" width="62" height="7" rx="3.5" fill="#B97B44" opacity="0.55" />
      <ellipse cx="34" cy="44" rx="6" ry="10" fill="#FFE1B8" opacity="0.45" />
      {landed && <circle cx="48" cy="58" r="4" fill="#FFF3C9" opacity="0.9" />}
    </svg>
  );
}

function SilhouetteArt() {
  return (
    <svg viewBox="0 0 110 92" className="block w-full" aria-hidden>
      <g fill="#3A2D22" opacity="0.55" stroke="#3A2D22" strokeWidth="6" strokeLinecap="round">
        <rect x="28" y="4" width="54" height="13" rx="6" stroke="none" />
        <rect x="44" y="15" width="22" height="13" stroke="none" />
        <path d="M 46 30 C 22 40 16 60 16 68 C 16 84 34 90 55 90 C 76 90 94 84 94 68 C 94 60 88 40 64 30 Z" strokeWidth="0" />
        <path d="M 17 46 C 6 46 6 66 18 66" fill="none" />
        <path d="M 93 46 C 104 46 104 66 92 66" fill="none" />
      </g>
    </svg>
  );
}

export default function Level437({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [fly, setFly] = useState(false);
  const [landed, setLanded] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* reopen of an already-solved level: frozen final state, no sounds */
  useEffect(() => {
    if (!solved) return;
    doneRef.current = true;
    setFly(true);
    setLanded(true);
    setDone(true);
  }, [solved]);

  function tapObj(i: number) {
    if (solved || doneRef.current || fly) return;
    if (i === 0) {
      doneRef.current = true;
      onProgress(1);
      sfx.whoosh();
      setFly(true);
      timers.current.push(
        window.setTimeout(() => {
          setLanded(true);
          sfx.sparkle();
          sfx.pop();
        }, 900)
      );
      timers.current.push(window.setTimeout(() => sfx.chime(), 1350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 1700));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1900)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 650) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 650));
    onMistake({
      fa: "شکلش با سایه نمی‌خواند؛ دوباره نگاه کن.",
      en: "Its shape doesn't match the shadow; look again.",
    });
  }

  const hlCase = hintPulse > 0 && !fly && !landed && !done && !solved;
  const NAMES = fa ? ["کوزهٔ دسته‌دار", "شمع‌دان", "انگشتر", "طومار"] : ["the two-handled jar", "the candlestick", "the ring", "the scroll"];

  return (
    <Scene bg="#F2E9DB">
      <style>{`
        @keyframes l437-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l437-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l437-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l437-shine { 0%,100% { opacity: .2; } 50% { opacity: .55; } }
      `}</style>

      {/* museum wall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F6ECDD" stroke="#A1887F" strokeWidth="7" />
          <line x1="31" y1="336" x2="869" y2="336" stroke="#C9B48A" strokeWidth="4" />
          <rect x="31" y="340" width="838" height="92" rx="14" fill="#E3D2B8" />
          {/* the three display cases */}
          {CASE_X.map((cx, k) => (
            <g key={`case${k}`}>
              <rect x={cx - 115} y="62" width="230" height="188" rx="16" fill="#8D6E63" stroke="#6D4C41" strokeWidth="5" />
              <rect x={cx - 101} y="76" width="202" height="160" rx="10" fill="#C97F72" stroke="#B96A5F" strokeWidth="3" />
              <line x1={cx - 78} y1="94" x2={cx - 30} y2="142" stroke="#FFF6DE" strokeWidth="10" strokeLinecap="round" opacity="0.22" style={{ animation: landed && k === 2 ? "l437-shine 1s ease-in-out 3" : undefined }} />
              <line x1={cx - 40} y1="86" x2={cx - 8} y2="118" stroke="#FFF6DE" strokeWidth="6" strokeLinecap="round" opacity="0.16" />
            </g>
          ))}
          {/* pedestal row */}
          {PED_X.map((px, k) => (
            <g key={`ped${k}`}>
              <rect x={px - 62} y="322" width="124" height="16" rx="6" fill="#C9B48A" stroke="#A98E5F" strokeWidth="3" />
              <rect x={px - 44} y="338" width="88" height="14" rx="5" fill="#B9A276" stroke="#A98E5F" strokeWidth="3" />
            </g>
          ))}
        </svg>
      </div>

      {/* case contents: crown / tall vase / dark amphora silhouette */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(185)}%`, top: `${pctY(150)}%`, width: "14%", minWidth: 74, aspectRatio: "90 / 62", transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
        <svg viewBox="0 0 90 62" className="block w-full">
          <path d="M 12 42 L 12 20 L 27 32 L 45 12 L 63 32 L 78 20 L 78 42 Z" fill="#E9C46A" stroke="#B98A1F" strokeWidth="3" strokeLinejoin="round" />
          <rect x="12" y="40" width="66" height="16" rx="4" fill="#E9C46A" stroke="#B98A1F" strokeWidth="3" />
          <circle cx="12" cy="18" r="3.5" fill="#E9C46A" stroke="#B98A1F" strokeWidth="2" />
          <circle cx="45" cy="10" r="3.5" fill="#E9C46A" stroke="#B98A1F" strokeWidth="2" />
          <circle cx="78" cy="18" r="3.5" fill="#E9C46A" stroke="#B98A1F" strokeWidth="2" />
          <circle cx="45" cy="48" r="5" fill="#F48FB1" stroke="#C96F78" strokeWidth="2" />
          <circle cx="27" cy="48" r="4" fill="#7EC3E8" stroke="#4E97B8" strokeWidth="2" />
          <circle cx="63" cy="48" r="4" fill="#7CB56B" stroke="#5E9150" strokeWidth="2" />
        </svg>
      </div>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(148)}%`, width: "6.5%", minWidth: 42, aspectRatio: "44 / 110", transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
        <svg viewBox="0 0 44 110" className="block w-full">
          <rect x="12" y="4" width="20" height="9" rx="4" fill="#8FBF9F" stroke="#5E9150" strokeWidth="2.5" />
          <rect x="16" y="12" width="12" height="16" fill="#8FBF9F" stroke="#5E9150" strokeWidth="2.5" />
          <path d="M 16 28 C 8 40 6 60 6 74 C 6 94 14 104 22 104 C 30 104 38 94 38 74 C 38 60 36 40 28 28 Z" fill="#8FBF9F" stroke="#5E9150" strokeWidth="3" />
          <line x1="9" y1="60" x2="35" y2="60" stroke="#5E9150" strokeWidth="2.5" opacity="0.6" />
          <ellipse cx="15" cy="46" rx="4" ry="9" fill="#DFF0E2" opacity="0.6" />
        </svg>
      </div>
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(715)}%`,
          top: `${pctY(154)}%`,
          width: "15%",
          minWidth: 78,
          aspectRatio: "110 / 92",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          opacity: landed ? 0 : 1,
          transition: "opacity .5s ease",
          animation: hlCase ? `l437-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
        aria-hidden
      >
        <SilhouetteArt />
      </div>
      {/* empty-spot tag under case 3 */}
      {!landed && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(715)}%`, top: `${pctY(268)}%`, transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
          <span className="block rounded-full px-2.5 py-0.5 text-[10px] font-black" style={{ background: "#FFF8E7", color: "#8D8064", border: "2px solid #D9C6A6", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "جای خالی" : "empty spot"}
          </span>
        </div>
      )}

      {/* the four pedestal objects (the amphora flies into the case) */}
      {OBJ_POS.map((p, i) => {
        const pos = i === 0 && fly ? FLY_TO : p;
        return (
          <div
            key={`obj${i}`}
            className="absolute"
            style={{
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: OBJ_W[i],
              minWidth: OBJ_MIN[i],
              aspectRatio: OBJ_AR[i],
              transform: "translate(-50%, -50%)",
              zIndex: i === 0 && fly ? 40 : 16,
              transition: i === 0 ? "left .9s cubic-bezier(.4,1.05,.5,1), top .9s cubic-bezier(.4,1.05,.5,1)" : undefined,
              visibility: i === 0 && landed && done ? "visible" : undefined,
            }}
          >
            <button
              type="button"
              aria-label={NAMES[i]}
              onClick={() => tapObj(i)}
              disabled={solved || done || (i === 0 && fly)}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{ cursor: solved || done || (i === 0 && fly) ? "default" : "pointer" }}
            >
              <div
                className="h-full w-full"
                style={{
                  animation: shakeIdx === i ? "l437-no .6s ease both" : undefined,
                  filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))",
                }}
              >
                {i === 0 ? <AmphoraArt landed={landed} /> : i === 1 ? (
                  <svg viewBox="0 0 44 110" className="block w-full" aria-hidden>
                    <path d="M 22 10 C 24 14 27 16 27 20 A 5 5 0 1 1 17 20 C 17 16 20 14 22 10 Z" fill="#F2A03D" stroke="#C9721F" strokeWidth="1.8" />
                    <line x1="22" y1="24" x2="22" y2="28" stroke="#8D6E63" strokeWidth="2" />
                    <rect x="16" y="26" width="12" height="22" rx="3" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="2.5" />
                    <rect x="19" y="46" width="6" height="46" fill="#D4B46A" stroke="#B08A3E" strokeWidth="2.5" />
                    <ellipse cx="22" cy="52" rx="9" ry="3.5" fill="#D4B46A" stroke="#B08A3E" strokeWidth="2" />
                    <ellipse cx="22" cy="70" rx="7" ry="3" fill="#D4B46A" stroke="#B08A3E" strokeWidth="2" />
                    <ellipse cx="22" cy="94" rx="16" ry="6" fill="#D4B46A" stroke="#B08A3E" strokeWidth="2.5" />
                    <rect x="8" y="92" width="28" height="9" rx="4" fill="#D4B46A" stroke="#B08A3E" strokeWidth="2.5" />
                  </svg>
                ) : i === 2 ? (
                  <svg viewBox="0 0 60 60" className="block w-full" aria-hidden>
                    <circle cx="30" cy="36" r="15" fill="none" stroke="#B98A1F" strokeWidth="11" />
                    <circle cx="30" cy="36" r="15" fill="none" stroke="#E3B23C" strokeWidth="8" />
                    <path d="M 30 4 L 39 15 L 30 26 L 21 15 Z" fill="#F48FB1" stroke="#C96F78" strokeWidth="2.5" />
                    <circle cx="30" cy="36" r="3" fill="#B98A1F" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 76 56" className="block w-full" aria-hidden>
                    <rect x="10" y="16" width="56" height="24" rx="12" fill="#FFF3D9" stroke="#C9B48A" strokeWidth="3" />
                    <circle cx="16" cy="28" r="9" fill="#FFEFC7" stroke="#C9B48A" strokeWidth="2.5" />
                    <circle cx="16" cy="28" r="4" fill="#FFF8E7" stroke="#C9B48A" strokeWidth="2" />
                    <circle cx="60" cy="28" r="9" fill="#FFEFC7" stroke="#C9B48A" strokeWidth="2.5" />
                    <rect x="34" y="14" width="8" height="28" rx="3" fill="#C97F6B" stroke="#A9584C" strokeWidth="2" />
                  </svg>
                )}
              </div>
            </button>
          </div>
        );
      })}

      {/* glass sparkles once the amphora lands in the case */}
      {landed &&
        SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: done ? `l437-star 1s ${p.d}s ease both` : "l437-star 1s ease both" }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "شکل سایه جواب را لو داد! 🏺✨"
              : "The silhouette gave the answer away! 🏺✨"
            : landed
              ? fa
                ? "کوزهٔ گمشده سر جایش نشست!"
                : "The missing jar is back in its case!"
              : fa
                ? "یک شیء از موزه ناپدید شده؛ سایهٔ ویترین خالی را با شیءهای روی پایه‌ها مقایسه کن."
                : "A museum object vanished; compare the shadow in the empty case with the objects below."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "شیء گمشده پیدا شد! 🏺✨" : "The missing object is found! 🏺✨"}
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
