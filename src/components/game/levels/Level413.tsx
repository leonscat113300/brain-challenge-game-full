"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 413 — The Traceless Entry («ورود بی‌ردپا»). DOCX:              */
/* «دزد در اتاق هیچ ردپایی باقی نگذاشته؛ چطور وارد شده؟» —             */
/* «پرده را کنار بزن؛ پنجره نیمه‌باز است و دزد از همان‌جا وارد شده     */
/* است.»                                                               */
/* Mechanic: Curtain Reveal Window Entry (easy). Night bedroom in deep */
/* slate #3E4F59 walls + wood floor + cream/pink accents. LEFT: locked */
/* wooden door (HTML tap target at (105,246); cobweb, spider + rusty   */
/* keyhole). Center: clean floor with rug (NO footprints anywhere!),   */
/* bed (175-345, y 288-364), wall sconce (250,150), small side table   */
/* with cute cup (450,318), picture frame (350,150). RIGHT WALL: big   */
/* window (frame x656-796, y 92-328) showing dark night sky, crescent  */
/* moon + one star and an AJAR tilted inner pane — fully hidden behind */
/* a long pink CURTAIN: HTML draggable covering (center 725,206,       */
/* w≈140,h≈244) hanging from a rod at y≈82.                            */
/* INTERACTION: drag the curtain (useDragMove; follow pointer, on      */
/* release past ~70px total offset it slides -150px aside and STAYS    */
/* open: sfx.whoosh, onProgress 0.5; short drag → springs back). Then  */
/* TAP the revealed half-open window → sfx.sparkle + chime, sparkle    */
/* burst + moon beam, onSolved ~1.2s (onProgress 1). Tapping the       */
/* curtain without dragging → tiny wiggle + sfx.click, no penalty.     */
/* Tapping the DOOR (any time before solve) → rate-limited onMistake   */
/* «دزد از در نیامده؛ روی زمین حتی یک ردپا هم نیست!» + door shake.     */
/* hintPulse → gold radial pulse on curtain before open, on window     */
/* after.                                                              */
/* KEY SVG COORDS: curtain (725,206), window (725,210), door (105,246),*/
/* table+cup (450,318), bed (175,300), rod y≈82, sparkles around       */
/* (725,190).                                                          */
/* DIFFERS from L405 (drag paper ONTO lamp): here a covering is slid   */
/* sideways to reveal a fixed hidden target, then a tap step.          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.45)" };

const CURTAIN = { x: 725, y: 206 };
const WINDOW = { x: 725, y: 210 };
const DOOR = { x: 105, y: 246 };
const SPARKS = [
  { x: 660, y: 158, d: 0 },
  { x: 792, y: 150, d: 0.1 },
  { x: 672, y: 262, d: 0.2 },
  { x: 786, y: 266, d: 0.3 },
  { x: 726, y: 118, d: 0.4 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function DoorArt() {
  return (
    <svg viewBox="0 0 110 250" className="block h-full w-full" aria-hidden>
      <rect x="2" y="2" width="106" height="246" rx="12" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
      <rect x="14" y="14" width="82" height="222" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="26" y="32" width="58" height="78" rx="9" fill="none" stroke="#7A5C50" strokeWidth="3.5" opacity="0.85" />
      <rect x="26" y="132" width="58" height="76" rx="9" fill="none" stroke="#7A5C50" strokeWidth="3.5" opacity="0.85" />
      <circle cx="55" cy="168" r="15" fill="#B08968" stroke="#7A5230" strokeWidth="3" />
      <circle cx="49" cy="162" r="2" fill="#8D6E63" />
      <circle cx="61" cy="174" r="1.6" fill="#8D6E63" />
      <circle cx="55" cy="164" r="4.5" fill="#4E342E" />
      <rect x="52.5" y="166" width="5" height="11" rx="2.4" fill="#4E342E" />
      {/* cobweb + tiny spider */}
      <g stroke="#B0BEC5" strokeWidth="1.6" opacity="0.6" fill="none">
        <line x1="14" y1="14" x2="46" y2="14" />
        <line x1="14" y1="14" x2="14" y2="46" />
        <line x1="14" y1="14" x2="38" y2="36" />
        <path d="M 20 24 Q 26 20 32 26" />
        <path d="M 18 33 Q 24 27 30 33" />
      </g>
      <line x1="42" y1="14" x2="42" y2="28" stroke="#78909C" strokeWidth="1.5" opacity="0.7" />
      <circle cx="42" cy="31" r="3" fill="#78909C" />
    </svg>
  );
}

