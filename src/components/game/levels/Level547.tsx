"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 547 — The Deceptive Vessels («ظرف‌های فریبنده»). DOCX (547):   */
/* «کدام ظرف با وجود حجم کمتر، آب بیشتری دارد؟» — pick the vessel with */
/* the higher water level once the SHAPES are considered: the narrow   */
/* tall vase (B) holds far more water than the wide shallow bowl (A)   */
/* or the mid mug (C), despite its smaller capacity.                   */
/* Mechanic: Cross-Section Volume Reveal Tap (medium). Final Trial.    */
/* SCENE: three transparent vessels on a shelf, water levels visible;  */
/* a measuring tank appears at reveal time.                            */
/* INTERACTION: tap the vessel you believe holds the most water —      */
/* wrong taps explain width×depth; the right tap drains all vessels    */
/* into the tank to prove the winner.                                  */
/* WIN: tank fills, crown over B, banner + confetti. hintPulse: B.     */
/* DIFFERS from L523 Tap-Pour Jug State Machine: no pouring state      */
/* machine — a single compare-then-reveal observation.                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const WATER = "#9FDBF0";
const WATER_EDGE = "#C7EBF7";

export default function Level547({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [drain, setDrain] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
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

  function pick(i: number) {
    if (solved || celebrate) return;
    if (i === 1) {
      sfx.pop();
      setDrain(true);
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 1400));
    } else if (i === 0) {
      wrong({
        fa: "ظرف A پهن است ولی آبش کم‌عمق است؛ پهنا به‌تنهایی آب نمی‌سازد!",
        en: "Bowl A is wide but shallow; width alone is not water!",
      });
    } else {
      wrong({
        fa: "ظرف C وسطی است؛ سطح آبش هنوز پایین‌تر از گلدان باریک است!",
        en: "Mug C sits in the middle; its level is still below the tall vase!",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const waterStyle = (bx: number, by: number): React.CSSProperties => ({
    transformBox: "view-box",
    transformOrigin: `${bx}px ${by}px`,
    transform: drain ? "scaleY(0.1)" : "scaleY(1)",
    transition: "transform 1.1s ease",
  });
  const amounts = [
    { fa: "آب ≈ ۵٫۳۰۰", en: "≈ 5,300" },
    { fa: "آب ≈ ۱۱٫۲۰۰", en: "≈ 11,200" },
    { fa: "آب ≈ ۸٫۷۰۰", en: "≈ 8,700" },
  ];

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l547-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l547-pop { 0% { transform: translate(-50%,-50%) scale(0); } 70% { transform: translate(-50%,-50%) scale(1.25); } 100% { transform: translate(-50%,-50%) scale(1); } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
          {/* shelf */}
          <rect x="60" y="310" width="780" height="18" rx="9" fill="#D9CFA6" stroke="#8B7B45" strokeWidth="3" />

          {/* A — wide shallow bowl */}
          <path d="M 150 220 L 400 220 L 380 310 L 170 310 Z" fill="#FFFDF5" stroke="#827717" strokeWidth="5" />
          <g style={waterStyle(275, 310)}>
            <polygon points="180,284 370,284 375,310 175,310" fill={WATER} />
            <line x1="180" y1="284" x2="370" y2="284" stroke={WATER_EDGE} strokeWidth="4" />
          </g>

          {/* B — narrow tall vase (the winner) */}
          <rect x="470" y="140" width="75" height="170" rx="12" fill="#FFFDF5" stroke="#827717" strokeWidth="5" />
          <g style={waterStyle(507, 308)}>
            <rect x="474" y="146" width="67" height="160" rx="8" fill={WATER} />
            <line x1="474" y1="148" x2="541" y2="148" stroke={WATER_EDGE} strokeWidth="4" />
          </g>

          {/* C — mid mug with handle */}
          <rect x="640" y="230" width="140" height="80" rx="10" fill="#FFFDF5" stroke="#827717" strokeWidth="5" />
          <path d="M 780 246 Q 806 246 806 270 Q 806 294 780 294" fill="none" stroke="#827717" strokeWidth="5" />
          <g style={waterStyle(710, 308)}>
            <rect x="644" y="244" width="132" height="62" rx="7" fill={WATER} />
            <line x1="644" y1="246" x2="776" y2="246" stroke={WATER_EDGE} strokeWidth="4" />
          </g>

          {/* crown over B on celebration */}
          {celebrate && (
            <g style={{ animation: "l547-pop .45s ease both", transformBox: "view-box", transformOrigin: "507px 118px" }}>
              <path d="M 487 130 L 494 112 L 507 124 L 520 112 L 527 130 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
            </g>
          )}

          {/* measuring tank (reveal) */}
          {drain && (
            <g>
              <rect x="60" y="356" width="150" height="80" rx="12" fill="#FFFDF5" stroke="#827717" strokeWidth="4" />
              {[366, 380, 394, 408, 422].map((y) => (
                <line key={`tk${y}`} x1="66" y1={y} x2="76" y2={y} stroke="#B8B39B" strokeWidth="2.5" />
              ))}
              <rect x="82" y="362" width="120" height="68" rx="8" fill={WATER} style={{ transformBox: "view-box", transformOrigin: "142px 430px", animation: "l547-fill 1.2s .35s ease both" }} />
              <text x="135" y="416" fontSize="12" fontWeight="900" fill="#2C5A6E" textAnchor="middle">
                {fa ? "انباره" : "tank"}
              </text>
            </g>
          )}
        </svg>
        <style>{`@keyframes l547-fill { from { transform: scaleY(0); } to { transform: scaleY(1); } }`}</style>
      </div>

      {/* vessel tap zones */}
      {[
        { i: 0, x: 275, y: 265, label: { fa: "ظرف پهن A", en: "bowl A" } },
        { i: 1, x: 507, y: 250, label: { fa: "گلدان باریک B", en: "vase B" } },
        { i: 2, x: 710, y: 275, label: { fa: "لیوان C", en: "mug C" } },
      ].map((v) => (
        <button
          key={`v${v.i}`}
          type="button"
          onClick={() => pick(v.i)}
          disabled={frozen}
          aria-label={fa ? v.label.fa : v.label.en}
          className="absolute block rounded-2xl border-0 bg-transparent p-0 transition-transform active:scale-105"
          style={{
            left: `${pctX(v.x)}%`,
            top: `${pctY(v.y)}%`,
            width: 88,
            height: 72,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
            animation: hl && v.i === 1 ? "l547-hint 1.1s ease-in-out infinite" : undefined,
          }}
        />
      ))}

      {/* A/B/C tags */}
      {[
        { x: 275, ch: "A" },
        { x: 507, ch: "B" },
        { x: 710, ch: "C" },
      ].map((t) => (
        <div key={`t${t.ch}`} className="pointer-events-none absolute" style={{ left: `${pctX(t.x)}%`, top: `${pctY(196)}%`, transform: "translate(-50%, -50%)", zIndex: 18 }} aria-hidden>
          <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black" style={{ background: "#827717", color: "#FFF7DE" }} dir="ltr">
            {t.ch}
          </span>
        </div>
      ))}

      {/* water amount tags on win */}
      {celebrate &&
        amounts.map((a, i) => (
          <div key={`am${i}`} className="pointer-events-none absolute" style={{ left: `${pctX([275, 507, 710][i])}%`, top: `${pctY(348)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
            <span className="block rounded-full px-1.5 py-0 text-[8px] font-black" style={{ background: i === 1 ? "#FFD154" : "#FFFDF5", border: "1.5px solid #C9A227", color: i === 1 ? "#5d4700" : "#5a5233" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? a.fa : a.en}
            </span>
          </div>
        ))}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(48)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام ظرف با وجود حجمِ کمتر، آب بیشتری دارد؟" : "Which vessel holds more water despite being smaller?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "86%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "گلدان باریک با سطح آبِ بالا، بیشترِ همه آب داشت!"
              : "The narrow vase with the high level held the most water!"
            : fa
              ? "پهنا و ارتفاع آب را با هم بسنج، بعد لمس کن."
              : "Weigh width AND level together, then tap."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ظرف باریک‌تر، آب بیشتر!" : "Narrower vessel, more water!"}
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
