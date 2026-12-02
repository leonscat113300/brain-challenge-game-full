"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 414 — The Suspects' Claims («ادعاهای مظنون‌ها»). DOCX:         */
/* «سه مظنون هرکدام یک ادعا دارند؛ کدام‌یک حقیقت را می‌گوید؟» —         */
/* «عکس دوربین ادعای مظنون وسط را تأیید می‌کند؛ او در راهرو بوده و     */
/* راست می‌گوید.»                                                      */
/* Mechanic: Camera Timestamp Claim Match (medium). Night hallway:     */
/* slate wall #455A64, checkered floor strip (pattern, y 366-432),     */
/* warm wall lamp (300,118), security CAMERA mounted top-right         */
/* (790,80) with blinking red REC dot + cute face, empty desk at       */
/* back-center (450,322) with mini lamp + papers. BOTTOM: three        */
/* suspect CARDS (x 170/450/730, y≈352), each a cute bust + claim      */
/* bubble: A «ساعت ۵ در حیاط بودم.» / B «ساعت ۵ در راهرو بودم.» (the   */
/* truthful one) / C «ساعت ۵ خواب بودم.»                               */
/* INTERACTION: tap camera → white flash, POLAROID slides down on a    */
/* string from the camera (center 778,178) showing the hallway desk    */
/* with ONLY suspect B (green shirt + glasses) behind it and a red     */
/* timestamp badge «۰۵:۰۰"/"05:00"; sfx.click + sfx.tick,              */
/* onProgress 0.5 (state photoSeen). After photoSeen: tap A →          */
/* rate-limited onMistake «عکس دوربین حیاط را نشان نمی‌دهد؛ ادعای او   */
/* تأیید نمی‌شود!» + card shake; tap C → «در عکس هیچ‌کس خوابیده دیده   */
/* نمی‌شود؛ ادعایش ثابت نمی‌شود!» + card shake; tap B → green check    */
/* pops on the card, sfx.sparkle + chime, onSolved ~1.4s. Tapping      */
/* suspects BEFORE viewing the photo → «اول عکس دوربین را ببین تا     */
/* ادعاها را بسنجی!» + camera wiggle (no card shake). Tapping the      */
/* camera again after the photo → small click only. hintPulse → camera */
/* before photo, suspect B card after.                                 */
/* KEY SVG COORDS: camera (790,80), polaroid (778,178), suspects       */
/* (170/450/730, 352), desk (450,322), wall lamp (300,118).            */
/* DIFFERS from L403 (direct liar pick): a two-stage evidence flow —   */
/* must VIEW the polaroid first, then match the claim to the photo.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.45)" };

const CAM = { x: 790, y: 80 };
const POLAROID = { x: 778, y: 178 };
const SUSPECTS = [
  { x: 170, y: 352, fa: "مظنون چپ", en: "the left suspect", shirt: "#F48FB1", shirtDark: "#C25B7C", hair: "#5D4037", hairKind: 0 },
  { x: 450, y: 352, fa: "مظنون وسط", en: "the middle suspect", shirt: "#7CB56B", shirtDark: "#5E9150", hair: "#263238", hairKind: 1 },
  { x: 730, y: 352, fa: "مظنون راست", en: "the right suspect", shirt: "#E0A93F", shirtDark: "#B7822B", hair: "#6D4C41", hairKind: 2 },
];
const CLAIMS = [
  { fa: "ساعت ۵ در حیاط بودم.", en: "I was in the yard at 5." },
  { fa: "ساعت ۵ در راهرو بودم.", en: "I was in the hallway at 5." },
  { fa: "ساعت ۵ خواب بودم.", en: "I was asleep at 5." },
];
const SPARKS = [
  { x: 400, y: 290, d: 0 },
  { x: 500, y: 285, d: 0.12 },
  { x: 430, y: 250, d: 0.24 },
  { x: 470, y: 322, d: 0.36 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function SuspectArt({ i }: { i: number }) {
  const s = SUSPECTS[i];
  return (
    <svg viewBox="0 0 120 104" className="block w-full" aria-hidden>
      <path d="M 30 104 Q 32 74 60 72 Q 88 74 90 104 Z" fill={s.shirt} stroke={s.shirtDark} strokeWidth="3.5" />
      <circle cx="52" cy="88" r="2.4" fill="#FFFDF5" opacity="0.6" />
      <circle cx="68" cy="92" r="2.4" fill="#FFFDF5" opacity="0.6" />
      <circle cx="60" cy="40" r="22" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      {s.hairKind === 0 && <path d="M 38 34 Q 40 16 60 16 Q 80 16 82 34 Q 70 27 60 28 Q 48 27 38 34 Z" fill={s.hair} stroke="#4E342E" strokeWidth="2" />}
      {s.hairKind === 1 && <path d="M 38 30 Q 42 14 60 14 Q 78 14 82 30 L 82 34 Q 60 26 38 34 Z" fill={s.hair} stroke="#1B2730" strokeWidth="2" />}
      {s.hairKind === 2 && (
        <g fill={s.hair} stroke="#4E342E" strokeWidth="2">
          <circle cx="44" cy="25" r="9" />
          <circle cx="54" cy="18" r="10" />
          <circle cx="66" cy="18" r="10" />
          <circle cx="76" cy="25" r="9" />
        </g>
      )}
      {s.hairKind === 1 ? (
        <g>
          <circle cx="52" cy="42" r="6.5" fill="none" stroke="#37474F" strokeWidth="2.5" />
          <circle cx="68" cy="42" r="6.5" fill="none" stroke="#37474F" strokeWidth="2.5" />
          <line x1="58.5" y1="42" x2="61.5" y2="42" stroke="#37474F" strokeWidth="2.5" />
          <circle cx="52" cy="42" r="2.2" fill="#4E342E" />
          <circle cx="68" cy="42" r="2.2" fill="#4E342E" />
        </g>
      ) : (
        <g>
          <circle cx="53" cy="42" r="2.4" fill="#4E342E" />
          <circle cx="67" cy="42" r="2.4" fill="#4E342E" />
        </g>
      )}
      <path d="M 55 51 Q 60 55 65 51" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="49" r="3" fill="#F8BBD0" opacity="0.85" />
      <circle cx="74" cy="49" r="3" fill="#F8BBD0" opacity="0.85" />
    </svg>
  );
}

function PolaroidScene() {
  return (
    <svg viewBox="0 0 150 112" className="block w-full" aria-hidden>
      <rect x="0" y="0" width="150" height="112" rx="5" fill="#3E4F59" />
      <rect x="0" y="88" width="150" height="24" fill="#5D4037" />
      {/* mini wall lamp */}
      <circle cx="28" cy="34" r="14" fill="#FFD154" opacity="0.25" />
      <path d="M 16 28 L 40 28 L 35 42 L 21 42 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" />
      {/* hallway desk with ONLY suspect B behind it */}
      <circle cx="94" cy="46" r="11" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
      <path d="M 83 40 Q 86 28 94 28 Q 102 28 105 40 L 105 43 Q 94 36 83 43 Z" fill="#263238" stroke="#1B2730" strokeWidth="2" />
      <circle cx="90" cy="46" r="4.5" fill="none" stroke="#37474F" strokeWidth="2" />
      <circle cx="99" cy="46" r="4.5" fill="none" stroke="#37474F" strokeWidth="2" />
      <circle cx="90" cy="46" r="1.6" fill="#4E342E" />
      <circle cx="99" cy="46" r="1.6" fill="#4E342E" />
      <path d="M 92 52 Q 95 55 98 52" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 80 66 Q 94 57 108 66 L 108 70 L 80 70 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
      <rect x="52" y="64" width="84" height="11" rx="4" fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5" />
      <rect x="58" y="75" width="6" height="14" fill="#6D4C41" />
      <rect x="124" y="75" width="6" height="14" fill="#6D4C41" />
      <rect x="60" y="57" width="17" height="7" rx="2" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="1.6" />
      <rect x="112" y="57" width="9" height="7" rx="2" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="1.6" />
    </svg>
  );
}

