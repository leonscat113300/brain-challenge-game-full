"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 508 — The Hidden Number («عدد مخفی»). World 53 «تالار منطق»   */
/* (wine #6D1A36, soft #F4E6EB). Vault room: a big safe door with a    */
/* round dial window showing the current guess, a horizontal range bar */
/* (end labels ۱ / ۱۰۰) whose filled band marks the remaining interval */
/* [low..high], a draggable thumb, and a round «حدس!» pill button.     */
/* MECHANIC (Halving-Range Guess Dial, medium): the hidden target is   */
/* fixed at 64 (deterministic, never displayed until the win). Tap the */
/* track anywhere or drag the thumb → value = Math.round(1 +           */
/* ((clientX - left) / width) * 99) clamped 1..100, shown on the dial. */
/* «حدس!» wiggles the door 0.6s, then evaluates: value 64 → door panel */
/* swings open (rotateY), gems burst inside, sfx.cheer → winSequence   */
/* 800ms later (≤7 guesses adds the «با حدس هوشمندانه!» badge — the    */
/* binary-search optimum); value > 64 → «کمتر!» bubble + high =        */
/* value-1 (green tick left at the old high); value < 64 → «بیشتر!» +  */
/* low = value+1; guessing outside [low..high] → mistake, no change.   */
/* PROGRESS: onProgress(min(1, guessesUsed/10)) after each feedback.   */
/* hintPulse: 1→glow track; 2→glow Guess button; 3→strong glow both.   */
/* QA PATH (deterministic): tap track ~50% (value 51 → «بیشتر!»),      */
/* ~75% (value 75 → «کمتر!»), then ~64% (value 64) → Guess → win.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const TARGET = 64;
const DOOR_POS = { x: 450, y: 205 };
const TRACK_POS = { x: 450, y: 358 };
const BTN_POS = { x: 450, y: 420 };

function starPath(cx: number, cy: number, r: number): string {
  const r2 = r * 0.42;
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r2;
    pts.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

export default function Level508({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [guess, setGuess] = useState(() => (solved ? TARGET : 50));
  const [low, setLow] = useState(() => (solved ? TARGET : 1));
  const [high, setHigh] = useState(() => (solved ? TARGET : 100));
  const [guessesUsed, setGuessesUsed] = useState(() => (solved ? 1 : 0));
  const [thinking, setThinking] = useState(false);
  const [feedback, setFeedback] = useState<"less" | "more" | null>(null);
  const [marks, setMarks] = useState<number[]>([]);
  const [opened, setOpened] = useState(() => solved);
  const [smart, setSmart] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* drag the thumb along the track → snap value */
  const thumbDrag = useDragMove((d, api) => {
    api.reset();
    if (frozen || thinking || opened || !d.everMoved) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const frac = Math.min(1, Math.max(0, (guess - 1) / 99 + d.x / rect.width));
    const v = Math.min(100, Math.max(1, Math.round(1 + frac * 99)));
    if (v !== guess) {
      setGuess(v);
      sfx.click();
    }
  });

  /* tap the track anywhere → proportional value (deterministic QA math) */
  function trackTap(e: React.MouseEvent) {
    if (frozen || thinking || opened) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const v = Math.min(100, Math.max(1, Math.round(1 + frac * 99)));
    if (v !== guess) {
      setGuess(v);
      sfx.click();
    }
  }

  function pressGuess() {
    if (frozen || thinking || opened) return;
    sfx.click();
    const tried = guess;
    const prevUsed = guessesUsed;
    setThinking(true);
    timers.current.push(
      window.setTimeout(() => {
        setThinking(false);
        if (tried === TARGET) {
          setGuessesUsed(prevUsed + 1);
          setSmart(prevUsed + 1 <= 7);
          setOpened(true);
          sfx.cheer();
          timers.current.push(window.setTimeout(() => winSequence(), 800));
          return;
        }
        if (tried < low || tried > high) {
          wrong({ fa: "این بازه را قبلاً رد کرده‌ایم!", en: "We already ruled that range out!" });
          return;
        }
        const used = prevUsed + 1;
        setGuessesUsed(used);
        if (tried > TARGET) {
          setFeedback("less");
          setMarks((m) => [...m, high]);
          setHigh(tried - 1);
        } else {
          setFeedback("more");
          setMarks((m) => [...m, low]);
          setLow(tried + 1);
        }
        onProgress(Math.min(1, used / 10));
        timers.current.push(window.setTimeout(() => setFeedback(null), 1800));
      }, 600)
    );
  }

  const hlTrack = !frozen ? (hintPulse === 1 ? `l508-hint 1.1s ease-in-out ${hintPulse}` : hintPulse >= 3 ? "l508-hintstrong 1.1s ease-in-out infinite" : undefined) : undefined;
  const hlBtn = !frozen ? (hintPulse === 2 ? `l508-hint 1.1s ease-in-out ${hintPulse}` : hintPulse >= 3 ? "l508-hintstrong 1.1s ease-in-out infinite" : undefined) : undefined;

  return (
    <Scene bg="#ECE9E2">
      <style>{`
        @keyframes l508-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l508-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l508-think { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 25% { transform: translate(-50%, -50%) rotate(-1.5deg); } 75% { transform: translate(-50%, -50%) rotate(1.5deg); } }
        @keyframes l508-gem { 0% { transform: scale(0) rotate(-20deg); } 70% { transform: scale(1.2) rotate(6deg); } 100% { transform: scale(1) rotate(0deg); } }
      `}</style>

      {/* scenery: vault room wall, floor band, poster and rivets */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#ECE9E2" stroke="#B9A98F" strokeWidth="7" />
          <rect x="30" y="398" width="840" height="14" rx="7" fill="#DFD5C6" />
          {/* wall panel seams */}
          <line x1="150" y1="20" x2="150" y2="390" stroke="#E0DACC" strokeWidth="4" />
          <line x1="750" y1="20" x2="750" y2="390" stroke="#E0DACC" strokeWidth="4" />
          {/* rivets */}
          <g fill="#C4B8A6">
            <circle cx="60" cy="60" r="6" />
            <circle cx="840" cy="60" r="6" />
            <circle cx="60" cy="360" r="6" />
            <circle cx="840" cy="360" r="6" />
          </g>
          {/* little poster with a star */}
          <rect x="70" y="110" width="64" height="56" rx="10" fill="#F4E6EB" stroke="#6D1A36" strokeWidth="4" />
          <path d={starPath(102, 138, 16)} fill="#FFD154" stroke="#B98A1F" strokeWidth="2.5" strokeLinejoin="round" />
          {/* wheel decoration */}
          <circle cx="822" cy="150" r="24" fill="none" stroke="#C4B8A6" strokeWidth="7" />
          <circle cx="822" cy="150" r="6" fill="#C4B8A6" />
        </svg>
      </div>

      {/* guesses-used counter chip */}
      <div className="absolute" style={{ left: `${pctX(96)}%`, top: `${pctY(50)}%`, transform: "translate(-50%, -50%)", zIndex: 26 }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF6", border: "3px solid #6D1A36", color: "#6D1A36", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `تعداد حدس: ${num(guessesUsed)}` : `Guesses: ${num(guessesUsed)}`}
        </span>
      </div>

      {/* the safe: interior revealed behind the swinging door panel */}
      <div
        className="absolute"
        style={{
          left: `${pctX(DOOR_POS.x)}%`,
          top: `${pctY(DOOR_POS.y)}%`,
          width: "30%",
          minWidth: 240,
          aspectRatio: "300 / 280",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          animation: thinking ? "l508-think .6s ease" : undefined,
        }}
      >
        {opened && (
          <div className="absolute inset-0" style={{ borderRadius: 24, background: "#4A1526", border: "6px solid #6D1A36" }} aria-hidden>
            <svg viewBox="0 0 300 280" className="absolute inset-0 h-full w-full">
              <rect x="70" y="158" width="160" height="10" rx="5" fill="#6E2A3F" />
              <path d="M 100 124 L 114 140 L 100 156 L 86 140 Z" fill="#7CB56B" stroke="#2E5C46" strokeWidth="3" style={{ animation: "l508-gem .45s ease both" }} />
              <path d="M 150 118 L 166 136 L 150 154 L 134 136 Z" fill="#90CAF9" stroke="#3E6C96" strokeWidth="3" style={{ animation: "l508-gem .45s ease .12s both" }} />
              <path d="M 200 126 L 212 140 L 200 154 L 188 140 Z" fill="#F48FB1" stroke="#B25E7E" strokeWidth="3" style={{ animation: "l508-gem .45s ease .24s both" }} />
              <path d={starPath(150, 76, 17)} fill="#FFD154" stroke="#B98A1F" strokeWidth="3" strokeLinejoin="round" style={{ animation: "l508-gem .45s ease .36s both" }} />
            </svg>
            <span
              className="absolute rounded-2xl text-2xl font-black"
              style={{ bottom: "10%", left: "50%", transform: "translateX(-50%)", background: "#F4E6EB", color: "#4A1526", border: "4px solid #FFD154", padding: "2px 16px", animation: "pop-in .4s ease .3s both" }}
              dir="ltr"
            >
              {num(TARGET)}
            </span>
          </div>
        )}
        {/* door panel (swings open on the win) */}
        <div
          className="absolute inset-0"
          style={{
            transformOrigin: "8% 50%",
            transform: opened ? "perspective(900px) rotateY(-72deg)" : "none",
            transition: "transform .9s cubic-bezier(.55,0,.3,1)",
          }}
        >
          <svg viewBox="0 0 300 280" className="block h-full w-full" aria-hidden>
            <rect x="6" y="6" width="288" height="268" rx="26" fill="#7E2440" stroke="#4A1526" strokeWidth="8" />
            <rect x="24" y="24" width="252" height="232" rx="18" fill="#93304F" stroke="#4A1526" strokeWidth="4" />
            <circle cx="150" cy="73" r="60" fill="#4A1526" />
            <circle cx="150" cy="73" r="52" fill="#F4E6EB" stroke="#FFD154" strokeWidth="4" />
            <circle cx="150" cy="207" r="32" fill="none" stroke="#4A1526" strokeWidth="8" />
            <circle cx="150" cy="207" r="9" fill="#4A1526" />
            <g stroke="#4A1526" strokeWidth="5" strokeLinecap="round">
              <line x1="150" y1="180" x2="150" y2="200" />
              <line x1="150" y1="214" x2="150" y2="234" />
              <line x1="123" y1="207" x2="141" y2="207" />
              <line x1="159" y1="207" x2="177" y2="207" />
            </g>
            <rect x="2" y="70" width="14" height="30" rx="6" fill="#FFD154" stroke="#4A1526" strokeWidth="3" />
            <rect x="2" y="180" width="14" height="30" rx="6" fill="#FFD154" stroke="#4A1526" strokeWidth="3" />
            <g fill="#4A1526">
              <circle cx="40" cy="40" r="5" />
              <circle cx="260" cy="40" r="5" />
              <circle cx="40" cy="240" r="5" />
              <circle cx="260" cy="240" r="5" />
            </g>
          </svg>
          {/* dial window: the current guess in big digits */}
          <div className="absolute flex items-center justify-center" style={{ left: "50%", top: "26%", width: "34%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }} aria-hidden>
            <span key={guess} className="font-black text-[#4A1526]" style={{ fontSize: 34, animation: "pop-in .22s ease both" }} dir="ltr">
              {num(guess)}
            </span>
          </div>
        </div>
      </div>

      {/* halving range bar with thumb */}
      <div
        ref={(el) => {
          trackRef.current = el;
        }}
        role="slider"
        aria-label={fa ? "نوار بازهٔ عدد مخفی" : "hidden number range track"}
        aria-valuemin={1}
        aria-valuemax={100}
        aria-valuenow={guess}
        onClick={trackTap}
        className="absolute"
        style={{
          left: `${pctX(TRACK_POS.x)}%`,
          top: `${pctY(TRACK_POS.y)}%`,
          width: "56%",
          minWidth: 320,
          aspectRatio: "560 / 64",
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          cursor: frozen || opened ? "default" : "pointer",
          animation: hlTrack,
        }}
      >
        <div className="absolute" style={{ left: 0, right: 0, top: "44%", height: 13, borderRadius: 999, background: "#DCD2C4", border: "2px solid #B9A98F" }} aria-hidden>
          {/* remaining interval band */}
          <div
            className="absolute"
            style={{ left: `${((low - 1) / 99) * 100}%`, width: `${((high - low) / 99) * 100}%`, top: -4, bottom: -4, borderRadius: 999, background: "#6D1A36", transition: "left .4s ease, width .4s ease" }}
            aria-hidden
          />
          {/* green ticks where old boundaries were ruled out */}
          {marks.map((m, i) => (
            <div key={`mk${i}`} className="absolute" style={{ left: `${((m - 1) / 99) * 100}%`, top: -16, transform: "translateX(-50%)" }} aria-hidden>
              <svg viewBox="0 0 14 14" className="h-3 w-3">
                <path d="M 3 8 L 6 11 L 11 4" fill="none" stroke="#7CB56B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </div>
        <span className="absolute text-[11px] font-black text-[#6D1A36]" style={{ left: 2, bottom: 0 }} aria-hidden dir="ltr">
          {num(1)}
        </span>
        <span className="absolute text-[11px] font-black text-[#6D1A36]" style={{ right: 2, bottom: 0 }} aria-hidden dir="ltr">
          {num(100)}
        </span>
        {/* thumb */}
        <div
          role="button"
          aria-label={fa ? "دستهٔ انتخاب عدد" : "guess thumb"}
          {...(frozen || opened ? {} : thumbDrag.bind)}
          onClick={(e) => e.stopPropagation()}
          className="absolute flex items-center justify-center"
          style={{
            left: `calc(${((guess - 1) / 99) * 100}% + ${thumbDrag.x}px)`,
            top: "46%",
            width: 34,
            height: 34,
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            borderRadius: "50%",
            background: "#FFD154",
            border: "4px solid #6D1A36",
            boxShadow: "0 3px 6px rgba(74,21,38,.35)",
            cursor: frozen || opened ? "default" : thumbDrag.dragging ? "grabbing" : "grab",
            transition: thumbDrag.dragging ? "none" : "left .25s ease",
          }}
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
            <path d="M 5 3 L 2 8 L 5 13 M 11 3 L 14 8 L 11 13" stroke="#6D1A36" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* «کمتر!» / «بیشتر!» feedback bubble above the door */}
      {feedback && (
        <div className="pointer-events-none absolute" role="status" style={{ left: `${pctX(450)}%`, top: `${pctY(62)}%`, transform: "translate(-50%, -50%)", zIndex: 32, animation: "pop-in .3s ease both" }}>
          <div className="flex items-center gap-1.5 rounded-full px-4 py-1.5" style={{ background: "#FFF8E1", border: "3px solid #6D1A36" }}>
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
              {feedback === "less" ? (
                <path d="M 8 2 L 8 12 M 4 9 L 8 13 L 12 9" stroke="#6D1A36" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d="M 8 14 L 8 4 M 4 7 L 8 3 L 12 7" stroke="#6D1A36" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </svg>
            <span className="text-sm font-black text-[#6D1A36]" dir={fa ? "rtl" : "ltr"}>
              {feedback === "less" ? (fa ? "کمتر!" : "Lower!") : fa ? "بیشتر!" : "Higher!"}
            </span>
          </div>
        </div>
      )}

      {/* «حدس!» button */}
      <button
        type="button"
        aria-label={fa ? "حدس بزن" : "guess"}
        disabled={frozen || thinking || opened}
        onClick={pressGuess}
        className="absolute border-0 bg-transparent p-0"
        style={{ left: `${pctX(BTN_POS.x)}%`, top: `${pctY(BTN_POS.y)}%`, transform: "translate(-50%, -50%)", zIndex: 26, cursor: frozen || thinking || opened ? "default" : "pointer", animation: hlBtn }}
      >
        <span className="flex items-center justify-center rounded-full px-8 py-2 text-base font-black" style={{ background: "#FFD154", color: "#4A1526", border: "4px solid #6D1A36", boxShadow: "0 4px 0 rgba(74,21,38,.4)", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "حدس!" : "Guess!"}
        </span>
      </button>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D1A36]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "بازه را نصف‌نصف کردم؛ عدد مخفی ۶۴ بود و گاوصندوق باز شد!"
              : "I kept halving the range; the hidden number was 64 and the safe swung open."
            : fa
              ? "عدد مخفی بین ۱ تا ۱۰۰ است؛ با کمترین راهنما پیدایش کن."
              : "The hidden number is between 1 and 100; find it with the fewest guesses."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A1526", border: "3px solid #6D1A36", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "گاوصندوق باز شد! عدد مخفی ۶۴ بود" : "The safe opened! The hidden number was 64"}
            </span>
          </div>
          {smart && (
            <div className="pointer-events-none absolute z-40 w-fit px-3 py-1" style={{ left: "50%", top: "9.5%", transform: "translateX(-50%)", background: "#E2F4EA", border: "3px solid #7CB56B", borderRadius: 999, animation: "pop-in .5s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-xs font-black text-[#2E7D32]" dir={fa ? "rtl" : "ltr"}>
                {fa ? "با حدس هوشمندانه!" : "With smart halving!"}
              </span>
            </div>
          )}
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6D1A36" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
