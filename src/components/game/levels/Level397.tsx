"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 397 — The Broken Wand. DOCX: «جادوگر عصای شکسته‌اش را تعمیر    */
/* می‌کند.» / "The wizard repairs his broken wand."                    */
/* Mechanic: Wand Assembly Three-Step Combine (special). A wizard's     */
/* repair bench (dark walnut panel #4A2E1F): a sad old kawaii WIZARD on */
/* the right with a speech bubble, and on the bench three draggable     */
/* pieces — WAND BASE (brown rod with hand grip), WAND HEAD (tapered    */
/* rod) and a faceted purple CRYSTAL. A faint dashed GHOST GUIDE        */
/* silhouette of the full wand (with a socket dot at the tip) sits in   */
/* the center-left. STRICT stage machine:                               */
/*   stage 0 — drag the HEAD onto the BASE zone (or the BASE onto the   */
/*             HEAD zone) → they snap together into the full rod at the */
/*             guide (sfx.pop, onProgress 0.4); dropping a piece        */
/*             elsewhere → reset + sfx.fail + «اول دو قطعهٔ عصا را به    */
/*             هم بچسبان!». Dragging the CRYSTAL first → «اول عصا را    */
/*             کامل کن، بعد کریستال!».                                  */
/*   stage 1 — drag the CRYSTAL onto the wand tip zone (pad 22) → it    */
/*             snaps onto the tip, the wand glows with sparkle motes    */
/*             (sfx.sparkle, onProgress 0.8).                           */
/*   stage 2 — the assembled wand FLOATS to the wizard (CSS transition  */
/*             ~1s), the wizard grabs it (arm pose changes), his beard   */
/*             twinkles, a big golden star bursts at the tip, he cheers */
/*             with a bob, sfx.chime → fanfare → onSolved.              */
/* Dropped pieces always animate back. hintPulse: stage 0 outlines both */
/* wand pieces dashed gold; stage 1 outlines the tip socket.            */
/* DIFFERS from L354 (feed+ignite command steps) and L398/L401:         */
/* three-part physical assembly with a ghost guide outline.             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const BASE_HOME = { x: 150, y: 262 };
const HEAD_HOME = { x: 255, y: 258 };
const CRYSTAL_HOME = { x: 430, y: 322 };
const BASE_ZONE = { x: 150, y: 262, w: "14%", h: "26%" };
const HEAD_ZONE = { x: 255, y: 258, w: "14%", h: "26%" };
const TIP_ZONE = { x: 360, y: 122, w: "13%", h: "16%" };
const WAND_REST = { x: 360, y: 232 };
const WAND_HELD = { x: 700, y: 222 };
const STAR_AT = { x: 700, y: 112 };
const WRONG_JOIN = { fa: "اول دو قطعهٔ عصا را به هم بچسبان!", en: "First join the two wand pieces!" };
const CRYSTAL_FIRST = { fa: "اول عصا را کامل کن، بعد کریستال!", en: "Complete the wand first, then the crystal!" };
const CRYSTAL_TIP = { fa: "کریستال را روی نوک عصا بگذار!", en: "Put the crystal on the wand tip!" };
const CONFETTI_COLORS = ["#AB47BC", "#FFD154", "#7FCB8F", "#F48FB1"];

function WandArt({ crystalOn }: { crystalOn: boolean }) {
  return (
    <svg viewBox="0 0 72 264" className="block w-full" aria-hidden>
      {/* full rod: head half + base half joined */}
      <polygon points="22,6 31,124 13,124" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" strokeLinejoin="round" />
      <line x1="22" y1="14" x2="22" y2="118" stroke="#C4B2A0" strokeWidth="2" opacity="0.7" />
      <circle cx="22" cy="8" r="4" fill="#C7B8A8" stroke="#6D4C41" strokeWidth="2" />
      <line x1="12" y1="132" x2="32" y2="132" stroke="#5D4037" strokeWidth="2.5" />
      <rect x="11" y="132" width="22" height="100" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <line x1="11" y1="176" x2="33" y2="176" stroke="#6D4C41" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="11" y1="190" x2="33" y2="190" stroke="#6D4C41" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="11" y1="204" x2="33" y2="204" stroke="#6D4C41" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="22" cy="244" r="12" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
      {/* crystal snapped onto the tip */}
      {crystalOn && (
        <g style={{ filter: "drop-shadow(0 0 8px rgba(206,147,216,.95))" }}>
          <polygon points="36,4 47,17 36,30 25,17" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 36 4 L 31 17 L 36 30 M 36 4 L 41 17 L 36 30" stroke="#CE93D8" strokeWidth="1.8" fill="none" opacity="0.85" />
          <circle cx="41" cy="12" r="1.8" fill="#F3E5F5" />
        </g>
      )}
    </svg>
  );
}

