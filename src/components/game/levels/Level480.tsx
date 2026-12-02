"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Constellation Code («رمز صورت فلکی»). DOCX:               */
/* «دروازهٔ زمان به رمز نیاز دارد؛ رمز را از روی ستاره‌ها پیدا کن.» —     */
/* an ancient time gate needs a code: match the mini constellation on   */
/* the guide card (4 numbered stars in a kite/diamond) with the real    */
/* sky stars and tap them in the guide's order 1→2→3→4. Two decoy       */
/* stars do not fit the kite shape.                                     */
/* Mechanic: Star-Order Pattern Entry (hard).                           */
/* SCENE: deep violet night sky (#1E1633); ancient gate at (120,230)    */
/* with 4 empty gem sockets + lock rune; parchment guide card at        */
/* (330,120); six sky stars: kite stars at (560,180),(720,190),         */
/* (575,320),(715,330) + decoys at (640,250),(480,300).                 */
/* INTERACTION: tap a sky star → correct NEXT star (1,2,3,4) lights up  */
/* with a connecting line that draws in (SVG overlay, dashoffset        */
/* transition), sfx.pop, onProgress(count/4). Decoy or wrong order →    */
/* lines retract, onMistake + throttled toast «ترتیب اشتباه شد؛ از      */
/* ستارهٔ ۱ شروع کن!». After 4 correct → kite glows, gem sockets fill   */
/* amber one by one, gate doors open with light, badge                  */
/* «رمز ستاره‌ای درست بود!» → win.                                      */
/* hintPulse: 1→glow the guide card; 2→glow ONLY the 4 matching stars;  */
/* 3→glow star-1 strongly + guide.                                      */
/* KEY LAYOUT: gate (120,230) w20%; guide (330,120) w22%; line overlay  */
/* spans 2%/2% 96%/82% (pctX/pctY-consistent mapping).                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

/* sky kite stars in tap-order 1..4 + two decoys */
const KITE: [number, number][] = [
  [560, 180],
  [720, 190],
  [575, 320],
  [715, 330],
];
const DECOYS: [number, number][] = [
  [640, 250],
  [480, 300],
];
/* segments: 1-2, 2-3, 3-4 during entry, closing 4-1 on win */
const SEGMENTS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
];

