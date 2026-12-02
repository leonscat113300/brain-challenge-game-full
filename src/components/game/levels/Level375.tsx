"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 375 — The Lost Shadow. DOCX: «جادوگر سایه خود را گم کرده      */
/* است.» راه‌حل: «چراغ را پشت جادوگر قرار بده تا سایه روی دیوار ظاهر   */
/* شود.» A castle corridor at dusk: paneled wall on the right (the     */
/* shadow screen), a sad little wizard center-left (purple robe,       */
/* pointy hat, wand) and a glowing oil lantern resting bottom-left as  */
/* a draggable item. A dashed glow zone marks the spot BEHIND the      */
/* wizard (between him and the wall). Drag the lantern into the zone   */
/* (overElement pad 30) → it snaps in, a warm light cone floods the    */
/* wall and the wizard's dark silhouette grows onto the panel; the     */
/* wizard turns happy and waves while sparkles fly → win banner.       */
/* Missing the zone just springs the lantern back with a soft click    */
/* (no mistakes). hintPulse glows the lantern first, then the zone.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const LAMP_BASE = { x: 135, y: 352 };
const LAMP_LOCK = { x: 612, y: 340 };
const ZONE = { x: 612, y: 345 };

export default function Level375({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [locked, setLocked] = useState(false);
  const [cone, setCone] = useState(false);
  const [shadowOn, setShadowOn] = useState(false);
  const [happy, setHappy] = useState(false);
  const [done, setDone] = useState(false);
  const lampRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlLamp = hintPulse > 0 && !locked && !done && !solved;
  const hlZone = hintPulse > 1 && !locked && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setCone(true);
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        setShadowOn(true);
        sfx.chime();
      }, 450)
    );
    timers.current.push(
      setTimeout(() => {
        setHappy(true);
        sfx.pop();
      }, 950)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1700));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2400)
    );
  }

  function dropLamp(api: { reset: () => void }) {
    if (solved || doneRef.current || locked) {
      api.reset();
      return;
    }
    const hit = overElement(lampRef, zoneRef, 30);
    api.reset();
    if (!hit) {
      sfx.click();
      return;
    }
    setLocked(true);
    onProgress(0.5);
    sfx.unlock();
    timers.current.push(setTimeout(() => winSeq(), 450));
  }

  const drag = useDragMove((_d, api) => dropLamp(api));

  return (
    <Scene bg="linear-gradient(180deg,#2A2E52 0%,#3A3A6B 55%,#4A4680 100%)">
      {/* floating dust motes */}
      {[
        { x: 120, y: 100 },
        { x: 260, y: 60 },
        { x: 480, y: 90 },
        { x: 700, y: 60 },
        { x: 840, y: 150 },
        { x: 200, y: 250 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.5, zIndex: 2, animation: `breathe ${1.4 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <circle cx="6" cy="6" r="3.4" fill="#E1BEE7" />
        </svg>
      ))}

      {/* corridor scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l375-cone" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFE082" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFE082" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* stone wall with brick hints */}
          <rect x="0" y="0" width="900" height="396" fill="#3A3768" />
          <g stroke="#332F5C" strokeWidth="3" opacity="0.8">
            <line x1="0" y1="80" x2="900" y2="80" />
            <line x1="0" y1="160" x2="900" y2="160" />
            <line x1="0" y1="240" x2="900" y2="240" />
            <line x1="90" y1="0" x2="90" y2="80" />
            <line x1="220" y1="80" x2="220" y2="160" />
            <line x1="380" y1="0" x2="380" y2="80" />
            <line x1="500" y1="80" x2="500" y2="160" />
            <line x1="60" y1="160" x2="60" y2="240" />
            <line x1="300" y1="160" x2="300" y2="240" />
            <line x1="440" y1="240" x2="440" y2="320" />
            <line x1="140" y1="240" x2="140" y2="320" />
            <line x1="280" y1="240" x2="280" y2="320" />
          </g>

          {/* columns on the left for depth */}
          <rect x="58" y="104" width="36" height="292" rx="9" fill="#4A4680" stroke="#3A3768" strokeWidth="4" />
          <rect x="50" y="94" width="52" height="14" rx="6" fill="#5A5490" stroke="#3A3768" strokeWidth="3" />
          <rect x="50" y="388" width="52" height="14" rx="6" fill="#5A5490" stroke="#3A3768" strokeWidth="3" />
          <rect x="186" y="140" width="32" height="256" rx="9" fill="#443F78" stroke="#3A3768" strokeWidth="4" />
          <rect x="179" y="131" width="46" height="12" rx="6" fill="#54508C" stroke="#3A3768" strokeWidth="3" />

          {/* big paneled wall — the shadow screen */}
          <rect x="640" y="72" width="236" height="320" rx="14" fill="#57508F" stroke="#C9A227" strokeWidth="4" opacity="0.95" />
          <rect x="656" y="88" width="204" height="288" rx="10" fill="none" stroke="#8A7BB8" strokeWidth="3" opacity="0.7" />
          <circle cx="758" cy="118" r="10" fill="none" stroke="#8A7BB8" strokeWidth="3" opacity="0.6" />

          {/* warm light cone from the lantern onto the wall */}
          {cone && (
            <polygon points="598,314 626,366 876,412 876,238" fill="url(#l375-cone)" opacity="0.55" style={{ animation: "breathe 1.8s ease-in-out infinite" }} />
          )}

          {/* lantern glow once locked behind the wizard */}
          {locked && (
            <g>
              <circle cx={LAMP_LOCK.x} cy={LAMP_LOCK.y} r="46" fill="#FFD154" opacity="0.2" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
              <circle cx={LAMP_LOCK.x} cy={LAMP_LOCK.y} r="26" fill="#FFE082" opacity="0.22" />
            </g>
          )}

          {/* the wizard's shadow silhouette grows onto the panel */}
          <g
            style={{
              transformBox: "fill-box",
              transformOrigin: "50% 100%",
              transform: shadowOn ? "scale(1)" : "scale(0.35)",
              opacity: shadowOn ? 0.85 : 0,
              transition: "transform .9s cubic-bezier(.3,1.2,.5,1), opacity .9s ease",
            }}
          >
            <path d="M 726 252 Q 754 244 782 252 L 764 196 Q 754 186 748 198 Z" fill="#221B44" />
            <circle cx="754" cy="268" r="17" fill="#221B44" />
            <path d="M 726 388 Q 732 318 754 306 Q 776 318 782 388 Z" fill="#221B44" />
            <line x1="782" y1="330" x2="804" y2="300" stroke="#221B44" strokeWidth="6" strokeLinecap="round" />
            <path d="M 806 288 l 2 5 5 0.7 -3.6 3.4 1 5 -4.4 -2.6 -4.4 2.6 1 -5 -3.6 -3.4 5 -0.7 Z" fill="#221B44" />
          </g>

          {/* the little wizard (sad → happy + waving) */}
          <g>
            {/* wand arm (screen-left, holds the wand) */}
            <line x1="274" y1="322" x2="252" y2="344" stroke="#7B1FA2" strokeWidth="9" strokeLinecap="round" />
            <line x1="252" y1="344" x2="228" y2="302" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
            <path d="M 228 294 l 1.8 4.6 4.8 0.7 -3.5 3.3 1 4.8 -4.1 -2.4 -4.1 2.4 1 -4.8 -3.5 -3.3 4.8 -0.7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" />
            {/* other arm: down when sad, raised + waving when happy */}
            {happy ? (
              <g style={{ animation: "bob .6s ease-in-out 2" }}>
                <line x1="326" y1="320" x2="352" y2="284" stroke="#7B1FA2" strokeWidth="9" strokeLinecap="round" />
                <circle cx="355" cy="280" r="6" fill="#FFE0B2" />
              </g>
            ) : (
              <line x1="326" y1="322" x2="340" y2="354" stroke="#7B1FA2" strokeWidth="9" strokeLinecap="round" />
            )}
            {/* robe */}
            <path d="M 262 394 Q 268 322 300 312 Q 332 322 338 394 Z" fill="#7B1FA2" stroke="#4A148C" strokeWidth="4" strokeLinejoin="round" />
            <line x1="278" y1="352" x2="322" y2="352" stroke="#FFD154" strokeWidth="4" opacity="0.85" />
            {/* head */}
            <circle cx="300" cy="290" r="20" fill="#FFE0B2" stroke="#E8B98C" strokeWidth="3" />
            {/* pointy hat */}
            <path d="M 272 280 Q 300 272 328 280 L 310 224 Q 301 213 296 226 Z" fill="#7B1FA2" stroke="#4A148C" strokeWidth="4" strokeLinejoin="round" />
            <line x1="278" y1="276" x2="322" y2="276" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" />
            <path d="M 306 240 l 1.6 4 4 0.6 -2.9 2.7 0.8 4 -3.5 -2.1 -3.5 2.1 0.8 -4 -2.9 -2.7 4 -0.6 Z" fill="#FFD154" opacity="0.9" />
            {/* face: sad → happy */}
            {happy ? (
              <g>
                <circle cx="292" cy="288" r="3" fill="#37474F" />
                <circle cx="308" cy="288" r="3" fill="#37474F" />
                <circle cx="292" cy="288" r="1.2" fill="#FFFFFF" />
                <circle cx="308" cy="288" r="1.2" fill="#FFFFFF" />
                <path d="M 292 299 Q 300 306 308 299" stroke="#37474F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <circle cx="285" cy="295" r="3.4" fill="#F8BBD0" opacity="0.75" />
                <circle cx="315" cy="295" r="3.4" fill="#F8BBD0" opacity="0.75" />
              </g>
            ) : (
              <g>
                <path d="M 287 285 q 5 -3 9 0" stroke="#37474F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M 304 285 q 5 -3 9 0" stroke="#37474F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <circle cx="292" cy="289" r="2.6" fill="#37474F" />
                <circle cx="308" cy="289" r="2.6" fill="#37474F" />
                <path d="M 293 302 Q 300 297 307 302" stroke="#37474F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* happy sparkles around the wizard */}
          {happy &&
            [0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${258 + i * 44} 236 l 2 5 5 0.7 -3.6 3.4 1 5 -4.4 -2.6 -4.4 2.6 1 -5 -3.6 -3.4 5 -0.7 Z`}
                fill="#FFE082"
                style={{ animation: `float-up .9s ${i * 0.12}s ease-out both` }}
              />
            ))}

          {/* floor tiles + rug */}
          <rect x="0" y="396" width="900" height="64" fill="#332E5C" />
          <rect x="0" y="396" width="900" height="6" fill="#2B2750" />
          <g stroke="#2B2750" strokeWidth="3" opacity="0.7">
            <line x1="0" y1="416" x2="900" y2="416" />
            <line x1="0" y1="436" x2="900" y2="436" />
            <line x1="120" y1="396" x2="100" y2="460" />
            <line x1="330" y1="396" x2="322" y2="460" />
            <line x1="560" y1="396" x2="566" y2="460" />
            <line x1="760" y1="396" x2="780" y2="460" />
          </g>
          <ellipse cx="300" cy="426" rx="118" ry="15" fill="#5A3E6E" opacity="0.65" />
          <ellipse cx="300" cy="426" rx="90" ry="10" fill="none" stroke="#7E5A96" strokeWidth="3" opacity="0.7" />
        </svg>
      </div>

      {/* dashed glow zone behind the wizard */}
      <div
        ref={zoneRef}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(ZONE.x)}%`,
          top: `${pctY(ZONE.y)}%`,
          width: "12%",
          aspectRatio: "1 / 0.8",
          transform: "translate(-50%, -50%)",
          border: "3px dashed rgba(255,209,84,.55)",
          borderRadius: 16,
          background: "rgba(255,209,84,.06)",
          filter: hlZone ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
          zIndex: 4,
        }}
        aria-hidden
      />

      {/* the draggable lantern */}
      <div
        ref={lampRef}
        {...(locked || solved || done ? {} : drag.bind)}
        className="absolute"
        style={{
          left: locked ? `${pctX(LAMP_LOCK.x)}%` : `${pctX(LAMP_BASE.x)}%`,
          top: locked ? `${pctY(LAMP_LOCK.y)}%` : `${pctY(LAMP_BASE.y)}%`,
          width: "11.5%",
          zIndex: drag.dragging ? 50 : locked ? 12 : 8,
          transform: `translate(-50%, -50%) translate(${locked ? 0 : drag.x}px, ${locked ? 0 : drag.y}px)`,
          transition: drag.dragging ? "none" : "left .45s cubic-bezier(.3,1.2,.5,1), top .45s cubic-bezier(.3,1.2,.5,1), transform .35s cubic-bezier(.3,1.4,.5,1)",
          touchAction: "none",
        }}
      >
        <button
          type="button"
          aria-label={fa ? "چراغ جادو" : "magic lantern"}
          disabled={solved || done || locked}
          className="block w-full rounded-full border-none bg-transparent p-0"
          style={{
            cursor: drag.dragging ? "grabbing" : locked ? "default" : "grab",
            filter: locked ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : hlLamp ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <LanternArt />
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "سایهٔ جادوگر برگشت!"
              : "The wizard found his shadow!"
            : locked
              ? fa
                ? "سایه روی دیوار برگشت!"
                : "The shadow is back on the wall!"
              : fa
                ? "جادوگر سایه‌اش را گم کرده! چراغ را پشت او بگذار تا سایه روی دیوار بیفتد."
                : "The wizard lost his shadow! Place the lamp behind him so it casts onto the wall."}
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
            <span className="text-sm font-black">{fa ? "سایهٔ جادوگر برگشت! 🧙✨" : "The wizard found his shadow! 🧙✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B39DDB", "#FFD154", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* glowing oil lantern with a friendly flame */
function LanternArt() {
  return (
    <svg viewBox="0 0 100 120" className="block w-full" style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }} aria-hidden>
      <path d="M 32 30 Q 50 6 68 30" fill="none" stroke="#5D4037" strokeWidth="6" strokeLinecap="round" />
      <rect x="32" y="28" width="36" height="12" rx="5" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
      <path d="M 36 40 L 31 84 Q 50 96 69 84 L 64 40 Z" fill="#FFF3C4" fillOpacity="0.92" stroke="#8D6E63" strokeWidth="4" strokeLinejoin="round" />
      <g style={{ animation: "breathe .9s ease-in-out infinite" }}>
        <path d="M 50 48 Q 60 60 57 70 Q 55 78 50 78 Q 45 78 43 70 Q 40 60 50 48 Z" fill="#FFB74D" stroke="#E65100" strokeWidth="2.5" />
        <path d="M 50 58 Q 55 65 53 71 Q 52 75 50 75 Q 48 75 47 71 Q 45 65 50 58 Z" fill="#FFE082" />
      </g>
      <line x1="36" y1="46" x2="64" y2="46" stroke="#8D6E63" strokeWidth="2.5" opacity="0.8" />
      <line x1="34" y1="58" x2="66" y2="58" stroke="#8D6E63" strokeWidth="2.5" opacity="0.8" />
      <rect x="30" y="86" width="40" height="12" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
    </svg>
  );
}
