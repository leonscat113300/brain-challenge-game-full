"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps, Lang } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — Three Lost Clocks («سه ساعت گمشده»). DOCX:                   */
/* «سه ساعت زمان متفاوتی نشان می‌دهند؛ ساعت درست را پیدا کن.» — drag the */
/* clock matching the scanner display (3:00) onto the scanning pad.    */
/* Mechanic: Scanner Clock Trial Drag (medium).                        */
/* SCENE: central scanner pedestal (450,230, w 24%): machine body,     */
/* display showing 3:00 (num()), antenna light, round scanning pad on  */
/* top. Shelf at the bottom with THREE draggable alarm clocks          */
/* (280/450/620, y 385, w 13%): 2:45, 3:00 (correct), 4:10 — analog    */
/* hands + digital tag via num(). Refs array with .current[i].         */
/* INTERACTION: drag a clock onto the pad; drop via                    */
/* overElement(clockRef, padRef, 14): clock2 → green flash, pad ring   */
/* spins, clock docks above the scanner, tags turn green, badge        */
/* «هماهنگ شد! ⏰» + confetti → win. Wrong clock → red buzz, clock      */
/* springs back to its shelf slot, mistake.                            */
/* MISTAKE PATHS: dropping a wrong clock on the scanner.               */
/* hintPulse: display until the first drag, then the clocks.           */
/* KEY LAYOUT: scanner (450,230) w 24%; clocks (280,385)/(450,385)/    */
/* (620,385) w 13%.                                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function timeLabel(h: number, m: number, lang: Lang): string {
  if (lang === "fa") return `${num(h, lang)}:${num(Math.floor(m / 10), lang)}${num(m % 10, lang)}`;
  return `${h}:${m < 10 ? "0" : ""}${m}`;
}

/* alarm clock with analog hands + digital tag */
function ClockArt({ h, m, lang, good }: { h: number; m: number; lang: Lang; good: boolean }) {
  const hourDeg = (h + m / 60) * 30;
  const minDeg = m * 6;
  return (
    <svg viewBox="0 0 110 118" className="block h-full w-full" aria-hidden>
      {/* bells */}
      <circle cx="32" cy="18" r="10" fill="#EF5350" stroke="#B71C1C" strokeWidth="3" />
      <circle cx="78" cy="18" r="10" fill="#EF5350" stroke="#B71C1C" strokeWidth="3" />
      {/* legs */}
      <line x1="38" y1="92" x2="30" y2="104" stroke="#C62828" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="72" y1="92" x2="80" y2="104" stroke="#C62828" strokeWidth="4.5" strokeLinecap="round" />
      {/* body + face */}
      <circle cx="55" cy="58" r="40" fill="#FFB3B3" stroke="#C62828" strokeWidth="4" />
      <circle cx="55" cy="58" r="30" fill="#FFFDF5" stroke="#E0A0A0" strokeWidth="2" />
      {(
        [
          [55, 33],
          [80, 58],
          [55, 83],
          [30, 58],
        ] as [number, number][]
      ).map(([tx, ty], ti) => (
        <circle key={ti} cx={tx} cy={ty} r="2" fill="#C62828" />
      ))}
      {/* hands */}
      <g transform={`rotate(${hourDeg} 55 58)`}>
        <line x1="55" y1="58" x2="55" y2="41" stroke="#4E342E" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g transform={`rotate(${minDeg} 55 58)`}>
        <line x1="55" y1="58" x2="55" y2="36" stroke="#4E342E" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <circle cx="55" cy="58" r="3.5" fill="#C62828" />
      {/* digital tag */}
      <rect x="18" y="100" width="74" height="16" rx="6" fill={good ? "#2E7D32" : "#263238"} style={{ transition: "fill .4s ease" }} />
      <text x="55" y="112" textAnchor="middle" fill={good ? "#FFFDF5" : "#FFD154"} fontSize="11" fontWeight={800} style={{ direction: "ltr" }}>
        {timeLabel(h, m, lang)}
      </text>
    </svg>
  );
}

