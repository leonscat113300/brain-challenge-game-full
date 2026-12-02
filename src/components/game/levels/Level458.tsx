"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps, Lang } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Future Gate («دروازهٔ آینده»). DOCX:                     */
/* «کدام دروازه به آینده می‌رود؟» — compare the current room with the   */
/* mini-room portholes on each gate and open the one showing the       */
/* future. Mechanic: Future-State Gate Peek (medium).                  */
/* SCENE: current room panel on the LEFT (180,250, w 30%): potted      */
/* plant, wall clock with year tag 1403 (num()), a leaning broom, a    */
/* small TV. THREE glowing gates on the right (520/650/780, y 250,     */
/* w 16%): each has a round porthole showing a MINI room — gate1 past  */
/* (wilted plant, year 1390, dust), gate2 present (same as current     */
/* room), gate3 FUTURE (lush plant, year 1450, cute sweeping robot,    */
/* sleek TV).                                                          */
/* INTERACTION: tapping gate3 → doors swing open, green glow, robot    */
/* waves, badge + confetti → win. gate1/gate2 → mistake + dim flicker. */
/* Tapping a gate's porthole = tapping the gate (same handler).        */
/* MISTAKE PATHS: gate1 / gate2 taps (rate-limited).                   */
/* hintPulse: the three gate windows keep pulsing until solved.        */
/* KEY LAYOUT: room (180,250) w 30%; gates (520,250)/(650,250)/(780,250)*/
/* w 16% each (viewBox 150x190).                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#C62828"];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* render a year with localized digits (keeps latin colon-free order) */
function yearDigits(year: number, lang: Lang): string {
  return String(year)
    .split("")
    .map((d) => num(Number(d), lang))
    .join("");
}

/* cute flat wall-clock with a year tag */
function ClockWithYear({ year, lang, small }: { year: number; lang: Lang; small?: boolean }) {
  return (
    <g>
      <circle cx="0" cy="0" r={small ? 13 : 20} fill="#FFFDF5" stroke="#8D6E63" strokeWidth={small ? 3 : 4} />
      <line x1="0" y1="0" x2={small ? 8 : 12} y2="0" stroke="#4E342E" strokeWidth={small ? 2.5 : 3.5} strokeLinecap="round" />
      <line x1="0" y1="0" x2="0" y2={small ? -8 : -12} stroke="#4E342E" strokeWidth={small ? 2 : 3} strokeLinecap="round" />
      <circle cx="0" cy="0" r={small ? 1.8 : 2.6} fill="#4E342E" />
      <rect x={small ? -20 : -30} y={small ? 16 : 25} width={small ? 40 : 60} height={small ? 13 : 18} rx={small ? 6 : 8} fill="#FFFDF5" stroke="#C62828" strokeWidth={small ? 2 : 2.5} />
      <text x="0" y={small ? 26.5 : 38.5} textAnchor="middle" fill="#C62828" fontSize={small ? 9 : 13} fontWeight={800} style={{ direction: "ltr" }}>
        {yearDigits(year, lang)}
      </text>
    </g>
  );
}

