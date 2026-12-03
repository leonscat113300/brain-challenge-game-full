"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 561 — The Final Letter («حرف پایانی»). DOCX (561):             */
/* «استاد می‌گوید: "من همیشه در پایان هستم، اما هرگز آغاز نمی‌شوم."     */
/* منظور چیست؟» — answer: the letter «ن»; it exists in «پایان» and is   */
/* absent from «آغاز».                                                  */
/* Mechanic: Letter-Position Riddle Tap (easy).                         */
/* SCENE: an old master's study — desk, candle, books, and two framed   */
/* word plaques on the wall: «پایان» split into 5 boxed letters and     */
/* «آغاز» into 4 (RTL: first letter rightmost). A riddle scroll chip    */
/* hangs at the top; 4 letter chips sit in the bottom row.              */
/* INTERACTION: tap a chip → sfx.tick → EVERY occurrence of that letter */
/* in both plaques lights gold (scale-pop). Only «ن» lights the very    */
/* end of «پایان» and nothing in «آغاز» → gold ring + badge, auto win.  */
/* Wrong picks light their (decoy) occurrences, show a position-based   */
/* message, then reset after 1100ms.                                    */
/* WIN: badge pop on the «ن» chip, banner + confetti.                   */
/* hintPulse: the «ن» chip (l561-hint).                                 */
/* DIFFERS from L543 chip-choice: correctness depends on the POSITION   */
/* of a letter inside two framed words (end vs beginning), with         */
/* per-occurrence highlighting instead of a plain fact pick.            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

/* letters in reading order; RTL rendering → index 0 is the RIGHTMOST box */
const PAYAN = ["پ", "ا", "ی", "ا", "ن"];
const AGHAZ = ["آ", "غ", "ا", "ز"];
const PAYAN_X = [361, 306, 251, 196, 141]; /* box left-x per logical index */
const AGHAZ_X = [725, 670, 615, 560];
const BOX_W = 46;
const PAYAN_C = PAYAN_X.map((x) => x + BOX_W / 2);
const AGHAZ_C = AGHAZ_X.map((x) => x + BOX_W / 2);

const CHIPS: Array<{ ch: string; x: number }> = [
  { ch: "ن", x: 210 },
  { ch: "پ", x: 370 },
  { ch: "ا", x: 530 },
  { ch: "ز", x: 690 },
];

const WRONG_MSGS: Record<string, { fa: string; en: string }> = {
  "پ": { fa: "تو «آغازِ» پایان هستی، نه پایانِ آن!", en: "You are the BEGINNING of 'payan', not its end!" },
  "ا": { fa: "تو در هر دو واژه آمده‌ای؛ استاد گفت هرگز در آغاز!", en: "You appear in both words — the master said never in 'aghaaz'!" },
  "ز": { fa: "تو پایانِ «آغاز» هستی، نه پایانِ «پایان»!", en: "You end 'aghaaz', but you never end 'payan'!" },
};

function hits(word: string[], ch: string): number[] {
  return word.map((l, i) => (l === ch ? i : -1)).filter((i) => i >= 0);
}