/* the scanner machine body (display + antenna) */
function ScannerArt({ docked, lang }: { docked: boolean; lang: Lang }) {
  return (
    <svg viewBox="0 0 240 220" className="block h-full w-full" aria-hidden>
      {/* antenna */}
      <line x1="188" y1="72" x2="204" y2="44" stroke="#78909C" strokeWidth="5" strokeLinecap="round" />
      <circle cx="207" cy="39" r="7" fill={docked ? "#7CB56B" : "#FFD154"} stroke="#C9A227" strokeWidth="2.5" style={docked ? { animation: "l461-glow 1s ease-in-out infinite" } : undefined} />
      {/* body */}
      <rect x="48" y="64" width="144" height="118" rx="18" fill="#FFF8F2" stroke="#E08A8A" strokeWidth="5" />
      {/* display screen */}
      <rect x="76" y="98" width="88" height="46" rx="10" fill="#263238" stroke={docked ? "#7CB56B" : "#547AA3"} strokeWidth="3.5" style={{ transition: "stroke .4s ease" }} />
      <text x="120" y="129" textAnchor="middle" fill={docked ? "#7CB56B" : "#FFD154"} fontSize="21" fontWeight={800} style={{ direction: "ltr", transition: "fill .4s ease" }}>
        {timeLabel(3, 0, lang)}
      </text>
      {/* buttons */}
      <circle cx="92" cy="163" r="7" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
      <circle cx="120" cy="163" r="7" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <circle cx="148" cy="163" r="7" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
      {/* pedestal base */}
      <rect x="28" y="182" width="184" height="26" rx="12" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" />
    </svg>
  );
}