function WizardArt({ holding }: { holding: boolean }) {
  return (
    <svg viewBox="0 0 110 150" className="block w-full" aria-hidden>
      {/* arms: down and sad → one reaching up to grab the wand */}
      {holding ? (
        <>
          <path d="M 28 84 Q 12 72 8 54" stroke="#563B75" strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="8" cy="52" r="6.5" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
          <path d="M 82 84 Q 98 70 102 54" stroke="#563B75" strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="102" cy="52" r="6.5" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <path d="M 26 84 Q 16 96 14 108" stroke="#563B75" strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="14" cy="110" r="6.5" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
          <path d="M 84 84 Q 94 96 96 108" stroke="#563B75" strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="96" cy="110" r="6.5" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
        </>
      )}
      {/* robe */}
      <path d="M 55 66 Q 30 70 22 130 Q 55 142 88 130 Q 80 70 55 66 Z" fill="#7B519E" stroke="#563B75" strokeWidth="3.5" />
      {/* gray beard */}
      <path d="M 36 46 Q 34 78 55 86 Q 76 78 74 46 Q 65 56 55 54 Q 45 56 36 46 Z" fill="#C9C2BA" stroke="#8A837C" strokeWidth="3" />
      {holding && (
        <path d="M 55 64 L 56.6 68 L 60 69 L 56.6 70 L 55 74 L 53.4 70 L 50 69 L 53.4 68 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.4" style={{ animation: "l397-twinkle 1s ease-in-out infinite" }} />
      )}
      {/* head + pointed hat */}
      <circle cx="55" cy="40" r="19" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <ellipse cx="55" cy="27" rx="30" ry="7" fill="#5E3C7E" stroke="#4A2E66" strokeWidth="3" />
      <path d="M 32 25 Q 55 -6 78 25 Z" fill="#5E3C7E" stroke="#4A2E66" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 55 8 L 57 13 L 62 14 L 57 15 L 55 20 L 53 15 L 48 14 L 53 13 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.4" />
      {holding ? (
        <>
          <path d="M 43 40 Q 47 35 51 40" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M 59 40 Q 63 35 67 40" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="41" cy="46" r="3.4" fill="#F8BBD0" opacity="0.8" />
          <circle cx="69" cy="46" r="3.4" fill="#F8BBD0" opacity="0.8" />
        </>
      ) : (
        <>
          <circle cx="47" cy="39" r="2.6" fill="#4E342E" />
          <circle cx="63" cy="39" r="2.6" fill="#4E342E" />
          <path d="M 42 34 L 51 36" stroke="#8A837C" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 68 34 L 59 36" stroke="#8A837C" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 66 43 Q 69 47 66 50 Q 63 47 66 43 Z" fill="#9FD8CB" />
        </>
      )}
    </svg>
  );
}

function CrystalArt() {
  return (
    <svg viewBox="0 0 70 60" className="block w-full" aria-hidden>
      <polygon points="35,6 56,24 44,54 26,54 14,24" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 35 6 L 28 24 L 35 54 M 35 6 L 42 24 L 35 54" stroke="#CE93D8" strokeWidth="2" fill="none" opacity="0.8" />
      <path d="M 14 24 L 28 24 M 42 24 L 56 24" stroke="#CE93D8" strokeWidth="2" opacity="0.6" />
      <circle cx="30" cy="34" r="2.2" fill="#4E342E" />
      <circle cx="40" cy="34" r="2.2" fill="#4E342E" />
      <path d="M 31 40 Q 35 43 39 40" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="53" cy="12" r="2.4" fill="#F3E5F5" />
    </svg>
  );
}

