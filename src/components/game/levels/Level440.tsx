"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Forged Document («سند جعلی»). DOCX:                     */
/* «سند اصلی میان چند کپی پنهان شده است.» — pick the document whose    */
/* signature matches the original sample. Mechanic: Signature Sample   */
/* Match (special).                                                    */
/* SCENE: top — a parchment strip labeled «نمونهٔ اصلی» / "Original    */
/* sample" with the genuine signature: big opening loop → zigzag →    */
/* final underline sweep. Below — 4 paper cards (slight rotations),    */
/* each with a signature: copy 1 = mirrored zigzag; copy 2 = EXACT     */
/* match (the answer); copy 3 = missing the underline sweep; copy 4 =  */
/* loop replaced by a straight start.                                  */
/* INTERACTION: tap the matching document → green check stamp pops on  */
/* it (rotate + scale) while red «جعلی» / "FAKE" stamps appear on the  */
/* rest → onProgress(1) → success badge «سند اصلی پیدا شد!» +         */
/* confetti → onSolved ~1.4s. Wrong taps → wobble + a red dashed circle*/
/* flashes over the differing flourish for ~800ms + rate-limited       */
/* onMistake.                                                          */
/* hintPulse: the sample strip pulses until a pick is made.            */
/* KEY LAYOUT: sample strip center (450,86) w 52% viewBox 220x90;      */
/* card centers x 132/344/556/768 y 302, w 19.5% aspect 3/4; card      */
/* signature viewBox 220x90; flaw circles: c1 (96,44) c3 (108,70)      */
/* c4 (30,46).                                                         */
/* DIFFERS from memory/match levels: pure visual comparison of ONE     */
/* stroke shape across 4 variants — no sequence, no drag.              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const INK = "#3E2723";
/* genuine signature: loop → zigzag (down-up-down-up) → underline sweep */
const MAIN = "M 18 56 C 14 26 48 12 58 34 C 64 48 44 58 46 44 C 48 34 58 28 66 32 L 78 54 L 92 26 L 104 52 L 116 30";
const MAIN_MIRROR_ZIG = "M 18 56 C 14 26 48 12 58 34 C 64 48 44 58 46 44 C 48 34 58 28 66 32 L 78 26 L 92 54 L 104 26 L 116 52";
const MAIN_STRAIGHT = "M 18 50 L 52 44 C 60 34 58 28 66 32 L 78 54 L 92 26 L 104 52 L 116 30";
const UNDERLINE = "M 26 70 Q 110 62 190 68";

const DOCS: { x: number; rot: number; main: string; underline: boolean; correct?: boolean; flaw?: { x: number; y: number } }[] = [
  { x: 132, rot: -3, main: MAIN_MIRROR_ZIG, underline: true, flaw: { x: 96, y: 44 } },
  { x: 344, rot: 2, main: MAIN, underline: true, correct: true },
  { x: 556, rot: -1.5, main: MAIN, underline: false, flaw: { x: 108, y: 70 } },
  { x: 768, rot: 2.5, main: MAIN_STRAIGHT, underline: true, flaw: { x: 30, y: 46 } },
];

function SignatureArt({ main, underline }: { main: string; underline: boolean }) {
  return (
    <svg viewBox="0 0 220 90" className="block h-full w-full" aria-hidden>
      <g fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d={main} />
        {underline && <path d={UNDERLINE} opacity="0.92" />}
      </g>
    </svg>
  );
}

