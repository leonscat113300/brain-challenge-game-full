"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 537 — The Flipped Number («عدد ورق‌خورده»). DOCX:               */
/* «کدام عدد با وارونه کردن صفحه تغییر نمی‌کند؟»                        */
/* Solution: 88 (digits built only from 180°-symmetric 1/8/0 shapes).   */
/* Mechanic: Seven-Segment Rotate-Verify (easy). Trap Hall.            */
/* SCENE: a paper board with four seven-segment tiles: 18, 66, 90, 88  */
/* and a big rotate button (180°). The whole board really turns with   */
/* a CSS transition so the player can verify each number.              */
/* INTERACTION: rotate the board (button, toggle) and tap the tile     */
/* that still reads the same. Wrong tile = mistake.                    */
/* WIN: tapping 88 (either orientation) → banner «۸۸ همیشه ۸۸ است!»    */
/* + confetti. hintPulse: the rotate button.                           */
/* DIFFERS from every rotate level before: digit-symmetry verification */
/* with a real page flip — new mechanism.                              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const NUMBERS = ["18", "66", "90", "88"];
const TILE_X = [232, 400, 568, 736];

/* seven-segment segment definitions in a 40x64 viewBox */
const SEG_PATHS: Record<string, string> = {
  a: "M 11 7 L 29 7",
  b: "M 33 11 L 33 28",
  c: "M 33 36 L 33 53",
  d: "M 11 57 L 29 57",
  e: "M 7 36 L 7 53",
  f: "M 7 11 L 7 28",
  g: "M 11 32 L 29 32",
};
const DIGIT_SEGS: Record<string, string[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "6": ["a", "c", "d", "e", "f", "g"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
};

function SevenSegDigit({ ch }: { ch: string }) {
  const on = DIGIT_SEGS[ch] ?? [];
  return (
    <svg viewBox="0 0 40 64" className="block h-full w-full" aria-hidden>
      {Object.entries(SEG_PATHS).map(([k, d]) => (
        <path key={k} d={d} fill="none" stroke={on.includes(k) ? "#1B5E20" : "#DCE8DD"} strokeWidth="7" strokeLinecap="round" />
      ))}
    </svg>
  );
}

function SevenSegNumber({ s }: { s: string }) {
  return (
    <div className="flex" style={{ gap: 3 }} dir="ltr">
      {s.split("").map((ch, i) => (
        <div key={`d${i}`} style={{ width: 19, height: 30 }}>
          <SevenSegDigit ch={ch} />
        </div>
      ))}
    </div>
  );
}

export default function Level537({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [rotated, setRotated] = useState(() => solved);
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

  function toggleRotate() {
    if (solved || celebrate) return;
    setRotated((r) => !r);
    sfx.whoosh();
    if (!solved && !rotated) onProgress(0.5);
  }

  function tapTile(i: number) {
    if (solved || celebrate) return;
    if (NUMBERS[i] === "88") {
      sfx.pop();
      timers.current.push(window.setTimeout(() => win(), 420));
    } else {
      wrong({
        fa: "با چرخش، شکل این عدد عوض می‌شود! دوباره وارونه کن و ببین.",
        en: "This number changes shape when flipped! Rotate and check again.",
      });
    }
  }

  const frozen = solved || celebrate;
  const hlRot = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l537-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l537-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* desk */}
          <rect x="60" y="396" width="780" height="18" rx="9" fill="#CFE6D2" stroke="#7BAF80" strokeWidth="4" />
          <circle cx="810" cy="80" r="26" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
          <path d="M 810 60 v 40 M 790 80 h 40" stroke="#C9A227" strokeWidth="3" />
        </svg>
      </div>

      {/* the paper board (rotates) */}
      <div
        className="absolute rounded-3xl"
        style={{
          left: `${pctX(540)}%`,
          top: `${pctY(235)}%`,
          width: "66%",
          height: "62%",
          transform: "translate(-50%, -50%)",
          background: "#FFFDF5",
          border: "6px solid #7BAF80",
          boxShadow: "0 8px 0 rgba(27,94,32,.18)",
          zIndex: 16,
        }}
      >
        <div
          className="flex h-full w-full items-center justify-around px-2"
          style={{ transform: rotated ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .8s cubic-bezier(.6,0,.3,1)" }}
        >
          {NUMBERS.map((s, i) => {
            const isWin = s === "88";
            return (
              <button
                key={`tile${i}`}
                type="button"
                onClick={() => tapTile(i)}
                disabled={frozen}
                aria-label={fa ? `عدد ${s}` : `number ${s}`}
                className="block rounded-2xl border-0 bg-transparent p-0 transition-transform active:scale-95"
                style={{
                  cursor: frozen ? "default" : "pointer",
                  animation: celebrate && isWin ? "l537-glow 1.3s ease-in-out infinite" : undefined,
                }}
              >
                <div
                  className="rounded-2xl"
                  style={{
                    padding: "7px 7px",
                    background: celebrate && isWin ? "#E3F4E4" : "#F4F9F4",
                    border: "3px solid #7BAF80",
                  }}
                >
                  <SevenSegNumber s={s} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* rotate button */}
      <button
        type="button"
        onClick={toggleRotate}
        disabled={frozen}
        aria-label={fa ? "چرخش صفحه" : "rotate the page"}
        className="absolute block rounded-full border-0 p-0 transition-transform active:scale-95"
        style={{
          left: `${pctX(118)}%`,
          top: `${pctY(118)}%`,
          width: 96,
          height: 96,
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle at 34% 30%, #9FE0A8, #35604B 72%)",
          border: "4px solid #1B5E20",
          boxShadow: "0 5px 0 #103a13",
          zIndex: 18,
          cursor: frozen ? "default" : "pointer",
          animation: hlRot ? "l537-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <svg viewBox="0 0 24 24" className="mx-auto mt-2.5 w-8" aria-hidden>
          <path d="M 20 12 a 8 8 0 1 1 -3-6.2 M 17 2 v 4 h 4" fill="none" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="block text-center text-[10px] font-black leading-6" style={{ color: "#D9F2DC" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `چرخش ${num(180, "fa")}°` : "rotate 180°"}
        </span>
      </button>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام عدد با وارونه کردن صفحه تغییر نمی‌کند؟" : "Which number stays the same when the page flips?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "88%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "۸۸ از هر دو طرف، خودش است!"
              : "88 reads 88 from both sides!"
            : fa
              ? "صفحه را وارونه کن، بعد عدد درست را انتخاب کن."
              : "Flip the page, then pick the unchanged number."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir="ltr">
              {fa ? "۸۸ همیشه ۸۸ است!" : "88 is always 88!"}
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
