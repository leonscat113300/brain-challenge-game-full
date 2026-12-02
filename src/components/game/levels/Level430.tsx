"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 430 — The Broken Recording («صدای ناقص»). DOCX:               */
/* «صدای ضبط‌شده ناقص است؛ کلمهٔ آخر را پیدا کن.» / "The recording is   */
/* incomplete; find the last word." Solution: playing to the end       */
/* revealed «دروازه» / "gate": «ملاقات ساعت ۹، پشت دروازه» / "meeting  */
/* at 9:00, behind the gate".                                          */
/* Mechanic: Playhead Drag Reveal (hard). Dark recorder device (#263238*/
/* bg, panel #37474F) with a WAVEFORM strip: 24 deterministic teal bars*/
/* (x130..770, base y252); the LAST 5 bars are FAINT (opacity .25,     */
/* broken) with a «؟» above. A vertical PLAYHEAD (line + round grip at */
/* y≈200) starts at x120 and is dragged horizontally via useDragMove,  */
/* clamped 120..780; bars the playhead has passed LIGHT amber (dragging*/
/* backwards un-lights them), tiny sfx.tick rate-limited per 80px zone.*/
/* Word chips appear above the strip as zones are passed: ≥240         */
/* «ملاقات»/"Meet", ≥370 «ساعت ۹»/"9:00", ≥500 «پشت»/"behind"; a static*/
/* «؟؟؟»/"???" chip marks the broken zone. At ≥640 the END is reached: */
/* faint bars flash, sfx.pop, onProgress(0.4), and 3 word chips pop at */
/* y≈320: «دروازه»/"gate" (correct), «پنجره»/"window", «دیوار»/"wall". */
/* Correct → sentence banner completes green, waveform glows green,    */
/* sparkle→chime→fanfare→onSolved ~1.3s. Wrong chip → rate-limited     */
/* mistake + chip shake. hintPulse: grip pulses until end reached,     */
/* then the correct chip pulses.                                       */
/* KEY COORDS: panel (60,95,780,320); strip bars base y252 x130..770;  */
/* banner (450,136); chips y176; grip (playX,200); choices y320.       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };
const CONFETTI_COLORS = ["#FFD154", "#4DB6AC", "#F48FB1", "#7CB56B"];
const BAR_H = [18, 34, 26, 44, 30, 52, 38, 24, 46, 58, 34, 28, 50, 40, 22, 36, 54, 30, 20, 26, 14, 18, 10, 8];
const STEP = (770 - 130) / (BAR_H.length - 1);
const BAR_X = (i: number) => 130 + i * STEP;
const END_X = 640;
const CHOICES = [
  { x: 300, fa: "دروازه", en: "gate" },
  { x: 450, fa: "پنجره", en: "window" },
  { x: 600, fa: "دیوار", en: "wall" },
];

export default function Level430({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [playX, setPlayX] = useState(120);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [dragStartX, setDragStartX] = useState(120);
  const doneRef = useRef(false);
  const endProgRef = useRef(false);
  const lastWrongRef = useRef(0);
  const lastZoneRef = useRef(1);
  const lastTickRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const drag = useDragMove((d, api) => {
    api.reset();
    setPlayX(Math.min(780, Math.max(120, dragStartX + d.x)));
  });

  function grabGrip(e: React.PointerEvent) {
    if (solved || doneRef.current) return;
    drag.reset();
    setDragStartX(playX);
    drag.bind.onPointerDown(e);
  }

  /* live playhead while dragging; settled position otherwise */
  const liveX = drag.dragging ? Math.min(780, Math.max(120, dragStartX + drag.x)) : playX;

  /* rate-limited tick when crossing 80px zones while dragging */
  useEffect(() => {
    if (!drag.dragging) return;
    const zone = Math.floor(liveX / 80);
    if (zone !== lastZoneRef.current) {
      lastZoneRef.current = zone;
      const now = Date.now();
      if (now - lastTickRef.current > 130) {
        lastTickRef.current = now;
        sfx.tick();
      }
    }
  }, [liveX, drag.dragging]);

  const endReached = liveX >= END_X;

  useEffect(() => {
    if (endReached && !endProgRef.current) {
      endProgRef.current = true;
      sfx.pop();
      onProgress(0.4);
    }
  }, [endReached, onProgress]);

  function tapChip(i: number) {
    if (solved || doneRef.current) return;
    if (i === 0) {
      doneRef.current = true;
      setPicked(0);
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
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake({
      fa: "با جمله جور نیست؛ جمله می‌گوید «ملاقات ساعت ۹، پشت ...».",
      en: "Doesn't fit; the sentence says 'meeting at 9:00, behind ...'.",
    });
  }

  const hlGrip = hintPulse > 0 && !endReached && !done && !solved;
  const hlChip = hintPulse > 0 && endReached && picked !== 0 && !done && !solved;
  const barFill = (i: number) => (done || picked === 0 ? "#7CB56B" : BAR_X(i) <= liveX ? "#FFD154" : "#4DB6AC");
  const faint = (i: number) => i >= BAR_H.length - 5;

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l430-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l430-flash { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes l430-no { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
        @keyframes l430-rec { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l430-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(124,181,107,.4)); } 50% { filter: drop-shadow(0 0 12px #7CB56B); } }
      `}</style>

      {/* recorder device */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#263238" stroke="#11181F" strokeWidth="5" />
          {/* device panel */}
          <rect x="60" y="95" width="780" height="320" rx="24" fill="#37474F" stroke="#1C2431" strokeWidth="5" />
          {/* speaker grill + screws */}
          {[0, 1, 2].map((k) => (
            <circle key={`gr${k}`} cx="95" cy={126 + k * 18} r="5.5" fill="#263238" />
          ))}
          <circle cx="80" cy="112" r="4" fill="#52626E" />
          <circle cx="820" cy="112" r="4" fill="#52626E" />
          <circle cx="80" cy="398" r="4" fill="#52626E" />
          <circle cx="820" cy="398" r="4" fill="#52626E" />
          {/* REC badge */}
          <circle cx="728" cy="120" r="6" fill="#E57373" style={{ animation: "l430-rec 1s ease-in-out infinite" }} />
          <text x="746" y="125" fill="#FFCDD2" fontSize="12" fontWeight={900}>
            {fa ? "ضبط" : "REC"}
          </text>
          {/* waveform strip base line */}
          <line x1="118" y1="252" x2="782" y2="252" stroke="#52626E" strokeWidth="4" strokeLinecap="round" />
          {/* the 24 waveform bars (last 5 faint/broken) */}
          {BAR_H.map((h, i) => (
            <rect
              key={`bar${i}`}
              x={BAR_X(i) - 8}
              y={252 - h}
              width="16"
              height={h}
              rx="4"
              fill={barFill(i)}
              opacity={faint(i) && BAR_X(i) > liveX ? 0.25 : 1}
              style={
                faint(i) && endReached && picked !== 0
                  ? { animation: "l430-flash 1s ease-in-out 2" }
                  : done || picked === 0
                    ? { animation: "l430-glow 1.2s ease-in-out infinite" }
                    : undefined
              }
            />
          ))}
          {/* «؟» above the broken part */}
          <text x="714" y="180" textAnchor="middle" fill="#FFCDD2" fontSize="24" fontWeight={900} opacity="0.9">
            {fa ? "؟" : "?"}
          </text>
        </svg>
      </div>

      {/* sentence banner */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(136)}%`, width: "62%", minWidth: 300, transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
        <div
          className="rounded-full px-4 py-1.5 text-center"
          style={{
            background: "#1C2431",
            border: picked === 0 ? "3px solid #7CB56B" : "3px solid #4DB6AC",
            animation: done || picked === 0 ? "l430-glow 1.2s ease-in-out infinite" : undefined,
          }}
        >
          <span className="text-[13px] font-black" style={{ color: picked === 0 ? "#A5D6A7" : "#FFF8E1", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {done || picked === 0
              ? fa
                ? "ملاقات ساعت ۹، پشت دروازه"
                : "meeting at 9:00, behind the gate"
              : fa
                ? "ملاقات ساعت ۹، پشت ..."
                : "meeting at 9:00, behind ..."}
          </span>
        </div>
      </div>

      {/* spoken word chips above the strip */}
      {[
        { x: 180, show: liveX >= 240, fa: "ملاقات", en: "Meet" },
        { x: 305, show: liveX >= 370, fa: "ساعت ۹", en: "9:00" },
        { x: 435, show: liveX >= 500, fa: "پشت", en: "behind" },
        { x: 570, show: true, fa: "؟؟؟", en: "???" },
      ].map(
        (c, k) =>
          c.show && (
            <div key={`wc${k}`} className="pointer-events-none absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(178)}%`, transform: "translate(-50%, -50%)", zIndex: 13, animation: "pop-in .35s ease both" }} aria-hidden>
              <span className="block rounded-full px-2.5 py-0.5 text-[11px] font-black" style={{ background: "#263238", color: "#FFD154", border: "2px solid #52626E", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? c.fa : c.en}
              </span>
            </div>
          )
      )}

      {/* playhead line */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(liveX)}%`, top: `${pctY(200)}%`, width: 4, height: "24%", transform: "translateX(-50%)", background: "#FFD154", borderRadius: 2, zIndex: 15, opacity: 0.9 }} aria-hidden />

      {/* draggable grip */}
      <button
        type="button"
        aria-label={fa ? "دستهٔ پخش" : "the playhead grip"}
        {...(solved || done ? {} : drag.bind)}
        onPointerDown={grabGrip}
        disabled={solved || done}
        className="absolute aspect-square border-none bg-transparent p-0"
        style={{ left: `${pctX(liveX)}%`, top: `${pctY(198)}%`, width: "7%", minWidth: 54, transform: "translate(-50%, -50%)", zIndex: 20, touchAction: "none", cursor: drag.dragging ? "grabbing" : solved || done ? "default" : "grab" }}
      >
        <div className="h-full w-full" style={{ animation: hlGrip ? `l430-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <svg viewBox="0 0 48 48" className="block h-full w-full" aria-hidden>
            <circle cx="24" cy="24" r="19" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
            <circle cx="24" cy="24" r="6" fill="#B8860B" />
          </svg>
        </div>
      </button>

      {/* end-of-wave word choice chips */}
      {endReached &&
        CHOICES.map((c, i) => (
          <div key={`ch${i}`} className="absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(320)}%`, width: "17%", minWidth: 100, transform: "translate(-50%, -50%)", zIndex: 22 }}>
            <button
              type="button"
              aria-label={fa ? `کلمهٔ ${c.fa}` : `word ${c.en}`}
              onClick={() => tapChip(i)}
              disabled={solved || done}
              className="block w-full border-none bg-transparent p-0"
              style={{ cursor: solved || done ? "default" : "pointer", animation: `pop-in .4s ${i * 0.12}s ease both` }}
            >
              <span
                className="block rounded-full px-3 py-2 text-center text-sm font-black"
                style={{
                  background: picked === 0 && i === 0 ? "#7CB56B" : "#FFF8E1",
                  color: picked === 0 && i === 0 ? "#263238" : "#37474F",
                  border: i === 0 ? "3px solid #4DB6AC" : "3px solid #B0BEC5",
                  whiteSpace: "nowrap",
                  animation: shakeIdx === i ? "l430-no .55s ease both" : hlChip && i === 0 ? `l430-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? c.fa : c.en}
              </span>
            </button>
          </div>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "ملاقات ساعت ۹، پشت دروازه! 🔊✨"
              : "Meeting at 9:00, behind the gate! 🔊✨"
            : picked === 0
              ? fa
                ? "آفرین! جمله کامل شد: ملاقات ساعت ۹، پشت دروازه."
                : "Great! The sentence is complete: meeting at 9:00, behind the gate."
              : endReached
                ? fa
                  ? "به انتهای موج رسیدی! کلمهٔ آخر را انتخاب کن."
                  : "You reached the end of the wave! Pick the last word."
                : fa
                  ? "دستهٔ پخش را روی موج صوتی بکش تا انتهای ضبط پیدا شود."
                  : "Drag the playhead along the audio wave to reach the end of the recording."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#263238", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "صدای ناقص کامل شد! 🔊✨" : "The broken recording is complete! 🔊✨"}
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
