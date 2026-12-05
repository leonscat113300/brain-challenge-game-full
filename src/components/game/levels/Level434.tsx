"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 434 — The Newspaper Code («رمز روزنامه»). DOCX:               */
/* «رمز مخفی داخل روزنامه پنهان شده است.» — "A secret code is hidden   */
/* inside the newspaper." Solution: read the FIRST letters of the      */
/* marked headlines in numbered order.                                 */
/* Mechanic: Headline Acrostic Code (medium). A big slightly-rotated   */
/* newspaper lies on the detective desk with a masthead bar and a fold */
/* line. Each numbered headline carries a dark letter tile (blank at   */
/* first). FA mode: 4 headlines → ک ل ی د (the word «کلید»); EN mode:  */
/* 3 headlines → K E Y.                                                */
/* INTERACTION: tap the NUMBERED headlines in badge order 1→2→3(→4);    */
/* unnumbered filler headlines are distractors (tap → mistake + wobble, */
/* no reset) so the coded rows must be picked out first. Correct tap →  */
/* the tile flips open with a golden highlight (sfx.tick). Wrong-order  */
/* tap → sfx.fail + wobble + collected letters flash back to blank      */
/* (order resets) + rate-limited onMistake. When every letter is out,   */
/* a padlock panel appears at the bottom-right with empty letter boxes: */
/* tap the boxes in the word's order to fill them (wrong box → boxes    */
/* flash back to empty + onMistake); filling the last box pops the      */
/* shackle open (sfx.unlock) → onProgress(1) → success badge            */
/* («رمز باز شد!») → onSolved ~1.4s.                                    */
/* Progress: first letter → 0.5, all letters → 0.75, lock open → 1.    */
/* hintPulse: not-yet-collected headlines pulse; once all collected,   */
/* the letter boxes pulse.                                             */
/* KEY LAYOUT: paper at left 6% / top 8% / width 54%, rotate -1.8deg;  */
/* lock panel at left 63% / top 53% / width 30%.                       */
/* DIFFERS from other letter levels: acrostic reading across multiple  */
/* numbered headlines with distractors + ordered tap phases (collect   */
/* letters, then fill the code boxes).                                 */
/* ------------------------------------------------------------------ */

const CONFETTI_COLORS = ["#FFD154", "#B39DDB", "#8D6E63", "#7CB56B"];

/* module-scope bilingual data: stable identities so effect deps never churn */
const DATA_FA = {
  paper: "روزنامهٔ صبح",
  rows: [
    { n: "۱", t: "کبوترهای برج گم شدند", l: "ک" },
    { n: "۲", t: "لبهٔ بارانی خیابان", l: "ل" },
    { n: "۳", t: "یلدا شب گمشده", l: "ی" },
    { n: "۴", t: "در دیوار دیده شد", l: "د" },
  ],
  /* unnumbered filler headlines: distractors, not part of the code */
  extra: [{ t: "آگهی فروش دوچرخه" }, { t: "پیش‌بینی هوای فردا" }],
};
const DATA_EN = {
  paper: "Morning Times",
  rows: [
    { n: "1", t: "Kites over the harbor", l: "K" },
    { n: "2", t: "Evening fog returns", l: "E" },
    { n: "3", t: "Yellow scarf found", l: "Y" },
  ],
  extra: [{ t: "Lost cat near the bakery" }, { t: "Sunny weekend ahead" }],
};
/* interleaved display order: numbered rows + unnumbered distractors */
const LAYOUT_FA: Array<{ kind: "row"; i: number } | { kind: "extra"; j: number }> = [
  { kind: "row", i: 0 },
  { kind: "row", i: 1 },
  { kind: "extra", j: 0 },
  { kind: "row", i: 2 },
  { kind: "extra", j: 1 },
  { kind: "row", i: 3 },
];
const LAYOUT_EN: Array<{ kind: "row"; i: number } | { kind: "extra"; j: number }> = [
  { kind: "row", i: 0 },
  { kind: "extra", j: 0 },
  { kind: "row", i: 1 },
  { kind: "extra", j: 1 },
  { kind: "row", i: 2 },
];

