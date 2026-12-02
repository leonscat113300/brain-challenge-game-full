"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Space Bridge («پل فضایی»). DOCX:                         */
/* «شخصیت باید از شکاف فضایی عبور کند.» — drop the two ringed plank      */
/* pieces into their color-matched slots to bridge the rift, then the   */
/* character hops across. Mechanic: Rift Bridge Two-Piece Drag (special)*/
/* SCENE: ground left (x<330) and right (x>570) with a glowing space    */
/* rift between (sparkling crack, x 330..570). Cute astronaut stands    */
/* left (160,300, w 12%). Two floating bridge pieces in the top         */
/* corners: pieceA purple-ringed (700,110, w 15%), pieceB green-ringed  */
/* (200,110, w 15%). Two drop slots inside the rift: left GREEN dashed  */
/* (390,345, w 16%), right PURPLE dashed (510,345, w 16%).              */
/* INTERACTION: drag a piece onto its matching-color slot               */
/* (overElement(pieceRef, slotRef, 14) + color check) → snap in,        */
/* sfx.click, onProgress(placed/2). Wrong-color slot → bounce back +    */
/* mistake. Elsewhere → silent snap back. Both placed → planks connect, */
/* rift seals with light, character auto-walks 160→450→740 with click   */
/* hops, badge «پل کامل شد! 🌈» + confetti → win.                        */
/* MISTAKE PATHS: wrong-color slot drop (rate-limited).                 */
/* hintPulse: the two pieces until the first drag, then empty slots.    */
/* KEY LAYOUT: rift 330..570; slots (390,345)/(510,345); pieces         */
/* (700,110)/(200,110); character (160,300).                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const GREEN = "#66BB6A";
const PURPLE = "#7E57C2";

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute flat astronaut */
function AstronautArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* backpack */}
      <rect x="22" y="76" width="14" height="34" rx="6" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" />
      {/* helmet */}
      <circle cx="55" cy="42" r="27" fill="#FFFDF5" stroke="#B0BEC5" strokeWidth="4" />
      <circle cx="55" cy="45" r="16" fill="#90CAF9" stroke="#547AA3" strokeWidth="3" />
      <circle cx="49" cy="40" r="4.5" fill="#D6E9FB" />
      {/* body */}
      <rect x="34" y="72" width="42" height="52" rx="15" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3.5" />
      <rect x="47" y="84" width="16" height="12" rx="4" fill="#C62828" />
      <circle cx="51" cy="90" r="1.8" fill="#FFD154" />
      <circle cx="59" cy="90" r="1.8" fill="#FFD154" />
      {/* gloves */}
      <circle cx="26" cy="98" r="7" fill="#FFFDF5" stroke="#B0BEC5" strokeWidth="3" />
      <circle cx="84" cy="98" r="7" fill="#FFFDF5" stroke="#B0BEC5" strokeWidth="3" />
      {/* boots */}
      <rect x="40" y="126" width="13" height="16" rx="5" fill="#78909C" />
      <rect x="58" y="126" width="13" height="16" rx="5" fill="#78909C" />
    </svg>
  );
}

