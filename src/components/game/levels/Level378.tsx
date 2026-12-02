"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 378 — The True Dragon. DOCX: «کدام اژدها واقعی است؟» /        */
/* راه‌حل: «اژدهایی را انتخاب کن که سایه‌اش با نور مشعل هماهنگ است.»    */
/* Mechanic: Torch Shadow Verification Pick. Stone dragon hall at      */
/* dusk: three cute dragons on pedestals — A (left): straight spiky    */
/* tail + round wings, B (center, CORRECT): curled tail + pointy       */
/* wings, C (right): short tail + droopy wings. A parchment scroll on  */
/* the wall above the center shows the TRUE dragon silhouette. Drag    */
/* the torch onto a dragon (pad 30): that dragon's shadow — a dark     */
/* silhouette with its exact tail/wing features — fades in on the      */
/* wall behind it for ~2.2s (sfx.whoosh), then fades out. Compare      */
/* with the parchment, then TAP the matching dragon: correct (B) →     */
/* shadow locks on with golden glow, the dragon wakes up breathing a   */
/* tiny heart-flame → win. Wrong tap → wobble + rate-limited mistake.  */
/* hintPulse: glow the torch first, then the true dragon.              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

type DragonVariant = 0 | 1 | 2;

const DRAGONS: Array<{ x: number; y: number; variant: DragonVariant; body: string; dark: string; belly: string }> = [
  { x: 160, y: 262, variant: 0, body: "#66BB6A", dark: "#2E7D32", belly: "#C8E6C9" },
  { x: 450, y: 262, variant: 1, body: "#00897B", dark: "#00695C", belly: "#B2DFDB" },
  { x: 740, y: 262, variant: 2, body: "#8D6E63", dark: "#5D4037", belly: "#D7CCC8" },
];

export default function Level378({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shadowIdx, setShadowIdx] = useState(-1);
  const [shadowOn, setShadowOn] = useState(false);
  const [locked, setLocked] = useState(false);
  const [awake, setAwake] = useState(false);
  const [wobbleIdx, setWobbleIdx] = useState(-1);
  const [wobbleT, setWobbleT] = useState(0);
  const [done, setDone] = useState(false);
  const zoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const torchRef = useRef<HTMLButtonElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const shadowTimers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const litRef = useRef(false);
  const fa = lang === "fa";

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      shadowTimers.current.forEach(clearTimeout);
    },
    []
  );

  const hlTorch = hintPulse > 0 && !locked && !done && !solved;
  const hlTrueDragon = hintPulse > 1 && !done && !solved;

  function wrong(faMsg: string, enMsg: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: faMsg, en: enMsg });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setLocked(true);
    setShadowIdx(1);
    setShadowOn(true);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        setAwake(true);
        sfx.chime();
      }, 480)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 950));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1450));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2050)
    );
  }

  function revealShadow(i: number) {
    if (doneRef.current || locked) return;
    shadowTimers.current.forEach(clearTimeout);
    shadowTimers.current = [];
    setShadowIdx(i);
    setShadowOn(true);
    sfx.whoosh();
    if (!litRef.current) {
      litRef.current = true;
      onProgress(0.5);
    }
    shadowTimers.current.push(setTimeout(() => setShadowOn(false), 2200));
    shadowTimers.current.push(
      setTimeout(() => {
        if (!doneRef.current) setShadowIdx(-1);
      }, 2750)
    );
  }

  function tapDragon(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      winSeq();
      return;
    }
    setWobbleIdx(i);
    setWobbleT(Date.now());
    sfx.shake();
    wrong("سایهٔ این اژدها با نقشه جور نیست!", "This dragon's shadow doesn't match the parchment!");
  }

  function dropTorch(api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    let hit = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(torchRef, zoneRefs.current[i], 30)) {
        hit = i;
        break;
      }
    }
    api.reset();
    if (hit === -1) {
      sfx.click();
      return;
    }
    revealShadow(hit);
  }

  const drag = useDragMove((_d, api) => dropTorch(api));

  const shadowShown = (i: number) => (locked && i === 1) || (shadowIdx === i && shadowOn);

  return (
    <Scene bg="linear-gradient(180deg,#1E3A42 0%,#2A5450 55%,#38685B 100%)">
      {/* drifting dust motes */}
      {[
        { x: 120, y: 110 },
        { x: 320, y: 70 },
        { x: 560, y: 60 },
        { x: 790, y: 100 },
        { x: 240, y: 320 },
        { x: 660, y: 330 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "1.1%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite` }}
          aria-hidden
        >
          <circle cx="6" cy="6" r="3.6" fill="#FFE9A8" />
        </svg>
      ))}

      {/* hall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* back stone wall */}
          <rect x="0" y="0" width="900" height="340" fill="#2E4B52" />
          <g stroke="#264047" strokeWidth="3">
            {[64, 128, 192, 256].map((y) => (
              <line key={y} x1="0" y1={y} x2="900" y2={y} />
            ))}
            {[110, 230, 350, 470, 590, 710, 830].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="64" />
            ))}
            {[50, 170, 290, 410, 530, 650, 770, 890].map((x) => (
              <line key={x} x1={x} y1="64" x2={x} y2="128" />
            ))}
            {[110, 230, 350, 470, 590, 710, 830].map((x) => (
              <line key={x} x1={x} y1="128" x2={x} y2="192" />
            ))}
          </g>
          {/* teal banners with gold trim */}
          {[80, 820].map((x) => (
            <g key={x}>
              <path d={`M ${x - 24} 60 L ${x + 24} 60 L ${x + 24} 150 L ${x} 132 L ${x - 24} 150 Z`} fill="#00695C" stroke="#004D40" strokeWidth="3.5" />
              <rect x={x - 27} y="55" width="54" height="10" rx="4" fill="#C9A227" />
              <circle cx={x} cy={98} r="7" fill="none" stroke="#FFD154" strokeWidth="2.6" />
            </g>
          ))}
          {/* dragon shadows cast onto clear wall spots (feature-accurate silhouettes) */}
          {DRAGONS.map((d, i) => (
            <g
              key={`sh${i}`}
              transform={`translate(${[215, 640, 745][i]} 90) scale(0.62)`}
              style={{
                opacity: shadowShown(i) ? 0.85 : 0,
                transition: "opacity .45s ease",
                filter: locked && i === 1 ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : undefined,
              }}
            >
              <DragonArt variant={d.variant} body={d.body} dark={d.dark} belly={d.belly} silhouette />
            </g>
          ))}
          {/* parchment scroll showing the TRUE dragon silhouette */}
          <g transform="translate(450 92)">
            <rect x="-64" y="-44" width="128" height="88" rx="10" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="5" />
            <rect x="-77" y="-50" width="14" height="100" rx="7" fill="#E8D9A8" stroke="#C9B48A" strokeWidth="3" />
            <rect x="63" y="-50" width="14" height="100" rx="7" fill="#E8D9A8" stroke="#C9B48A" strokeWidth="3" />
            <path d="M -52 -32 h 20 M -52 -24 h 14" stroke="#C9B48A" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 22 32 h 24 M 14 40 h 30" stroke="#C9B48A" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 4" />
            <g transform="translate(0 -4) scale(0.58)">
              <DragonArt variant={1} body="#3A4A55" dark="#3A4A55" belly="#3A4A55" silhouette />
            </g>
          </g>
          {/* floor */}
          <rect x="0" y="340" width="900" height="120" fill="#35544C" />
          <rect x="0" y="340" width="900" height="8" fill="#2A463F" />
          {[150, 450, 750].map((x) => (
            <line key={x} x1={x - 70} y1="394" x2={x + 70} y2="394" stroke="#2C4A42" strokeWidth="3.5" />
          ))}
          {/* pedestals */}
          {DRAGONS.map((d, i) => (
            <g key={`pd${i}`}>
              <ellipse cx={d.x} cy={334} rx={54} ry={10} fill="#22383C" opacity="0.7" />
              <rect x={d.x - 42} y={300} width={84} height={34} rx={9} fill="#5D6B60" stroke="#46534A" strokeWidth="4" />
              <ellipse cx={d.x} cy={300} rx={42} ry={9} fill="#6E7D6E" stroke="#46534A" strokeWidth="4" />
              <rect x={d.x - 42} y={314} width={84} height={5} fill="#4E5B50" opacity="0.6" />
            </g>
          ))}
        </svg>
      </div>

      {/* invisible dragon drop zones */}
      {DRAGONS.map((d, i) => (
        <div
          key={`z${i}`}
          ref={(el) => {
            zoneRefs.current[i] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(d.x)}%`, top: `${pctY(d.y)}%`, width: "15%", height: "42%", transform: "translate(-50%, -50%)", zIndex: 4 }}
          aria-hidden
        />
      ))}

      {/* tappable dragons */}
      {DRAGONS.map((d, i) => (
        <button
          key={`d${i}`}
          type="button"
          aria-label={fa ? "اژدها" : "dragon"}
          disabled={solved || done}
          onClick={() => tapDragon(i)}
          className="absolute border-none bg-transparent p-0"
          style={{
            left: `${pctX(d.x)}%`,
            top: `${pctY(d.y)}%`,
            width: "12.5%",
            minWidth: 92,
            transform: "translate(-50%, -50%)",
            zIndex: 10,
            cursor: solved || done ? "default" : "pointer",
            filter: (locked && i === 1) || (i === 1 && hlTrueDragon) ? "drop-shadow(0 0 14px #FFD154)" : undefined,
          }}
        >
          <svg
            key={wobbleIdx === i ? wobbleT : `s${i}`}
            viewBox="-62 -62 124 124"
            className="block w-full"
            style={{ animation: wobbleIdx === i ? "wobble .55s ease-in-out" : undefined, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }}
            aria-hidden
          >
            <DragonArt variant={d.variant} body={d.body} dark={d.dark} belly={d.belly} awake={i === 1 && awake} />
          </svg>
        </button>
      ))}

      {/* the draggable torch */}
      <div className="absolute" style={{ left: `${pctX(112)}%`, top: `${pctY(392)}%`, width: "8.5%", minWidth: 62, transform: "translate(-50%, -50%)", zIndex: drag.dragging ? 50 : 9 }}>
        <button
          type="button"
          ref={torchRef}
          {...(solved || done ? {} : drag.bind)}
          aria-label={fa ? "مشعل" : "torch"}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            transition: drag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: drag.dragging ? "grabbing" : "grab",
            filter: hlTorch ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 80 90" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }} aria-hidden>
            <ellipse cx="40" cy="86" rx="11" ry="3" fill="#000000" opacity="0.18" />
            <line x1="40" y1="82" x2="40" y2="34" stroke="#6D4C41" strokeWidth="9" strokeLinecap="round" />
            <line x1="40" y1="82" x2="40" y2="34" stroke="#8D6E63" strokeWidth="4" strokeLinecap="round" />
            <rect x="32" y="30" width="16" height="11" rx="3.5" fill="#5D4037" stroke="#4E342E" strokeWidth="2.5" />
            <g transform="translate(40 21)">
              <circle r="21" fill="#FFD154" opacity="0.22" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
              <g style={{ animation: "breathe 1.2s ease-in-out infinite" }}>
                <path d="M 0 -16 Q 10 -6 7 4 Q 4 11 0 11 Q -4 11 -7 4 Q -10 -6 0 -16 Z" fill="#FFB74D" stroke="#E65100" strokeWidth="2.5" />
                <path d="M 0 -7 Q 4.5 -1 2.5 5 Q 1 8 0 8 Q -1 8 -2.5 5 Q -4.5 -1 0 -7 Z" fill="#FFE082" />
              </g>
            </g>
          </svg>
        </button>
      </div>

      {/* caption + hint line */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "اژدهای واقعی پیدا شد!"
              : "The true dragon is found!"
            : fa
              ? "کدام اژدها واقعی است؟ با نقشهٔ روی دیوار مقایسه کن!"
              : "Which dragon is the real one? Compare with the parchment!"}
        </p>
        {!done && (
          <p className="mt-0.5 text-center text-[10px] font-bold text-[#BFE3DA]" style={{ textShadow: "0 1px 3px rgba(0,0,0,.5)" }}>
            {fa ? "مشعل را نزدیک اژدهاها ببر تا سایه‌شان را ببینی" : "Carry the torch near the dragons to see their shadows"}
          </p>
        )}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "اژدهای واقعی پیدا شد! 🐉✨" : "The true dragon is found! 🐉✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* cute flat dragon; variants: 0 = straight spiky tail + round wings,
   1 = curled tail + pointy wings (the TRUE one), 2 = short tail + droopy wings */
function DragonArt({
  variant,
  body,
  dark,
  belly,
  awake = false,
  silhouette = false,
}: {
  variant: DragonVariant;
  body: string;
  dark: string;
  belly: string;
  awake?: boolean;
  silhouette?: boolean;
}) {
  const cB = silhouette ? "#242F3B" : body;
  const cD = silhouette ? "#242F3B" : dark;
  const cBe = silhouette ? "#242F3B" : belly;
  const sw = silhouette ? 0 : 4;
  return (
    <g>
      {/* wings (behind the body) */}
      {variant === 0 && (
        <g>
          <circle cx="-34" cy="-26" r="14" fill={cB} stroke={cD} strokeWidth={sw} />
          <circle cx="-48" cy="-14" r="9" fill={cB} stroke={cD} strokeWidth={sw} />
          <circle cx="34" cy="-26" r="14" fill={cB} stroke={cD} strokeWidth={sw} />
          <circle cx="48" cy="-14" r="9" fill={cB} stroke={cD} strokeWidth={sw} />
        </g>
      )}
      {variant === 1 && (
        <g>
          <path d="M -24 -14 L -56 -46 L -44 -16 L -58 -8 L -24 2 Z" fill={cB} stroke={cD} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M 24 -14 L 56 -46 L 44 -16 L 58 -8 L 24 2 Z" fill={cB} stroke={cD} strokeWidth={sw} strokeLinejoin="round" />
        </g>
      )}
      {variant === 2 && (
        <g>
          <path d="M -24 -14 Q -50 -34 -54 -10 Q -52 6 -28 0 Z" fill={cB} stroke={cD} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M 24 -14 Q 50 -34 54 -10 Q 52 6 28 0 Z" fill={cB} stroke={cD} strokeWidth={sw} strokeLinejoin="round" />
        </g>
      )}
      {/* tail */}
      {variant === 0 && (
        <g>
          <path d="M -20 16 L -42 26 L -58 34" stroke={cD} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M -36 14 l -3 -10 l 9 4 Z" fill={cB} stroke={cD} strokeWidth={silhouette ? 0 : 2.5} strokeLinejoin="round" />
          <path d="M -50 23 l -4 -9 l 9 3 Z" fill={cB} stroke={cD} strokeWidth={silhouette ? 0 : 2.5} strokeLinejoin="round" />
        </g>
      )}
      {variant === 1 && <path d="M -20 16 Q -50 24 -52 4 Q -53 -10 -40 -10 Q -30 -10 -33 0" stroke={cD} strokeWidth="10" strokeLinecap="round" fill="none" />}
      {variant === 2 && <ellipse cx="-28" cy="20" rx="10" ry="8" fill={cB} stroke={cD} strokeWidth={sw} />}
      {/* body + belly */}
      <ellipse cx="0" cy="10" rx="26" ry="21" fill={cB} stroke={cD} strokeWidth={sw} />
      <ellipse cx="0" cy="17" rx="14" ry="10" fill={cBe} />
      {/* head */}
      <circle cx="0" cy="-20" r="17" fill={cB} stroke={cD} strokeWidth={sw} />
      {/* horns */}
      <path d="M -8 -33 L -12 -45 L -3 -36 Z" fill={cBe} stroke={cD} strokeWidth={silhouette ? 0 : 2.5} strokeLinejoin="round" />
      <path d="M 8 -33 L 12 -45 L 3 -36 Z" fill={cBe} stroke={cD} strokeWidth={silhouette ? 0 : 2.5} strokeLinejoin="round" />
      {/* snout */}
      <ellipse cx="11" cy="-15" rx="9" ry="6.5" fill={cB} stroke={cD} strokeWidth={silhouette ? 0 : 3} />
      {!silhouette && <circle cx="14" cy="-16" r="1.5" fill={cD} />}
      {/* sleeping face */}
      {!silhouette && !awake && (
        <g>
          <path d="M -10 -24 Q -6 -20 -2 -24" stroke={cD} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M 1 -24 Q 5 -20 9 -24" stroke={cD} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* awake face */}
      {!silhouette && awake && (
        <g>
          <circle cx="-6" cy="-24" r="4.4" fill="#FFFFFF" stroke={cD} strokeWidth="2" />
          <circle cx="5" cy="-24" r="4.4" fill="#FFFFFF" stroke={cD} strokeWidth="2" />
          <circle cx="-5.4" cy="-23.4" r="2" fill="#263238" />
          <circle cx="5.6" cy="-23.4" r="2" fill="#263238" />
          <path d="M -2 -10 Q 3 -6 8 -9" stroke={cD} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="-14" cy="-14" r="3.4" fill="#F8BBD0" opacity="0.6" />
          <circle cx="21" cy="-9" r="3" fill="#F8BBD0" opacity="0.6" />
        </g>
      )}
      {/* awake heart-flame */}
      {!silhouette && awake && (
        <g transform="translate(26 -22)" style={{ animation: "breathe 1.1s ease-in-out infinite" }}>
          <path d="M 0 5 Q -6 -1 -4.5 -6 Q -3 -10 0 -7 Q 3 -10 4.5 -6 Q 6 -1 0 5 Z" fill="#FF8FAB" stroke="#E91E63" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}
