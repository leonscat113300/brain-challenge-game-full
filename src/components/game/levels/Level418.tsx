"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 418 — The Invisible Ink («جوهر نامرئی»). DOCX:                 */
/* «نامه‌ای با جوهر نامرئی پیدا شده است.» — «چراغ را روی کاغذ حرکت      */
/* بده تا نوشتهٔ نیمه‌شب آشکار شود؛ بعد روی نوشته بزن.»                 */
/* Mechanic: Lamp Heat Brush Reveal (easy). Night detective desk:      */
/* deep-slate wall #37474F + moon window (top-left), wooden desk       */
/* (top y≈336, x 170..770) with a big cream paper sheet lying flat     */
/* (rect x300..600, y150..330, corner fold) + book/mug decor. A cute   */
/* desk LAMP (shade face + arm) starts FREE at (700,260) and is        */
/* FREELY DRAGGABLE anywhere on the desk (useDragMove, position        */
/* persists after drop — no snap target at all).                       */
/* INTERACTION — DIFFERS from L405 (paper-onto-lamp snap): in L405 the */
/* PAPER was dragged onto a FIXED lamp and snapped over the shade;     */
/* here the LAMP itself is the draggable "heat brush": a 80ms interval */
/* (stored in timers, cleared on unmount) reads the lamp center from   */
/* its element rect, converts it into 900x460 scene units via the      */
/* scenery rect (lampPosRef), and heats ~10 stroke segments of the     */
/* hidden word «نیمه‌شب»/"MIDNIGHT" (thick rounded #8D6E63 strokes):    */
/* segment midpoint within 130 units → heat[i] = min(1, heat+0.12) in  */
/* a useRef<number[]>, re-render via tick counter; segment opacity =   */
/* heat*0.9. Lamp center within 150 units of the paper rect → warm     */
/* heat ring glows under the lamp. Average heat > 0.85 → revealed:     */
/* word glows + real word label fades in, sfx.sparkle, onProgress(.6). */
/* TAP the revealed word → sparkle burst + chime + fanfare → onSolved  */
/* ~1.4s (onProgress 1). Tapping the blank paper before the reveal →   */
/* rate-limited onMistake «کاغذ خالی به نظر می‌رسد؛ شاید گرمای چراغ     */
/* کمکی کند!» + paper wiggle. Lamp far from paper → nothing.           */
/* hintPulse → gold pulse on the LAMP until revealed, then on the      */
/* revealed WORD.                                                      */
/* KEY SVG COORDS: paper (300,150)-(600,330); word strokes x340..560   */
/* y218..266; word label (450,300); lamp start (700,260); heat ring    */
/* radius 150; segment heat radius 130.                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const PAPER = { x0: 300, y0: 150, x1: 600, y1: 330 };
const LAMP_START = { x: 700, y: 260 };
const WORD_LABEL = { x: 450, y: 300 };
const RING_DIST = 150;
const SEG_DIST = 130;
const HEAT_STEP = 0.12;

/* ~10 stroke segments approximating the word (fa: «نیمه‌شب» cursive   */
/* scribble / en: "MIDNIGHT" blocky approximation).                    */
const FA_SEGS: Array<[number, number, number, number]> = [
  [556, 244, 540, 224], [540, 224, 522, 246], [522, 246, 500, 222], [500, 222, 484, 248],
  [484, 248, 462, 238], [462, 238, 446, 220], [446, 220, 428, 244], [428, 244, 410, 224],
  [410, 224, 392, 246], [392, 246, 366, 238],
];
const EN_SEGS: Array<[number, number, number, number]> = [
  [336, 262, 339, 220], [339, 220, 364, 262], [376, 220, 376, 262], [392, 220, 394, 262],
  [422, 262, 422, 220], [422, 220, 448, 262], [462, 220, 462, 262], [474, 238, 496, 222],
  [508, 220, 508, 262], [540, 222, 568, 222],
];

