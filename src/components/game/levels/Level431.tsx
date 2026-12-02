"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 431 — The Upside-Down Painting («نقاشی وارونه»). DOCX:        */
/* «نقاشی روی دیوار یک سرنخ دارد؛ تصویر را وارونه کن.» / "The wall     */
/* painting hides a clue; turn the picture upside down." Solution:     */
/* flipping revealed a key shape hidden among the mountains.           */
/* Mechanic: Flip Painting Reveal (medium). Gallery wall (#F1E8D9)     */
/* with wainscot + a picture lamp; a framed landscape painting (44%    */
/* wide, aspect 2:1 at (450,228), wooden frame #8D6E63, canvas         */
/* #FFE0B2: sun, two mountains, 3 pines, little house). A round white  */
/* ROTATION BADGE (↻) sits at the frame's bottom-right corner (630,    */
/* 312). Tap badge → the whole painting rotates 180° with a springy    */
/* keyframe (sfx.tick, tiny sparkle), flipped toggles (tapping again   */
/* flips it back — allowed, no penalty); onProgress(0.5) on first      */
/* flip. When flipped, a dashed golden KEY silhouette fades in over    */
/* the flipped-mountains area (450,168) with a gentle pulse — tap it   */
/* → key zoom pop + glow ring, onProgress(1), sparkle→chime→fanfare→   */
/* onSolved ~1.3s. Tapping the painting body → rate-limited mistake    */
/* («flip first» / «tap the key itself»). hintPulse: badge pulses      */
/* until flipped, then the key pulses.                                 */
/* KEY SVG COORDS: painting x260..640 y133..323; badge (630,312);      */
/* key (450,168); lamp (450,104).                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#C9A227", "#8D6E63", "#7CB56B"];
const BADGE = { x: 630, y: 312 };
const KEY = { x: 450, y: 168 };

function PaintingArt() {
  return (
    <svg viewBox="0 0 400 200" className="block w-full" aria-hidden>
      {/* wooden frame + canvas */}
      <rect x="0" y="0" width="400" height="200" rx="12" fill="#8D6E63" stroke="#6D4C41" strokeWidth="6" />
      <rect x="18" y="18" width="364" height="164" fill="#FFE0B2" stroke="#A98274" strokeWidth="3" />
      {/* sun */}
      <circle cx="330" cy="52" r="17" fill="#FFD154" stroke="#E8B93E" strokeWidth="3" />
      {[0, 45, 90, 135].map((a) => (
        <line key={`ray${a}`} x1={330 + 22 * Math.cos((a * Math.PI) / 180)} y1={52 + 22 * Math.sin((a * Math.PI) / 180)} x2={330 + 29 * Math.cos((a * Math.PI) / 180)} y2={52 + 29 * Math.sin((a * Math.PI) / 180)} stroke="#E8B93E" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* clouds */}
      <ellipse cx="120" cy="52" rx="26" ry="10" fill="#FFFDF5" opacity="0.9" />
      <ellipse cx="142" cy="46" rx="18" ry="8" fill="#FFFDF5" opacity="0.9" />
      <ellipse cx="255" cy="70" rx="20" ry="8" fill="#FFFDF5" opacity="0.8" />
      {/* mountains */}
      <path d="M 60 182 L 150 92 L 240 182 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
      <path d="M 138 106 L 150 92 L 162 106 L 150 116 Z" fill="#FFFDF5" />
      <path d="M 160 182 L 250 106 L 340 182 Z" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
      <path d="M 238 120 L 250 106 L 262 120 L 250 130 Z" fill="#FFFDF5" />
      {/* ground line */}
      <rect x="18" y="176" width="364" height="6" fill="#A5C6A0" />
      {/* pine trees */}
      {[
        { x: 78, s: 1 },
        { x: 106, s: 0.8 },
        { x: 322, s: 0.9 },
      ].map((t, k) => (
        <g key={`pine${k}`} transform={`translate(${t.x} ${176}) scale(${t.s})`}>
          <rect x="-4" y="-14" width="8" height="14" fill="#8D6E63" />
          <path d="M -16 -12 L 0 -44 L 16 -12 Z" fill="#66A15E" stroke="#4E9455" strokeWidth="2.5" />
          <path d="M -12 -28 L 0 -52 L 12 -28 Z" fill="#66A15E" stroke="#4E9455" strokeWidth="2.5" />
        </g>
      ))}
      {/* little house */}
      <rect x="262" y="152" width="34" height="24" rx="3" fill="#F48FB1" stroke="#C2547E" strokeWidth="2.5" />
      <path d="M 258 154 L 279 136 L 300 154 Z" fill="#C25454" stroke="#A94444" strokeWidth="2.5" />
      <rect x="274" y="162" width="10" height="14" rx="2" fill="#8D6E63" />
    </svg>
  );
}

