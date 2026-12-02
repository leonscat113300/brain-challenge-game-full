"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Orbit Order («ترتیب مدارها»). DOCX:                      */
/* «سفینه در مدار اشتباه قرار گرفته است؛ سیاره‌ها را مرتب کن.» — tap      */
/* two cute planets to swap their orbits until badges read 1→4 from     */
/* the nearest ring to the farthest, then the little rocket spirals     */
/* outward along the rings. Mechanic: Tap-Swap Orbit Ordering (medium). */
/* SCENE: cute sun at LEFT (230,230, w 13%); four dashed concentric     */
/* orbit rings radii 90/160/230/300; planets sit at -25° above the      */
/* right horizon of each ring. Initial wrong order: ring-1 holds badge  */
/* ۴, ring-2 badge ۲, ring-3 badge ۱, ring-4 badge ۳. Planet colors:    */
/* 1 terracotta, 2 mint, 3 coral pink, 4 sandy yellow. Right side:      */
/* legend panel (700,130) + small rocket waiting at (700,320).          */
/* INTERACTION: tap planet A → selected (scale + ring highlight); tap   */
/* planet B → swap ring positions (CSS transition on left/top),         */
/* sfx.pop, deselect. Tap same → deselect. After each swap, if badges   */
/* on rings 1→4 equal 1,2,3,4 → rocket flies a spiral arc outward,      */
/* badge «مدارها مرتب شدند! 🚀» → win sequence.                          */
/* onProgress: correct-count/4 after each swap; onProgress(1) in win.   */
/* NO mistake path (swaps always allowed) — onMistake never called.     */
/* hintPulse: 1→glow legend; 2→glow all planet badges; 3→glow ONLY the  */
/* badge-1 planet + pulse ring-1.                                       */
/* KEY LAYOUT: sun (230,230), rings r 90/160/230/300, planets at -25°   */
/* per ring, legend (700,130), rocket (700,320).                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const SUN = { x: 230, y: 230 };
const RING_R = [90, 160, 230, 300];
const ORBIT_ANG = (-25 * Math.PI) / 180;

const ringPos = (ri: number): [number, number] => [SUN.x + RING_R[ri] * Math.cos(ORBIT_ANG), SUN.y + RING_R[ri] * Math.sin(ORBIT_ANG)];

/* badge → planet identity (colors fixed per number) */
const PLANET_META: { n: number; color: string; dark: string; labelFa: string; labelEn: string }[] = [
  { n: 1, color: "#CE7350", dark: "#9E4F33", labelFa: "سیارهٔ شماره ۱", labelEn: "planet number 1" },
  { n: 2, color: "#6FBF8F", dark: "#4C966C", labelFa: "سیارهٔ شماره ۲", labelEn: "planet number 2" },
  { n: 3, color: "#F28C8C", dark: "#C25E5E", labelFa: "سیارهٔ شماره ۳", labelEn: "planet number 3" },
  { n: 4, color: "#E8C36A", dark: "#B8933F", labelFa: "سیارهٔ شماره ۴", labelEn: "planet number 4" },
];

/* cute flat sun with rays + face */
function SunArt() {
  return (
    <svg viewBox="0 0 130 130" className="block h-full w-full" aria-hidden>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1={65 + Math.cos(rad) * 42}
            y1={65 + Math.sin(rad) * 42}
            x2={65 + Math.cos(rad) * 56}
            y2={65 + Math.sin(rad) * 56}
            stroke="#E8A832"
            strokeWidth="7"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="65" cy="65" r="34" fill="#FFD154" stroke="#E8A832" strokeWidth="5" />
      <circle cx="55" cy="60" r="4.5" fill="#8A5A18" />
      <circle cx="75" cy="60" r="4.5" fill="#8A5A18" />
      <path d="M 56 72 Q 65 80 74 72" fill="none" stroke="#8A5A18" strokeWidth="4" strokeLinecap="round" />
      <circle cx="46" cy="70" r="4" fill="#F48FB1" opacity="0.6" />
      <circle cx="84" cy="70" r="4" fill="#F48FB1" opacity="0.6" />
    </svg>
  );
}