/* ringed bridge plank (ring = color code) */
function PlankArt({ ring }: { ring: string }) {
  return (
    <svg viewBox="0 0 150 34" className="block h-full w-full" aria-hidden>
      <rect x="12" y="5" width="126" height="24" rx="11" fill="#FFE082" stroke={ring} strokeWidth="6" />
      <circle cx="26" cy="17" r="4" fill={ring} />
      <circle cx="124" cy="17" r="4" fill={ring} />
      <line x1="46" y1="17" x2="104" y2="17" stroke={ring} strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

/* dashed drop slot outline */
function SlotArt({ ring, filled }: { ring: string; filled: boolean }) {
  return (
    <svg viewBox="0 0 150 44" className="block h-full w-full" aria-hidden>
      <rect x="12" y="10" width="126" height="24" rx="11" fill={ring} opacity={filled ? 0.25 : 0.1} style={{ transition: "opacity .4s ease" }} />
      <rect x="12" y="10" width="126" height="24" rx="11" fill="none" stroke={ring} strokeWidth="3.5" strokeDasharray={filled ? undefined : "9 7"} opacity={filled ? 0.9 : 0.75} style={{ transition: "opacity .4s ease" }} />
      {!filled && (
        <>
          <path d="M 20 22 L 30 22 M 26 18 L 30 22 L 26 26" fill="none" stroke={ring} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 130 22 L 120 22 M 124 18 L 120 22 L 124 26" fill="none" stroke={ring} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export default function Level462({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  /* piece 0 = purple ring → right (purple) slot; piece 1 = green ring → left (green) slot */
  const [bases, setBases] = useState<[number, number][]>(() =>
    solved
      ? [
          [510, 345],
          [390, 345],
        ]
      : [
          [700, 110],
          [200, 110],
        ],
  );
  const [placed, setPlaced] = useState<boolean[]>(() => (solved ? [true, true] : [false, false]));
  const [sealed, setSealed] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [charPos, setCharPos] = useState<[number, number]>(() => (solved ? [740, 300] : [160, 300]));
  const [piecesTouched, setPiecesTouched] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const pieceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => setSealed(true), 250));
    timers.current.push(window.setTimeout(() => {
      setCharPos([450, 300]);
      sfx.click();
    }, 700));
    timers.current.push(window.setTimeout(() => {
      setCharPos([740, 300]);
      sfx.click();
    }, 1500));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1200));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1700));
    timers.current.push(window.setTimeout(() => onSolved(), 2200));
  }

  /* shared drop logic — HARD RULE: array refs accessed via .current[i] */
  function endPiece(i: number, everMoved: boolean, api: { reset: () => void }) {
    if (solved || celebrate || placed[i]) {
      api.reset();
      return;
    }
    if (!everMoved) {
      api.reset();
      return;
    }
    setPiecesTouched(true);
    const el = pieceRefs.current[i];
    if (el && overElement(el, slotRefs.current[1 - i], 14)) {
      /* matching color → snap into the matching slot */
      const sx = i === 0 ? 510 : 390; /* piece0 purple → right slot 510, piece1 green → left slot 390 */
      setBases((b) => {
        const nb = [...b];
        nb[i] = [sx, 345];
        return nb;
      });
      const np = [...placed];
      np[i] = true;
      setPlaced(np);
      const count = np.filter(Boolean).length;
      if (count < 2) onProgress(count / 2);
      sfx.click();
      if (count === 2) winSequence();
    } else if (el && overElement(el, slotRefs.current[i], 14)) {
      /* wrong-color slot → bounce back + mistake */
      api.reset();
      wrong({ fa: "رنگ حلقهٔ قطعه با این نیمه جور نیست!", en: "The piece's ring color doesn't match this half!" });
      return;
    }
    api.reset(); /* anywhere else → silent snap back */
  }

  const dragA = useDragMove((d, api) => endPiece(0, d.everMoved, api));
  const dragB = useDragMove((d, api) => endPiece(1, d.everMoved, api));
  const drags = [dragA, dragB];

  const frozen = solved || celebrate;
  const hlPieces = hintPulse > 0 && !frozen && !piecesTouched;
  const hlSlots = hintPulse > 0 && !frozen && piecesTouched;

  const pieceMeta: { ring: string; labelFa: string; labelEn: string }[] = [
    { ring: PURPLE, labelFa: "قطعه با حلقهٔ بنفش", labelEn: "piece with a purple ring" },
    { ring: GREEN, labelFa: "قطعه با حلقهٔ سبز", labelEn: "piece with a green ring" },
  ];
  const slotMeta: { ring: string; labelFa: string; labelEn: string }[] = [
    { ring: GREEN, labelFa: "نیمهٔ سبز شکاف", labelEn: "green half of the rift" },
    { ring: PURPLE, labelFa: "نیمهٔ بنفش شکاف", labelEn: "purple half of the rift" },
  ];

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l462-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l462-glow { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,224,130,.6)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l462-beam { 0%,100% { opacity: .55; } 50% { opacity: .95; } }
        @keyframes l462-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
        @keyframes l462-hop { 0%,100% { transform: translate(-50%, -50%); } 50% { transform: translate(-50%, -62%); } }
      `}</style>

      {/* scenery: grounds, rift, sparkles */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF1F1" stroke="#E8A8A8" strokeWidth="7" />
          {(
            [
              [90, 80, 6],
              [260, 60, 5],
              [470, 96, 4],
              [640, 52, 5],
              [830, 86, 6],
              [40, 200, 5],
              [862, 220, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#F4B3B3" style={{ animation: `l462-twinkle 1.7s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* ground segments with the rift gap between x 330..570 */}
          <rect x="30" y="372" width="300" height="76" rx="18" fill="#F6D9D9" />
          <line x1="48" y1="372" x2="312" y2="372" stroke="#E8A8A8" strokeWidth="5" strokeLinecap="round" />
          <rect x="570" y="372" width="300" height="76" rx="18" fill="#F6D9D9" />
          <line x1="588" y1="372" x2="852" y2="372" stroke="#E8A8A8" strokeWidth="5" strokeLinecap="round" />
          {/* the space rift (dark crack with inner glow) */}
          <path d="M 330 372 L 344 392 L 334 412 L 350 430 L 340 448 L 560 448 L 552 430 L 568 412 L 556 392 L 570 372 Z" fill="#4A1236" stroke="#C62828" strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="450" cy="410" rx="88" ry="24" fill="#CE93D8" opacity={sealed ? 0.15 : 0.4} style={{ transition: "opacity .6s ease" }} />
          {/* rift sparkles */}
          {(
            [
              [352, 386],
              [548, 400],
              [368, 424],
              [536, 430],
              [450, 440],
            ] as [number, number][]
          ).map(([sx, sy], si) => (
            <path key={`rk${si}`} d={star(sx, sy, 5)} fill="#FFD154" opacity={sealed ? 0.25 : 0.9} style={{ animation: `l462-twinkle ${1.2 + si * 0.15}s ease-in-out ${si * 0.2}s infinite alternate` }} />
          ))}
          {/* sealing light beam across the bridge */}
          {sealed && <rect x="330" y="356" width="240" height="18" rx="9" fill="#FFF59D" stroke="#FFD154" strokeWidth="3" style={{ animation: "l462-beam 1.1s ease-in-out infinite" }} />}
        </svg>
      </div>

      {/* drop slots inside the rift */}
      {slotMeta.map((s, si) => (
        <div
          key={si}
          ref={(el) => {
            slotRefs.current[si] = el; /* HARD RULE: .current[si] */
          }}
          className="absolute"
          aria-label={fa ? s.labelFa : s.labelEn}
          style={{
            left: `${pctX(si === 0 ? 390 : 510)}%`,
            top: `${pctY(345)}%`,
            width: "16%",
            minWidth: 118,
            aspectRatio: "150 / 44",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            animation: hlSlots && !placed[si] ? `l462-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <SlotArt ring={s.ring} filled={placed[si]} />
        </div>
      ))}

      {/* cute astronaut character */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(charPos[0])}%`,
          top: `${pctY(charPos[1])}%`,
          width: "12%",
          minWidth: 88,
          aspectRatio: "110 / 150",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          transition: "left .8s ease-in-out, top .8s ease-in-out",
          animation: celebrate && !solved ? "l462-hop .8s ease-in-out" : undefined,
        }}
      >
        <AstronautArt />
      </div>

      {/* the two floating bridge pieces */}
      {pieceMeta.map((p, i) => {
        const d = drags[i];
        const dragging = d.dragging;
        return (
          <div
            key={i}
            className="absolute"
            ref={(el) => {
              pieceRefs.current[i] = el; /* HARD RULE: .current[i] */
            }}
            role="img"
            aria-label={fa ? p.labelFa : p.labelEn}
            {...(frozen || placed[i] ? {} : d.bind)}
            style={{
              touchAction: "none",
              left: `${pctX(bases[i][0])}%`,
              top: `${pctY(bases[i][1])}%`,
              width: placed[i] ? "16%" : "15%",
              minWidth: 108,
              aspectRatio: "150 / 34",
              transform: `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px))`,
              zIndex: dragging ? 30 : 24,
              cursor: frozen || placed[i] ? "default" : dragging ? "grabbing" : "grab",
              transition: dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease, width .4s ease",
              animation: (hlPieces && !placed[i] && !dragging) || placed[i] ? `l462-${placed[i] ? "glow" : "hint"} 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
            }}
          >
            <PlankArt ring={p.ring} />
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "27%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دو قطعه را در جای خود گذاشتم؛ پل فضایی درخشید و شخصیت از شکاف عبور کرد."
              : "I placed both pieces in their slots; the space bridge lit up and the character crossed the rift."
            : fa
              ? "شخصیت باید از شکاف فضایی عبور کند."
              : "The character must cross the space rift."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C62828", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پل کامل شد! 🌈" : "The bridge is complete! 🌈"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${14 + i * 19}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C62828" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