function KeyArt() {
  return (
    <svg viewBox="0 0 120 64" className="block w-full" aria-hidden>
      <g fill="none" stroke="#C9A227" strokeWidth="4" strokeDasharray="7 5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="26" cy="32" r="14" />
        <rect x="40" y="27" width="62" height="10" rx="5" />
        <rect x="84" y="37" width="8" height="10" rx="3" />
        <rect x="96" y="37" width="8" height="10" rx="3" />
      </g>
    </svg>
  );
}

export default function Level431({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [flipK, setFlipK] = useState(0);
  const [picked, setPicked] = useState(false);
  const [done, setDone] = useState(false);
  const [shakePaint, setShakePaint] = useState(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const flipped = flipK % 2 === 1;

  function tapBadge() {
    if (solved || doneRef.current) return;
    sfx.tick();
    timers.current.push(window.setTimeout(() => sfx.sparkle(), 320));
    const next = flipK + 1;
    setFlipK(next);
    if (next % 2 === 1 && !progRef.current) {
      progRef.current = true;
      onProgress(0.5);
    }
  }

  function tapKey() {
    if (solved || doneRef.current) return;
    doneRef.current = true;
    setPicked(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  }

  function tapPainting() {
    if (solved || doneRef.current) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakePaint(true);
    timers.current.push(window.setTimeout(() => setShakePaint(false), 700));
    onMistake(
      flipped
        ? { fa: "فقط شکل کلید مهم است؛ روی خودش بزن.", en: "Only the key shape matters; tap it directly." }
        : { fa: "چیزی پیدایی نیست؛ اول تابلو را وارونه کن.", en: "Nothing visible yet; flip the painting first." }
    );
  }

  const hlBadge = hintPulse > 0 && !flipped && !done && !solved;
  const hlKey = hintPulse > 0 && flipped && !picked && !done && !solved;
  const flipAnim = flipK === 0 ? undefined : flipK % 2 === 1 ? "l431-flip .85s cubic-bezier(.3,1.32,.44,1) both" : "l431-flipback .85s cubic-bezier(.3,1.32,.44,1) both";

  return (
    <Scene bg="#F1E8D9">
      <style>{`
        @keyframes l431-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l431-flip { 0% { transform: rotate(0deg) scale(1); } 55% { transform: rotate(200deg) scale(1.06); } 100% { transform: rotate(180deg) scale(1); } }
        @keyframes l431-flipback { 0% { transform: rotate(180deg) scale(1); } 55% { transform: rotate(-20deg) scale(1.06); } 100% { transform: rotate(0deg) scale(1); } }
        @keyframes l431-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
        @keyframes l431-fadein { 0% { opacity: 0; transform: scale(.5); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes l431-keypulse { 0%,100% { opacity: .75; transform: scale(1); } 50% { opacity: 1; transform: scale(1.07); } }
        @keyframes l431-zoom { 0% { transform: scale(1); } 45% { transform: scale(1.4); } 100% { transform: scale(1.18); } }
        @keyframes l431-ring { 0% { transform: translate(-50%,-50%) scale(.3); opacity: .9; } 100% { transform: translate(-50%,-50%) scale(1.6); opacity: 0; } }
      `}</style>

      {/* gallery wall */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F1E8D9" stroke="#D8CBB6" strokeWidth="5" />
          {/* wainscot */}
          <rect x="25" y="350" width="850" height="85" fill="#E6DAC4" />
          <line x1="25" y1="350" x2="875" y2="350" stroke="#C9B694" strokeWidth="4" />
          {[150, 300, 450, 600, 750].map((x) => (
            <line key={`wp${x}`} x1={x} y1="356" x2={x} y2="432" stroke="#D8CBB6" strokeWidth="3" />
          ))}
          {/* picture lamp + warm glow */}
          <rect x="416" y="92" width="68" height="16" rx="8" fill="#4E342E" stroke="#3E2723" strokeWidth="3" />
          <ellipse cx="450" cy="122" rx="76" ry="16" fill="#FFD154" opacity="0.18" />
          {/* potted plant decor */}
          <path d="M 108 388 Q 92 368 106 352 Q 112 366 118 372 Q 120 350 134 344 Q 134 362 128 376 Q 140 366 148 372 Q 138 384 124 390 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
          <path d="M 100 390 L 148 390 L 142 424 L 106 424 Z" fill="#C98A54" stroke="#A96F3E" strokeWidth="3" />
        </svg>
      </div>

      {/* the painting (rotates as a whole) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(228)}%`, width: "44%", minWidth: 280, transform: "translate(-50%, -50%)", zIndex: 12, filter: "drop-shadow(0 6px 8px rgba(0,0,0,.22))" }}>
        <div key={flipK} style={{ animation: flipAnim, borderRadius: 12 }}>
          <PaintingArt />
        </div>
      </div>

      {/* painting body tap (mistake target) */}
      <button
        type="button"
        aria-label={fa ? "تابلوی نقاشی" : "the painting"}
        onClick={tapPainting}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(228)}%`, width: "42%", height: "33%", transform: "translate(-50%, -50%)", zIndex: 14, cursor: solved || done ? "default" : "pointer", animation: shakePaint ? "l431-shake .55s ease both" : undefined }}
      >
        <span className="sr-only">{fa ? "تابلو" : "painting"}</span>
      </button>

      {/* hidden key clue — only when flipped */}
      {flipped && (
        <div className="absolute" style={{ left: `${pctX(KEY.x)}%`, top: `${pctY(KEY.y)}%`, width: "14%", minWidth: 86, transform: "translate(-50%, -50%)", zIndex: 26, animation: "l431-fadein .5s .25s ease both" }}>
          <div style={{ animation: hlKey ? `l431-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <button
              type="button"
              aria-label={fa ? "شکل کلید پنهان" : "the hidden key shape"}
              onClick={tapKey}
              disabled={solved || done}
              className="block w-full border-none bg-transparent p-0"
              style={{ cursor: solved || done ? "default" : "pointer", opacity: 0.9, animation: picked ? "l431-zoom .6s ease-in-out both" : "l431-keypulse 1.3s ease-in-out infinite", filter: "drop-shadow(0 1px 2px rgba(141,110,99,.4))" }}
            >
              <KeyArt />
            </button>
          </div>
        </div>
      )}

      {/* glow ring on key tap */}
      {picked && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(KEY.x)}%`, top: `${pctY(KEY.y)}%`, width: "18%", minWidth: 110, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 28, animation: "l431-ring .8s ease-out both" }} aria-hidden>
          <div className="h-full w-full rounded-full" style={{ border: "5px solid #FFD154" }} />
        </div>
      )}

      {/* rotation badge at frame corner */}
      <button
        type="button"
        aria-label={fa ? "چرخاندن تابلو" : "rotate the painting"}
        onClick={tapBadge}
        disabled={solved || done}
        className="absolute aspect-square rounded-full border-none bg-transparent p-0"
        style={{ left: `${pctX(BADGE.x)}%`, top: `${pctY(BADGE.y)}%`, width: "9%", minWidth: 56, transform: "translate(-50%, -50%)", zIndex: 30, cursor: solved || done ? "default" : "pointer" }}
      >
        <div
          className="flex h-full w-full items-center justify-center rounded-full"
          style={{ background: "#FFFDF5", border: "3.5px solid #8D6E63", boxShadow: "0 3px 5px rgba(0,0,0,.18)", animation: hlBadge ? `l431-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        >
          <svg viewBox="0 0 28 28" className="block w-[62%]" aria-hidden>
            <path d="M 20.5 7.5 A 8.5 8.5 0 1 0 22.5 14" fill="none" stroke="#5D4037" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 16 2.5 L 24.5 5.5 L 19.5 12 Z" fill="#5D4037" />
          </svg>
        </div>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "کلید پنهان پیدا شد! 🗝️✨"
              : "The hidden key is found! 🗝️✨"
            : picked
              ? fa
                ? "آفرین! شکل کلید میان کوه‌ها بود."
                : "Great! The key shape was among the mountains."
              : flipped
                ? fa
                  ? "وارونه شد! به شکل میان کوه‌ها نگاه کن."
                  : "Flipped! Look at the shape among the mountains."
                : fa
                  ? "نقاشی یک سرنخ پنهان دارد؛ با دکمهٔ چرخش آن را وارونه کن."
                  : "The painting hides a clue; use the rotate button to flip it!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5D4037", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کلید وارونه‌کاری پیدا شد! 🗝️✨" : "The hidden key is revealed! 🗝️✨"}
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
