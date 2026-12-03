"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 582 — The Pair Clock («ساعت جفت‌ها»). DOCX (582):              */
/* «یک ساعت ۱۲ عدد دارد؛ مجموع اعداد مقابل هم باید ۱۳ باشد. کدام        */
/* عددها روبه‌روی هم قرار می‌گیرند؟» solution: «جفت‌های ۱ و ۱۲، ۲ و ۱۱، */
/* ۳ و ۱۰ و به همین ترتیب را مشخص کن.»                                 */
/* Mechanic: Clock-Pair Sum-13 Chords (medium).                         */
/* SCENE: clockmaker's wall (#1E2B29 outer, #27403D inner frame with    */
/* #E0A62B border) decorated with three tiny gear silhouettes in the    */
/* corners on slow l582-gear rotations plus a faint pendulum-clock      */
/* silhouette bottom-left (gentle l582-pend swing). MAGIC CLOCK at      */
/* (450,225): face r165 (#FFF7E0 fill, #2A5C5A rim 10px, 12 tick marks  */
/* between the numerals). Its numerals are REARRANGED clockwise from    */
/* the top as ORDER = [12,11,10,9,8,7,1,2,3,4,5,6] — numeral of slot k  */
/* sits at radius 130, angle -90°+k·30°, so every sum-13 pair (12&1,    */
/* 11&2, 10&3, 9&4, 8&5, 7&6) sits DIAMETRICALLY OPPOSITE and is forged */
/* as a glowing gold diameter chord joining its two numbers. Center     */
/* hub: cute sun emblem whose dot pulses every                          */
/* time a pair completes.                                               */
/* INTERACTION: tap a number → select it (gold ring, sfx.tick; tap the  */
/* same one to deselect). A second number whose sum is 13 forges the    */
/* chord (glow filter + l582-draw .45s stroke reveal via pathLength),   */
/* locks both numerals gold (#FFE792 / #E0A62B) with a scale pop +      */
/* sfx.pop, then onProgress(min(.9, pairs/6)). A wrong sum shakes both  */
/* buttons (l582-shake), clears the pick and raises the throttled       */
/* wrong() toast. Numbers already in a pair ignore taps. All six pairs  */
/* → 8 gold rays burst from the hub (l582-rays + burst ring), the sun   */
/* emblem spins (l582-spin) and win() fires.                            */
/* Chips: riddle pill top-center; live counter «جفت‌ها: X از ۶» at the   */
/* top-right; hintPulse targets the «۱۲» number button (l582-hint).     */
/* DIFFERS from L226/277/395/403/409/461/472/493 (clock HANDS and time  */
/* values) and from memory-match: links are pure SUM-VALUE chords on a  */
/* magic rearranged dial — exactly six pairings, each verified by 13.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(0,0,0,.35)" };
const CONFETTI_COLORS = ["#2A5C5A", "#E0A62B", "#FFD154", "#E2EFED"];

const CX = 450;
const CY = 225;
/* compensated ring radii: the scene box stretches the 900×460 viewBox
   (screen x-scale ≈ 0.40, y-scale ≈ 0.65), so an SVG circle renders as a
   tall ellipse. Using rx=210 / ry=133 keeps the number ring CIRCULAR on
   screen (210·0.40 ≈ 133·0.65 ≈ 84px) with even 44px button spacing.     */
const RX_NUM = 210;
const RY_NUM = 133;
const ORDER = [12, 11, 10, 9, 8, 7, 1, 2, 3, 4, 5, 6];
const PAIRS: Array<[number, number]> = [
  [12, 1],
  [11, 2],
  [10, 3],
  [9, 4],
  [8, 5],
  [7, 6],
];

/** Center position of the numeral placed on slot k (0 = top, clockwise). */
function slotPos(slot: number) {
  const rad = ((-90 + slot * 30) * Math.PI) / 180;
  return { x: CX + RX_NUM * Math.cos(rad), y: CY + RY_NUM * Math.sin(rad) };
}
const POS: Record<number, { x: number; y: number }> = {};
ORDER.forEach((v, k) => {
  POS[v] = slotPos(k);
});

const GEARS = [
  { x: 86, y: 78, r: 26, fill: "#33504B", dur: 16, rev: false },
  { x: 838, y: 108, r: 18, fill: "#2E4744", dur: 23, rev: true },
  { x: 836, y: 386, r: 24, fill: "#33504B", dur: 19, rev: false },
];