export default function Level434({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const DATA = fa ? DATA_FA : DATA_EN;
  const LAYOUT = fa ? LAYOUT_FA : LAYOUT_EN;
  const LETTERS = DATA.rows.map((r) => r.l);
  const N = DATA.rows.length;

  const [revealed, setRevealed] = useState<number[]>([]);
  const [wobbleRow, setWobbleRow] = useState<number | null>(null);
  const [wobbleExtra, setWobbleExtra] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [filled, setFilled] = useState(0);
  const [opening, setOpening] = useState(false);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const openedRef = useRef(false);
  const progRef = useRef(0);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* reopen of an already-solved level: frozen final state, no sounds */
  useEffect(() => {
    if (!solved) return;
    doneRef.current = true;
    openedRef.current = true;
    setRevealed(DATA.rows.map((_, i) => i));
    setFilled(N);
    setOpen(true);
    setDone(true);
  }, [solved, DATA.rows, N]);

  function bumpProgress(step: number) {
    if (progRef.current >= step) return;
    progRef.current = step;
    if (step === 1) onProgress(0.5);
    if (step === 2) onProgress(0.75);
    if (step === 3) onProgress(1);
  }

  function tapRow(i: number) {
    if (solved || doneRef.current || openedRef.current) return;
    if (revealed.includes(i)) return;
    if (i === revealed.length) {
      const next = [...revealed, i];
      setRevealed(next);
      sfx.tick();
      if (next.length === 1) bumpProgress(1);
      if (next.length === N) {
        bumpProgress(2);
        timers.current.push(window.setTimeout(() => sfx.sparkle(), 350));
      }
      return;
    }
    /* wrong order: the sequence resets with a flash */
    const now = Date.now();
    if (now - lastWrongRef.current < 650) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWobbleRow(i);
    setFlash(true);
    setRevealed([]);
    timers.current.push(window.setTimeout(() => {
      setWobbleRow(null);
      setFlash(false);
    }, 650));
    onMistake({
      fa: "ترتیب را رعایت کن؛ اول تیتر شمارهٔ ۱ را بزن.",
      en: "Follow the order; tap headline number 1 first.",
    });
  }

  /* unnumbered filler headlines are distractors: mistake, but no reset */
  function tapExtra(j: number) {
    if (solved || doneRef.current || openedRef.current) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 900) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWobbleExtra(j);
    timers.current.push(window.setTimeout(() => setWobbleExtra(null), 650));
    onMistake({
      fa: "این تیتر شماره ندارد؛ جزو تیترهای رمز نیست.",
      en: "This headline has no number; it isn't part of the code.",
    });
  }

  function openLockNow() {
    openedRef.current = true;
    setOpening(true);
    const tOpen = 340;
    timers.current.push(
      window.setTimeout(() => {
        setOpen(true);
        sfx.unlock();
        sfx.pop();
        bumpProgress(3);
      }, tOpen)
    );
    timers.current.push(window.setTimeout(() => sfx.chime(), tOpen + 220));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), tOpen + 520));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, tOpen + 900)
    );
  }

  /* extra step: fill the lock's boxes by tapping them in the word's order */
  function tapBox(i: number) {
    if (solved || doneRef.current || openedRef.current) return;
    if (i === filled) {
      const next = i + 1;
      setFilled(next);
      sfx.tick();
      if (next === N) openLockNow();
      return;
    }
    /* wrong box: the code resets */
    const now = Date.now();
    if (now - lastWrongRef.current < 650) return;
    lastWrongRef.current = now;
    sfx.fail();
    setFlash(true);
    setFilled(0);
    timers.current.push(window.setTimeout(() => setFlash(false), 650));
    onMistake({
      fa: "ترتیب حروف را رعایت کن؛ از خانهٔ اول شروع کن.",
      en: "Follow the letter order; start from the first box.",
    });
  }

  const allRevealed = revealed.length === N;
  const hlRow = hintPulse > 0 && !allRevealed && !done && !solved;
  const hlBoxes = hintPulse > 0 && allRevealed && !open && !done && !solved;

  return (
    <Scene bg="#EFE6D8">
      <style>{`
        @keyframes l434-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l434-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-3deg); } 60% { transform: rotate(3deg); } }
        @keyframes l434-flip { 0% { transform: rotateY(90deg) scale(.6); } 60% { transform: rotateY(0) scale(1.18); } 100% { transform: rotateY(0) scale(1); } }
        @keyframes l434-flash { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l434-shackle { 0% { transform: translateY(0) rotate(0); } 60% { transform: translateY(-14px) rotate(-8deg); } 100% { transform: translateY(-12px) rotate(-32deg); } }
      `}</style>

      {/* desk scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#E7DCC8" stroke="#A1887F" strokeWidth="7" />
          <circle cx="828" cy="108" r="24" fill="#B3E5FC" opacity="0.45" stroke="#607D8B" strokeWidth="6" />
          <rect x="842" y="128" width="13" height="42" rx="6.5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" transform="rotate(45 848 149)" />
          <rect x="806" y="318" width="36" height="40" rx="7" fill="#F48FB1" stroke="#D96C92" strokeWidth="3" />
          <path d="M 842 328 Q 856 335 842 344" fill="none" stroke="#D96C92" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="620" y="404" width="92" height="10" rx="5" fill="#E3B23C" stroke="#B98A1F" strokeWidth="2.5" transform="rotate(-14 666 409)" />
          <path d="M 614 412 L 622 400 L 624 412 Z" fill="#8D6E63" transform="rotate(-14 618 406)" />
        </svg>
      </div>

      {/* the newspaper */}
      <div
        className="absolute rounded-xl p-3"
        style={{ left: "6%", top: "8%", width: "54%", background: "#FFFDF5", border: "3px solid #D9CBA8", transform: "rotate(-1.8deg)", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.16))", animation: flash ? "l434-flash .45s ease-in-out 2" : undefined }}
        dir={fa ? "rtl" : "ltr"}
      >
        <div className="rounded-lg px-3 py-1.5 text-center" style={{ background: "#4E4037", color: "#FFF6DE" }}>
          <span className="text-sm font-black" style={{ letterSpacing: fa ? 0 : 1.5 }}>
            {DATA.paper}
          </span>
        </div>
        {/* fold line */}
        <div className="pointer-events-none absolute" style={{ left: "4%", right: "4%", top: "56%", borderTop: "2px dashed #E3D6B4", transform: "rotate(-.6deg)" }} aria-hidden />
        <div className="mt-2 flex flex-col gap-1">
          {LAYOUT.map((it, k) =>
            it.kind === "row" ? (
              <button
                key={`rw${it.i}`}
                type="button"
                aria-label={fa ? `تیتر شمارهٔ ${DATA.rows[it.i].n}` : `headline number ${DATA.rows[it.i].n}`}
                onClick={() => tapRow(it.i)}
                disabled={solved || done || revealed.includes(it.i)}
                className="block w-full rounded-lg border-none bg-transparent p-1.5 text-right"
                style={{ cursor: revealed.includes(it.i) || solved || done ? "default" : "pointer", borderBottom: "1.5px dashed #E3D6B4" }}
              >
                <span
                  className="flex w-full items-center gap-2"
                  style={{
                    animation: wobbleRow === it.i ? "l434-no .55s ease both" : hlRow && !revealed.includes(it.i) ? `l434-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                    filter: "drop-shadow(0 0 2px rgba(255,255,255,.4))",
                  }}
                >
                <span className="flex shrink-0 items-center justify-center rounded-full font-black" style={{ width: 24, height: 24, minWidth: 22, background: "#E57373", color: "#FFF6DE", border: "2px solid #C0554F", fontSize: 12 }}>
                  {DATA.rows[it.i].n}
                </span>
                <span className="flex-1 text-xs font-black leading-snug" style={{ color: "#4E4037" }}>
                  {DATA.rows[it.i].t}
                </span>
                <span
                  className="flex shrink-0 items-center justify-center rounded-lg font-black"
                  style={{
                    width: 34,
                    height: 38,
                    minWidth: 30,
                    background: "#3E332A",
                    border: revealed.includes(it.i) ? "3px solid #C9A227" : "2px solid #2A211B",
                    color: "#FFD154",
                    fontSize: 19,
                    boxShadow: revealed.includes(it.i) ? "0 0 8px rgba(255,209,84,.55)" : undefined,
                    animation: revealed.includes(it.i) ? "l434-flip .5s ease both" : flash ? "l434-flash .45s ease-in-out 2" : undefined,
                  }}
                  aria-hidden
                >
                  {revealed.includes(it.i) ? DATA.rows[it.i].l : ""}
                </span>
                </span>
              </button>
            ) : (
              <button
                key={`ex${it.j}`}
                type="button"
                aria-label={fa ? "تیتر بدون شماره" : "unnumbered headline"}
                onClick={() => tapExtra(it.j)}
                disabled={solved || done}
                className="block w-full rounded-lg border-none bg-transparent p-1.5 text-right"
                style={{ cursor: solved || done ? "default" : "pointer", borderBottom: "1.5px dashed #E3D6B4" }}
              >
                <span className="flex w-full items-center gap-2" style={{ animation: wobbleExtra === it.j ? "l434-no .55s ease both" : undefined }}>
                  <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: 24, height: 24, minWidth: 22, border: "2px dashed #C0B08E" }} aria-hidden />
                  <span className="flex-1 text-xs font-black leading-snug" style={{ color: "#6B5B4F" }}>
                    {DATA.extra[it.j].t}
                  </span>
                  <span className="flex shrink-0 rounded-lg" style={{ width: 34, height: 38, minWidth: 30, background: "#3E332A", border: "2px solid #2A211B" }} aria-hidden />
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {/* padlock panel (appears once every letter is collected) */}
      {allRevealed && (
        <div
          className="absolute rounded-2xl p-3"
          style={{ left: "63%", top: "53%", width: "30%", background: "#FFF8E7", border: "3px solid #D9C6A6", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.15))", animation: "pop-in .45s ease both", zIndex: 20 }}
        >
          <div className="mx-auto block" style={{ width: "30%", minWidth: 56 }} aria-hidden>
            <div style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))" }}>
              <svg viewBox="0 0 64 74" className="block w-full" aria-hidden>
                <g style={{ animation: open ? "l434-shackle .5s ease both" : undefined, transformOrigin: "46px 32px" }}>
                  <path d="M 20 32 L 20 18 C 20 6 44 6 44 18 L 44 32" fill="none" stroke="#8D6E63" strokeWidth="7" strokeLinecap="round" />
                </g>
                <rect x="10" y="30" width="44" height="36" rx="10" fill="#E3B23C" stroke="#B98A1F" strokeWidth="3" />
                <circle cx="32" cy="45" r="6.5" fill="#5D4037" />
                <rect x="29.5" y="48" width="5" height="10" rx="2.5" fill="#5D4037" />
              </svg>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-center gap-1.5" dir="ltr" style={{ animation: hlBoxes ? `l434-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            {LETTERS.map((ch, i) => (
              <button
                key={`bx${i}`}
                type="button"
                aria-label={fa ? `خانهٔ رمز ${i + 1}` : `code box ${i + 1}`}
                onClick={() => tapBox(i)}
                disabled={solved || done || opening || i < filled}
                className="flex items-center justify-center rounded-lg border-none bg-transparent p-0 font-black"
                style={{
                  width: 34,
                  height: 38,
                  minWidth: 28,
                  cursor: !solved && !done && !opening && !open && i === filled ? "pointer" : "default",
                  border: i < filled ? "3px solid #C9A227" : "2.5px dashed #C0B08E",
                  background: i < filled ? "#FFD154" : "rgba(255,253,245,.7)",
                  color: "#5D4037",
                  fontSize: 18,
                  animation: i < filled ? "pop-in .3s ease both" : flash ? "l434-flash .45s ease-in-out 2" : undefined,
                }}
              >
                {i < filled ? ch : ""}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-center text-[10px] font-black" style={{ color: "#8D8064" }} dir={fa ? "rtl" : "ltr"}>
            {open ? (fa ? "قفل باز شد!" : "The lock is open!") : fa ? "" : ""}
          </p>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رمز باز شد! 🔓✨" : "The code is cracked! 🔓✨"}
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
