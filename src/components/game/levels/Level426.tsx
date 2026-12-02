"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 426 — He Had No Hat! («او کلاه نداشت!»). DOCX:                 */
/* «شاهد می‌گوید: «او کلاه نداشت!» کدام مظنون کلاهش را در دست گرفته؟»  */
/* — «مظنون دوم در عکس کلاهش را در دست گرفته بود؛ همان نفر بدون کلاه   */
/* است.»                                                              */
/* Mechanic: Photo Witness Lineup Match (medium). Lineup room (#2F3B47)*/
/* Top-left wall: small polaroid photo frame «دوربین ورودی»/"entrance  */
/* camera" at (160,108) — tap → enlarged overlay (dark backdrop + big  */
/* polaroid, tap anywhere or the ✕ to close): three flat figures — #1  */
/* fedora ON head, #2 HOLDING his hat in both hands at the chest, #3   */
/* cap ON head; each wears a tiny ۱/۲/۳ tag. First open → sfx.tick +   */
/* onProgress(.4); re-opening is free. Bottom: three suspect cards     */
/* (250/450/650, y≈330, 16% wide) mirroring the photo: #1 fedora on    */
/* head, #2 hat held at chest (shirt colors #F48FB1/#FFB74D/#AED581).  */
/* Tapping suspect 1 → mistake «کلاهش روی سرش است…» + shake; suspect 3 */
/* → «کلاه نقاب‌دار هنوز روی سرش است!»; suspect 2 → gold highlight ring*/
/* pops around his hands/hat, green check, sparkle burst, success sfx  */
/* → onSolved ~1.4s (onProgress 1).                                    */
/* hintPulse: the photo pulses until first opened, then suspect 2.     */
/* KEY SVG COORDS: photo (160,108) 14% wide; suspects (250,330)         */
/* (450,330)(650,330); win ring at (450,345); check at (450,256).      */
/* DIFFERS from L422 (alibi bands): cross-referencing an ENLARGEABLE   */
/* photo against the lineup by hat state (on head vs in hands).        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const SHIRTS = ["#F48FB1", "#FFB74D", "#AED581"];
const SHIRT_DARK = ["#D77A9E", "#E8960C", "#7CB342"];
const FA_NUMS = ["۱", "۲", "۳"];
const EN_NUMS = ["1", "2", "3"];
const CARD_POS = [
  { x: 250, y: 330 },
  { x: 450, y: 330 },
  { x: 650, y: 330 },
];
const WIN_SPARKS = [
  { x: 398, y: 296, d: 0 },
  { x: 504, y: 300, d: 0.12 },
  { x: 420, y: 368, d: 0.24 },
  { x: 486, y: 362, d: 0.36 },
  { x: 450, y: 268, d: 0.48 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

/** Big lineup figure for the enlarged photo (viewBox 360x250). */
function LineupFigure({ x, i, fa }: { x: number; i: number; fa: boolean }) {
  return (
    <g>
      {/* legs + shoes */}
      <rect x={x - 11} y="176" width="9" height="44" rx="4" fill="#37474F" />
      <rect x={x + 2} y="176" width="9" height="44" rx="4" fill="#37474F" />
      <rect x={x - 14} y="216" width="14" height="9" rx="4" fill="#263238" />
      <rect x={x} y="216" width="14" height="9" rx="4" fill="#263238" />
      {/* arms */}
      {i === 1 ? (
        <>
          <path d={`M ${x - 19} 130 Q ${x - 32} 160 ${x - 9} 166`} fill="none" stroke={SHIRT_DARK[i]} strokeWidth="7" strokeLinecap="round" />
          <path d={`M ${x + 19} 130 Q ${x + 32} 160 ${x + 9} 166`} fill="none" stroke={SHIRT_DARK[i]} strokeWidth="7" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d={`M ${x - 19} 128 L ${x - 25} 168`} stroke={SHIRT_DARK[i]} strokeWidth="7" strokeLinecap="round" />
          <path d={`M ${x + 19} 128 L ${x + 25} 168`} stroke={SHIRT_DARK[i]} strokeWidth="7" strokeLinecap="round" />
          <circle cx={x - 25} cy="170" r="5" fill="#FFE0B2" />
          <circle cx={x + 25} cy="170" r="5" fill="#FFE0B2" />
        </>
      )}
      {/* body */}
      <rect x={x - 21} y="116" width="42" height="66" rx="15" fill={SHIRTS[i]} stroke={SHIRT_DARK[i]} strokeWidth="2.5" />
      {/* head + face */}
      <circle cx={x} cy="100" r="22" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
      <circle cx={x - 8} cy="100" r="2.5" fill="#4E342E" />
      <circle cx={x + 8} cy="100" r="2.5" fill="#4E342E" />
      <path d={`M ${x - 5} 108 Q ${x} 113 ${x + 5} 108`} stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx={x - 14} cy="106" r="3.5" fill="#F8BBD0" opacity="0.7" />
      <circle cx={x + 14} cy="106" r="3.5" fill="#F8BBD0" opacity="0.7" />
      {/* hats */}
      {i === 0 && (
        <g>
          <path d={`M ${x - 14} 82 Q ${x - 14} 58 ${x} 56 Q ${x + 14} 58 ${x + 14} 82 Z`} fill="#6D4C41" stroke="#3E2723" strokeWidth="2.5" />
          <ellipse cx={x} cy="82" rx="26" ry="7" fill="#5D4037" stroke="#3E2723" strokeWidth="2.5" />
          <rect x={x - 14} y="72" width="28" height="6" rx="3" fill="#3E2723" />
        </g>
      )}
      {i === 1 && (
        <g>
          <circle cx={x - 10} cy="168" r="5" fill="#FFE0B2" />
          <circle cx={x + 10} cy="168" r="5" fill="#FFE0B2" />
          <path d={`M ${x - 10} 168 Q ${x - 10} 148 ${x} 146 Q ${x + 10} 148 ${x + 10} 168 Z`} fill="#6D4C41" stroke="#3E2723" strokeWidth="2.5" />
          <ellipse cx={x} cy="168" rx="19" ry="6" fill="#5D4037" stroke="#3E2723" strokeWidth="2.5" />
        </g>
      )}
      {i === 2 && (
        <g>
          <path d={`M ${x - 18} 84 Q ${x - 18} 60 ${x} 58 Q ${x + 18} 60 ${x + 18} 84 Z`} fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
          <path d={`M ${x} 82 L ${x + 26} 82 Q ${x + 31} 86 ${x + 24} 90 L ${x} 90 Z`} fill="#C62828" />
        </g>
      )}
      {/* name tag */}
      <circle cx={x} cy="240" r="13" fill="#FFF8E1" stroke="#C9A227" strokeWidth="2.5" />
      <text x={x} y="245" textAnchor="middle" fill="#5D4037" fontSize="13" fontWeight={900}>
        {fa ? FA_NUMS[i] : EN_NUMS[i]}
      </text>
    </g>
  );
}

