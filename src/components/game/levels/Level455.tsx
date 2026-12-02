"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Planet Orbits («مدار سیاره‌ها»). DOCX:                    */
/* «دروازهٔ فضایی بسته است؛ سه سیاره را در مدار درست قرار بده.» /       */
/* "The space gate is sealed; place the three planets in their proper  */
/* orbits."                                                            */
/* Mechanic: Orbit Ring Size Drag-Sort (medium). Soft red-pink space   */
/* scene on #FBE7E7, world color #C62828.                              */
/* SCENE: space gate top-center (450,150) w 22% with a dormant core;   */
/* THREE concentric dashed orbit rings (viewBox rx 90/150/210) around  */
/* it; three docking pads sitting on each ring's LEFT point — inner    */
/* (360,150) tiny pad, middle (300,150) medium pad, outer (240,150)    */
/* large pad — drawn as size-matching dashed outlines. THREE draggable */
/* planets in the bottom tray (y 380): small red w 9% (x 300), medium  */
/* purple w 13% (x 450), big orange w 17% (x 600); each has its own    */
/* useDragMove instance and its own slot in planetRefs (accessed with  */
/* planetRefs.current[i] — HARD RULE).                                 */
/* INTERACTION: drop a planet on a pad → correct size snaps it to the  */
/* pad (sfx.click, onProgress(placed/3)); wrong size snaps back with   */
/* mistake «اندازهٔ سیاره با این مدار جور نیست!». All 3 placed → the   */
/* gate core lights up with sparkles, badge «دروازه باز شد! 🪐» +      */
/* confetti → onSolved.                                                */
/* MISTAKE PATHS: wrong planet size dropped on a pad.                  */
/* hintPulse: the 3 planets until all are placed, then the gate.       */
/* KEY LAYOUT: gate (450,150) w 22%; pads (360/300/240,150); planets   */
/* (300/450/600,380) w 9%/13%/17%.                                     */
/* DIFFERS from L449/L450 doc-drag: planets have VISUAL SIZES and pads */
/* have size outlines — size matching drives correctness.              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const GATE_X = 450;
const GATE_Y = 150;
const RING_RX = [90, 150, 210];
const PAD_X = [360, 300, 240]; /* left point of each ring */
const PAD_Y = 150;
const PAD_R = [18, 26, 34];
const TRAY_Y = 380;
const PLANET_X = [300, 450, 600];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function PlanetArt({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      {kind === 1 && <ellipse cx="60" cy="62" rx="55" ry="13" fill="none" stroke="#8E6FC1" strokeWidth="4.5" transform="rotate(-16 60 62)" />}
      <circle cx="60" cy="62" r={kind === 2 ? 40 : 38} fill={kind === 0 ? "#F6A6A6" : kind === 1 ? "#B39DDB" : "#FFB74D"} stroke={kind === 0 ? "#D97B7B" : kind === 1 ? "#8E6FC1" : "#E08E2F"} strokeWidth="4.5" />
      {kind === 2 && (
        <path d="M 22 52 Q 60 42 98 52 M 22 74 Q 60 84 98 74" fill="none" stroke="#E08E2F" strokeWidth="5" opacity="0.55" strokeLinecap="round" />
      )}
      {kind === 0 && (
        <>
          <circle cx="44" cy="48" r="6" fill="#E58B8B" />
          <circle cx="74" cy="74" r="5" fill="#E58B8B" />
        </>
      )}
      {kind === 1 && (
        <>
          <circle cx="46" cy="50" r="5.5" fill="#9F85CB" />
          <circle cx="74" cy="76" r="4.5" fill="#9F85CB" />
        </>
      )}
      {kind === 2 && (
        <>
          <circle cx="42" cy="46" r="6.5" fill="#F0A03C" />
          <circle cx="78" cy="76" r="5" fill="#F0A03C" />
        </>
      )}
      {/* cute face */}
      <circle cx={kind === 2 ? 52 : 53} cy="58" r="3" fill="#4E342E" />
      <circle cx={kind === 2 ? 68 : 67} cy="58" r="3" fill="#4E342E" />
      <path d="M 53 68 Q 60 74 67 68" fill="none" stroke="#4E342E" strokeWidth="2.6" strokeLinecap="round" />
      {kind === 1 && (
        <ellipse cx="60" cy="62" rx="55" ry="13" fill="none" stroke="#8E6FC1" strokeWidth="4.5" transform="rotate(-16 60 62)" opacity="0.35" />
      )}
    </svg>
  );
}