export default function Level414({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [photoSeen, setPhotoSeen] = useState(false);
  const [flash, setFlash] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [wiggleCam, setWiggleCam] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  function rateLimit(): boolean {
    const now = Date.now();
    if (now - lastWrongRef.current < 1300) return false;
    lastWrongRef.current = now;
    return true;
  }

  function tapCamera() {
    if (solved || doneRef.current) return;
    if (photoSeen) {
      sfx.click();
      return;
    }
    setPhotoSeen(true);
    setFlash(true);
    sfx.click();
    timers.current.push(setTimeout(() => sfx.tick(), 550));
    timers.current.push(setTimeout(() => setFlash(false), 650));
    onProgress(0.5);
  }

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (!photoSeen) {
      if (!rateLimit()) return;
      sfx.fail();
      setWiggleCam(true);
      timers.current.push(setTimeout(() => setWiggleCam(false), 580));
      onMistake({
        fa: "اول عکس دوربین را ببین تا ادعاها را بسنجی!",
        en: "First view the camera photo to check the claims!",
      });
      return;
    }
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1400)
      );
      return;
    }
    if (!rateLimit()) return;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(setTimeout(() => setShakeIdx(null), 700));
    onMistake(
      i === 0
        ? {
            fa: "عکس دوربین حیاط را نشان نمی‌دهد؛ ادعای او تأیید نمی‌شود!",
            en: "The camera photo doesn't show the yard; his claim isn't confirmed!",
          }
        : {
            fa: "در عکس هیچ‌کس خوابیده دیده نمی‌شود؛ ادعایش ثابت نمی‌شود!",
            en: "Nobody is seen asleep in the photo; his claim can't be proven!",
          }
    );
  }

  const hlCam = hintPulse > 0 && !photoSeen && !done && !solved;
  const hlB = hintPulse > 0 && photoSeen && picked !== 1 && !done && !solved;

  return (
    <Scene bg="#1A2329">
      <style>{`
        @keyframes l414-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l414-wiggle { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l414-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l414-flash { 0% { opacity: .95; } 100% { opacity: 0; } }
        @keyframes l414-drop { 0% { transform: translateY(-46px) rotate(5deg); opacity: 0; } 60% { transform: translateY(8px) rotate(-3deg); opacity: 1; } 100% { transform: translateY(0) rotate(0); opacity: 1; } }
        @keyframes l414-check { 0% { transform: scale(0); } 70% { transform: scale(1.25); } 100% { transform: scale(1); } }
        @keyframes l414-pop { 0%,100% { transform: scale(1); } 45% { transform: scale(1.07); } }
        @keyframes l414-rec { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l414-spark { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <pattern id="l414chk" width="68" height="68" patternUnits="userSpaceOnUse">
              <rect width="34" height="34" fill="#4B5860" />
              <rect x="34" width="34" height="34" fill="#E8E0CF" opacity="0.9" />
              <rect y="34" width="34" height="34" fill="#E8E0CF" opacity="0.9" />
              <rect x="34" y="34" width="34" height="34" fill="#4B5860" />
            </pattern>
          </defs>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#455A64" stroke="#141B21" strokeWidth="5" />
          {/* chair rail + baseboard */}
          <rect x="25" y="300" width="850" height="66" fill="#3E4F59" opacity="0.55" />
          <line x1="25" y1="300" x2="875" y2="300" stroke="#FFF8E1" strokeWidth="3" opacity="0.12" />
          <rect x="25" y="360" width="850" height="8" fill="#37474F" />
          {/* checkered floor strip */}
          <rect x="25" y="366" width="850" height="66" fill="url(#l414chk)" />
          <line x1="25" y1="366" x2="875" y2="366" stroke="#37474F" strokeWidth="4" />
          {/* suspect card shadows */}
          <ellipse cx="170" cy="430" rx="44" ry="7" fill="rgba(0,0,0,.25)" />
          <ellipse cx="450" cy="430" rx="44" ry="7" fill="rgba(0,0,0,.25)" />
          <ellipse cx="730" cy="430" rx="44" ry="7" fill="rgba(0,0,0,.25)" />
          {/* wall lamp */}
          <circle cx="296" cy="124" r="34" fill="#FFD154" opacity="0.18" />
          <rect x="292" y="96" width="16" height="40" rx="6" fill="#5D4037" stroke="#4E342E" strokeWidth="3" />
          <path d="M 272 108 L 312 108 L 304 132 L 280 132 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="292" cy="130" rx="14" ry="5" fill="#FFE082" />
          {/* empty desk at back-center */}
          <rect x="430" y="310" width="26" height="12" rx="3" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="2" transform="rotate(-4 443 316)" />
          <ellipse cx="478" cy="296" r="16" fill="#FFD154" opacity="0.18" />
          <path d="M 464 302 L 492 302 L 486 288 L 470 288 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="476" y="300" width="4" height="16" fill="#6D4C41" />
          <ellipse cx="478" cy="318" rx="9" ry="3" fill="#6D4C41" />
          <rect x="372" y="322" width="156" height="16" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="384" y="338" width="14" height="30" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="502" y="338" width="14" height="30" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          {/* the security camera (tap target) */}
          <g key={wiggleCam ? "camw" : hlCam ? `camh${hintPulse}` : "cam"} style={wiggleCam ? { animation: "l414-wiggle .55s ease both" } : hlCam ? { animation: `l414-hint 1.1s ease-in-out ${hintPulse}` } : undefined}>
            <rect x="808" y="26" width="8" height="36" fill="#37474F" />
            <rect x="796" y="24" width="32" height="7" rx="3.5" fill="#37474F" />
            <rect x="752" y="58" width="72" height="40" rx="10" fill="#546E7A" stroke="#37474F" strokeWidth="3.5" />
            <circle cx="766" cy="78" r="13" fill="#263238" stroke="#455A64" strokeWidth="3.5" />
            <circle cx="766" cy="78" r="6" fill="#90A4AE" opacity="0.8" />
            <circle cx="764" cy="75" r="2" fill="#ECEFF1" opacity="0.9" />
            <circle cx="790" cy="74" r="2.4" fill="#ECEFF1" />
            <circle cx="801" cy="74" r="2.4" fill="#ECEFF1" />
            <path d="M 791 80 Q 795 84 800 80" stroke="#ECEFF1" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <circle cx="814" cy="66" r="4.5" fill="#EF5350" style={{ animation: "l414-rec 1.2s ease-in-out infinite" }} />
          </g>
        </svg>
      </div>

      {/* camera tap target (the SVG camera art sits inside the scenery layer) */}
      <button
        type="button"
        aria-label={fa ? "دوربین امنیتی" : "security camera"}
        onClick={tapCamera}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(CAM.x)}%`,
          top: `${pctY(CAM.y)}%`,
          width: "11%",
          minWidth: 96,
          height: "22%",
          minHeight: 92,
          transform: "translate(-50%, -50%)",
          cursor: solved || done ? "default" : "pointer",
          zIndex: 20,
        }}
      />

      {/* camera flash */}
      {flash && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(CAM.x)}%`, top: `${pctY(CAM.y)}%`, width: "15%", minWidth: 110, height: "16%", minHeight: 60, transform: "translate(-50%, -50%)", background: "#FFFFFF", borderRadius: 12, zIndex: 25, animation: "l414-flash .55s ease both" }}
          aria-hidden
        />
      )}

      {/* the polaroid evidence photo */}
      {photoSeen && (
        <div
          className="absolute"
          style={{ left: `${pctX(POLAROID.x)}%`, top: `${pctY(POLAROID.y)}%`, width: "19%", minWidth: 168, transform: "translate(-50%, -50%)", zIndex: 18 }}
        >
          <div className="relative" style={{ animation: "l414-drop .7s cubic-bezier(.3,1.3,.5,1) both" }}>
            <div aria-hidden className="absolute" style={{ left: "50%", top: -34, width: 3, height: 36, background: "#B0BEC5", transform: "translateX(-50%) rotate(6deg)" }} />
            <div className="relative" style={{ background: "#FFFDF5", border: "3px solid #E0D5BC", borderRadius: 8, padding: "7px 7px 16px", boxShadow: "0 6px 12px rgba(0,0,0,.3)", transform: "rotate(-2deg)" }}>
              <PolaroidScene />
              <div
                className="absolute"
                style={{ right: 10, top: 10, background: "#FFF", border: "2.5px solid #E53935", color: "#E53935", borderRadius: 6, padding: "1px 6px", transform: "rotate(-4deg)", fontFamily: "monospace", fontWeight: 900, fontSize: 13 }}
                dir={fa ? "rtl" : "ltr"}
                aria-hidden
              >
                {fa ? "۰۵:۰۰" : "05:00"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* the three suspect cards */}
      {SUSPECTS.map((s, i) => (
        <div
          key={`su${i}`}
          className="absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "20%", minWidth: 150, transform: "translate(-50%, -50%)", zIndex: 15 }}
        >
          <button
            type="button"
            aria-label={fa ? s.fa : s.en}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              key={hlB && i === 1 ? `b${hintPulse}` : `card${i}`}
              className="relative"
              style={{
                background: "#FFFDF5",
                border: "3px solid #D9C6A6",
                borderRadius: 16,
                padding: 6,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))",
                animation:
                  picked === 1 && i === 1
                    ? "l414-pop .5s ease both"
                    : shakeIdx === i
                      ? "l414-no .5s ease both"
                      : hlB && i === 1
                        ? `l414-hint 1.1s ease-in-out ${hintPulse}`
                        : undefined,
              }}
            >
              <div style={{ background: "#FFF8E1", border: "2.5px solid #E0CFA8", borderRadius: 10, padding: "4px 8px", marginBottom: 6 }}>
                <p className="text-center text-[11px] font-black leading-snug text-[#37474F]" dir={fa ? "rtl" : "ltr"}>
                  {fa ? CLAIMS[i].fa : CLAIMS[i].en}
                </p>
              </div>
              <SuspectArt i={i} />
              {picked === 1 && i === 1 && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{ left: -10, top: -10, width: 34, height: 34, background: "#66BB6A", border: "3px solid #43A047", borderRadius: 999, animation: "l414-check .45s cubic-bezier(.3,1.6,.5,1) both" }}
                  aria-hidden
                >
                  <span style={{ color: "#FFF", fontWeight: 900, fontSize: 18, lineHeight: 1 }}>✓</span>
                </div>
              )}
            </div>
          </button>
        </div>
      ))}

      {/* sparkles over the truthful suspect */}
      {done &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l414-spark 1s ${p.d}s ease both` }}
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
              ? "عکس دوربین ادعای مظنون وسط را تأیید کرد!"
              : "The camera photo confirmed the middle suspect's claim!"
            : photoSeen
              ? fa
                ? "حالا ادعاها را با عکس بسنج؛ چه کسی در راهرو بود؟"
                : "Now match the claims with the photo; who was in the hallway?"
              : fa
                ? "روی دوربین ضربه بزن تا عکس ساعت ۵ را ببینی"
                : "Tap the camera to see the 5 o'clock photo"}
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
              {fa ? "راستگو پیدا شد! ادعایش با عکس دوربین یکسان بود 📸✅" : "Truth-teller found! His claim matched the camera photo 📸✅"}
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