/* planet ball with craters, face + circular number badge */
function PlanetArt({ color, dark, badgeText }: { color: string; dark: string; badgeText: string }) {
  return (
    <svg viewBox="0 0 120 112" className="block h-full w-full" aria-hidden>
      <circle cx="60" cy="54" r="42" fill={color} stroke={dark} strokeWidth="5" />
      <circle cx="42" cy="38" r="7" fill={dark} opacity="0.4" />
      <circle cx="76" cy="66" r="9" fill={dark} opacity="0.4" />
      <circle cx="52" cy="78" r="5" fill={dark} opacity="0.35" />
      <path d="M 34 34 Q 42 24 56 22" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
      <circle cx="50" cy="52" r="4.5" fill="#3A2B5F" />
      <circle cx="68" cy="52" r="4.5" fill="#3A2B5F" />
      <path d="M 52 64 Q 60 70 68 64" fill="none" stroke="#3A2B5F" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="94" cy="88" r="17" fill="#FFFDF5" stroke={dark} strokeWidth="4" />
      <text x="94" y="95" textAnchor="middle" fontSize="19" fontWeight="900" fill="#3A2B5F">
        {badgeText}
      </text>
    </svg>
  );
}

/* little rocket with flame */
function RocketArt() {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      <path d="M 45 8 Q 68 34 66 74 L 24 74 Q 22 34 45 8 Z" fill="#FFFDF5" stroke="#8E76B8" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="45" cy="44" r="12" fill="#90CAF9" stroke="#8E76B8" strokeWidth="4" />
      <path d="M 24 62 L 10 92 L 26 84 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 66 62 L 80 92 L 64 84 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 34 74 L 30 96 Q 45 108 60 96 L 56 74 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 38 98 Q 45 116 52 98" fill="#FFD154" opacity="0.9" />
    </svg>
  );
}