export default function Level455({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placed, setPlaced] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  /* HARD RULE: ref arrays are always read as planetRefs.current[i] / padRefs.current[j] */
  const planetRefs = useRef<Array<HTMLDivElement | null>>([]);
  const padRefs = useRef<Array<HTMLDivElement | null>>([]);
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

  function openGate() {
    setGateOpen(true);
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    timers.current.push(
      window.setTimeout(() => {
        setCelebrate(true);
        sfx.chime();
      }, 750)
    );
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  function dropPlanet(i: number, api: { reset: () => void }) {
    if (solved || celebrate || placed[i]) {
      api.reset();
      return;
    }
    /* nearest-center pad match (pads sit close together, so first-match
       would steal drops in the overlap band) */
    let hit = -1;
    let bestD = Infinity;
    for (let j = 0; j < 3; j++) {
      const pl = planetRefs.current[i];
      const pd = padRefs.current[j];
      if (!pl || !pd || placed[j] || !overElement(pl, pd, 12)) continue;
      const a = pl.getBoundingClientRect();
      const b = pd.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        hit = j;
      }
    }
    api.reset();
    if (hit < 0) {
      sfx.whoosh();
      return;
    }
    if (hit !== i) {
      wrong({ fa: "اندازهٔ سیاره با این مدار جور نیست!", en: "The planet's size doesn't fit this orbit!" });
      return;
    }
    const n = [...placed];
    n[i] = true;
    setPlaced(n);
    sfx.click();
    onProgress(n.filter(Boolean).length / 3);
    if (n.every(Boolean)) openGate();
  }

  const drag0 = useDragMove((_d, api) => dropPlanet(0, api));
  const drag1 = useDragMove((_d, api) => dropPlanet(1, api));
  const drag2 = useDragMove((_d, api) => dropPlanet(2, api));
  const drags = [drag0, drag1, drag2];

  const frozen = solved || celebrate;
  const allPlaced = placed.every(Boolean);
  const hlPlanets = hintPulse > 0 && !frozen && !allPlaced;
  const hlGate = hintPulse > 0 && !frozen && allPlaced;

  const planetMeta = [
    { w: "9%", mw: 60, fa: "سیارهٔ کوچک قرمز", en: "small red planet" },
    { w: "13%", mw: 84, fa: "سیارهٔ متوسط بنفش", en: "medium purple planet" },
    { w: "17%", mw: 112, fa: "سیارهٔ بزرگ نارنجی", en: "big orange planet" },
  ];

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l455-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l455-core { 0%,100% { filter: drop-shadow(0 0 5px #FFD154); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l455-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* soft red-pink space scenery + orbit rings */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBE7E7" stroke="#EBA9A9" strokeWidth="7" />
          {/* cute flat stars */}
          {[
            [120, 70],
            [250, 55],
            [700, 60],
            [820, 110],
            [150, 230],
            [840, 260],
            [520, 50],
          ].map(([sx, sy], k) => (
            <path key={`st${k}`} d={star(sx, sy, k % 2 ? 5 : 7)} fill="#F2A6A6" style={k % 2 ? { animation: `l455-twinkle 1.3s ease-in-out ${k * 0.3}s infinite alternate` } : undefined} />
          ))}
          <circle cx="120" cy="330" r="14" fill="#F8C8C8" stroke="#E7A3A3" strokeWidth="3.5" />
          {/* three concentric dashed orbit rings around the gate */}
          {RING_RX.map((rx, k) => (
            <ellipse key={`rg${k}`} cx={GATE_X} cy={GATE_Y} rx={rx} ry={rx * 0.62} fill="none" stroke={["#E5A2A2", "#DE8F8F", "#D67C7C"][k]} strokeWidth="4" strokeDasharray="10 10" opacity="0.7" />
          ))}
          {/* docking pads sitting on each ring's left point, sized by orbit */}
          {PAD_X.map((px, j) => (
            <g key={`pd${j}`}>
              <circle cx={px} cy={PAD_Y} r={PAD_R[j]} fill="#F8D9D9" fillOpacity="0.6" stroke={placed[j] ? "#7CB56B" : "#C62828"} strokeWidth="3.5" strokeDasharray={placed[j] ? undefined : "6 6"} opacity="0.75" />
              <circle cx={px} cy={PAD_Y} r="4" fill={placed[j] ? "#7CB56B" : "#E0A3A3"} />
            </g>
          ))}
          {/* planet tray */}
          <rect x="212" y="336" width="486" height="88" rx="20" fill="#F8D9D9" stroke="#E7B9B9" strokeWidth="4" />
        </svg>
      </div>

      {/* invisible drop pads for hit-testing */}
      {PAD_X.map((px, j) => (
        <div
          key={`pdz${j}`}
          ref={(el) => {
            padRefs.current[j] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(px)}%`, top: `${pctY(PAD_Y)}%`, width: "9%", minWidth: 60, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 6 }}
          aria-hidden
        />
      ))}

      {/* the space gate with its core */}
      <div
        className="absolute"
        style={{ left: `${pctX(GATE_X)}%`, top: `${pctY(GATE_Y)}%`, width: "22%", minWidth: 170, aspectRatio: "190 / 220", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlGate ? `l455-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        aria-hidden
      >
        <svg viewBox="0 0 190 220" className="block h-full w-full">
          {/* glow halo when open */}
          <ellipse cx="95" cy="112" rx="80" ry="94" fill="#FFE082" opacity={gateOpen ? 0.4 : 0} style={{ transition: "opacity .6s ease" }} />
          {/* stone pillars + arch */}
          <rect x="10" y="40" width="36" height="170" rx="10" fill="#BC9C9C" stroke="#8A6B6B" strokeWidth="4" />
          <rect x="144" y="40" width="36" height="170" rx="10" fill="#BC9C9C" stroke="#8A6B6B" strokeWidth="4" />
          <rect x="10" y="26" width="170" height="30" rx="12" fill="#B18F8F" stroke="#8A6B6B" strokeWidth="4" />
          <rect x="30" y="204" width="130" height="12" rx="6" fill="#B18F8F" stroke="#8A6B6B" strokeWidth="3" />
          {/* dark opening */}
          <rect x="46" y="56" width="98" height="148" rx="16" fill="#5A3E3E" />
          {/* twinkling sparkles when open */}
          {(
            [
              [66, 80],
              [124, 100],
              [90, 140],
            ] as [number, number][]
          ).map(([sx, sy], si) => (
            <path key={`sp${si}`} d={star(sx, sy)} fill="#FFD154" opacity={gateOpen ? 1 : 0.25} style={gateOpen ? { animation: `l455-twinkle .9s ease-in-out ${si * 0.25}s infinite alternate` } : undefined} />
          ))}
          {/* the gate core */}
          <circle cx="95" cy="118" r="27" fill={gateOpen ? "#FFD154" : "#B0BEC5"} stroke={gateOpen ? "#C9A227" : "#78909C"} strokeWidth="5" style={gateOpen ? { animation: "l455-core 1.2s ease-in-out infinite" } : undefined} />
          {gateOpen ? (
            <path d="M 95 104 L 99 114 L 110 114 L 101 121 L 104 132 L 95 125 L 86 132 L 89 121 L 80 114 L 91 114 Z" fill="#FFF3C4" />
          ) : (
            <circle cx="95" cy="118" r="9" fill="#90A4AE" />
          )}
        </svg>
      </div>

      {/* the three draggable planets */}
      {PLANET_X.map((tx, i) => {
        const d = drags[i];
        const docked = placed[i];
        return (
          <div
            key={`pl${i}`}
            ref={(el) => {
              planetRefs.current[i] = el;
            }}
            role="img"
            aria-label={fa ? planetMeta[i].fa : planetMeta[i].en}
            {...(docked || frozen ? {} : d.bind)}
            className="absolute"
            style={{
              touchAction: "none",
              left: `${pctX(docked ? PAD_X[i] : tx)}%`,
              top: `${pctY(docked ? PAD_Y : TRAY_Y)}%`,
              width: planetMeta[i].w,
              minWidth: planetMeta[i].mw,
              aspectRatio: "1 / 1",
              transform: `translate(calc(-50% + ${docked ? 0 : d.x}px), calc(-50% + ${docked ? 0 : d.y}px))`,
              zIndex: docked ? 18 : 22,
              cursor: docked || frozen ? "default" : d.dragging ? "grabbing" : "grab",
              transition: d.dragging ? "none" : "left .35s ease, top .35s ease, transform .35s ease",
              animation: hlPlanets && !docked ? `l455-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
            }}
          >
            <PlanetArt kind={i} />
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
              ? "سیاره‌ها را از کوچک به بزرگ در مدارها چیدم؛ دروازهٔ فضایی با درخشش باز شد."
              : "I sorted the planets small-to-big into the orbits; the space gate flared open."
            : fa
              ? "دروازهٔ فضایی بسته است؛ سه سیاره را در مدار درست قرار بده."
              : "The space gate is sealed; place the three planets in their proper orbits."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازه باز شد! 🪐" : "The gate is open! 🪐"}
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