export default function Level561({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [lit, setLit] = useState<{ p: number[]; a: number[] } | null>(() => (solved ? { p: [4], a: [] } : null));
  const [winPick, setWinPick] = useState<string | null>(() => (solved ? "ن" : null));
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const wonRef = useRef(false);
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

  function pick(ch: string) {
    if (solved || celebrate) return;
    sfx.tick();
    const h = { p: hits(PAYAN, ch), a: hits(AGHAZ, ch) };
    if (ch === "ن") {
      wonRef.current = true;
      setLit(h);
      setWinPick(ch);
      sfx.pop();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 800));
    } else {
      setLit(h);
      timers.current.push(
        window.setTimeout(() => setLit((cur) => (wonRef.current || solved ? cur : null)), 1100),
      );
      wrong(WRONG_MSGS[ch]);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l561-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l561-lit { 0% { transform: scale(.55); } 55% { transform: scale(1.22); } 100% { transform: scale(1); } }
        @keyframes l561-flame { 0%,100% { transform: scaleY(1) scaleX(1); opacity: 1; } 50% { transform: scaleY(1.2) scaleX(.9); opacity: .85; } }
      `}</style>

      {/* master's study */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6F1FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* wall dots */}
          {[[70, 78], [150, 60], [250, 92], [480, 70], [590, 96], [700, 62], [800, 88], [846, 150], [60, 150], [410, 60]].map(([dx, dy]) => (
            <circle key={`wd${dx}-${dy}`} cx={dx} cy={dy} r="5" fill="#9575CD" opacity="0.35" />
          ))}
          {/* floor */}
          <rect x="6" y="398" width="888" height="56" rx="22" fill="#E4DCF2" />

          {/* plaque 1: «پایان» */}
          <rect x="116" y="118" width="316" height="104" rx="18" fill="#FBF7FF" stroke="#4A2C6D" strokeWidth="6" />
          {PAYAN.map((ch, i) => {
            const isLit = !!lit && lit.p.includes(i);
            return (
              <g key={`pw${i}`}>
                <rect
                  x={PAYAN_X[i]}
                  y={144}
                  width={BOX_W}
                  height={52}
                  rx="10"
                  fill={isLit ? "#FFD154" : "#FFFFFF"}
                  stroke="#4A2C6D"
                  strokeWidth="3.5"
                  style={isLit ? { transformBox: "fill-box", transformOrigin: "center", animation: solved ? undefined : "l561-lit .6s ease both" } : undefined}
                />
                <text x={PAYAN_C[i]} y={179} fontSize="26" fontWeight={900} fill="#4A2C6D" textAnchor="middle">{ch}</text>
              </g>
            );
          })}
          <text x="274" y="250" fontSize="17" fontWeight={900} fill="#9575CD" textAnchor="middle">پایان</text>

          {/* plaque 2: «آغاز» */}
          <rect x="530" y="126" width="270" height="96" rx="18" fill="#FBF7FF" stroke="#4A2C6D" strokeWidth="6" />
          {AGHAZ.map((ch, i) => {
            const isLit = !!lit && lit.a.includes(i);
            return (
              <g key={`aw${i}`}>
                <rect
                  x={AGHAZ_X[i]}
                  y={151}
                  width={BOX_W}
                  height={46}
                  rx="10"
                  fill={isLit ? "#FFD154" : "#FFFFFF"}
                  stroke="#4A2C6D"
                  strokeWidth="3.5"
                  style={isLit ? { transformBox: "fill-box", transformOrigin: "center", animation: solved ? undefined : "l561-lit .6s ease both" } : undefined}
                />
                <text x={AGHAZ_C[i]} y={182} fontSize="24" fontWeight={900} fill="#4A2C6D" textAnchor="middle">{ch}</text>
              </g>
            );
          })}
          <text x="665" y="250" fontSize="17" fontWeight={900} fill="#9575CD" textAnchor="middle">آغاز</text>

          {/* desk */}
          <rect x="36" y="336" width="140" height="14" rx="7" fill="#B39DDB" stroke="#4A2C6D" strokeWidth="4" />
          <rect x="52" y="350" width="14" height="44" rx="4" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" />
          <rect x="146" y="350" width="14" height="44" rx="4" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" />
          {/* books + inkpot on the desk */}
          <rect x="58" y="318" width="44" height="18" rx="5" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3" />
          <rect x="64" y="304" width="36" height="14" rx="5" fill="#4A2C6D" />
          <rect x="150" y="322" width="14" height="14" rx="4" fill="#4A2C6D" />
          {/* candle */}
          <circle cx="123" cy="282" r="17" fill="rgba(255,209,84,.3)" />
          <rect x="112" y="294" width="22" height="42" rx="8" fill="#FFF9E8" stroke="#4A2C6D" strokeWidth="3.5" />
          <line x1="123" y1="294" x2="123" y2="289" stroke="#4A2C6D" strokeWidth="2" />
          <path
            d="M 123 268 C 129 277 130 284 123 289 C 116 284 117 277 123 268 Z"
            fill="#FFD154"
            stroke="#C9A227"
            strokeWidth="2"
            style={{ transformBox: "fill-box", transformOrigin: "center bottom", animation: "l561-flame 1.1s ease-in-out infinite" }}
          />
        </svg>
      </div>

      {/* riddle scroll chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "6.5%", margin: "0 auto", width: "fit-content", maxWidth: "80%", zIndex: 16 }} role="status">
        <span
          className="block rounded-2xl px-3.5 py-1.5 text-center text-[11px] font-black"
          style={{ background: "#FFF8E1", border: "3px solid #4A2C6D", color: "#4A2C6D" }}
          dir={fa ? "rtl" : "ltr"}
        >
          {fa
            ? "«همیشه در پایان هستم، هرگز در آغاز نمی‌آیم.» من کدام حرفم؟"
            : "\"I am always at the end, never at the beginning.\" Which letter am I?"}
        </span>
      </div>

      {/* letter chips */}
      {CHIPS.map((c) => {
        const isWin = winPick === c.ch;
        return (
          <button
            key={c.ch}
            type="button"
            onClick={() => pick(c.ch)}
            disabled={frozen}
            aria-label={fa ? `حرف ${c.ch}` : `letter ${c.ch}`}
            className="absolute grid place-items-center rounded-2xl border-0 p-0 transition-transform active:scale-105"
            style={{
              left: `${pctX(c.x)}%`,
              top: `${pctY(405)}%`,
              width: 58,
              height: 58,
              transform: "translate(-50%, -50%)",
              background: isWin ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : "#FBF7FF",
              border: isWin ? "3px solid #E0A62B" : "3px solid #4A2C6D",
              boxShadow: isWin
                ? "0 0 0 5px rgba(255,209,84,.55), 0 3px 0 rgba(74,44,109,.4)"
                : "0 3px 0 rgba(74,44,109,.35)",
              zIndex: 22,
              cursor: frozen ? "default" : "pointer",
              animation: hl && c.ch === "ن" ? "l561-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <span className="text-[26px] font-black leading-none" style={{ color: "#4A2C6D" }}>{c.ch}</span>
            {isWin && (
              <span
                className="absolute font-black"
                style={{
                  top: -16,
                  right: -12,
                  background: "#FFD154",
                  border: "2px solid #C9A227",
                  color: "#4E342E",
                  borderRadius: 999,
                  padding: "1px 7px",
                  fontSize: 9.5,
                  whiteSpace: "nowrap",
                  zIndex: 24,
                  animation: "pop-in .35s ease both",
                }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "همین است!" : "That's it!"}
              </span>
            )}
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "حرف «ن» پایانِ «پایان» است و هرگز در «آغاز» نیست!"
              : "Letter Nun ends 'payan' — and never appears in 'aghaaz'!"
            : fa
              ? `${num(2, fa ? "fa" : "en")} واژه روی دیوار است؛ حرفی را انتخاب کن که همیشه در پایان می‌آید.`
              : `${num(2, fa ? "fa" : "en")} words hang on the wall — pick the letter always found at the end.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همین است! حرف «ن» همیشه در پایان است." : "That's it! The letter Nun is always at the end."}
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
