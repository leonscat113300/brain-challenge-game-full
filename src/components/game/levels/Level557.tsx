"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 557 — The Doorless Room («اتاق بی‌در»). DOCX (557):            */
/* «باید از اتاقی خارج شوی که هیچ در و پنجره‌ای ندارد.»                 */
/* solution: shrink the picture — the room is only a drawing on paper.  */
/* Mechanic: Shrink-Stage Paper Escape (medium).                        */
/* SCENE: stage 0 — flat cute room interior (back wall + two side       */
/* trapezoids, floor, rug, shelf, lamp, a framed painting of a door)    */
/* deliberately with NO door and NO window. A round magnifier-minus     */
/* button scales the whole room wrapper down (CSS transition .9s).      */
/* Stage 1 (x.7): pencil-sketch dashed edges + slight sepia appear.     */
/* Stage 2 (x.48): wooden desk + torn paper sheet appear behind.        */
/* Stage 3 (x.3): full reveal — paper on desk beside giant pencil and   */
/* eraser; a gold «بردار!» chip pops over the paper.                    */
/* INTERACTION: shrink button (whoosh, progress .3/.6); tapping the     */
/* room before stage 3 is a mistake; grab chip makes paper slide off    */
/* the desk (l557-slide keyframes) then win after ~1s.                  */
/* hintPulse: shrink button while stage<3, else the grab chip.          */
/* DIFFERS from L535 Single-Press Insight / L543 trick choice:          */
/* multi-stage zoom-out reveal ending in an anchored grab step.         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];
const SCALES = [1, 0.7, 0.48, 0.3];
const PAPER_SPARKS: Array<[number, number]> = [
  [350, 160],
  [560, 150],
  [620, 340],
];
const SEAMS: Array<[number, number]> = [
  [150, 170],
  [420, 170],
  [690, 170],
  [260, 225],
  [530, 225],
  [800, 225],
  [180, 280],
  [450, 280],
  [720, 280],
  [320, 335],
  [590, 335],
];

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

export default function Level557({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [stage, setStage] = useState(() => (solved ? 3 : 0));
  const [grabbed, setGrabbed] = useState(false);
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

  function shrink() {
    if (frozen || stage >= 3) return;
    sfx.whoosh();
    const next = stage + 1;
    setStage(next);
    if (next === 1) onProgress(0.3);
    if (next === 2) onProgress(0.6);
  }

  function tapRoom() {
    if (frozen || stage >= 3) return;
    wrong({
      fa: "هیچ در و پنجره‌ای نیست! شاید خودِ تصویر رازی دارد…",
      en: "No door, no window! Maybe the picture itself hides the secret…",
    });
  }

  function grab() {
    if (frozen || stage < 3 || grabbed) return;
    sfx.pop();
    setGrabbed(true);
    timers.current.push(window.setTimeout(() => win(), 1000));
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const roomActive = stage < 3 && !frozen;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l557-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l557-slide-room { from { transform: scale(.3); } to { transform: translate(300px, 90px) rotate(-8deg) scale(.3); } }
        @keyframes l557-slide-paper { from { transform: translate(0px, 0px) rotate(0deg); } to { transform: translate(300px, 90px) rotate(-8deg); } }
        @keyframes l557-spark { 0%,100% { opacity: .2; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* desk + paper backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* desk scene revealed from stage 2 */}
          <g style={{ opacity: stage >= 2 ? 1 : 0, transition: "opacity .9s ease" }}>
            <rect x="20" y="150" width="860" height="298" rx="22" fill="#A9744F" stroke="#8D5B3C" strokeWidth="5" />
            <rect x="20" y="150" width="860" height="14" rx="7" fill="#C68958" />
            {[200, 250, 300, 350, 400].map((y) => (
              <line key={`pl${y}`} x1="30" y1={y} x2="870" y2={y} stroke="#8D5B3C" strokeWidth="3" opacity="0.55" />
            ))}
            {SEAMS.map(([sx, sy]) => (
              <line key={`sm${sx}-${sy}`} x1={sx} y1={sy} x2={sx} y2={sy + 46} stroke="#8D5B3C" strokeWidth="3" opacity="0.5" />
            ))}
            {/* paper sheet with torn edge + corner curl (slides off when grabbed) */}
            <g style={{ transformOrigin: "450px 265px", animation: grabbed ? "l557-slide-paper 1s ease-in forwards" : undefined }}>
              <ellipse cx="450" cy="372" rx="230" ry="16" fill="rgba(0,0,0,0.14)" />
              <path
                d="M 232 148 L 280 141 L 336 149 L 400 140 L 470 148 L 540 140 L 610 149 L 668 143 L 662 196 L 670 250 L 661 305 L 668 362 L 610 356 L 540 364 L 470 357 L 400 365 L 336 357 L 280 364 L 236 358 L 242 305 L 233 250 L 241 196 Z"
                fill="#FFFFFF"
                stroke="#B0AEC0"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M 668 362 L 620 356 L 660 322 Z" fill="#E3E0EE" stroke="#B0AEC0" strokeWidth="2" strokeLinejoin="round" />
              {grabbed &&
                PAPER_SPARKS.map(([sx, sy], i) => (
                  <path
                    key={`ps${i}`}
                    d={star(sx, sy, 9)}
                    fill="#FFD154"
                    stroke="#C9A227"
                    strokeWidth="2"
                    style={{ animation: `l557-spark 1s ${i * 0.15}s ease-in-out infinite`, transformOrigin: `${sx}px ${sy}px` }}
                  />
                ))}
            </g>
            {/* giant pencil */}
            <g style={{ transformOrigin: "200px 303px", transform: "rotate(-10deg)" }}>
              <rect x="78" y="288" width="20" height="30" rx="6" fill="#E57373" stroke="#C65454" strokeWidth="3" />
              <rect x="95" y="288" width="14" height="30" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" />
              <rect x="106" y="288" width="160" height="30" rx="6" fill="#F2B27D" stroke="#8D5B3C" strokeWidth="4" />
              <polygon points="266,288 266,318 300,303" fill="#F7E3B7" stroke="#8D5B3C" strokeWidth="3" strokeLinejoin="round" />
              <polygon points="288,297 300,303 288,309" fill="#4A2C6D" />
            </g>
            {/* eraser */}
            <rect x="640" y="300" width="34" height="44" rx="8" fill="#90CAF9" stroke="#5D7480" strokeWidth="4" />
            <rect x="672" y="300" width="74" height="44" rx="8" fill="#EF9A9A" stroke="#C65454" strokeWidth="4" />
          </g>
        </svg>
      </div>

      {/* the room itself (scales down through the stages) */}
      <div
        className="absolute"
        style={{
          left: 0,
          right: 0,
          top: "2%",
          bottom: "2%",
          width: "96%",
          margin: "0 auto",
          transform: `scale(${SCALES[stage]})`,
          transformOrigin: "50% 55%",
          transition: "transform .9s ease, filter .9s ease",
          filter: stage >= 1 ? "sepia(.32)" : "none",
          pointerEvents: stage >= 3 || frozen ? "none" : "auto",
          zIndex: 10,
          animation: grabbed ? "l557-slide-room 1s ease-in forwards" : undefined,
        }}
      >
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <g onClick={roomActive ? tapRoom : undefined} style={{ cursor: roomActive ? "pointer" : "default" }}>
            {/* back wall */}
            <rect x="250" y="84" width="400" height="216" fill="#D9CCEF" stroke="#4A2C6D" strokeWidth="6" />
            {/* side walls */}
            <polygon points="30,40 250,84 250,300 30,336" fill="#C0ABDF" stroke="#4A2C6D" strokeWidth="6" />
            <polygon points="870,40 650,84 650,300 870,336" fill="#C0ABDF" stroke="#4A2C6D" strokeWidth="6" />
            {/* floor */}
            <polygon points="30,336 250,300 650,300 870,336 870,438 30,438" fill="#E8DFF6" stroke="#4A2C6D" strokeWidth="6" />
            {/* rug */}
            <ellipse cx="450" cy="372" rx="128" ry="30" fill="#FFD154" stroke="#C9A227" strokeWidth="5" />
            <ellipse cx="450" cy="372" rx="86" ry="19" fill="#FFE792" stroke="#C9A227" strokeWidth="3" />
            {/* shelf + books + vase */}
            <rect x="540" y="152" width="92" height="10" rx="4" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
            <rect x="548" y="130" width="12" height="22" rx="2" fill="#E57373" stroke="#5D4037" strokeWidth="2.5" />
            <rect x="563" y="126" width="10" height="26" rx="2" fill="#9575CD" stroke="#5D4037" strokeWidth="2.5" />
            <rect x="576" y="132" width="14" height="20" rx="2" fill="#4DB6AC" stroke="#5D4037" strokeWidth="2.5" />
            <rect x="540" y="198" width="92" height="10" rx="4" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
            <circle cx="568" cy="188" r="9" fill="#B39DDB" stroke="#5D4037" strokeWidth="2.5" />
            <rect x="590" y="182" width="16" height="16" rx="3" fill="#FFD154" stroke="#5D4037" strokeWidth="2.5" />
            {/* framed painting of a door (the only door around!) */}
            <rect x="400" y="120" width="60" height="80" rx="6" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="4" />
            <rect x="418" y="142" width="24" height="50" rx="4" fill="#C0ABDF" stroke="#4A2C6D" strokeWidth="3" />
            <circle cx="437" cy="168" r="2.5" fill="#4A2C6D" />
            {/* floor lamp */}
            <line x1="330" y1="178" x2="330" y2="306" stroke="#5D4037" strokeWidth="6" strokeLinecap="round" />
            <polygon points="302,140 358,140 368,178 292,178" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="330" cy="188" rx="26" ry="8" fill="#FFE792" opacity="0.5" />
            <ellipse cx="330" cy="310" rx="26" ry="8" fill="#5D4037" />
            {/* pencil sketch overlay (stage >= 1) — explicitly no door, no window */}
            <g style={{ opacity: stage >= 1 ? 1 : 0, transition: "opacity .9s ease" }} fill="none" stroke="#6D4C41" strokeWidth="2.5" strokeDasharray="7 6">
              <rect x="250" y="84" width="400" height="216" />
              <line x1="30" y1="336" x2="870" y2="336" />
              <ellipse cx="450" cy="372" rx="128" ry="30" />
              <circle cx="330" cy="176" r="10" />
              <line x1="270" y1="120" x2="300" y2="150" />
              <line x1="620" y1="250" x2="650" y2="220" />
              <line x1="380" y1="330" x2="420" y2="360" />
            </g>
          </g>
        </svg>
      </div>

      {/* question chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(26)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "راه خروج؟" : "Way out?"}
          </span>
        </div>
      )}

      {/* stage dots */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(70)}%`, top: `${pctY(345)}%`, transform: "translate(-50%, -50%)", display: "flex", gap: 4, zIndex: 22 }}>
        {[0, 1, 2].map((i) => (
          <span
            key={`dot${i}`}
            className="block rounded-full"
            style={{ width: 10, height: 10, background: stage > i ? "#4A2C6D" : "rgba(74,44,109,.2)", border: "2px solid #4A2C6D" }}
          />
        ))}
      </div>

      {/* shrink button */}
      <button
        type="button"
        onClick={shrink}
        disabled={frozen || stage >= 3}
        aria-label={fa ? `کوچک‌نمایی اتاق — مرحلهٔ ${num(stage + 1, fa ? "fa" : "en")}` : `Shrink the room — stage ${num(stage + 1, fa ? "fa" : "en")}`}
        className="absolute block rounded-full border-0 bg-transparent p-0 transition-transform active:scale-105"
        style={{
          left: `${pctX(70)}%`,
          top: `${pctY(400)}%`,
          width: 60,
          height: 60,
          transform: "translate(-50%, -50%)",
          background: "#FFFDF5",
          border: "3.5px solid #4A2C6D",
          boxShadow: "0 3px 0 rgba(74,44,109,.4)",
          zIndex: 22,
          cursor: frozen || stage >= 3 ? "default" : "pointer",
          display: "grid",
          placeItems: "center",
          animation: hl && stage < 3 ? "l557-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden>
          <circle cx="10" cy="10" r="7" fill="none" stroke="#4A2C6D" strokeWidth="2.5" />
          <line x1="6.5" y1="10" x2="13.5" y2="10" stroke="#4A2C6D" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="15" y1="15" x2="21" y2="21" stroke="#4A2C6D" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(70)}%`, top: `${pctY(436)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2 py-0.5 text-[8px] font-black" style={{ background: "#4A2C6D", color: "#F7F2FC" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کوچک‌نمایی" : "Shrink"}
        </span>
      </div>

      {/* grab chip at stage 3 */}
      {stage === 3 && !frozen && !grabbed && (
        <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(252)}%`, transform: "translate(-50%, -50%)", zIndex: 22 }}>
          <button
            type="button"
            onClick={grab}
            aria-label={fa ? "برداشتن کاغذ" : "grab the paper"}
            className="block rounded-full border-0 p-0 transition-transform active:scale-105"
            style={{
              background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
              border: "3px solid #C9A227",
              boxShadow: "0 3px 0 #a97f1c",
              padding: "6px 14px",
              cursor: "pointer",
              animation: hl ? "l557-hint 1.1s ease-in-out infinite" : "pop-in .4s ease both",
            }}
          >
            <span className="block text-[11px] font-black" style={{ color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "بردار!" : "Grab it!"}
            </span>
          </button>
        </div>
      )}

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
              ? "اتاق فقط یک نقاشی بود!"
              : "The room was only a drawing!"
            : stage >= 3
              ? fa
                ? "اتاق روی کاغذ است؛ آن را بردار!"
                : "The room is on the paper — grab it!"
              : fa
                ? "راه خروجی در دیوارها نیست؛ خودِ تصویر را کوچک کن!"
                : "No exit in these walls — shrink the picture itself!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "اتاق فقط یک نقاشی بود!" : "The room was only a drawing!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