const SPARKS = [
  { x: 385, y: 200, d: 0 },
  { x: 520, y: 195, d: 0.1 },
  { x: 372, y: 262, d: 0.2 },
  { x: 528, y: 258, d: 0.3 },
  { x: 450, y: 172, d: 0.4 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function LampArt() {
  return (
    <svg viewBox="0 0 100 130" className="block w-full" aria-hidden>
      <ellipse cx="50" cy="121" rx="26" ry="7" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
      <rect x="45" y="54" width="10" height="66" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <path d="M 26 56 L 38 16 L 62 16 L 74 56 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="50" cy="57" rx="24" ry="7" fill="#FFE082" />
      <circle cx="43" cy="34" r="2.6" fill="#4E342E" />
      <circle cx="57" cy="34" r="2.6" fill="#4E342E" />
      <path d="M 45 41 Q 50 45 55 41" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level418({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [revealed, setRevealed] = useState(false);
  const [win, setWin] = useState(false);
  const [done, setDone] = useState(false);
  const [ringOn, setRingOn] = useState(false);
  const [paperShake, setPaperShake] = useState(false);
  const [, setTick] = useState(0);
  const [heatSnap, setHeatSnap] = useState<number[]>([]);
  const lampRef = useRef<HTMLButtonElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const heatRef = useRef<number[]>([]);
  const lampPosRef = useRef({ x: LAMP_START.x, y: LAMP_START.y });
  const ringRef = useRef(false);
  const revealedRef = useRef(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const cbRef = useRef({ onProgress, lang });
  useEffect(() => {
    cbRef.current = { onProgress, lang };
  });
  const fa = lang === "fa";
  const segs = fa ? FA_SEGS : EN_SEGS;

  useEffect(() => () => {
    timers.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timers.current = [];
  }, []);

  /* 80ms heat loop: lamp center (element rect → scene units) warms the
     hidden-word segments; also drives the proximity heat ring. */
  useEffect(() => {
    const iv = window.setInterval(() => {
      if (doneRef.current || revealedRef.current) return;
      const lampEl = lampRef.current;
      const sceneEl = sceneRef.current;
      if (!lampEl || !sceneEl) return;
      const lr = lampEl.getBoundingClientRect();
      const sr = sceneEl.getBoundingClientRect();
      if (sr.width < 2 || sr.height < 2 || lr.width < 2) return;
      const lx = ((lr.left + lr.width / 2 - sr.left) / sr.width) * 900;
      const ly = ((lr.top + lr.height / 2 - sr.top) / sr.height) * 460;
      lampPosRef.current = { x: lx, y: ly };
      const sgs = cbRef.current.lang === "fa" ? FA_SEGS : EN_SEGS;
      let changed = false;
      const ddx = Math.max(PAPER.x0 - lx, 0, lx - PAPER.x1);
      const ddy = Math.max(PAPER.y0 - ly, 0, ly - PAPER.y1);
      const near = Math.hypot(ddx, ddy) < RING_DIST;
      if (near !== ringRef.current) {
        ringRef.current = near;
        setRingOn(near);
        changed = true;
      }
      if (near) {
        for (let i = 0; i < sgs.length; i++) {
          const s = sgs[i];
          const mx = (s[0] + s[2]) / 2;
          const my = (s[1] + s[3]) / 2;
          if (Math.hypot(mx - lx, my - ly) < SEG_DIST) {
            const h = heatRef.current[i] ?? 0;
            const nh = Math.min(1, h + HEAT_STEP);
            if (nh > h) {
              heatRef.current[i] = nh;
              changed = true;
            }
          }
        }
      }
      if (changed) {
        setHeatSnap([...heatRef.current]);
        setTick((t) => t + 1);
      }
      let sum = 0;
      for (let i = 0; i < sgs.length; i++) sum += heatRef.current[i] ?? 0;
      if (sum / sgs.length > 0.85) {
        revealedRef.current = true;
        ringRef.current = false;
        setRingOn(false);
        setRevealed(true);
        sfx.sparkle();
        cbRef.current.onProgress(0.6);
      }
    }, 80);
    timers.current.push(iv);
    return () => {
      window.clearInterval(iv);
    };
  }, []);

  const lampDrag = useDragMove((d, api) => {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    /* a plain tap on the lamp (no drag): tiny click, no penalty */
    if (!d.everMoved) sfx.click();
  });

  function tapPaper() {
    if (solved || doneRef.current || revealed) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setPaperShake(true);
    timers.current.push(window.setTimeout(() => setPaperShake(false), 600));
    onMistake({
      fa: "کاغذ خالی به نظر می‌رسد؛ شاید گرمای چراغ کمکی کند!",
      en: "The paper looks blank; maybe the lamp's warmth will help!",
    });
  }

  function tapWord() {
    if (!revealed || solved || doneRef.current) return;
    doneRef.current = true;
    setWin(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400)
    );
  }

  const hlLamp = hintPulse > 0 && !revealed && !done && !solved;
  const hlWord = hintPulse > 0 && revealed && !done && !solved;

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l418-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l418-warm { 0%,100% { opacity: .7; } 50% { opacity: 1; } }
        @keyframes l418-wiggle { 0%,100% { transform: rotate(0deg); } 30% { transform: rotate(-1.6deg); } 65% { transform: rotate(1.6deg); } }
        @keyframes l418-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l418-word { 0%,100% { transform: scale(1); } 50% { transform: scale(1.15); } }
      `}</style>

      {/* night scenery (this div's rect maps 1:1 to the 900x460 viewBox) */}
      <div
        ref={(el) => {
          sceneRef.current = el;
        }}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}
      >
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#37474F" stroke="#1C2431" strokeWidth="5" />
          {/* moon window (decor) */}
          <rect x="58" y="58" width="132" height="112" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="68" y="68" width="112" height="92" rx="6" fill="#1C2431" />
          <circle cx="152" cy="100" r="15" fill="#FFF3C9" />
          <circle cx="147" cy="95" r="3" fill="#F1E0A0" />
          <circle cx="92" cy="88" r="1.8" fill="#FFF8E1" />
          <circle cx="110" cy="128" r="1.6" fill="#FFF8E1" />
          <line x1="124" y1="68" x2="124" y2="160" stroke="#8D6E63" strokeWidth="4" />
          {/* wooden floor */}
          <rect x="25" y="372" width="850" height="63" rx="18" fill="#4E342E" />
          {[140, 320, 500, 680, 830].map((x) => (
            <line key={x} x1={x} y1="378" x2={x} y2="430" stroke="#3E2723" strokeWidth="3" />
          ))}
          {/* desk */}
          <rect x="170" y="336" width="600" height="22" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="196" y="358" width="18" height="58" rx="5" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          <rect x="726" y="358" width="18" height="58" rx="5" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          {/* book stack + mug (decor) */}
          <rect x="206" y="322" width="56" height="12" rx="3" fill="#C96F4A" stroke="#8D4A2E" strokeWidth="2.5" />
          <rect x="212" y="310" width="44" height="12" rx="3" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
          <rect x="636" y="312" width="26" height="24" rx="5" fill="#F48FB1" stroke="#D96C92" strokeWidth="2.5" />
          <path d="M 662 318 Q 672 322 662 330" fill="none" stroke="#D96C92" strokeWidth="3" strokeLinecap="round" />
          {/* the cream paper (fold + ruled lines + heat segments + word label) */}
          <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: paperShake ? "l418-wiggle .5s ease both" : undefined }}>
            <rect x={PAPER.x0} y={PAPER.y0} width={PAPER.x1 - PAPER.x0} height={PAPER.y1 - PAPER.y0} rx="10" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="4" />
            <path d="M 566 150 L 600 184 L 566 184 Z" fill="#F1E7DD" stroke="#D9C6A6" strokeWidth="3" strokeLinejoin="round" />
            <line x1="322" y1="176" x2="540" y2="176" stroke="#EFE3D0" strokeWidth="3" strokeLinecap="round" />
            <line x1="322" y1="316" x2="470" y2="316" stroke="#EFE3D0" strokeWidth="3" strokeLinecap="round" />
            <g style={{ filter: revealed ? "drop-shadow(0 0 8px rgba(255,209,84,.9))" : undefined }}>
              {segs.map((s, i) => {
                const h = revealed ? 1 : (heatSnap[i] ?? 0);
                return (
                  <line key={`sg${i}`} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} stroke="#8D6E63" strokeWidth="8" strokeLinecap="round" opacity={h * 0.9} />
                );
              })}
              {revealed && (
                <text
                  x={WORD_LABEL.x}
                  y={WORD_LABEL.y}
                  textAnchor="middle"
                  fill="#8D6E63"
                  fontSize={fa ? 26 : 15}
                  fontWeight={900}
                  fontFamily="Georgia, serif"
                  style={{ letterSpacing: fa ? 0 : 3, opacity: 0.95, transformBox: "fill-box", transformOrigin: "center", animation: win ? "l418-word .6s ease-in-out 2" : "pop-in .5s ease both" }}
                >
                  {fa ? "نیمه‌شب" : "MIDNIGHT"}
                </text>
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* invisible tap zone over the paper (before the reveal) */}
      <button
        type="button"
        aria-label={fa ? "کاغذ نامه" : "the letter paper"}
        onClick={tapPaper}
        disabled={solved || done || revealed}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(240)}%`, width: "32%", height: "33%", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done || revealed ? "default" : "pointer" }}
      />

      {/* invisible tap zone over the revealed word (win step) */}
      {revealed && (
        <button
          type="button"
          aria-label={fa ? "واژهٔ پنهان: نیمه‌شب" : "hidden word: MIDNIGHT"}
          onClick={tapWord}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(450)}%`, top: `${pctY(250)}%`, width: "29%", height: "24%", transform: "translate(-50%, -50%)", zIndex: 22, cursor: solved || done ? "default" : "pointer", animation: hlWord ? `l418-hint 1.1s ease-in-out ${hintPulse}` : undefined, borderRadius: 14 }}
        />
      )}

      {/* the freely draggable lamp + proximity heat ring */}
      <div
        className="absolute"
        style={{ left: `${pctX(LAMP_START.x)}%`, top: `${pctY(LAMP_START.y)}%`, width: "13%", minWidth: 84, aspectRatio: "100 / 130", transform: "translate(-50%, -50%)", zIndex: lampDrag.dragging ? 50 : 30 }}
      >
        <div
          className="pointer-events-none absolute"
          style={{
            left: "50%",
            top: "28%",
            width: "300%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,183,77,.5) 0%, rgba(255,183,77,.16) 45%, rgba(255,183,77,0) 72%)",
            opacity: ringOn ? 1 : 0,
            transition: "opacity .3s ease",
            animation: ringOn ? "l418-warm 1.4s ease-in-out infinite" : undefined,
          }}
          aria-hidden
        />
        <button
          type="button"
          ref={(el) => {
            lampRef.current = el;
          }}
          {...(solved || done ? {} : lampDrag.bind)}
          aria-label={fa ? "چراغ مطالعه (بکش و روی کاغذ حرکت بده)" : "desk lamp (drag it across the paper)"}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${lampDrag.x}px, ${lampDrag.y}px)`,
            transition: lampDrag.dragging ? "none" : "transform .3s ease",
            touchAction: "none",
            cursor: lampDrag.dragging ? "grabbing" : "grab",
          }}
        >
          <div style={{ filter: hlLamp ? undefined : "drop-shadow(0 4px 6px rgba(0,0,0,.35))", animation: hlLamp ? `l418-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <LampArt />
          </div>
        </button>
      </div>

      {/* sparkle burst when the word is tapped */}
      {win &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l418-star 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "نوشتهٔ نیمه‌شب خوانده شد!"
              : "The MIDNIGHT note is read!"
            : revealed
              ? fa
                ? "نوشتهٔ پنهان پیدا شد! روی آن ضربه بزن"
                : "The hidden word appeared! Tap it!"
              : fa
                ? "چراغ مطالعه را بگیر و آرام روی همهٔ کاغذ حرکت بده تا نوشتهٔ پنهان گرم شود"
                : "Grab the desk lamp and sweep it slowly across the whole paper to warm the hidden writing"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#37474F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جوهر نامرئی آشکار شد! 💌✨" : "The invisible ink is revealed! 💌✨"}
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