export default function Level440({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [stamped, setStamped] = useState(() => solved);
  const [wrongDoc, setWrongDoc] = useState<number | null>(null);
  const [wrongKey, setWrongKey] = useState(0);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function tapDoc(i: number) {
    if (solved || stamped) return;
    if (DOCS[i].correct) {
      sfx.tick();
      setStamped(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
      return;
    }
    sfx.fail();
    setWrongDoc(i);
    setWrongKey((k) => k + 1);
    timers.current.push(window.setTimeout(() => setWrongDoc(null), 850));
    const now = Date.now();
    if (now - lastWrongRef.current >= 600) {
      lastWrongRef.current = now;
      onMistake({
        fa: "این امضا با نمونهٔ اصلی فرق دارد؛ خوب مقایسه کن!",
        en: "This signature differs from the sample; compare closely!",
      });
    }
  }

  const frozen = solved || stamped;
  const hlSample = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F3ECDC">
      <style>{`
        @keyframes l440-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-4deg); } 60% { transform: rotate(4deg); } }
        @keyframes l440-mark { 0% { transform: scale(.3); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l440-fade { 0% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes l440-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l440-stamp { 0% { transform: scale(2.4) rotate(-38deg); opacity: 0; } 60% { transform: scale(.92) rotate(-9deg); opacity: 1; } 100% { transform: scale(1) rotate(-14deg); opacity: 1; } }
      `}</style>

      {/* sample strip (top) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(86)}%`, width: "52%", minWidth: 300, transform: "translate(-50%, -50%)", zIndex: 12, animation: hlSample ? `l440-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <div style={{ background: "#F8EFD7", border: "3px solid #C9A227", borderRadius: 14, padding: "8px 14px", boxShadow: "0 3px 6px rgba(0,0,0,.12)" }}>
          <div className="flex items-center gap-2" dir={fa ? "rtl" : "ltr"}>
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
              <circle cx="10" cy="10" r="6.5" fill="#A9D3E8" stroke="#4E342E" strokeWidth="2.4" />
              <line x1="15" y1="15" x2="20.5" y2="20.5" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span className="text-[11px] font-black text-[#6D4C41]">{fa ? "نمونهٔ اصلی" : "Original sample"}</span>
          </div>
          <div style={{ aspectRatio: "220 / 64" }}>
            <SignatureArt main={MAIN} underline />
          </div>
        </div>
      </div>

      {/* the four document cards */}
      {DOCS.map((d, i) => (
        <div key={`doc${i}`} className="absolute" style={{ left: `${pctX(d.x)}%`, top: `${pctY(302)}%`, width: "19.5%", minWidth: 132, aspectRatio: "3 / 4", transform: `translate(-50%, -50%) rotate(${d.rot}deg)`, zIndex: 12 }}>
          <button
            type="button"
            aria-label={fa ? `${["کپی اول", "کپی دوم", "کپی سوم", "کپی چهارم"][i]}` : `copy ${i + 1}`}
            onClick={() => tapDoc(i)}
            disabled={frozen}
            className="relative block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer", animation: wrongDoc === i ? "l440-no .55s ease both" : undefined }}
          >
            <div style={{ width: "100%", height: "100%", background: "#FFFDF5", border: "3px solid #D9C6A6", borderRadius: 10, padding: "9% 8%", boxShadow: "0 3px 6px rgba(0,0,0,.12)" }}>
              {/* typed text lines */}
              <div className="flex flex-col" style={{ gap: "7%" }} aria-hidden>
                <div style={{ height: 4, width: "88%", borderRadius: 4, background: "#E4D7BC" }} />
                <div style={{ height: 4, width: "72%", borderRadius: 4, background: "#E4D7BC" }} />
                <div style={{ height: 4, width: "80%", borderRadius: 4, background: "#E4D7BC" }} />
              </div>
              <div style={{ position: "absolute", left: "8%", right: "8%", bottom: "6%", height: "44%", animation: wrongDoc === i ? `l440-mark .2s ease both` : undefined }}>
                <SignatureArt main={d.main} underline={d.underline} />
                {/* red circle over the differing flourish */}
                {wrongDoc === i && d.flaw && (
                  <svg key={wrongKey} viewBox="0 0 220 90" className="absolute inset-0 h-full w-full" aria-hidden>
                    <circle cx={d.flaw.x} cy={d.flaw.y} r="17" fill="none" stroke="#E53935" strokeWidth="3.5" strokeDasharray="7 5" style={{ animation: "l440-fade .85s ease both", transformOrigin: `${d.flaw.x}px ${d.flaw.y}px` }} />
                  </svg>
                )}
              </div>
            </div>

            {/* green check stamp on the correct pick */}
            {d.correct && stamped && (
              <div className="pointer-events-none absolute" style={{ left: "78%", top: "8%", width: "34%", aspectRatio: "1 / 1", animation: "l440-stamp .5s ease both" }} aria-hidden>
                <svg viewBox="0 0 44 44" className="block h-full w-full">
                  <circle cx="22" cy="22" r="19" fill="#7CB56B" stroke="#5E9150" strokeWidth="3.5" />
                  <path d="M 13 22.5 L 19 28.5 L 30.5 15" fill="none" stroke="#FFFDF5" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
            {/* red forged stamps on the rest */}
            {!d.correct && stamped && (
              <div className="pointer-events-none absolute flex items-center justify-center" style={{ left: "50%", top: "42%", width: "78%", height: "22%", transform: "translate(-50%, -50%) rotate(8deg)", border: "3px dashed #E53935", borderRadius: 10, background: "rgba(229,57,53,.14)", animation: `pop-in .4s ${0.12 * i}s ease both` }} aria-hidden>
                <span className="text-xs font-black text-[#C62828]" dir={fa ? "rtl" : "ltr"}>
                  {fa ? "جعلی" : "FAKE"}
                </span>
              </div>
            )}
          </button>
          {/* label chip */}
          <div className="pointer-events-none absolute" style={{ left: "50%", bottom: "-9%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #C9B896", borderRadius: 999, padding: "1px 10px", whiteSpace: "nowrap" }} aria-hidden>
            <span className="text-[10px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
              {fa ? `کپی ${["۱", "۲", "۳", "۴"][i]}` : `Copy ${i + 1}`}
            </span>
          </div>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "امضای اصلی، کپی‌ها را رسوا کرد! 📜"
              : "The real signature exposed the fakes! 📜"
            : fa
              ? "سند اصلی میان کپی‌ها گم شده؛ امضایش را با نمونه مقایسه کن."
              : "The real document hides among copies; compare signatures with the sample."}
        </p>
      </div>

      {/* celebration */}
      {stamped && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "24%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سند اصلی پیدا شد! 📜✨" : "The real document found! 📜✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "32%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