export default function Level469({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  /* ringOrder[r] = badge number currently sitting on ring index r (0 = nearest) */
  const [ringOrder, setRingOrder] = useState<number[]>(() => (solved ? [1, 2, 3, 4] : [4, 2, 1, 3]));
  const [selected, setSelected] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1400));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function tapPlanet(b: number) {
    if (solved || celebrate) return;
    if (selected === null) {
      setSelected(b);
      sfx.click();
      return;
    }
    if (selected === b) {
      setSelected(null);
      sfx.click();
      return;
    }
    /* swap the two planets' ring positions */
    const no = [...ringOrder];
    const ia = no.indexOf(selected);
    const ib = no.indexOf(b);
    no[ia] = b;
    no[ib] = selected;
    setRingOrder(no);
    setSelected(null);
    sfx.pop();
    const correct = no.filter((v, idx) => v === idx + 1).length;
    if (correct === 4) winSequence();
    else onProgress(correct / 4);
  }

  const frozen = solved || celebrate;
  const hlLegend = hintPulse === 1 && !frozen;
  const hlAllBadges = hintPulse === 2 && !frozen;
  const hlOnlyOne = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#2A2148">
      <style>{`
        @keyframes l469-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l469-ringp { 0%,100% { opacity: .5; stroke: #B79ACE; } 50% { opacity: 1; stroke: #FFD154; filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l469-rocket {
          0% { transform: translate(-50%, -50%) rotate(14deg); opacity: 1; }
          30% { transform: translate(-120%, -40%) rotate(34deg); opacity: 1; }
          60% { transform: translate(-210%, -120%) rotate(52deg); opacity: 1; }
          100% { transform: translate(-300%, -230%) rotate(70deg); opacity: .85; }
        }
        @keyframes l469-twinkle { 0% { opacity: .3; } 100% { opacity: .95; } }
      `}</style>

      {/* scenery: deep space, orbit rings, stars */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2E66" stroke="#8E76B8" strokeWidth="7" />
          {(
            [
              [420, 70, 5],
              [600, 210, 4],
              [660, 420, 5],
              [380, 400, 4],
              [120, 420, 4],
              [80, 60, 5],
              [850, 60, 4],
              [860, 300, 4],
              [320, 300, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#E5D7F5" style={{ animation: `l469-twinkle ${1.4 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
          {/* four dashed orbit rings around the sun */}
          {RING_R.map((r, ri) => (
            <circle
              key={`rg${ri}`}
              cx={SUN.x}
              cy={SUN.y}
              r={r}
              fill="none"
              stroke="#B79ACE"
              strokeWidth="4"
              strokeDasharray="10 9"
              opacity="0.75"
              style={hlOnlyOne && ri === 0 ? { animation: `l469-ringp 1.1s ease-in-out ${hintPulse}` } : undefined}
            />
          ))}
        </svg>
      </div>

      {/* cute sun */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(SUN.x)}%`, top: `${pctY(SUN.y)}%`, width: "13%", minWidth: 92, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 8 }}>
        <SunArt />
      </div>

      {/* legend panel on the right */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "تابلوی راهنمای ترتیب" : "order legend panel"}
        style={{
          left: `${pctX(700)}%`,
          top: `${pctY(130)}%`,
          width: "26%",
          minWidth: 170,
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          animation: hlLegend ? `l469-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div style={{ background: "#FFFDF5", border: "3px solid #8E76B8", borderRadius: 18, padding: "8px 10px" }}>
          <p className="text-center text-xs font-black text-[#3A2B5F]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "نزدیک ← ۱ · دور ← ۴" : "near ← 1 · far ← 4"}
          </p>
          <div className="mt-1 flex items-center justify-center gap-1.5">
            {PLANET_META.map((m) => (
              <div key={m.n} className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-[#3A2B5F]" style={{ background: m.color, border: `2px solid ${m.dark}` }}>
                {num(m.n, lang)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* the four planets, positioned by their current ring */}
      {PLANET_META.map((m) => {
        const ri = ringOrder.indexOf(m.n);
        const [px, py] = ringPos(ri);
        const isSel = selected === m.n;
        return (
          <div
            key={m.n}
            className="absolute"
            role="button"
            aria-label={fa ? m.labelFa : m.labelEn}
            onClick={() => tapPlanet(m.n)}
            style={{
              left: `${pctX(px)}%`,
              top: `${pctY(py)}%`,
              width: "12%",
              minWidth: 84,
              aspectRatio: "120 / 112",
              transform: isSel ? "translate(-50%, -50%) scale(1.16)" : "translate(-50%, -50%)",
              zIndex: isSel ? 26 : 20,
              cursor: frozen ? "default" : "pointer",
              transition: "left .55s ease, top .55s ease, transform .25s ease",
              animation: hlAllBadges || (hlOnlyOne && m.n === 1) ? `l469-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: isSel ? "drop-shadow(0 0 10px rgba(255,209,84,.9))" : "drop-shadow(0 3px 4px rgba(0,0,0,.25))",
            }}
          >
            <PlanetArt color={m.color} dark={m.dark} badgeText={num(m.n, lang)} />
            {isSel && <div className="pointer-events-none absolute" style={{ inset: "-8%", border: "3px dashed #FFD154", borderRadius: "50%" }} />}
          </div>
        );
      })}

      {/* waiting rocket (flies a spiral arc outward on win) */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(700)}%`,
          top: `${pctY(320)}%`,
          width: "10%",
          minWidth: 72,
          aspectRatio: "90 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 18,
          animation: celebrate && !solved ? "l469-rocket 1.7s ease-in-out forwards" : undefined,
        }}
      >
        <RocketArt />
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#EFE4FA]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "مدارها را با جابه‌جایی جفت‌ها مرتب کردم؛ سفینه از مدار اشتباه بیرون آمد."
              : "I ordered the orbits with tap-swaps; the ship broke free of the wrong lane."
            : fa
              ? "سفینه در مدار اشتباه قرار گرفته است؛ سیاره‌ها را مرتب کن."
              : "The ship is on the wrong orbit; put the planets in order."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مدارها مرتب شدند! 🚀" : "Orbits ordered! 🚀"}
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