export default function Level582({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [linked, setLinked] = useState<Array<[number, number]>>(() => (solved ? PAIRS : []));
  const [selected, setSelected] = useState<number | null>(null);
  const [shakePair, setShakePair] = useState<[number, number] | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const linkedVals = new Set<number>(linked.flat());
  const complete = linked.length === 6;

  function tapNumber(v: number) {
    if (frozen) return;
    if (linkedVals.has(v)) return; // already chained → ignore
    if (selected === null) {
      setSelected(v);
      sfx.tick();
      return;
    }
    if (selected === v) {
      setSelected(null);
      sfx.tick();
      return;
    }
    const a = selected;
    if (a + v === 13) {
      const next: Array<[number, number]> = [...linked, [a, v]];
      setLinked(next);
      setSelected(null);
      sfx.pop();
      onProgress(Math.min(0.9, next.length / 6));
      if (next.length === 6) win();
    } else {
      setSelected(null);
      setShakePair([a, v]);
      timers.current.push(window.setTimeout(() => setShakePair(null), 620));
      wrong({ fa: "مجموع این دو ۱۳ نمی‌شود!", en: "These two don't sum to 13!" });
    }
  }

  return (
    <Scene bg="#1E2B29">
      <style>{`
        @keyframes l582-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l582-draw { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
        @keyframes l582-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @keyframes l582-pop { 0% { transform: scale(.5); } 55% { transform: scale(1.22); } 100% { transform: scale(1.06); } }
        @keyframes l582-hub { 0%,100% { transform: scale(1); opacity: .85; } 50% { transform: scale(1.6); opacity: 1; } }
        @keyframes l582-rays { 0% { transform: scale(.12); opacity: 0; } 55% { opacity: 1; } 100% { transform: scale(1); opacity: .92; } }
        @keyframes l582-burst { 0% { transform: scale(.4); opacity: 1; } 100% { transform: scale(3.2); opacity: 0; } }
        @keyframes l582-spin { to { transform: rotate(360deg); } }
        @keyframes l582-gear { to { transform: rotate(360deg); } }
        @keyframes l582-pend { 0%,100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
      `}</style>

      {/* clockmaker's wall + magic clock */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <filter id="l582-chordGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#FFD154" floodOpacity="0.9" />
            </filter>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#27403D" stroke="#E0A62B" strokeWidth="7" />

          {/* corner gear silhouettes (slow rotations) */}
          {GEARS.map((g, gi) => (
            <g
              key={`gear${gi}`}
              style={{ transformOrigin: `${g.x}px ${g.y}px`, animation: `l582-gear ${g.dur}s linear infinite${g.rev ? " reverse" : ""}` }}
            >
              {Array.from({ length: 8 }, (_, ti) => {
                const ta = (ti * 45 * Math.PI) / 180;
                const tx = g.x + Math.cos(ta) * (g.r + g.r * 0.18);
                const ty = g.y + Math.sin(ta) * (g.r + g.r * 0.18);
                return (
                  <rect
                    key={`gt${ti}`}
                    x={tx - g.r * 0.17}
                    y={ty - g.r * 0.17}
                    width={g.r * 0.34}
                    height={g.r * 0.34}
                    rx={g.r * 0.12}
                    fill={g.fill}
                    transform={`rotate(${ti * 45} ${tx} ${ty})`}
                  />
                );
              })}
              <circle cx={g.x} cy={g.y} r={g.r} fill={g.fill} />
              <circle cx={g.x} cy={g.y} r={g.r * 0.45} fill="#27403D" />
            </g>
          ))}

          {/* faint pendulum clock silhouette, bottom-left */}
          <g opacity="0.6">
            <path d="M62,436 L62,252 Q62,222 89,222 Q116,222 116,252 L116,436 Z" fill="#1B2A28" />
            <circle cx="89" cy="258" r="14" fill="#27403D" stroke="#33504B" strokeWidth="3" />
            <line x1="89" y1="258" x2="89" y2="249" stroke="#33504B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="89" y1="258" x2="95" y2="253" stroke="#33504B" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="89" cy="258" r="2.5" fill="#33504B" />
            <g style={{ transformOrigin: "89px 296px", animation: "l582-pend 2.8s ease-in-out infinite" }}>
              <line x1="89" y1="296" x2="89" y2="356" stroke="#33504B" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="89" cy="362" r="9" fill="#33504B" stroke="#1B2A28" strokeWidth="2" />
            </g>
            <rect x="72" y="432" width="34" height="8" rx="3" fill="#33504B" />
          </g>

          {/* magic clock face (compensated ellipse → circle on screen) */}
          <ellipse cx={CX} cy={CY} rx="280" ry="173" fill="#FFF7E0" stroke="#2A5C5A" strokeWidth="10" />
          <ellipse cx={CX} cy={CY} rx="253" ry="156.5" fill="none" stroke="#E8DAB0" strokeWidth="2" opacity="0.8" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((-75 + i * 30) * Math.PI) / 180;
            const c = Math.cos(a);
            const s = Math.sin(a);
            return (
              <line
                key={`tk${i}`}
                x1={CX + c * 253}
                y1={CY + s * 156.5}
                x2={CX + c * 266}
                y2={CY + s * 164.5}
                stroke="#2A5C5A"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.8"
              />
            );
          })}

          {/* golden victory rays bursting from the hub */}
          {celebrate && (
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l582-rays .9s .1s ease-out both" }}>
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i * Math.PI) / 4 + Math.PI / 8;
                return (
                  <line
                    key={`ray${i}`}
                    x1={CX + Math.cos(a) * 74}
                    y1={CY + Math.sin(a) * 46}
                    x2={CX + Math.cos(a) * 235}
                    y2={CY + Math.sin(a) * 145}
                    stroke="#FFD154"
                    strokeWidth="7"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                );
              })}
            </g>
          )}

          {/* the forged sum-13 chords */}
          {linked.map(([a, b], i) => {
            const p1 = POS[a];
            const p2 = POS[b];
            return (
              <line
                key={`ch${i}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#E0A62B"
                strokeWidth="6"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={100}
                filter="url(#l582-chordGlow)"
                style={{ animation: "l582-draw .45s ease-out both" }}
              />
            );
          })}

          {/* center hub with cute sun emblem */}
          <g>
            <ellipse cx={CX} cy={CY} rx="46" ry="29" fill="#FFF3CD" stroke="#E0A62B" strokeWidth="4" />
            <g style={complete ? { transformOrigin: `${CX}px ${CY}px`, animation: "l582-spin 3s linear infinite" } : undefined}>
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i * 45 * Math.PI) / 180;
                return (
                  <line
                    key={`sr${i}`}
                    x1={CX + Math.cos(a) * 21}
                    y1={CY + Math.sin(a) * 21}
                    x2={CX + Math.cos(a) * 28}
                    y2={CY + Math.sin(a) * 28}
                    stroke="#E0A62B"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            <ellipse cx={CX} cy={CY} rx="24" ry="15" fill="#FFD154" stroke="#E0A62B" strokeWidth="3" />
            <ellipse
              cx={CX}
              cy={CY}
              rx="7"
              ry="4.5"
              fill="#E0A62B"
              style={linked.length > 0 ? { transformBox: "fill-box", transformOrigin: "center", animation: "l582-hub 1.3s ease-in-out infinite" } : undefined}
            />
          </g>

          {/* completion burst ring */}
          {celebrate && (
            <ellipse
              cx={CX}
              cy={CY}
              rx="52"
              ry="33"
              fill="none"
              stroke="#FFD154"
              strokeWidth="6"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l582-burst .9s ease-out both" }}
            />
          )}
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.8%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #E0A62B", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "جفت‌های روبه‌روی هم را پیدا کن؛ مجموع هر جفت ۱۳ است" : "Find the opposite pairs; each pair sums to 13"}
          </span>
        </div>
      )}

      {/* live pairs counter chip */}
      <div className="pointer-events-none absolute" style={{ right: "3.2%", top: "9%", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#E2EFED", border: "2.5px solid #2A5C5A", color: "#1E2B29" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `جفت‌ها: ${num(linked.length, "fa")} از ${num(6, "fa")}` : `Pairs: ${linked.length} of 6`}
        </span>
      </div>

      {/* 12 magic number buttons */}
      {ORDER.map((v) => {
        const p = POS[v];
        const isLocked = linkedVals.has(v);
        const isSel = selected === v;
        const isShaking = shakePair !== null && (shakePair[0] === v || shakePair[1] === v);
        return (
          <button
            type="button"
            key={`nb${v}`}
            onClick={() => tapNumber(v)}
            disabled={frozen || isLocked}
            aria-label={fa ? `عدد ${num(v, "fa")}` : `number ${v}`}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: 44,
              height: 44,
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              borderRadius: "50%",
              cursor: frozen || isLocked ? "default" : "pointer",
              animation: hl && v === 12 && !isLocked ? "l582-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <span
              className="flex h-full w-full items-center justify-center text-base font-black"
              style={{
                borderRadius: "50%",
                background: isLocked ? "#FFE792" : "#E2EFED",
                border: `3px solid ${isLocked ? "#E0A62B" : "#2A5C5A"}`,
                color: isLocked ? "#8a5a00" : "#1E2B29",
                boxShadow: isSel ? "0 0 0 4px #FFD154, 0 0 16px rgba(255,209,84,.85)" : "0 2px 0 rgba(0,0,0,.2)",
                animation: isLocked ? "l582-pop .45s ease both" : isShaking ? "l582-shake .5s ease both" : undefined,
                transform: isLocked ? "scale(1.06)" : undefined,
                transition: "transform .25s ease, background .25s ease",
              }}
              dir={fa ? "rtl" : "ltr"}
            >
              {fa ? num(v, "fa") : String(v)}
            </span>
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E2EFED]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "۱۲ با ۱، ۱۱ با ۲… روبه‌روی هم نشستند و ۱۳ شدند."
              : "12 with 1, 11 with 2… opposite pairs that make 13."
            : fa
              ? "دو عدد را انتخاب کن؛ مجموعشان باید ۱۳ باشد."
              : "Pick two numbers; their sum must be 13."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #2A5C5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر شش جفت کامل شد!" : "All six pairs complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#2A5C5A" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
