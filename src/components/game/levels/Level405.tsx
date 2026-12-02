"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 405 — The Hidden Letter («نامهٔ مخفی»). DOCX:                  */
/* «نامه مخفی را بخوان.» — «کاغذ را جلوی چراغ قرار بده تا نوشته پنهان  */
/* آشکار شود.»                                                         */
/* Mechanic: Lamp Heat Ink Reveal (easy). Cozy detective desk at dusk: */
/* LEFT-CENTER wooden desk (top y≈352) with a book stack (128,330);   */
/* ON DESK: a blank cream paper sheet — draggable, starts at (220,348) */
/* — and a classic desk LAMP at (480,250) already ON (warm shade,      */
/* halo). RIGHT: window with night sky + moon (decor). The paper shows */
/* nothing at first.                                                   */
/* INTERACTION: drag the paper onto the lamp shade (overElement pad    */
/* 24, target zone at (480,222)) → paper snaps over the shade, warms   */
/* up with a soft orange radial glow, and after 900ms the hidden word  */
/* «گنج»/"TREASURE" appears in faded brown lemon-ink strokes (sfx.pop, */
/* onProgress .5). Then TAP the revealed word → sparkle burst +        */
/* chime→fanfare → onSolved ~2s (onProgress 1). Tapping the paper      */
/* BEFORE the reveal → rate-limited soft mistake «روی کاغذ هیچ         */
/* نوشته‌ای دیده نمی‌شود؛ شاید گرما کمک کند!» + paper shake. Dropping  */
/* anywhere else → the paper just falls back (no penalty). hintPulse   */
/* → keyed gold glow pulsing over the lamp.                            */
/* KEY SVG COORDS: paper start (220,348), lamp shade (480,220), lamp   */
/* drop-zone (480,222), revealed word (480,228), window (780,176).     */
/* DIFFERS from L393 (multi drag-match): single drag → hold-over-light */
/* reveal, then a tap step on the revealed content.                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const PAPER_START = { x: 220, y: 348 };
const LAMP = { x: 480, y: 220 };
const SNAPPED = { x: 480, y: 228 };
const SPARKS = [
  { x: 420, y: 198, d: 0 },
  { x: 535, y: 192, d: 0.1 },
  { x: 432, y: 258, d: 0.2 },
  { x: 540, y: 254, d: 0.3 },
  { x: 480, y: 172, d: 0.4 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function PaperArt() {
  return (
    <svg viewBox="0 0 120 110" className="block w-full" aria-hidden>
      <rect x="14" y="8" width="92" height="94" rx="7" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="3" />
      <path d="M 82 8 L 106 34 L 82 34 Z" fill="#F1E7DD" stroke="#D9C6A6" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="28" y1="52" x2="74" y2="52" stroke="#EFE3D0" strokeWidth="3" strokeLinecap="round" />
      <line x1="28" y1="66" x2="66" y2="66" stroke="#EFE3D0" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Level405({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [snapped, setSnapped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [win, setWin] = useState(false);
  const [shakePaper, setShakePaper] = useState(false);
  const [done, setDone] = useState(false);
  const paperRef = useRef<HTMLButtonElement | null>(null);
  const lampZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  const paperDrag = useDragMove((d, api) => {
    if (solved || doneRef.current || snapped) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      /* a plain tap before the reveal: soft reminder, no harsh penalty */
      api.reset();
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      setShakePaper(true);
      timers.current.push(setTimeout(() => setShakePaper(false), 600));
      onMistake({
        fa: "روی کاغذ هیچ نوشته‌ای دیده نمی‌شود؛ شاید گرما کمک کند!",
        en: "Nothing is written on the paper; maybe warmth will help!",
      });
      return;
    }
    const p = paperRef.current;
    const z = lampZoneRef.current;
    api.reset();
    if (p && z && overElement(p, z, 24)) {
      /* snap the paper over the warm lamp shade */
      setSnapped(true);
      sfx.whoosh();
      timers.current.push(
        setTimeout(() => {
          sfx.pop();
          setRevealed(true);
          onProgress(0.5);
        }, 900)
      );
    } else {
      /* dropped somewhere else — the paper just falls back */
      sfx.click();
    }
  });

  function tapWord() {
    if (!revealed || solved || doneRef.current) return;
    doneRef.current = true;
    setWin(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.chime(), 400));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  const hlLamp = hintPulse > 0 && !snapped && !done && !solved;

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l405-hint { 0%,100% { opacity: .25; transform: scale(.92); } 50% { opacity: .85; transform: scale(1.06); } }
        @keyframes l405-warm { 0%,100% { opacity: .7; } 50% { opacity: 1; } }
        @keyframes l405-shake { 0%,100% { transform: rotate(-5deg) translate(0,0); } 25% { transform: rotate(-5deg) translate(-6px,0); } 60% { transform: rotate(-5deg) translate(6px,0); } }
        @keyframes l405-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l405-word { 0%,100% { transform: rotate(-4deg) scale(1); } 50% { transform: rotate(-4deg) scale(1.18); } }
      `}</style>

      {/* dusk study scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="5" />
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#4A3660" opacity="0.06" />
          {/* wooden floor */}
          <rect x="25" y="390" width="850" height="45" rx="20" fill="#D9B08C" />
          <rect x="25" y="390" width="850" height="6" fill="#C9A26B" />
          {/* window with night sky + moon (decor) */}
          <rect x="688" y="78" width="184" height="196" rx="12" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="702" y="92" width="156" height="168" rx="6" fill="#2E3A59" />
          <circle cx="800" cy="140" r="24" fill="#FFF3C9" />
          <circle cx="790" cy="132" r="5" fill="#F1E0A0" />
          <circle cx="808" cy="148" r="4" fill="#F1E0A0" />
          <circle cx="730" cy="110" r="2" fill="#FFF8E1" />
          <circle cx="842" cy="112" r="2" fill="#FFF8E1" />
          <circle cx="722" cy="160" r="1.7" fill="#FFF8E1" />
          <circle cx="846" cy="180" r="1.7" fill="#FFF8E1" />
          <line x1="780" y1="92" x2="780" y2="260" stroke="#8D6E63" strokeWidth="6" />
          <line x1="702" y1="176" x2="858" y2="176" stroke="#8D6E63" strokeWidth="6" />
          <rect x="680" y="274" width="200" height="12" rx="6" fill="#6D4C41" />
          {/* wooden desk (left-center) */}
          <rect x="80" y="352" width="500" height="24" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="104" y="376" width="20" height="52" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="536" y="376" width="20" height="52" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="96" y="340" width="56" height="12" rx="3" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="2.5" />
          <rect x="102" y="328" width="44" height="12" rx="3" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <rect x="98" y="316" width="50" height="12" rx="3" fill="#E8A26B" stroke="#B05A3C" strokeWidth="2.5" />
          {/* desk lamp (ON) */}
          <circle cx="480" cy="226" r="56" fill="#FFD154" opacity="0.15" />
          <ellipse cx="480" cy="352" rx="30" ry="8" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="474" y="242" width="12" height="108" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <path d="M 440 246 L 462 198 L 498 198 L 520 246 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="480" cy="247" rx="24" ry="6" fill="#FFE082" />
        </svg>
      </div>

      {/* invisible lamp drop zone (pad 24) */}
      <div
        ref={(el) => {
          lampZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(LAMP.x)}%`, top: `${pctY(LAMP.y)}%`, width: "20%", minWidth: 120, height: "24%", minHeight: 100, transform: "translate(-50%, -50%)", zIndex: 8 }}
        aria-hidden
      />

      {/* hint: pulsing gold glow over the lamp */}
      {hlLamp && (
        <div
          key={`hint${hintPulse}`}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(LAMP.x)}%`,
            top: `${pctY(LAMP.y)}%`,
            width: "26%",
            minWidth: 150,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 9,
            background: "radial-gradient(circle, rgba(255,209,84,.55) 0%, rgba(255,209,84,0) 68%)",
            animation: "l405-hint 1.1s ease-in-out 2",
          }}
          aria-hidden
        />
      )}

      {/* the snapped paper warming over the lamp shade */}
      {snapped && (
        <div className="absolute" style={{ left: `${pctX(SNAPPED.x)}%`, top: `${pctY(SNAPPED.y)}%`, width: "15%", minWidth: 104, transform: "translate(-50%, -50%)", zIndex: 14 }}>
          <div
            className="pointer-events-none absolute"
            style={{
              left: "50%",
              top: "50%",
              width: "220%",
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              background: "radial-gradient(circle, rgba(255,152,67,.45) 0%, rgba(255,152,67,0) 65%)",
              animation: "l405-warm 2s ease-in-out infinite",
            }}
            aria-hidden
          />
          <div style={{ transform: "rotate(-3deg)", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.2))" }}>
            <PaperArt />
          </div>
        </div>
      )}

      {/* the revealed hidden word — tap it to win */}
      {revealed && (
        <div className="absolute" style={{ left: `${pctX(SNAPPED.x)}%`, top: `${pctY(SNAPPED.y)}%`, width: "15%", minWidth: 104, aspectRatio: "120 / 110", transform: "translate(-50%, -50%)", zIndex: 16 }}>
          <button
            type="button"
            aria-label={fa ? "واژهٔ مخفی: گنج" : "hidden word: treasure"}
            onClick={tapWord}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <span
              className="block text-center font-black text-[#8D6E63]"
              style={{
                fontSize: fa ? 24 : 15,
                letterSpacing: fa ? 0 : 3,
                opacity: 0.92,
                transform: "rotate(-4deg)",
                fontFamily: "Georgia, serif",
                animation: win ? "l405-word .6s ease-in-out 2" : "pop-in .5s ease both",
                textShadow: "0 1px 2px rgba(141,110,99,.25)",
              }}
              dir={fa ? "rtl" : "ltr"}
            >
              {fa ? "گنج" : "TREASURE"}
            </span>
          </button>
        </div>
      )}

      {/* sparkles when the word is found */}
      {win &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l405-star 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* the draggable blank paper */}
      {!snapped && (
        <div
          className="absolute"
          style={{ left: `${pctX(PAPER_START.x)}%`, top: `${pctY(PAPER_START.y)}%`, width: "15%", minWidth: 104, transform: "translate(-50%, -50%)", zIndex: paperDrag.dragging ? 50 : 13 }}
        >
          <button
            type="button"
            ref={(el) => {
              paperRef.current = el;
            }}
            {...(solved || done ? {} : paperDrag.bind)}
            aria-label={fa ? "کاغذِ نامهٔ مخفی" : "the secret note paper"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${paperDrag.x}px, ${paperDrag.y}px)`,
              transition: paperDrag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: paperDrag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 3px 5px rgba(0,0,0,.25))",
            }}
          >
            <div style={{ animation: shakePaper ? "l405-shake .5s ease both" : undefined, transform: "rotate(-5deg)" }}>
              <PaperArt />
            </div>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "نامهٔ مخفی خوانده شد!"
              : "The secret note is read!"
            : revealed
              ? fa
                ? "نوشتهٔ مخفی پیدا شد! رویش ضربه بزن"
                : "The hidden word appeared! Tap it"
              : snapped
                ? fa
                  ? "گرما دارد کارش را می‌کند…"
                  : "The warmth is working…"
                : fa
                  ? "کاغذ را بگیر و جلوی چراغِ روشن ببر تا نوشتهٔ مخفی پدیدار شود"
                  : "Grab the paper and hold it near the lit lamp to reveal the secret note"}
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
              {fa ? "نامهٔ مخفی خوانده شد! 💌✨" : "The secret note is read! 💌✨"}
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