/* the big "current room" panel on the left */
function RoomPanel({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  return (
    <svg viewBox="0 0 270 170" className="block h-full w-full" aria-hidden>
      <rect x="6" y="6" width="258" height="158" rx="20" fill="#FFF8F2" stroke="#E08A8A" strokeWidth="6" />
      <text x="135" y="27" textAnchor="middle" fill="#C62828" fontSize="13" fontWeight={800}>
        {fa ? "اتاق فعلی" : "current room"}
      </text>
      {/* wall clock with year tag */}
      <g transform="translate(62,66)">
        <ClockWithYear year={1403} lang={lang} />
      </g>
      {/* small potted plant */}
      <g transform="translate(140,118)">
        <path d="M -4 -22 Q -14 -34 -8 -44 Q -2 -36 -1 -24 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
        <path d="M 4 -22 Q 14 -34 8 -44 Q 2 -36 1 -24 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5" />
        <path d="M -20 0 L 20 0 L 14 22 Q 0 26 -14 22 Z" fill="#D98555" stroke="#B06A3B" strokeWidth="3" />
        <rect x="-22" y="-4" width="44" height="9" rx="4" fill="#C97B4C" stroke="#B06A3B" strokeWidth="2.5" />
      </g>
      {/* broom leaning on the right wall */}
      <g transform="translate(206,0)">
        <line x1="0" y1="34" x2="-16" y2="112" stroke="#B0713C" strokeWidth="5" strokeLinecap="round" />
        <path d="M -34 110 L 2 118 L -4 140 L -30 132 Z" fill="#E6C15A" stroke="#B08930" strokeWidth="3" />
        <line x1="-30" y1="122" x2="-6" y2="128" stroke="#B08930" strokeWidth="2" />
        <line x1="-28" y1="129" x2="-8" y2="134" stroke="#B08930" strokeWidth="2" />
      </g>
      {/* small TV */}
      <g transform="translate(215,96)">
        <rect x="-28" y="-4" width="56" height="38" rx="8" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" />
        <rect x="-21" y="3" width="42" height="24" rx="5" fill="#4A5A64" />
        <line x1="-8" y1="38" x2="8" y2="38" stroke="#78909C" strokeWidth="4" strokeLinecap="round" />
        <circle cx="22" cy="-10" r="2.5" fill="#7CB56B" />
      </g>
      {/* floor line */}
      <line x1="14" y1="140" x2="256" y2="140" stroke="#F0C9C0" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/* mini room shown inside a gate porthole — era: 0 past / 1 present / 2 future */
function MiniRoom({ era }: { era: number }) {
  return (
    <g>
      <rect x="-27" y="-20" width="54" height="40" fill={era === 0 ? "#EFE3D8" : era === 1 ? "#FFF6F0" : "#EAF7F0"} />
      <line x1="-27" y1="12" x2="27" y2="12" stroke={era === 0 ? "#C9BBA4" : era === 1 ? "#F0C9C0" : "#B2DFDB"} strokeWidth="2.5" />
      {/* plant: wilted / normal / lush */}
      {era === 0 && (
        <g transform="translate(-10,11)">
          <path d="M -3 0 Q -8 -6 -5 -12 Q -1 -8 0 -2 Z" fill="#A1887F" />
          <path d="M 3 0 Q 9 -4 6 -10 Q 2 -6 1 -2 Z" fill="#8D6E63" />
          <path d="M -6 0 L 6 0 L 4 8 L -4 8 Z" fill="#B08968" stroke="#8D6E63" strokeWidth="1.5" />
        </g>
      )}
      {era === 1 && (
        <g transform="translate(-10,11)">
          <path d="M -2 0 Q -7 -7 -3 -13 Q 0 -8 0 -2 Z" fill="#7CB56B" />
          <path d="M 2 0 Q 7 -7 3 -13 Q 0 -8 0 -2 Z" fill="#7CB56B" />
          <path d="M -6 0 L 6 0 L 4 8 L -4 8 Z" fill="#D98555" stroke="#B06A3B" strokeWidth="1.5" />
        </g>
      )}
      {era === 2 && (
        <g transform="translate(-11,10)">
          <path d="M -2 0 Q -9 -8 -5 -17 Q -1 -10 0 -2 Z" fill="#7CB56B" />
          <path d="M 2 0 Q 9 -8 5 -17 Q 1 -10 0 -2 Z" fill="#8BC34A" />
          <path d="M 0 -2 Q 0 -12 0 -16" fill="none" stroke="#5E9150" strokeWidth="2" strokeLinecap="round" />
          <path d="M -7 0 L 7 0 L 5 9 L -5 9 Z" fill="#D98555" stroke="#B06A3B" strokeWidth="1.5" />
        </g>
      )}
      {/* mini wall clock (year tag lives under the porthole) */}
      <circle cx="12" cy="-10" r="7" fill="#FFFDF5" stroke="#8D6E63" strokeWidth="2" />
      <line x1="12" y1="-10" x2="16" y2="-10" stroke="#4E342E" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="12" y1="-10" x2="12" y2="-14" stroke="#4E342E" strokeWidth="1.4" strokeLinecap="round" />
      {/* dust (past) / TV (present) / robot + sleek TV (future) */}
      {era === 0 && (
        <g fill="#B7A98F">
          <circle cx="-20" cy="6" r="1.6" />
          <circle cx="20" cy="0" r="1.6" />
          <circle cx="16" cy="7" r="1.3" />
          <circle cx="-16" cy="-2" r="1.2" />
        </g>
      )}
      {era === 1 && (
        <g transform="translate(14,6)">
          <rect x="-8" y="-4" width="16" height="9" rx="2.5" fill="#B0BEC5" stroke="#78909C" strokeWidth="1.5" />
          <rect x="-5.5" y="-2.5" width="11" height="6" rx="1.5" fill="#4A5A64" />
        </g>
      )}
      {era === 2 && (
        <g>
          {/* little round robot sweeping */}
          <g transform="translate(15,4)">
            <circle cx="0" cy="0" r="6" fill="#ECEFF1" stroke="#78909C" strokeWidth="1.8" />
            <circle cx="-2.2" cy="-1" r="1.2" fill="#37474F" />
            <circle cx="2.2" cy="-1" r="1.2" fill="#37474F" />
            <path d="M -2 2.4 Q 0 3.8 2 2.4" fill="none" stroke="#37474F" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="0" y1="-6" x2="0" y2="-9" stroke="#78909C" strokeWidth="1.5" />
            <circle cx="0" cy="-10" r="1.6" fill="#FFD154" />
            <line x1="5" y1="3" x2="10" y2="8" stroke="#78909C" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {/* sleek TV */}
          <g transform="translate(-16,4)">
            <rect x="-7" y="-5" width="14" height="7" rx="2" fill="#263238" />
            <line x1="-4" y1="2" x2="-4" y2="6" stroke="#263238" strokeWidth="1.5" />
            <line x1="4" y1="2" x2="4" y2="6" stroke="#263238" strokeWidth="1.5" />
            <circle cx="4.5" cy="-3" r="1" fill="#7CB56B" />
          </g>
        </g>
      )}
    </g>
  );
}

/* one glowing gate with a porthole mini-room */
function Gate({
  era,
  year,
  open,
  flicker,
  hl,
  hintPulse,
  onGate,
  label,
  clipId,
  lang,
}: {
  era: number;
  year: number;
  open: boolean;
  flicker: boolean;
  hl: boolean;
  hintPulse: number;
  onGate: () => void;
  label: string;
  clipId: string;
  lang: Lang;
}) {
  const frame = era === 0 ? "#A1887F" : era === 1 ? "#90A4AE" : "#4DB6AC";
  const frameDark = era === 0 ? "#795548" : era === 1 ? "#607D8B" : "#00897B";
  const isFuture = era === 2;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onGate}
      disabled={open}
      className="absolute block border-0 bg-transparent p-0"
      style={{
        left: `${pctX(era === 0 ? 520 : era === 1 ? 650 : 780)}%`,
        top: `${pctY(250)}%`,
        width: "16%",
        minWidth: 118,
        aspectRatio: "150 / 190",
        transform: "translate(-50%, -50%)",
        zIndex: 12 + era,
        cursor: open ? "default" : "pointer",
        animation: flicker ? "l458-flick .9s ease" : undefined,
      }}
    >
      <svg viewBox="0 0 150 190" className="block h-full w-full" aria-hidden>
        <defs>
          <clipPath id={clipId}>
            <circle cx="75" cy="44" r="25" />
          </clipPath>
        </defs>
        {/* soft aura */}
        <ellipse cx="75" cy="100" rx="66" ry="88" fill={isFuture ? "#B2DFDB" : "#EED9D2"} opacity={open && isFuture ? 0.85 : 0.4} style={{ transition: "opacity .6s ease" }} />
        {/* green glow once the future gate opens */}
        {isFuture && open && <ellipse cx="75" cy="100" rx="62" ry="84" fill="#7CB56B" opacity="0.35" style={{ animation: "l458-glow 1.2s ease-in-out infinite" }} />}
        {/* gate frame */}
        <rect x="16" y="16" width="118" height="164" rx="26" fill={frame} stroke={frameDark} strokeWidth="5" />
        {/* opening behind the doors */}
        <rect x="30" y="76" width="90" height="94" rx="16" fill={isFuture ? "#1F3A33" : "#4E3A3A"} />
        {/* robot waving inside the open future gate */}
        {isFuture && open && (
          <g transform="translate(75,124)">
            <circle cx="0" cy="0" r="15" fill="#ECEFF1" stroke="#78909C" strokeWidth="3" />
            <circle cx="-5.5" cy="-3" r="2.6" fill="#37474F" />
            <circle cx="5.5" cy="-3" r="2.6" fill="#37474F" />
            <path d="M -5 6 Q 0 10 5 6" fill="none" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="0" y1="-15" x2="0" y2="-21" stroke="#78909C" strokeWidth="3" />
            <circle cx="0" cy="-24" r="3.5" fill="#FFD154" />
            <g style={{ transformBox: "fill-box", transformOrigin: "0% 50%", animation: "l458-wave .8s ease-in-out infinite alternate" }}>
              <line x1="14" y1="-4" x2="27" y2="-16" stroke="#78909C" strokeWidth="4" strokeLinecap="round" />
              <circle cx="29" cy="-18" r="3.4" fill="#ECEFF1" stroke="#78909C" strokeWidth="2" />
            </g>
          </g>
        )}
        {/* doors (swing open via scaleX) */}
        <rect x="30" y="76" width="45" height="94" rx="14" fill={frame} stroke={frameDark} strokeWidth="3" opacity={isFuture ? 1 : 0.92} style={{ transformBox: "fill-box", transformOrigin: "left center", transform: open ? "scaleX(0.1)" : "scaleX(1)", transition: "transform .7s ease-in-out" }} />
        <rect x="75" y="76" width="45" height="94" rx="14" fill={frame} stroke={frameDark} strokeWidth="3" opacity={isFuture ? 1 : 0.92} style={{ transformBox: "fill-box", transformOrigin: "right center", transform: open ? "scaleX(0.1)" : "scaleX(1)", transition: "transform .7s ease-in-out" }} />
        {/* porthole window with the mini room */}
        <circle cx="75" cy="44" r="27" fill="#FFFDF5" stroke={frameDark} strokeWidth="5" />
        <g clipPath={`url(#${clipId})`}>
          <g transform="translate(75,44)">
            <MiniRoom era={era} />
          </g>
        </g>
        {/* year tag under the porthole */}
        <text x="75" y="73" textAnchor="middle" fill="#C62828" fontSize="13" fontWeight={800} style={{ direction: "ltr" }}>
          {yearDigits(year, lang)}
        </text>
      </svg>
      {/* hint highlight over the porthole window */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: "50%",
          top: "23%",
          width: "40%",
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          borderRadius: 999,
          animation: hl ? `l458-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      />
    </button>
  );
}

export default function Level458({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flickerGate, setFlickerGate] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1000));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  function tapGate(gi: number) {
    if (solved || celebrate) return;
    if (gi === 2) {
      win();
      return;
    }
    setFlickerGate(gi);
    timers.current.push(window.setTimeout(() => setFlickerGate(null), 950));
    wrong({ fa: "این دروازه به آینده نمی‌رود! به پنجره‌ها دقت کن.", en: "This gate doesn't lead to the future! Look closely at the windows." });
  }

  const frozen = solved || celebrate;
  const openGates = frozen; /* doors open when the future gate is taken */
  const hlWindows = hintPulse > 0 && !solved;

  const gateMeta: { era: number; year: number; x: number; clipId: string; labelFa: string; labelEn: string }[] = [
    { era: 0, year: 1390, x: 520, clipId: "l458clip0", labelFa: "دروازهٔ اول", labelEn: "first gate" },
    { era: 1, year: 1403, x: 650, clipId: "l458clip1", labelFa: "دروازهٔ دوم", labelEn: "second gate" },
    { era: 2, year: 1450, x: 780, clipId: "l458clip2", labelFa: "دروازهٔ سوم", labelEn: "third gate" },
  ];

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l458-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l458-flick { 0%,100% { opacity: 1; } 25% { opacity: .35; } 50% { opacity: .8; } 75% { opacity: .4; } }
        @keyframes l458-glow { 0%,100% { opacity: .25; } 50% { opacity: .55; } }
        @keyframes l458-wave { 0% { transform: rotate(-14deg); } 100% { transform: rotate(22deg); } }
        @keyframes l458-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* cosmic scenery + floor */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF1F1" stroke="#E8A8A8" strokeWidth="7" />
          {/* flat cute stars */}
          {(
            [
              [70, 70, 7],
              [180, 46, 5],
              [420, 60, 6],
              [600, 40, 5],
              [830, 78, 7],
              [860, 200, 5],
              [340, 120, 4],
              [700, 120, 4],
              [60, 180, 5],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#F4B3B3" style={{ animation: `l458-twinkle 1.6s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* floor */}
          <rect x="30" y="336" width="840" height="96" rx="22" fill="#F6D9D9" />
          <line x1="48" y1="336" x2="852" y2="336" stroke="#E8A8A8" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>

      {/* current room panel (left) */}
      <div className="absolute" style={{ left: `${pctX(180)}%`, top: `${pctY(250)}%`, width: "30%", minWidth: 230, aspectRatio: "270 / 170", transform: "translate(-50%, -50%)", zIndex: 10 }}>
        <RoomPanel lang={lang} />
      </div>

      {/* the three gates */}
      {gateMeta.map((g, gi) => (
        <Gate
          key={g.era}
          era={g.era}
          year={g.year}
          open={openGates && g.era === 2}
          flicker={flickerGate === gi}
          hl={hlWindows}
          hintPulse={hintPulse}
          onGate={() => tapGate(gi)}
          label={fa ? g.labelFa : g.labelEn}
          clipId={g.clipId}
          lang={lang}
        />
      ))}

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
              ? "اتاق فعلی را با پنجره‌ها سنجیدم؛ دروازهٔ سوم آینده را نشان می‌داد و باز شد."
              : "I compared the room with the windows; the third gate showed the future and it opened."
            : fa
              ? "کدام دروازه به آینده می‌رود؟"
              : "Which gate leads to the future?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C62828", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "به آینده رسید! 🚀" : "We reached the future! 🚀"}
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