export default function Level397({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const headRef = useRef<HTMLButtonElement | null>(null);
  const baseRef = useRef<HTMLButtonElement | null>(null);
  const crystalRef = useRef<HTMLButtonElement | null>(null);
  const baseZoneRef = useRef<HTMLDivElement | null>(null);
  const headZoneRef = useRef<HTMLDivElement | null>(null);
  const tipZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const joined = stage >= 1;
  const crystalOn = stage >= 2;
  const floating = stage >= 3;
  const hlPieces = hintPulse > 0 && stage === 0 && !done && !solved;
  const hlTip = hintPulse > 0 && stage === 1 && !done && !solved;

  function rateLimited(): boolean {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return false;
    lastWrongRef.current = now;
    return true;
  }

  function joinPieces() {
    setStage(1);
    sfx.pop();
    onProgress(0.4);
  }

  function dropHead(_d: unknown, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    if (overElement(headRef, baseZoneRef, 20)) {
      api.reset();
      joinPieces();
      return;
    }
    api.reset();
    sfx.whoosh();
    if (rateLimited()) {
      sfx.fail();
      onMistake(WRONG_JOIN);
    }
  }

  function dropBase(_d: unknown, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    if (overElement(baseRef, headZoneRef, 20)) {
      api.reset();
      joinPieces();
      return;
    }
    api.reset();
    sfx.whoosh();
    if (rateLimited()) {
      sfx.fail();
      onMistake(WRONG_JOIN);
    }
  }

  function dropCrystal(_d: unknown, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    if (stage === 0) {
      /* crystal dragged before the wand is complete */
      api.reset();
      sfx.whoosh();
      if (rateLimited()) {
        sfx.fail();
        onMistake(CRYSTAL_FIRST);
      }
      return;
    }
    if (stage === 1 && overElement(crystalRef, tipZoneRef, 22)) {
      api.reset();
      attachCrystal();
      return;
    }
    if (stage === 1) {
      api.reset();
      sfx.whoosh();
      if (rateLimited()) {
        sfx.fail();
        onMistake(CRYSTAL_TIP);
      }
      return;
    }
    api.reset();
    sfx.click();
  }

  function attachCrystal() {
    doneRef.current = true;
    setStage(2);
    sfx.sparkle();
    onProgress(0.8);
    /* the finished wand floats to the wizard */
    timers.current.push(
      setTimeout(() => {
        setStage(3);
        sfx.whoosh();
      }, 600)
    );
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        sfx.chime();
      }, 1650)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 2150));
    timers.current.push(setTimeout(() => onSolved(), 3450));
  }

  const headDrag = useDragMove((d, api) => dropHead(d, api));
  const baseDrag = useDragMove((d, api) => dropBase(d, api));
  const crystalDrag = useDragMove((d, api) => dropCrystal(d, api));

  const pieceBtn = (
    key: string,
    home: { x: number; y: number },
    drag: ReturnType<typeof useDragMove>,
    setRef: React.Ref<HTMLButtonElement>,
    labelFa: string,
    labelEn: string,
    w: string,
    aspect: string,
    art: React.ReactNode
  ) =>
    joined && key !== "crystal" ? null : crystalOn && key === "crystal" ? null : (
      <div
        className="absolute"
        style={{
          left: `${pctX(home.x)}%`,
          top: `${pctY(home.y)}%`,
          width: w,
          minWidth: 58,
          aspectRatio: aspect,
          transform: "translate(-50%, -50%)",
          zIndex: drag.dragging ? 50 : 12,
          border: hlPieces ? "4px dashed #FFD154" : undefined,
          borderRadius: 14,
          filter: hlPieces ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
      >
        <button
          type="button"
          ref={setRef}
          {...(solved || done ? {} : drag.bind)}
          aria-label={fa ? labelFa : labelEn}
          disabled={solved || done}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            transition: drag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: drag.dragging ? "grabbing" : "grab",
            filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))",
          }}
        >
          {art}
        </button>
      </div>
    );

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l397-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes l397-twinkle { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes l397-mote { 0% { transform: translateY(0); opacity: .9; } 100% { transform: translateY(-30px); opacity: 0; } }
        @keyframes l397-star { 0% { transform: scale(0) rotate(-40deg); } 60% { transform: scale(1.25) rotate(8deg); } 100% { transform: scale(1) rotate(0deg); } }
      `}</style>

      {/* wizard repair bench scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#4A2E1F" stroke="#33200F" strokeWidth="6" />
          <rect x="42" y="42" width="816" height="376" rx="20" fill="none" stroke="#5F3E2A" strokeWidth="3" opacity="0.8" />
          {/* shelf with jars */}
          <rect x="560" y="72" width="250" height="12" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="2.5" />
          <rect x="578" y="84" width="10" height="16" rx="3" fill="#5D4037" />
          <rect x="782" y="84" width="10" height="16" rx="3" fill="#5D4037" />
          <rect x="590" y="48" width="26" height="24" rx="6" fill="#7FCB8F" fillOpacity="0.5" stroke="#4E9455" strokeWidth="2.5" />
          <rect x="640" y="44" width="22" height="28" rx="6" fill="#E1BEE7" fillOpacity="0.5" stroke="#AB47BC" strokeWidth="2.5" />
          <circle cx="712" cy="60" r="13" fill="#FFE082" fillOpacity="0.5" stroke="#C9A227" strokeWidth="2.5" />
          {/* wall dots */}
          {[90, 300, 520].map((x, i) => (
            <circle key={`wd${x}`} cx={x} cy={i % 2 ? 340 : 80} r="3.5" fill="#5F3E2A" />
          ))}
          {/* floor */}
          <rect x="40" y="414" width="820" height="22" fill="#3A2415" />
          <rect x="40" y="414" width="820" height="6" fill="#2C1B0E" />
          {/* ghost guide silhouette of the full wand + socket dot at the tip */}
          <g stroke="#C9A87F" strokeWidth="2.5" strokeDasharray="7 7" fill="none" opacity={joined ? 0.15 : 0.6} style={{ transition: "opacity .4s ease" }}>
            <path d="M 355 126 L 350 240 L 346 318" />
            <path d="M 365 126 L 370 240 L 374 318" />
            <circle cx="360" cy="328" r="13" />
            <circle cx="360" cy="122" r="14" stroke="#E8C87A" />
          </g>
          {/* the repair bench */}
          <rect x="48" y="352" width="600" height="22" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <line x1="70" y1="363" x2="620" y2="363" stroke="#7A5B4E" strokeWidth="2" opacity="0.7" />
          <line x1="110" y1="366" x2="560" y2="366" stroke="#7A5B4E" strokeWidth="2" opacity="0.5" />
          <rect x="70" y="374" width="18" height="52" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="598" y="374" width="18" height="52" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          {/* a little hammer lying on the bench */}
          <rect x="524" y="336" width="8" height="18" rx="3" fill="#8D6E63" />
          <rect x="516" y="328" width="24" height="10" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="2" />
        </svg>
      </div>

      {/* invisible assembly zones */}
      <div
        ref={baseZoneRef}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(BASE_ZONE.x)}%`, top: `${pctY(BASE_ZONE.y)}%`, width: BASE_ZONE.w, height: BASE_ZONE.h, transform: "translate(-50%, -50%)", zIndex: 6 }}
        aria-hidden
      />
      <div
        ref={headZoneRef}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(HEAD_ZONE.x)}%`, top: `${pctY(HEAD_ZONE.y)}%`, width: HEAD_ZONE.w, height: HEAD_ZONE.h, transform: "translate(-50%, -50%)", zIndex: 6 }}
        aria-hidden
      />
      <div
        ref={tipZoneRef}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(TIP_ZONE.x)}%`,
          top: `${pctY(TIP_ZONE.y)}%`,
          width: TIP_ZONE.w,
          height: TIP_ZONE.h,
          transform: "translate(-50%, -50%)",
          zIndex: 6,
          border: hlTip ? "4px dashed #FFD154" : undefined,
          borderRadius: 999,
          filter: hlTip ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
        aria-hidden
      />

      {/* the assembled wand (then floating to the wizard) */}
      {joined && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(floating ? WAND_HELD.x : WAND_REST.x)}%`,
            top: `${pctY(floating ? WAND_HELD.y : WAND_REST.y)}%`,
            width: "7%",
            minWidth: 58,
            aspectRatio: "72 / 264",
            transform: "translate(-50%, -50%)",
            zIndex: floating ? 18 : 10,
            transition: "left 1s ease-in-out, top 1s ease-in-out",
            animation: joined && !floating ? "pop-in .4s ease both" : undefined,
            filter: crystalOn ? "drop-shadow(0 0 10px rgba(255,209,84,.55))" : undefined,
          }}
          aria-hidden
        >
          <WandArt crystalOn={crystalOn} />
        </div>
      )}

      {/* sparkle motes rising from the glowing tip */}
      {crystalOn &&
        !floating &&
        [0, 1, 2].map((k) => (
          <svg
            key={`mt${k}`}
            viewBox="0 0 12 12"
            className="pointer-events-none absolute z-20 w-[1.4%]"
            style={{ left: `${pctX(344 + k * 16)}%`, top: `${pctY(104)}%`, animation: `l397-mote ${1.1 + k * 0.25}s ${k * 0.3}s ease-out infinite` }}
            aria-hidden
          >
            <circle cx="6" cy="6" r="3.4" fill={k === 1 ? "#CE93D8" : "#FFE082"} />
          </svg>
        ))}

      {/* the sad (then happy) wizard + speech bubble */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(745)}%`, top: `${pctY(268)}%`, width: "12%", minWidth: 92, aspectRatio: "110 / 150", transform: "translate(-50%, -50%)", zIndex: 14 }}
        aria-hidden
      >
        <div style={floating ? { animation: "l397-bob .6s ease-in-out 4" } : undefined}>
          <div style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.4))" }}>
            <WizardArt holding={floating} />
          </div>
        </div>
      </div>
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(738)}%`, top: `${pctY(104)}%`, width: "18%", minWidth: 124, transform: "translate(-50%, -50%)", zIndex: 15 }}
        aria-hidden
      >
        <div className="w-full rounded-2xl border-[3px] border-[#8D6E63] bg-[#FFF8E1] px-2 py-1.5 text-center" style={{ boxShadow: "0 2px 6px rgba(0,0,0,.35)" }}>
          <span className="text-[11px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
            {floating || done ? (fa ? "دوباره جادو می‌کنم!" : "I can do magic again!") : fa ? "عصایم شکست!" : "My wand is broken!"}
          </span>
        </div>
        <svg viewBox="0 0 20 14" className="mx-auto block w-[26%]">
          <path d="M 2 0 L 18 0 L 8 13 Z" fill="#FFF8E1" stroke="#8D6E63" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* draggable pieces scattered on the bench */}
      {pieceBtn(
        "base",
        BASE_HOME,
        baseDrag,
        baseRef,
        "تنهٔ عصا",
        "wand base",
        "7%",
        "44 / 132",
        <svg viewBox="0 0 44 132" className="block w-full" aria-hidden>
          <rect x="11" y="4" width="22" height="100" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <line x1="11" y1="44" x2="33" y2="44" stroke="#6D4C41" strokeWidth="4" strokeLinecap="round" />
          <line x1="11" y1="58" x2="33" y2="58" stroke="#6D4C41" strokeWidth="4" strokeLinecap="round" />
          <line x1="11" y1="72" x2="33" y2="72" stroke="#6D4C41" strokeWidth="4" strokeLinecap="round" />
          <circle cx="22" cy="112" r="11" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
        </svg>
      )}
      {pieceBtn(
        "head",
        HEAD_HOME,
        headDrag,
        headRef,
        "سر عصا",
        "wand head",
        "7%",
        "44 / 132",
        <svg viewBox="0 0 44 132" className="block w-full" aria-hidden>
          <polygon points="22,6 31,124 13,124" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" strokeLinejoin="round" />
          <line x1="22" y1="14" x2="22" y2="118" stroke="#C4B2A0" strokeWidth="2" opacity="0.7" />
          <circle cx="22" cy="8" r="4" fill="#C7B8A8" stroke="#6D4C41" strokeWidth="2" />
        </svg>
      )}
      {pieceBtn(
        "crystal",
        CRYSTAL_HOME,
        crystalDrag,
        crystalRef,
        "کریستال بنفش",
        "purple crystal",
        "7%",
        "70 / 60",
        <CrystalArt />
      )}

      {/* golden star burst at the tip when the wizard grabs his wand */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30"
            style={{ left: `${pctX(STAR_AT.x)}%`, top: `${pctY(STAR_AT.y)}%`, width: "15%", minWidth: 120, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }}
            aria-hidden
          >
            <svg viewBox="0 0 100 100" className="block w-full" style={{ animation: "l397-star .6s ease both", filter: "drop-shadow(0 0 14px rgba(255,209,84,.95))" }}>
              <path d="M 50 6 L 60 36 L 92 36 L 65 55 L 75 86 L 50 66 L 25 86 L 35 55 L 8 36 L 40 36 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="50" cy="48" r="10" fill="#FFF8E1" />
            </svg>
          </div>
          {[
            { x: 640, y: 80 },
            { x: 760, y: 150 },
            { x: 620, y: 170 },
            { x: 780, y: 60 },
          ].map((p, k) => (
            <svg
              key={`ss${k}`}
              viewBox="0 0 16 16"
              className="pointer-events-none absolute z-30 w-[2.4%]"
              style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `pop-in .4s ${0.2 + k * 0.15}s ease both` }}
              aria-hidden
            >
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E4D8]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "عصا تعمیر شد!"
              : "The wand is fixed!"
            : joined
              ? fa
                ? "حالا کریستال را روی نوک عصا بگذار!"
                : "Now set the crystal on the wand tip!"
              : fa
                ? "دو قطعهٔ عصا را به هم وصل کن و کریستال را در نوکش بگذار!"
                : "Join the two wand pieces and set the crystal on the tip!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2E1F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عصا تعمیر شد!" : "The wand is fixed!"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