export default function Level461({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [bases, setBases] = useState<[number, number][]>(() =>
    solved
      ? [
          [280, 385],
          [450, 108],
          [620, 385],
        ]
      : [
          [280, 385],
          [450, 385],
          [620, 385],
        ],
  );
  const [docked, setDocked] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [touched, setTouched] = useState(() => solved);
  const [buzzKey, setBuzzKey] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const clockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const padRef = useRef<HTMLDivElement | null>(null);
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

  function win() {
    setDocked(true);
    setBases((b) => {
      const nb = [...b];
      nb[1] = [450, 108];
      return nb;
    });
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 500));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(window.setTimeout(() => onSolved(), 1800));
  }

  /* shared drop logic for the three clocks (refs via .current[i]) */
  function endDrag(i: number, everMoved: boolean, api: { reset: () => void }) {
    if (solved || celebrate || docked) {
      api.reset();
      return;
    }
    if (!everMoved) {
      api.reset();
      return;
    }
    setTouched(true);
    const el = clockRefs.current[i]; /* HARD RULE: array ref accessed via .current */
    if (el && overElement(el, padRef, 14)) {
      if (i === 1) {
        win();
      } else {
        setBuzzKey((k) => k + 1);
        wrong({ fa: "نمایشگر ۳:۰۰ را نشان می‌دهد؛ این ساعت جور نیست!", en: "The display shows 3:00; this clock doesn't match!" });
      }
    }
    api.reset(); /* wrong clocks spring back to their shelf slot */
  }

  const drag0 = useDragMove((d, api) => endDrag(0, d.everMoved, api));
  const drag1 = useDragMove((d, api) => endDrag(1, d.everMoved, api));
  const drag2 = useDragMove((d, api) => endDrag(2, d.everMoved, api));
  const drags = [drag0, drag1, drag2];

  const frozen = solved || celebrate;
  const hlDisplay = hintPulse > 0 && !frozen && !touched;
  const hlClocks = hintPulse > 0 && !frozen && touched;

  const clockMeta: { h: number; m: number; labelFa: string; labelEn: string }[] = [
    { h: 2, m: 45, labelFa: "ساعت ۲:۴۵", labelEn: "clock showing 2:45" },
    { h: 3, m: 0, labelFa: "ساعت ۳:۰۰", labelEn: "clock showing 3:00" },
    { h: 4, m: 10, labelFa: "ساعت ۴:۱۰", labelEn: "clock showing 4:10" },
  ];

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l461-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l461-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes l461-glow { 0%,100% { opacity: .6; } 50% { opacity: 1; } }
        @keyframes l461-buzz { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @keyframes l461-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* cosmic scenery + shelf */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF1F1" stroke="#E8A8A8" strokeWidth="7" />
          {(
            [
              [90, 80, 6],
              [250, 52, 5],
              [450, 44, 4],
              [660, 56, 5],
              [838, 92, 6],
              [40, 190, 5],
              [858, 200, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#F4B3B3" style={{ animation: `l461-twinkle 1.7s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* shelf plank with legs */}
          <rect x="150" y="438" width="600" height="14" rx="7" fill="#C97B4C" stroke="#B06A3B" strokeWidth="3" />
          <rect x="176" y="452" width="12" height="4" rx="2" fill="#B06A3B" />
          <rect x="712" y="452" width="12" height="4" rx="2" fill="#B06A3B" />
        </svg>
      </div>

      {/* the scanner (drop target pad + body) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(230)}%`, width: "24%", minWidth: 200, aspectRatio: "240 / 220", transform: "translate(-50%, -50%)", zIndex: 14 }}>
        {/* buzzer/shake wrapper so the base transform is untouched */}
        <div key={`buzz${buzzKey}`} className="absolute inset-0" style={buzzKey > 0 ? { animation: "l461-buzz .65s ease", filter: "drop-shadow(0 0 9px #E57373)" } : undefined}>
          <ScannerArt docked={docked} lang={lang} />
        </div>
        {/* scanning pad (drop target) */}
        <div
          ref={(el) => {
            padRef.current = el;
          }}
          className="absolute"
          style={{ left: "50%", top: "20%", width: "52%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 3 }}
          aria-hidden
        >
          <svg viewBox="0 0 100 100" className="block h-full w-full">
            <circle cx="50" cy="50" r="44" fill="#ECEFF1" stroke="#90A4AE" strokeWidth="4" />
            <circle cx="50" cy="50" r="34" fill="none" stroke={docked ? "#7CB56B" : "#C62828"} strokeWidth="4" strokeDasharray="8 6" style={{ transformBox: "fill-box", transformOrigin: "center", animation: docked ? "l461-spin 1.6s linear infinite" : undefined, transition: "stroke .4s ease" }} />
            <circle cx="50" cy="50" r="22" fill="#FFFDF5" />
            <circle cx="50" cy="50" r="8" fill={docked ? "#7CB56B" : "#F4B3B3"} style={{ transition: "fill .4s ease" }} />
          </svg>
        </div>
      </div>

      {/* the three draggable clocks */}
      {clockMeta.map((c, i) => {
        const d = drags[i];
        const dragging = d.dragging;
        return (
          <div
            key={i}
            className="absolute"
            ref={(el) => {
              clockRefs.current[i] = el; /* HARD RULE: .current[i] */
            }}
            role="img"
            aria-label={fa ? c.labelFa : c.labelEn}
            {...(frozen ? {} : d.bind)}
            style={{
              touchAction: "none",
              left: `${pctX(bases[i][0])}%`,
              top: `${pctY(bases[i][1])}%`,
              width: i === 1 && docked ? "11%" : "13%",
              minWidth: 92,
              aspectRatio: "110 / 118",
              transform: `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px)) scale(${dragging ? 1.08 : 1})`,
              zIndex: dragging ? 30 : 15,
              cursor: frozen ? "default" : dragging ? "grabbing" : "grab",
              transition: dragging ? "width .4s ease" : "transform .35s ease, left .55s ease, top .55s ease, width .4s ease",
              animation: hlClocks && !dragging ? `l461-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
            }}
          >
            <ClockArt h={c.h} m={c.m} lang={lang} good={i === 1 && docked} />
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
              ? "ساعت‌ها را یکی‌یکی آزمایش کردم؛ ساعت وسطی با نمایشگر یکی بود و دروازه فعال شد."
              : "I tested the clocks one by one; the middle one matched the display and the gate powered up."
            : fa
              ? "سه ساعت زمان متفاوتی نشان می‌دهند؛ ساعت درست را پیدا کن."
              : "Three clocks show different times; find the right one."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C62828", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هماهنگ شد! ⏰" : "In sync! ⏰"}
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
