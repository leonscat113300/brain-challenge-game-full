"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 398 — Behind the Painting. DOCX: «کدام موجود پشت نقاشی        */
/* پنهان شده؟» / "Which creature hides behind the painting?"           */
/* Mechanic: Frame Lift Reveal Tap (easy). A castle gallery wall with  */
/* wainscot: a big gilded PAINTING hangs center-left and wiggles       */
/* invitingly; shy paw marks dot the plaster and tiny musical notes    */
/* squeak out from behind the frame. A fluffy lavender pom-pom         */
/* creature hides BEHIND the painting (lower z). STEP 1: drag the      */
/* frame UP — past ~90px it whooshes up and LOCKS onto the wall hook   */
/* above, revealing the creature (sfx.whoosh → pop, onProgress(0.6));  */
/* a short drag just bounces back softly (sfx.click, no penalty).      */
/* STEP 2: tap the revealed creature → it leaps out happily,           */
/* sparkle → chime → fanfare → onSolved. DIFFERS from L386 (chest      */
/* pop-in) and L401 (rug peel): a lift-the-cover-UP gesture on a wall  */
/* frame. hintPulse wiggles + outlines the frame, then the creature.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const FRAME_HOME = { x: 330, y: 225 };
const FRAME_HOOK = { x: 330, y: 88 };
const LIFT_PX = 90;
const CREATURE = { x: 330, y: 258 };

function FrameArt() {
  return (
    <svg viewBox="0 0 240 210" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="234" height="204" rx="16" fill="#D9A93C" stroke="#8C6D1F" strokeWidth="7" />
      <rect x="24" y="24" width="192" height="162" rx="8" fill="#F6E7BC" stroke="#B98E3C" strokeWidth="3" />
      <rect x="34" y="34" width="172" height="142" fill="#FDEBC8" />
      <ellipse cx="70" cy="56" rx="16" ry="7" fill="#FFFDF5" opacity="0.9" />
      <ellipse cx="92" cy="61" rx="11" ry="5.5" fill="#FFFDF5" opacity="0.9" />
      <circle cx="176" cy="62" r="16" fill="#FFD54F" stroke="#E0B23F" strokeWidth="3" />
      <circle cx="171" cy="59" r="2.2" fill="#8C6D1F" />
      <circle cx="181" cy="59" r="2.2" fill="#8C6D1F" />
      <path d="M 171 66 Q 176 70 181 66" stroke="#8C6D1F" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 34 132 Q 84 96 132 120 T 206 110 L 206 176 L 34 176 Z" fill="#A5D68C" />
      <path d="M 34 152 Q 116 120 206 150 L 206 176 L 34 176 Z" fill="#7CB56B" />
      <path d="M 96 176 L 106 158 L 116 176 Z" fill="#5E9150" />
      <rect x="92" y="186" width="56" height="15" rx="5" fill="#F6E7BC" stroke="#8C6D1F" strokeWidth="2.5" />
      <rect x="102" y="192" width="36" height="2.6" rx="1.3" fill="#B98E5A" />
    </svg>
  );
}

function CreatureArt() {
  return (
    <svg viewBox="0 0 150 140" className="block w-full" aria-hidden>
      <circle cx="48" cy="26" r="13" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="102" cy="26" r="13" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="48" cy="26" r="5.5" fill="#E3D2F2" />
      <circle cx="102" cy="26" r="5.5" fill="#E3D2F2" />
      <circle cx="42" cy="66" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="58" cy="50" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="92" cy="50" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="108" cy="66" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="112" cy="92" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="38" cy="92" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="52" cy="108" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="98" cy="108" r="19" fill="#C7A9E3" stroke="#A87FD0" strokeWidth="3" />
      <circle cx="75" cy="84" r="40" fill="#C7A9E3" />
      <ellipse cx="75" cy="101" rx="22" ry="15" fill="#E3D2F2" />
      <circle cx="61" cy="74" r="5" fill="#3E2723" />
      <circle cx="89" cy="74" r="5" fill="#3E2723" />
      <circle cx="63" cy="72" r="1.8" fill="#FFFDF5" />
      <circle cx="91" cy="72" r="1.8" fill="#FFFDF5" />
      <path d="M 67 86 Q 75 93 83 86" stroke="#3E2723" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="53" cy="85" r="4" fill="#F3C3D8" opacity="0.85" />
      <circle cx="97" cy="85" r="4" fill="#F3C3D8" opacity="0.85" />
      <ellipse cx="58" cy="124" rx="9" ry="6" fill="#B895D6" stroke="#A87FD0" strokeWidth="2.5" />
      <ellipse cx="92" cy="124" rx="9" ry="6" fill="#B895D6" stroke="#A87FD0" strokeWidth="2.5" />
    </svg>
  );
}

export default function Level398({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [lifted, setLifted] = useState(false);
  const [jumped, setJumped] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const frameDrag = useDragMove((d, api) => {
    if (solved || doneRef.current || lifted) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      api.reset();
      return;
    }
    api.reset();
    if (d.y < -LIFT_PX) {
      /* the frame slides up and locks onto the wall hook */
      setLifted(true);
      sfx.whoosh();
      timers.current.push(setTimeout(() => sfx.pop(), 420));
      onProgress(0.6);
      return;
    }
    /* not far enough — soft bounce back, gentle (no penalty) */
    sfx.click();
  });

  function tapCreature() {
    if (!lifted || solved || doneRef.current) return;
    doneRef.current = true;
    setJumped(true);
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

  const hlFrame = hintPulse > 0 && !lifted && !done && !solved;
  const hlCreature = hintPulse > 0 && lifted && !done && !solved;
  const notesShow = !lifted && !done && !solved;

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l398-wiggle { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(2deg); } }
        @keyframes l398-note { 0% { transform: translateY(8px); opacity: 0; } 25% { opacity: .95; } 100% { transform: translateY(-34px) rotate(-10deg); opacity: 0; } }
        @keyframes l398-lockin { 0% { transform: translateY(130px); } 55% { transform: translateY(-10px); } 78% { transform: translateY(5px); } 100% { transform: translateY(0); } }
        @keyframes l398-jump { 0% { transform: translateY(0) scale(1); } 35% { transform: translateY(-30px) scale(1.14); } 62% { transform: translateY(0) scale(.94); } 82% { transform: translateY(-12px) scale(1.04); } 100% { transform: translateY(0) scale(1); } }
      `}</style>

      {/* gallery wall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#EAD9C4" stroke="#C9A468" strokeWidth="5" />
          {/* wainscot */}
          <rect x="25" y="304" width="850" height="131" rx="28" fill="#DCBE97" />
          <rect x="25" y="298" width="850" height="10" rx="5" fill="#B98E5A" />
          {[70, 160, 250, 340, 430, 520, 610, 700, 790].map((x) => (
            <line key={x} x1={x} y1="312" x2={x} y2="430" stroke="#C9A96E" strokeWidth="3" />
          ))}
          {/* wall hook above the painting */}
          <circle cx="330" cy="26" r="3.2" fill="#8C6D1F" />
          <circle cx="330" cy="34" r="7" fill="none" stroke="#C9A227" strokeWidth="4" />
          {/* shy paw marks on the plaster */}
          <g transform="translate(472 148) rotate(24)" opacity="0.55">
            <ellipse rx="8" ry="6" fill="#C9A468" />
            <circle cx="-5" cy="-7" r="2.6" fill="#C9A468" />
            <circle cx="0" cy="-9" r="2.6" fill="#C9A468" />
            <circle cx="5" cy="-7" r="2.6" fill="#C9A468" />
          </g>
          <g transform="translate(497 208) rotate(40)" opacity="0.5">
            <ellipse rx="8" ry="6" fill="#C9A468" />
            <circle cx="-5" cy="-7" r="2.6" fill="#C9A468" />
            <circle cx="0" cy="-9" r="2.6" fill="#C9A468" />
            <circle cx="5" cy="-7" r="2.6" fill="#C9A468" />
          </g>
          <g transform="translate(186 138) rotate(-16)" opacity="0.5">
            <ellipse rx="8" ry="6" fill="#C9A468" />
            <circle cx="-5" cy="-7" r="2.6" fill="#C9A468" />
            <circle cx="0" cy="-9" r="2.6" fill="#C9A468" />
            <circle cx="5" cy="-7" r="2.6" fill="#C9A468" />
          </g>
          <g transform="translate(178 292) rotate(-30)" opacity="0.45">
            <ellipse rx="8" ry="6" fill="#C9A468" />
            <circle cx="-5" cy="-7" r="2.6" fill="#C9A468" />
            <circle cx="0" cy="-9" r="2.6" fill="#C9A468" />
            <circle cx="5" cy="-7" r="2.6" fill="#C9A468" />
          </g>
          {/* small side painting */}
          <line x1="692" y1="100" x2="704" y2="122" stroke="#8C6D1F" strokeWidth="2.5" />
          <line x1="748" y1="100" x2="736" y2="122" stroke="#8C6D1F" strokeWidth="2.5" />
          <circle cx="720" cy="98" r="3" fill="#8C6D1F" />
          <rect x="655" y="120" width="130" height="110" rx="10" fill="#D9A93C" stroke="#8C6D1F" strokeWidth="5" />
          <rect x="668" y="133" width="104" height="84" rx="4" fill="#F6E7BC" />
          <rect x="676" y="141" width="88" height="68" fill="#FDEBC8" />
          <circle cx="744" cy="156" r="9" fill="#FFD54F" stroke="#E0B23F" strokeWidth="2" />
          <path d="M 676 186 Q 706 168 730 182 T 764 178 L 764 209 L 676 209 Z" fill="#A5D68C" />
          {/* museum label under the big frame */}
          <rect x="295" y="348" width="70" height="18" rx="5" fill="#F6E7BC" stroke="#B98E5A" strokeWidth="2.5" />
          <rect x="305" y="354" width="50" height="2.6" rx="1.3" fill="#C9A96E" />
        </svg>
      </div>

      {/* squeaky musical notes escaping the frame edges */}
      {notesShow && (
        <>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(196)}%`, top: `${pctY(210)}%`, width: "4.5%", minWidth: 32, zIndex: 9 }} aria-hidden>
            <div style={{ animation: "l398-note 2.6s ease-in-out infinite" }}>
              <svg viewBox="0 0 22 20" className="block w-full">
                <path d="M 4 16 L 4 4 L 16 2 L 16 13" stroke="#B98E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <circle cx="3" cy="16" r="2.8" fill="#B98E5A" />
                <circle cx="15" cy="13.5" r="2.8" fill="#B98E5A" />
              </svg>
            </div>
          </div>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(466)}%`, top: `${pctY(238)}%`, width: "4.5%", minWidth: 32, zIndex: 9 }} aria-hidden>
            <div style={{ animation: "l398-note 2.6s 1.1s ease-in-out infinite" }}>
              <svg viewBox="0 0 22 20" className="block w-full">
                <path d="M 4 16 L 4 4 L 16 2 L 16 13" stroke="#B98E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <circle cx="3" cy="16" r="2.8" fill="#B98E5A" />
                <circle cx="15" cy="13.5" r="2.8" fill="#B98E5A" />
              </svg>
            </div>
          </div>
        </>
      )}

      {/* the fluffy creature — hidden BEHIND the painting until the frame is lifted */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(CREATURE.x)}%`, top: `${pctY(CREATURE.y)}%`, width: "16%", minWidth: 108, transform: "translate(-50%, -50%)", zIndex: 8 }}
      >
        <button
          type="button"
          aria-label={fa ? "موجود پشمالوی کوچولو" : "the fluffy little creature"}
          onClick={tapCreature}
          disabled={!lifted || solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            cursor: lifted && !done && !solved ? "pointer" : "default",
            pointerEvents: lifted && !solved && !done ? "auto" : "none",
          }}
        >
          <div
            style={{
              animation: jumped ? "l398-jump .7s ease both" : undefined,
              border: hlCreature ? "4px dashed #FFD154" : undefined,
              borderRadius: 999,
              filter: jumped || hlCreature ? "drop-shadow(0 0 12px rgba(255,209,84,.85))" : undefined,
            }}
          >
            <CreatureArt />
          </div>
        </button>
      </div>

      {/* the locked frame hanging on the hook (rendered after the lift) */}
      {lifted && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(FRAME_HOOK.x)}%`, top: `${pctY(FRAME_HOOK.y)}%`, width: "26%", minWidth: 168, transform: "translate(-50%, -50%)", zIndex: 12 }}
          aria-hidden
        >
          <div style={{ animation: "l398-lockin .7s cubic-bezier(.3,1.3,.4,1) both", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.25))" }}>
            <FrameArt />
          </div>
        </div>
      )}

      {/* the draggable painting frame */}
      {!lifted && (
        <div
          className="absolute"
          style={{ left: `${pctX(FRAME_HOME.x)}%`, top: `${pctY(FRAME_HOME.y)}%`, width: "26%", minWidth: 168, transform: "translate(-50%, -50%)", zIndex: frameDrag.dragging ? 50 : 12 }}
        >
          <button
            type="button"
            {...(solved || done ? {} : frameDrag.bind)}
            aria-label={fa ? "قاب نقاشی را بکش" : "drag the painting frame"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${frameDrag.x}px, ${frameDrag.y}px)`,
              transition: frameDrag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: frameDrag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.25))",
            }}
          >
            <div
              style={{
                animation: "l398-wiggle 2.6s ease-in-out infinite",
                border: hlFrame ? "4px dashed #FFD154" : undefined,
                borderRadius: 18,
                background: hlFrame ? "rgba(255,209,84,.10)" : undefined,
              }}
            >
              <FrameArt />
            </div>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "پیدایش کردی!"
              : "Found you!"
            : lifted
              ? fa
                ? "موجود کوچولو خودش را نشان داد! ضربه‌اش بزن."
                : "The little creature showed up — tap it!"
              : fa
                ? "قاب نقاشی را به سمت بالا بکش تا ببینی چه کسی پنهان شده!"
                : "Drag the painting frame up to see who is hiding!"}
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
              {fa ? "پیدایش کردی!" : "Found you!"}
            </span>
          </div>
          {["#FFD54F", "#CE93D8", "#F48FB1", "#FFB74D"].map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