function CurtainArt() {
  return (
    <svg viewBox="0 0 140 244" className="block h-full w-full" aria-hidden>
      <path
        d="M 4 12 Q 4 4 12 4 L 128 4 Q 136 4 136 12 L 136 208 Q 118 224 100 210 Q 82 226 64 210 Q 46 226 28 210 Q 14 222 4 208 Z"
        fill="#F48FB1"
        stroke="#D77A9E"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect x="4" y="4" width="132" height="20" rx="7" fill="#EC6E9C" opacity="0.9" />
      <path d="M 32 28 C 28 92 36 160 30 206" stroke="#EE7EA7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M 58 28 C 54 98 62 160 56 204" stroke="#EE7EA7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M 84 28 C 80 98 88 160 82 204" stroke="#EE7EA7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M 110 28 C 106 92 114 160 108 206" stroke="#EE7EA7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* sleepy face */}
      <path d="M 50 112 Q 56 119 62 112" stroke="#A8406B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 78 112 Q 84 119 90 112" stroke="#A8406B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 62 128 Q 70 134 78 128" stroke="#A8406B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="124" r="4.5" fill="#F8BBD0" />
      <circle cx="96" cy="124" r="4.5" fill="#F8BBD0" />
    </svg>
  );
}

export default function Level413({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [win, setWin] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeDoor, setShakeDoor] = useState(false);
  const [wiggleCurtain, setWiggleCurtain] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  const curtainDrag = useDragMove((d, api) => {
    if (solved || doneRef.current || curtainOpen) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      /* plain tap: the curtain is heavy — wiggle + soft click, no penalty */
      api.reset();
      sfx.click();
      setWiggleCurtain(true);
      timers.current.push(setTimeout(() => setWiggleCurtain(false), 520));
      return;
    }
    api.reset();
    if (Math.hypot(d.x, d.y) >= 70) {
      /* slid far enough: the curtain stays open and reveals the window */
      setCurtainOpen(true);
      sfx.whoosh();
      onProgress(0.5);
    }
    /* short drag: springs back silently */
  });

  function tapDoor() {
    if (solved || doneRef.current) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 1300) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeDoor(true);
    timers.current.push(setTimeout(() => setShakeDoor(false), 600));
    onMistake({
      fa: "دزد از در نیامده؛ روی زمین حتی یک ردپا هم نیست!",
      en: "The thief didn't use the door; there is not a single footprint on the floor!",
    });
  }

  function tapWindow() {
    if (!curtainOpen || solved || doneRef.current) return;
    doneRef.current = true;
    setWin(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.chime(), 380));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1200)
    );
  }

  const hlCurtain = hintPulse > 0 && !curtainOpen && !done && !solved;
  const hlWindow = hintPulse > 0 && curtainOpen && !win && !done && !solved;

  return (
    <Scene bg="#1A2329">
      <style>{`
        @keyframes l413-hint { 0%,100% { opacity: .25; transform: translate(-50%, -50%) scale(.9); } 50% { opacity: .9; transform: translate(-50%, -50%) scale(1.08); } }
        @keyframes l413-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 60% { transform: translateX(6px); } }
        @keyframes l413-wiggle { 0%,100% { transform: rotate(0); } 30% { transform: rotate(-2deg) translateX(-4px); } 65% { transform: rotate(2deg) translateX(4px); } }
        @keyframes l413-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l413-beam { 0% { opacity: 0; } 100% { opacity: .16; } }
      `}</style>

      {/* night bedroom scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#3E4F59" stroke="#141B21" strokeWidth="5" />
          {/* wainscot + baseboard */}
          <rect x="25" y="296" width="850" height="10" fill="#455A64" opacity="0.6" />
          <rect x="25" y="364" width="850" height="10" fill="#5D4037" />
          {/* wooden floor — deliberately spotless, no footprints */}
          <rect x="25" y="372" width="850" height="63" fill="#4E342E" />
          {[70, 160, 250, 340, 520, 610, 700, 790].map((x) => (
            <line key={x} x1={x} y1="376" x2={x} y2="432" stroke="#3E2723" strokeWidth="3" opacity="0.6" />
          ))}
          {/* rug */}
          <ellipse cx="460" cy="408" rx="125" ry="20" fill="#F48FB1" opacity="0.45" />
          <ellipse cx="460" cy="408" rx="100" ry="13" fill="none" stroke="#FFF8E1" strokeWidth="3" opacity="0.5" />
          {/* wall sconce above the bed */}
          <circle cx="248" cy="150" r="30" fill="#FFD154" opacity="0.16" />
          <rect x="244" y="128" width="12" height="34" rx="5" fill="#5D4037" />
          <path d="M 226 138 L 262 138 L 254 162 L 234 162 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="244" cy="159" rx="12" ry="4.5" fill="#FFE082" />
          {/* picture frame */}
          <rect x="328" y="126" width="46" height="58" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="336" y="134" width="30" height="42" rx="4" fill="#16222B" />
          <circle cx="351" cy="152" r="8" fill="#FFF3C9" />
          <circle cx="355" cy="148" r="6" fill="#16222B" />
          {/* bed */}
          <rect x="172" y="254" width="16" height="118" rx="7" fill="#6D4C41" stroke="#4E342E" strokeWidth="3.5" />
          <rect x="180" y="300" width="170" height="62" rx="12" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="188" y="286" width="54" height="28" rx="11" fill="#FFF8E1" stroke="#E0D5BC" strokeWidth="3" />
          <rect x="248" y="300" width="102" height="62" rx="12" fill="#F48FB1" stroke="#D77A9E" strokeWidth="3.5" />
          <rect x="188" y="362" width="14" height="12" rx="4" fill="#6D4C41" />
          <rect x="326" y="362" width="14" height="12" rx="4" fill="#6D4C41" />
          {/* side table with cute cup */}
          <ellipse cx="450" cy="372" rx="24" ry="6" fill="#6D4C41" />
          <rect x="443" y="320" width="14" height="50" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <ellipse cx="450" cy="316" rx="42" ry="11" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <path d="M 448 286 Q 445 280 449 274" stroke="#FFF8E1" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
          <rect x="438" y="292" width="22" height="18" rx="5" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="3" />
          <path d="M 460 296 Q 468 300 460 306" stroke="#D9C6A6" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="444" cy="298" r="1.8" fill="#5D4037" />
          <circle cx="452" cy="298" r="1.8" fill="#5D4037" />
          <path d="M 445 303 Q 448 306 451 303" stroke="#5D4037" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* curtain rod */}
          <rect x="636" y="82" width="178" height="9" rx="4.5" fill="#5D4037" />
          <circle cx="632" cy="86" r="6" fill="#8D6E63" />
          <circle cx="818" cy="86" r="6" fill="#8D6E63" />
          {/* the window: night sky + crescent moon + one star + ajar pane */}
          <rect x="656" y="92" width="140" height="236" rx="12" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="670" y="106" width="112" height="208" rx="8" fill="#16222B" />
          <circle cx="714" cy="148" r="19" fill="#FFF3C9" />
          <circle cx="722" cy="142" r="15" fill="#16222B" />
          <path d="M 704 150 Q 708 154 712 150" stroke="#E8CF8E" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 714 92 L 716.5 97.5 L 722 100 L 716.5 102.5 L 714 108 L 711.5 102.5 L 706 100 L 711.5 97.5 Z" fill="#FFF8E1" opacity="0.9" />
          <circle cx="690" cy="242" r="1.6" fill="#FFF8E1" opacity="0.8" />
          <circle cx="766" cy="122" r="1.4" fill="#FFF8E1" opacity="0.8" />
          {/* tilted ajar inner pane */}
          <polygon points="672,108 724,122 724,308 672,312" fill="#9FB8C8" opacity="0.3" stroke="#ECEFF1" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="718" cy="210" r="3.5" fill="#ECEFF1" />
          <line x1="682" y1="132" x2="690" y2="222" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.25" strokeLinecap="round" />
          <rect x="646" y="328" width="160" height="12" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
        </svg>
      </div>

      {/* moon beam after solving */}
      {win && (
        <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", zIndex: 9 }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <polygon points="664,116 792,116 848,372 560,372" fill="#FFF3C9" style={{ animation: "l413-beam 1s ease both" }} />
          </svg>
        </div>
      )}

      {/* the tap target on the revealed half-open window */}
      {curtainOpen && (
        <div
          className="absolute"
          style={{ left: `${pctX(WINDOW.x)}%`, top: `${pctY(WINDOW.y)}%`, width: "16%", minWidth: 126, aspectRatio: "140 / 236", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          {hlWindow && (
            <div
              key={`wh${hintPulse}`}
              className="pointer-events-none absolute"
              style={{
                left: "50%",
                top: "50%",
                width: "200%",
                aspectRatio: "1 / 1",
                transform: "translate(-50%, -50%)",
                background: "radial-gradient(circle, rgba(255,209,84,.5) 0%, rgba(255,209,84,0) 68%)",
                animation: "l413-hint 1.1s ease-in-out 2",
              }}
              aria-hidden
            />
          )}
          <button
            type="button"
            aria-label={fa ? "پنجرهٔ نیمه‌باز" : "the half-open window"}
            onClick={tapWindow}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          />
        </div>
      )}

      {/* the draggable curtain covering the window */}
      <div
        className="absolute"
        style={{ left: `${pctX(CURTAIN.x)}%`, top: `${pctY(CURTAIN.y)}%`, width: "16%", minWidth: 126, aspectRatio: "140 / 244", transform: "translate(-50%, -50%)", zIndex: 14 }}
      >
        <div className="relative h-full w-full">
          {hlCurtain && (
            <div
              key={`ch${hintPulse}`}
              className="pointer-events-none absolute"
              style={{
                left: "50%",
                top: "50%",
                width: "230%",
                aspectRatio: "1 / 1",
                transform: "translate(-50%, -50%)",
                background: "radial-gradient(circle, rgba(255,209,84,.5) 0%, rgba(255,209,84,0) 68%)",
                animation: "l413-hint 1.1s ease-in-out 2",
              }}
              aria-hidden
            />
          )}
          <button
            type="button"
            {...(solved || done || curtainOpen ? {} : curtainDrag.bind)}
            aria-label={fa ? "پردهٔ پنجره" : "the window curtain"}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{
              transform: curtainOpen ? "translate(-150px, -4px) rotate(-4deg)" : `translate(${curtainDrag.x}px, ${curtainDrag.y * 0.25}px)`,
              transition: curtainDrag.dragging ? "none" : "transform .65s cubic-bezier(.3,1.2,.5,1)",
              touchAction: "none",
              cursor: curtainOpen ? "default" : curtainDrag.dragging ? "grabbing" : "grab",
              pointerEvents: curtainOpen ? "none" : "auto",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
            }}
          >
            <div style={{ animation: wiggleCurtain ? "l413-wiggle .5s ease both" : undefined }}>
              <CurtainArt />
            </div>
          </button>
        </div>
      </div>

      {/* the locked door (wrong path) */}
      <div
        className="absolute"
        style={{ left: `${pctX(DOOR.x)}%`, top: `${pctY(DOOR.y)}%`, width: "13%", minWidth: 100, aspectRatio: "110 / 250", transform: "translate(-50%, -50%)", zIndex: 13 }}
      >
        <button
          type="button"
          aria-label={fa ? "درِ چوبی قدیمی" : "the old wooden door"}
          onClick={tapDoor}
          disabled={solved || done}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer" }}
        >
          <div style={{ animation: shakeDoor ? "l413-shake .55s ease both" : undefined }}>
            <DoorArt />
          </div>
        </button>
      </div>

      {/* sparkle burst at the window */}
      {win &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l413-star 1s ${p.d}s ease both` }}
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
              ? "دزد از پنجرهٔ نیمه‌باز وارد شده بود!"
              : "The thief came in through the half-open window!"
            : curtainOpen
              ? fa
                ? "پنجره نیمه‌باز است! روی پنجره ضربه بزن"
                : "The window is half-open! Tap the window"
              : fa
                ? "هیچ ردپایی روی زمین نیست! پردهٔ پنجره را کنار بکش"
                : "No footprints on the floor! Drag the window curtain aside"}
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
              {fa ? "پرونده حل شد: ورود از پنجره! 🌙✨" : "Case closed: entry through the window! 🌙✨"}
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