function star5(cx: number, cy: number, ro: number, ri: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

function star4(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* ancient stone gate: arch, pillars, gem sockets, inner door with light */
function GateArt({ gems, open }: { gems: number; open: boolean }) {
  return (
    <svg viewBox="0 0 150 210" className="block h-full w-full" aria-hidden>
      {/* light revealed behind the door */}
      <g opacity={open ? 1 : 0} style={{ transition: "opacity .6s ease .15s" }}>
        <rect x="45" y="70" width="60" height="135" fill="#FFE9A8" />
        <g stroke="#FFF6D8" strokeWidth="4" strokeLinecap="round" opacity="0.85">
          <line x1="75" y1="140" x2="52" y2="86" />
          <line x1="75" y1="140" x2="98" y2="86" />
          <line x1="75" y1="140" x2="48" y2="176" />
          <line x1="75" y1="140" x2="102" y2="176" />
        </g>
        <circle cx="75" cy="140" r="14" fill="#FFFDF0" />
      </g>
      {/* inner door panel, swings open toward the left hinge */}
      <g
        style={{
          transformBox: "fill-box",
          transformOrigin: "left center",
          transform: open ? "scaleX(0.12)" : "scaleX(1)",
          transition: "transform 1s cubic-bezier(.6,0,.4,1)",
        }}
      >
        <rect x="45" y="70" width="60" height="135" rx="6" fill="#C9B18F" stroke="#A08A66" strokeWidth="4" />
        <path d="M 60 72 L 60 203 M 75 72 L 75 203 M 90 72 L 90 203" stroke="#A08A66" strokeWidth="2.5" opacity="0.6" />
        <circle cx="75" cy="122" r="6" fill="#4E342E" />
        <path d="M 75 128 L 71 142 L 79 142 Z" fill="#4E342E" />
      </g>
      {/* pillars + arch */}
      <rect x="8" y="36" width="32" height="164" rx="8" fill="#B99F7B" stroke="#A08A66" strokeWidth="4" />
      <rect x="110" y="36" width="32" height="164" rx="8" fill="#B99F7B" stroke="#A08A66" strokeWidth="4" />
      <path d="M 8 48 Q 75 -8 142 48 L 142 72 Q 75 24 8 72 Z" fill="#B99F7B" stroke="#A08A66" strokeWidth="4" strokeLinejoin="round" />
      {/* lock rune on the arch keystone */}
      <circle cx="75" cy="26" r="6.5" fill="#4E342E" />
      <path d="M 75 32 L 71 44 L 79 44 Z" fill="#4E342E" />
      {/* four gem sockets */}
      {[0, 1, 2, 3].map((i) => {
        const filled = gems > i;
        return (
          <circle
            key={`sk${i}`}
            cx={53 + i * 15}
            cy={57}
            r={7}
            fill={filled ? "#FFD154" : "#2A2140"}
            stroke="#6B5A3A"
            strokeWidth="2.5"
            style={filled ? { filter: "drop-shadow(0 0 6px #FFD154)", animation: "l480-gempop .4s ease both" } : undefined}
          />
        );
      })}
      {/* base steps */}
      <rect x="2" y="196" width="146" height="12" rx="5" fill="#C9B18F" stroke="#A08A66" strokeWidth="3.5" />
    </svg>
  );
}

/* parchment guide card: mini kite constellation with numbered stars */
function GuideArt({ guideNums }: { guideNums: string[] }) {
  const pts: [number, number][] = [
    [40.7, 19.5],
    [140, 25.7],
    [50, 106.3],
    [136.9, 112.5],
  ];
  return (
    <svg viewBox="0 0 190 140" className="block h-full w-full" aria-hidden>
      {/* thin connecting lines: 1-2, 2-4, 4-3, 3-1 */}
      {[ [0, 1], [1, 3], [3, 2], [2, 0] ].map(([a, b], i) => (
        <line key={`gl${i}`} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke="#B79ACE" strokeWidth="2.5" opacity="0.8" />
      ))}
      {/* tiny deco sparkles */}
      <path d={star4(95, 62, 5)} fill="#E8D9B0" opacity="0.9" />
      <path d={star4(158, 70, 4)} fill="#E8D9B0" opacity="0.7" />
      {/* numbered stars */}
      {pts.map(([px, py], i) => (
        <g key={`gs${i}`}>
          <circle cx={px} cy={py} r="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <text x={px} y={py + 4.5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#6B4A00">
            {guideNums[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Level480({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [count, setCount] = useState(() => (solved ? 4 : 0));
  const [gems, setGems] = useState(() => (solved ? 4 : 0));
  const [doorOpen, setDoorOpen] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    [1, 2, 3, 4].forEach((g, gi) => {
      timers.current.push(
        window.setTimeout(() => {
          setGems(g);
          sfx.coin();
        }, 150 + gi * 250),
      );
    });
    timers.current.push(
      window.setTimeout(() => {
        setDoorOpen(true);
        sfx.whoosh();
      }, 1000),
    );
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function tapStar(order: number) {
    if (solved || celebrate || winRef.current) return;
    if (order === count + 1) {
      const n = count + 1;
      setCount(n);
      sfx.pop();
      if (n >= 4) winSequence();
      else onProgress(n / 4);
    } else {
      if (count > 0) setCount(0);
      wrong({ fa: "ترتیب اشتباه شد؛ از ستارهٔ ۱ شروع کن!", en: "Wrong order; start again from star 1!" });
    }
  }

  const frozen = solved || celebrate;
  const hlGuide = (hintPulse === 1 || hintPulse >= 3) && !frozen;
  const hlKite = hintPulse === 2 && !frozen;
  const hlStar1 = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#1E1633">
      <style>{`
        @keyframes l480-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l480-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l480-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
        @keyframes l480-gempop { 0% { transform: scale(.3); } 70% { transform: scale(1.35); } 100% { transform: scale(1); } }
        @keyframes l480-twinkle { 0% { opacity: .3; transform: scale(.8); } 100% { opacity: .95; transform: scale(1.1); } }
      `}</style>

      {/* night sky scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1E1633" stroke="#5A4A85" strokeWidth="7" />
          <ellipse cx="640" cy="250" rx="215" ry="150" fill="#2A2148" opacity="0.5" />
          {(
            [
              [210, 80, 4],
              [320, 300, 4],
              [420, 70, 3],
              [460, 380, 4],
              [770, 90, 4],
              [840, 210, 3],
              [760, 400, 4],
              [180, 200, 3],
              [250, 400, 3],
              [860, 330, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#E5D7F5" style={{ animation: `l480-twinkle ${1.5 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* constellation line overlay — same 2%/2% · 96%/82% mapping as pctX/pctY */}
      <svg
        viewBox="0 0 900 460"
        preserveAspectRatio="none"
        className="pointer-events-none absolute"
        aria-hidden
        style={{ left: "2%", top: "2%", width: "96%", height: "82%", zIndex: 8 }}
      >
        {SEGMENTS.map(([a, b], k) => {
          const drawn = k < 3 ? count >= k + 2 : celebrate;
          const len = Math.hypot(KITE[b][0] - KITE[a][0], KITE[b][1] - KITE[a][1]);
          return (
            <line
              key={`seg${k}`}
              x1={KITE[a][0]}
              y1={KITE[a][1]}
              x2={KITE[b][0]}
              y2={KITE[b][1]}
              stroke="#FFD154"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.95"
              style={{
                strokeDasharray: len,
                strokeDashoffset: drawn ? 0 : len,
                transition: "stroke-dashoffset .5s ease",
                filter: "drop-shadow(0 0 4px rgba(255,209,84,.75))",
              }}
            />
          );
        })}
      </svg>

      {/* ancient time gate */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "دروازهٔ زمان" : "time gate"}
        style={{
          left: `${pctX(120)}%`,
          top: `${pctY(230)}%`,
          width: "20%",
          minWidth: 128,
          aspectRatio: "150 / 210",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          filter: doorOpen ? "drop-shadow(0 0 14px rgba(255,233,168,.75))" : "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
        }}
      >
        <GateArt gems={gems} open={doorOpen} />
      </div>

      {/* parchment guide card */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "تصویر راهنما" : "guide card"}
        style={{
          left: `${pctX(330)}%`,
          top: `${pctY(120)}%`,
          width: "22%",
          minWidth: 158,
          aspectRatio: "190 / 158",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          animation: hlGuide ? `l480-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", background: "#FFF8E7", border: "3px solid #C9A227", borderRadius: 16, padding: "4px 6px 2px", boxShadow: "0 4px 8px rgba(0,0,0,.3)" }}>
          <p className="m-0 text-center text-[10px] font-black text-[#8A6A1E]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "راهنما" : "Guide"}
          </p>
          <div style={{ width: "100%", height: "82%", animation: hlGuide ? `l480-pulse 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <GuideArt guideNums={[num(1, lang), num(2, lang), num(3, lang), num(4, lang)]} />
          </div>
        </div>
      </div>

      {/* six sky stars: four kite stars (tap-order 1..4) + two decoys */}
      {[
        ...KITE.map((p, i) => ({ x: p[0], y: p[1], order: i + 1, kite: true })),
        ...DECOYS.map((p) => ({ x: p[0], y: p[1], order: 0, kite: false })),
      ].map((s, si) => {
        const lit = s.kite && count >= s.order;
        const hlStar = (hlKite && s.kite) || (hlStar1 && s.order === 1);
        return (
          <div
            key={`sky${si}`}
            className="absolute"
            role="button"
            aria-label={fa ? "ستارهٔ آسمان" : "sky star"}
            onClick={() => tapStar(s.order)}
            style={{
              left: `${pctX(s.x)}%`,
              top: `${pctY(s.y)}%`,
              width: "7.5%",
              minWidth: 54,
              aspectRatio: "1 / 1",
              transform: lit ? "translate(-50%, -50%) scale(1.18)" : "translate(-50%, -50%)",
              transition: "transform .25s ease",
              zIndex: 20,
              cursor: frozen ? "default" : "pointer",
              filter: lit ? "drop-shadow(0 0 12px rgba(255,209,84,.9))" : "drop-shadow(0 2px 4px rgba(0,0,0,.3))",
              animation: hlStar ? (s.order === 1 && hlStar1 ? `l480-glow 1.2s ease-in-out ${hintPulse}` : `l480-hint 1.1s ease-in-out ${hintPulse}`) : undefined,
            }}
          >
            <svg viewBox="0 0 60 60" className="block h-full w-full" aria-hidden>
              <path d={star5(30, 31, 23, 10.5)} fill={lit ? "#FFD154" : "#CBB8E8"} stroke={lit ? "#D9A32A" : "#9C86C2"} strokeWidth="3" strokeLinejoin="round" />
              <circle cx="24" cy="29" r="2.6" fill="#4E342E" />
              <circle cx="36" cy="29" r="2.6" fill="#4E342E" />
              <path d="M 26 37 Q 30 41 34 37" fill="none" stroke="#4E342E" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="19" cy="34" r="2.4" fill="#E86A8A" opacity="0.5" />
              <circle cx="41" cy="34" r="2.4" fill="#E86A8A" opacity="0.5" />
            </svg>
            {/* order badge appears once the star is lit */}
            {lit && (
              <div className="absolute" style={{ right: "-10%", top: "-16%", width: "42%", minWidth: 20, aspectRatio: "1 / 1", borderRadius: "50%", background: "#FFFDF5", border: "2.5px solid #D9A32A", display: "flex", alignItems: "center", justifyContent: "center", animation: "pop-in .3s ease both" }}>
                <span className="text-[10px] font-black text-[#6B4A00]">{num(s.order, lang)}</span>
              </div>
            )}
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#CBB8E8]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "صورت فلکی را با تصویر راهنما تطبیق دادم و ترتیب ستاره‌ها را وارد کردم."
              : "I matched the constellation with the guide and entered the star order."
            : fa
              ? "دروازهٔ زمان به رمز نیاز دارد؛ رمز را از روی ستاره‌ها پیدا کن."
              : "The time gate needs a code; find it in the stars."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رمز ستاره‌ای درست بود!" : "The star code was right!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
