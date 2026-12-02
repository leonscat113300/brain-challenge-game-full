"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 390 — The Treasure Chest. DOCX: «صندوق گنج باز نمی‌شود.» /    */
/* راه‌حل: «نمادهای قفل را از روی نقاشی دیوار رمزگشایی کن.»            */
/* Mechanic: Wall Mural Decode Ordered Lock Taps (special). A soft     */
/* lilac cave with tiny glowing crystals. LEFT wall: an ancient faded  */
/* ochre MURAL showing three numbered glyphs in order LEAF → FLAME →   */
/* CROWN (each in a numbered circle 1-2-3, fa digits when Persian).    */
/* CENTER-RIGHT: a wooden chest with gold bands and a 3-button lock    */
/* showing the glyphs SCRAMBLED: crown, leaf, flame. The player taps   */
/* the lock buttons in the mural order: leaf → flame → crown. Correct  */
/* tap: button lights gold + sfx.tick + onProgress(0.4/0.7). Wrong tap */
/* (out of order): sfx.fail, lights reset, chest shakes, onMistake.    */
/* Full sequence → the lid POPS open, gold coins + gems fountain out,  */
/* sparkles + sfx.fanfare → win. Tapping the mural is inert (click).   */
/* hintPulse glows the NEXT lock button.                               */
/* DIFFERS from L353 (three rotating moon/sun/star dials) and L370     */
/* (peek page + token socket drag): static mural decode + ordered taps */
/* on scrambled buttons, with leaf/flame/crown glyphs instead.         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

type Glyph = "leaf" | "flame" | "crown";
const MURAL_ORDER: Glyph[] = ["leaf", "flame", "crown"];
const LOCK_GLYPHS: Glyph[] = ["crown", "leaf", "flame"]; // scrambled on the chest
const LOCK_BUTTONS = [
  { x: 470, fa: "دکمهٔ تاج قفل", en: "lock crown button" },
  { x: 595, fa: "دکمهٔ برگ قفل", en: "lock leaf button" },
  { x: 720, fa: "دکمهٔ شعلهٔ قفل", en: "lock flame button" },
];
const MURAL_CIRCLES_X = [145, 215, 285];
const OCHRE = "#C98A4B";

export default function Level390({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<boolean[]>([false, false, false]);
  const [lidOpen, setLidOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeT, setShakeT] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const nextGlyph = MURAL_ORDER[step] ?? null;
  const hlButton = (i: number) => hintPulse > 0 && !lidOpen && !done && !solved && LOCK_GLYPHS[i] === nextGlyph && !lit[i];

  function shakeChest() {
    const now = Date.now();
    setShakeT(now);
    timers.current.push(setTimeout(() => setShakeT(0), 700));
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    onMistake({
      fa: "ترتیب نمادها را از روی نقاشی دیوار بگیر: اول برگ، بعد شعله، بعد تاج!",
      en: "Follow the mural's order: leaf first, then flame, then crown!",
    });
  }

  function tapLock(i: number) {
    if (solved || doneRef.current || lidOpen) return;
    if (lit[i]) {
      sfx.click();
      return;
    }
    if (LOCK_GLYPHS[i] !== MURAL_ORDER[step]) {
      sfx.fail();
      setLit([false, false, false]);
      setStep(0);
      shakeChest();
      return;
    }
    const nl = [...lit];
    nl[i] = true;
    setLit(nl);
    sfx.tick();
    if (step + 1 >= 3) {
      winSeq();
    } else {
      setStep(step + 1);
      onProgress(step + 1 === 1 ? 0.4 : 0.7);
    }
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setLidOpen(true);
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.coin(), 300));
    timers.current.push(setTimeout(() => sfx.sparkle(), 700));
    timers.current.push(setTimeout(() => sfx.cheer(), 1100));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2300)
    );
  }

  return (
    <Scene bg="#F3E8F7">
      {/* cave scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* cave shell */}
          <rect x="15" y="15" width="870" height="430" rx="30" fill="#E9DCF3" stroke="#C9B2DE" strokeWidth="5" />
          <rect x="35" y="35" width="830" height="390" rx="22" fill="none" stroke="#DCCBEA" strokeWidth="3" opacity="0.8" />
          {/* faint stone blocks */}
          {[
            [60, 60, 120, 54],
            [220, 52, 150, 50],
            [420, 44, 170, 56],
            [640, 60, 140, 50],
            [760, 130, 110, 46],
          ].map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} rx="16" fill="none" stroke="#DCCBEA" strokeWidth="3" />
          ))}
          {/* floor */}
          <rect x="15" y="388" width="870" height="57" fill="#D6C2E4" />
          <line x1="15" y1="388" x2="885" y2="388" stroke="#C4ABD8" strokeWidth="4" />
          {[120, 320, 520, 720, 850].map((x) => (
            <path key={x} d={`M ${x} 418 l 26 0 M ${x + 40} 434 l 20 0`} stroke="#C4ABD8" strokeWidth="3" strokeLinecap="round" />
          ))}
          {/* tiny glowing crystals */}
          {[
            [55, 250, "#B39DDB"],
            [100, 90, "#4DB6AC"],
            [390, 70, "#B39DDB"],
            [840, 140, "#4DB6AC"],
            [862, 320, "#B39DDB"],
            [362, 350, "#4DB6AC"],
          ].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(45)`} style={{ animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }}>
              <rect x="-7" y="-7" width="14" height="14" rx="3" fill={c as string} opacity="0.8" />
            </g>
          ))}

          {/* the ancient mural */}
          <rect x="75" y="105" width="275" height="230" rx="18" fill="#EFD9B2" stroke={OCHRE} strokeWidth="5" />
          <path d="M 90 150 q 30 -8 60 0 q 30 8 60 0 q 30 -8 60 0 q 30 8 60 0" stroke="#E3C48E" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M 90 300 q 30 -8 60 0 q 30 8 60 0 q 30 -8 60 0 q 30 8 60 0" stroke="#E3C48E" strokeWidth="3" fill="none" opacity="0.7" />
          {MURAL_CIRCLES_X.map((cx, i) => (
            <g key={`mc${i}`}>
              <circle cx={cx} cy={205} r="32" fill="#F7E8CB" stroke={OCHRE} strokeWidth="4" />
              <g transform={`translate(${cx} 205) scale(1.15)`}>
                <GlyphPaths kind={MURAL_ORDER[i]} color={OCHRE} />
              </g>
              <text x={cx} y="264" textAnchor="middle" fontSize="23" fontWeight={900} fill="#8A5A2B">
                {fa ? ["۱", "۲", "۳"][i] : ["1", "2", "3"][i]}
              </text>
              {i < 2 && <path d={`M ${cx + 36} 197 L ${cx + 46} 205 L ${cx + 36} 213`} stroke={OCHRE} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          ))}

          {/* chest shadow */}
          <ellipse cx="595" cy="416" rx="235" ry="17" fill="#C4ABD8" opacity="0.55" />
        </svg>
      </div>

      {/* the treasure chest (lid rotates open on win); centering stays on
          the outer div, shake runs on the inner div */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(595)}%`,
          top: `${pctY(315)}%`,
          width: "47%",
          maxWidth: 220,
          aspectRatio: "440 / 230",
          transform: "translate(-50%, -50%)",
          zIndex: 8,
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))",
        }}
        aria-hidden
      >
        <div
          key={`chest-${shakeT}`}
          className="h-full w-full"
          style={{ animation: shakeT ? "shake-hard .6s ease" : undefined }}
        >
        <svg viewBox="0 0 440 230" className="block h-full w-full">
          {/* interior visible once the lid is open */}
          {lidOpen && (
            <g>
              <rect x="14" y="28" width="412" height="64" rx="14" fill="#4E342E" />
              {[60, 110, 160, 210, 260, 310, 360].map((x) => (
                <circle key={x} cx={x} cy="82" r="11" fill="#FFD54F" stroke="#C9A227" strokeWidth="2.5" />
              ))}
              <path d="M 130 64 L 140 56 L 150 64 L 140 72 Z" fill="#4DB6AC" />
              <path d="M 300 60 L 310 52 L 320 60 L 310 68 Z" fill="#F48FB1" />
            </g>
          )}
          {/* lid */}
          <g style={{ transform: lidOpen ? "rotate(-86deg)" : "rotate(0deg)", transformBox: "fill-box", transformOrigin: "50% 100%", transition: "transform .6s cubic-bezier(.4,1.4,.5,1)" }}>
            <rect x="10" y="28" width="420" height="64" rx="16" fill="#A1887F" stroke="#4E342E" strokeWidth="5" />
            <rect x="200" y="28" width="40" height="64" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
            <path d="M 40 44 h 100 M 300 44 h 100" stroke="#8D6E63" strokeWidth="2.5" opacity="0.7" />
          </g>
          {/* body */}
          <rect x="10" y="92" width="420" height="122" rx="18" fill="#8D6E63" stroke="#4E342E" strokeWidth="5" />
          <rect x="118" y="92" width="30" height="122" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
          <rect x="292" y="92" width="30" height="122" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
          <path d="M 30 130 h 70 M 340 130 h 70 M 30 168 h 70 M 340 168 h 70" stroke="#7A5B4E" strokeWidth="2.5" opacity="0.6" />
          {/* lock plate behind the three buttons */}
          <rect x="75" y="118" width="290" height="62" rx="14" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
          {[100, 225, 350].map((x) => (
            <circle key={x} cx={x} cy="149" r="5" fill="#4E342E" opacity="0.8" />
          ))}
          {/* feet */}
          <rect x="30" y="208" width="40" height="14" rx="6" fill="#4E342E" />
          <rect x="370" y="208" width="40" height="14" rx="6" fill="#4E342E" />
        </svg>
        </div>
      </div>

      {/* inert mural button */}
      <button
        type="button"
        aria-label={fa ? "نقاشی قدیمی دیوار" : "ancient wall mural"}
        onClick={() => sfx.click()}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(212)}%`, top: `${pctY(220)}%`, width: "30%", aspectRatio: "275 / 230", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* the three lock buttons (scrambled glyphs) */}
      {LOCK_BUTTONS.map((b, i) => (
        <button
          type="button"
          key={`lb${i}`}
          aria-label={fa ? b.fa : b.en}
          disabled={solved || done || lidOpen}
          onClick={() => tapLock(i)}
          className="absolute block border-none bg-transparent p-0"
          style={{
            left: `${pctX(b.x)}%`,
            top: `${pctY(330)}%`,
            width: "10%",
            minWidth: 44,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            cursor: solved || done || lidOpen ? "default" : "pointer",
            filter: lit[i] ? "drop-shadow(0 0 10px rgba(255,209,84,.95))" : hlButton(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 64 64" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
            <circle cx="32" cy="32" r="29" fill={lit[i] ? "#FFD54F" : "#5D4037"} stroke={lit[i] ? "#C9A227" : "#3E2723"} strokeWidth="4" />
            <g transform="translate(32 32) scale(0.78)">
              <GlyphPaths kind={LOCK_GLYPHS[i]} color={lit[i] ? "#6B4A00" : "#E8C87A"} />
            </g>
            {lit[i] && (
              <path d="M 52 12 L 54.2 17.8 L 60 20 L 54.2 22.2 L 52 28 L 49.8 22.2 L 44 20 L 49.8 17.8 Z" fill="#FFF3C4" style={{ animation: "breathe 1s ease-in-out infinite" }} />
            )}
          </svg>
        </button>
      ))}

      {/* coins + gems fountain when the chest opens */}
      {lidOpen &&
        [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <svg
            key={`coin${i}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[3%]"
            style={{ left: `${41 + (i % 4) * 5}%`, top: "38%", animation: `confetti-fall ${1.3 + (i % 3) * 0.2}s ${i * 0.08}s ease-in forwards` }}
            aria-hidden
          >
            <circle cx="10" cy="10" r="8" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
            <circle cx="10" cy="10" r="4" fill="none" stroke="#C9A227" strokeWidth="1.5" />
          </svg>
        ))}
      {lidOpen &&
        [0, 1, 2, 3].map((i) => (
          <svg
            key={`gem${i}`}
            viewBox="0 0 18 18"
            className="pointer-events-none absolute z-30 w-[2.4%]"
            style={{ left: `${43 + i * 5}%`, top: "36%", animation: `confetti-fall ${1.5 + i * 0.15}s ${0.15 + i * 0.1}s ease-in forwards` }}
            aria-hidden
          >
            <path d="M 9 1 L 16 7 L 9 17 L 2 7 Z" fill={["#4DB6AC", "#F48FB1", "#AB47BC", "#FFD54F"][i]} stroke="#C9A227" strokeWidth="1.5" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "گنج باز شد!"
              : "The treasure is open!"
            : step > 0 && !lidOpen
              ? fa
                ? "آفرین! نماد بعدی را از روی نقاشی بزن."
                : "Well done! Tap the next symbol from the mural."
              : fa
                ? "صندوق گنج باز نمی‌شود؛ نمادهای نقاشی دیوار را به ترتیب روی قفل بزن!"
                : "The treasure chest won't open; tap the mural's symbols on the lock in order!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "گنج باز شد! 💎✨" : "The treasure is open! 💎✨"}
            </span>
          </div>
        </>
      )}
    </Scene>
  );
}

/* flat glyph set shared by mural and lock buttons: leaf / flame / crown */
function GlyphPaths({ kind, color }: { kind: Glyph; color: string }) {
  if (kind === "leaf") {
    return (
      <g fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 0 -15 C 11 -9 12 7 0 15 C -12 7 -11 -9 0 -15 Z" />
        <path d="M 0 -11 L 0 12" />
        <path d="M 0 0 L 6 -5 M 0 6 L 5 2" />
      </g>
    );
  }
  if (kind === "flame") {
    return (
      <g fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 0 -16 C 9 -7 11 1 6 9 C 3 14 -3 14 -6 9 C -11 1 -9 -7 0 -16 Z" />
        <path d="M 0 -4 C 4 0 4 6 0 9 C -4 6 -4 0 0 -4 Z" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M -15 11 L -15 -3 L -7 4 L 0 -12 L 7 4 L 15 -3 L 15 11 Z" />
      <path d="M -15 14 L 15 14" />
      <circle cx="-15" cy="-7" r="1.8" fill={color} stroke="none" />
      <circle cx="0" cy="-16" r="1.8" fill={color} stroke="none" />
      <circle cx="15" cy="-7" r="1.8" fill={color} stroke="none" />
    </g>
  );
}