/** Small suspect card art (viewBox 130x112). */
function SuspectCardArt({ i, fa }: { i: number; fa: boolean }) {
  return (
    <svg viewBox="0 0 130 112" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="124" height="106" rx="14" fill="#FFFDF5" stroke={SHIRTS[i]} strokeWidth="4" />
      {/* legs */}
      <rect x="57" y="88" width="7" height="12" rx="3" fill="#37474F" />
      <rect x="66" y="88" width="7" height="12" rx="3" fill="#37474F" />
      {/* body */}
      <path d="M 46 84 Q 46 60 65 58 Q 84 60 84 84 L 84 92 L 46 92 Z" fill={SHIRTS[i]} />
      {/* head */}
      <circle cx="65" cy="38" r="17" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.2" />
      <circle cx="59" cy="38" r="2" fill="#4E342E" />
      <circle cx="71" cy="38" r="2" fill="#4E342E" />
      <path d="M 61 44 Q 65 48 69 44" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* hats + arms per suspect */}
      {i === 0 && (
        <g>
          <path d="M 54 25 Q 54 8 65 6 Q 76 8 76 25 Z" fill="#6D4C41" stroke="#3E2723" strokeWidth="2" />
          <ellipse cx="65" cy="25" rx="20" ry="5" fill="#5D4037" stroke="#3E2723" strokeWidth="2" />
          <path d="M 46 66 L 40 84" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
          <path d="M 84 66 L 90 84" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {i === 1 && (
        <g>
          <path d="M 46 64 Q 38 78 54 80" fill="none" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
          <path d="M 84 64 Q 92 78 76 80" fill="none" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
          <circle cx="56" cy="80" r="4.5" fill="#FFE0B2" />
          <circle cx="74" cy="80" r="4.5" fill="#FFE0B2" />
          <path d="M 56 80 Q 56 66 65 64 Q 74 66 74 80 Z" fill="#6D4C41" stroke="#3E2723" strokeWidth="2" />
          <ellipse cx="65" cy="80" rx="15" ry="4.5" fill="#5D4037" stroke="#3E2723" strokeWidth="2" />
        </g>
      )}
      {i === 2 && (
        <g>
          <path d="M 50 24 Q 50 10 65 8 Q 80 10 80 24 Z" fill="#E57373" stroke="#C62828" strokeWidth="2" />
          <path d="M 65 22 L 85 22 Q 89 25 84 28 L 65 28 Z" fill="#C62828" />
          <path d="M 46 66 L 40 84" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
          <path d="M 84 66 L 90 84" stroke={SHIRT_DARK[i]} strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {/* number tag */}
      <circle cx="65" cy="100" r="9" fill="#FFF8E1" stroke="#C9A227" strokeWidth="2" />
      <text x="65" y="104" textAnchor="middle" fill="#5D4037" fontSize="10" fontWeight={900}>
        {fa ? FA_NUMS[i] : EN_NUMS[i]}
      </text>
    </svg>
  );
}

/** Mini photo art for the small wall frame (viewBox 140x128). */
function MiniPhotoArt({ fa }: { fa: boolean }) {
  return (
    <svg viewBox="0 0 140 128" className="block w-full" aria-hidden>
      <rect x="2" y="2" width="136" height="124" rx="8" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="3" />
      <rect x="12" y="12" width="116" height="80" rx="5" fill="#4A5A66" />
      {[40, 70, 100].map((cx, k) => (
        <g key={`mp${k}`}>
          <rect x={cx - 8} y="58" width="16" height="28" rx="7" fill={SHIRTS[k]} />
          <circle cx={cx} cy="50" r="8.5" fill="#FFE0B2" />
          {k === 0 && <ellipse cx={cx} cy="42.5" rx="11" ry="3" fill="#5D4037" />}
          {k === 1 && <ellipse cx={cx} cy="62" rx="8" ry="2.6" fill="#5D4037" />}
          {k === 2 && <path d={`M ${cx - 8} 43.5 Q ${cx} 38.5 ${cx + 8} 43.5 Z`} fill="#E57373" />}
        </g>
      ))}
      <circle cx="124" cy="20" r="4" fill="#E57373" />
      <text x="70" y="112" textAnchor="middle" fill="#6D4C41" fontSize="12" fontWeight={900}>
        {fa ? "دوربین ورودی" : "entrance camera"}
      </text>
    </svg>
  );
}

export default function Level426({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoSeen, setPhotoSeen] = useState(false);
  const [winIdx, setWinIdx] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const photoSeenRef = useRef(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function tapPhoto() {
    if (solved || doneRef.current) return;
    sfx.tick();
    if (!photoSeenRef.current) {
      photoSeenRef.current = true;
      setPhotoSeen(true);
      onProgress(0.4);
    }
    setPhotoOpen(true);
  }

  function closePhoto() {
    setPhotoOpen(false);
    sfx.click();
  }

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      doneRef.current = true;
      setWinIdx(1);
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
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake(
      i === 0
        ? { fa: "کلاهش روی سرش است؛ شاهد گفت مجرم بی‌کلاه بود!", en: "His hat is ON his head; the witness said the culprit had no hat!" }
        : { fa: "کلاه نقاب‌دار هنوز روی سرش است!", en: "His cap is still on his head!" }
    );
  }

  const hlPhoto = hintPulse > 0 && !photoSeen && !done && !solved;
  const hlSus2 = hintPulse > 0 && photoSeen && winIdx !== 1 && !done && !solved;

  return (
    <Scene bg="#2F3B47">
      <style>{`
        @keyframes l426-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l426-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l426-ring { 0% { transform: scale(.3); opacity: 0; } 45% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l426-fade { 0% { opacity: 0; } 100% { opacity: 1; } }
        @keyframes l426-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* lineup room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#3D4C59" stroke="#1C2431" strokeWidth="5" />
          {/* wall lamp + camera dot */}
          <rect x="418" y="34" width="64" height="10" rx="5" fill="#FFD154" opacity="0.85" />
          <circle cx="680" cy="60" r="9" fill="#263238" stroke="#455A64" strokeWidth="3" />
          <circle cx="680" cy="60" r="3" fill="#E57373" />
          {/* floor */}
          <rect x="25" y="300" width="850" height="135" rx="18" fill="#33404B" />
          <rect x="25" y="296" width="850" height="10" fill="#2C3742" />
          {/* lineup marks on the floor */}
          <line x1="150" y1="396" x2="750" y2="396" stroke="#455A64" strokeWidth="4" strokeLinecap="round" />
          <line x1="250" y1="390" x2="250" y2="402" stroke="#455A64" strokeWidth="4" strokeLinecap="round" />
          <line x1="450" y1="390" x2="450" y2="402" stroke="#455A64" strokeWidth="4" strokeLinecap="round" />
          <line x1="650" y1="390" x2="650" y2="402" stroke="#455A64" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>

      {/* entrance camera photo (tap to enlarge) */}
      <button
        type="button"
        aria-label={fa ? "عکس دوربین ورودی" : "the entrance camera photo"}
        onClick={tapPhoto}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(160)}%`, top: `${pctY(108)}%`, width: "14%", minWidth: 112, aspectRatio: "140 / 128", transform: "translate(-50%, -50%) rotate(-2deg)", zIndex: 16, cursor: solved || done ? "default" : "pointer", animation: hlPhoto ? `l426-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: hlPhoto ? undefined : "drop-shadow(0 4px 6px rgba(0,0,0,.35))" }}
      >
        <MiniPhotoArt fa={fa} />
      </button>

      {/* the three suspect cards */}
      {CARD_POS.map((p, i) => (
        <div key={`cd${i}`} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "16%", minWidth: 96, transform: "translate(-50%, -50%)", zIndex: 18 }}>
          <button
            type="button"
            aria-label={fa ? `مظنون ${FA_NUMS[i]}` : `suspect ${EN_NUMS[i]}`}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              style={{
                animation: shakeIdx === i ? "l426-no .55s ease both" : hlSus2 && i === 1 ? `l426-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                borderRadius: 16,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))",
              }}
            >
              <SuspectCardArt i={i} fa={fa} />
            </div>
          </button>
        </div>
      ))}

      {/* highlight ring around suspect 2's hands/hat on success */}
      {winIdx === 1 && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(450)}%`, top: `${pctY(345)}%`, width: "6%", minWidth: 48, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", border: "4px solid #FFD154", borderRadius: "50%", boxShadow: "0 0 14px rgba(255,209,84,.8)", zIndex: 26, animation: "l426-ring .5s ease both" }}
          aria-hidden
        />
      )}

      {/* green check over suspect 2 */}
      {winIdx === 1 && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(256)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* sparkle burst */}
      {winIdx === 1 &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l426-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* enlarged photo overlay */}
      {photoOpen && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center" style={{ background: "rgba(0,0,0,.6)", animation: "l426-fade .25s ease both" }} onClick={closePhoto}>
          <div
            className="relative"
            style={{ width: "50%", minWidth: 300, background: "#FFFDF5", border: "3px solid #D9C6A6", borderRadius: 14, padding: 10, transform: "rotate(-2deg)", boxShadow: "0 10px 26px rgba(0,0,0,.4)", animation: "pop-in .35s ease both" }}
          >
            <button
              type="button"
              aria-label={fa ? "بستن عکس" : "close the photo"}
              onClick={(e) => {
                e.stopPropagation();
                closePhoto();
              }}
              className="block absolute border-none bg-transparent p-0"
              style={{ left: "auto", right: -12, top: -12, width: 36, height: 36, minWidth: 36, cursor: "pointer", zIndex: 2 }}
            >
              <svg viewBox="0 0 36 36" className="block w-full" aria-hidden>
                <circle cx="18" cy="18" r="16" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
                <path d="M 12 12 L 24 24 M 24 12 L 12 24" stroke="#FFFDF5" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </button>
            <svg viewBox="0 0 360 250" className="block w-full" aria-hidden>
              <rect x="0" y="0" width="360" height="250" rx="8" fill="#4A5A66" />
              <rect x="0" y="208" width="360" height="42" fill="#3B474F" />
              <rect x="150" y="10" width="60" height="8" rx="4" fill="#FFD154" opacity="0.85" />
              <circle cx="30" cy="20" r="6" fill="#263238" stroke="#455A64" strokeWidth="2.5" />
              <circle cx="30" cy="20" r="2" fill="#E57373" />
              <line x1="30" y1="224" x2="330" y2="224" stroke="#455A64" strokeWidth="3" strokeLinecap="round" />
              <LineupFigure x={70} i={0} fa={fa} />
              <LineupFigure x={180} i={1} fa={fa} />
              <LineupFigure x={290} i={2} fa={fa} />
            </svg>
            <p className="mt-1 text-center text-xs font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دوربین ورودی — سه نفر در قاب" : "entrance camera — three figures in frame"}
            </p>
          </div>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "مظنون دوم کلاهش را در دست داشت! 🎩"
              : "Suspect 2 was holding his hat! 🎩"
            : photoSeen
              ? fa
                ? "حالا مظنون‌ها را مقایسه کن؛ کدام یک کلاهش را در دست گرفته؟"
                : "Now compare the suspects; who is holding his hat?"
              : fa
                ? "شاهد می‌گوید: «او کلاه نداشت!» عکس دوربین ورودی را ببین."
                : "The witness says: \"He had no hat!\" Check the entrance camera photo."}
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
              {fa ? "مظنون دوم شناخته شد! 🎩✨" : "Suspect 2 identified! 🎩✨"}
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
