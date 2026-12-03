"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 583 — Mirror-Invariant Object Trio. DOCX (583):               */
/* «استاد یک تصویر شلوغ نشان می‌دهد؛ سه شیء را پیدا کن که در انعکاس     */
/* آینه تغییر نمی‌کنند.» solution: «اشیای متقارن نسبت به محور آینه را  */
/* انتخاب کن.» Mechanic: Mirror-Invariant Object Trio (easy).          */
/* SCENE: a busy "mirror hall" picture — cream panel with a dashed     */
/* gold vertical mirror axis at center; 8 object tiles scattered.      */
/* SYMMETRIC (unchanged by mirror): butterfly, snowflake, striped      */
/* beach-ball. ASYMMETRIC (flip when mirrored): mug (right handle),    */
/* shoe (toe → right), snail (spiral), fish (tail curves right),       */
/* letter-K block. Tapping a symmetric tile → gold ring + check mark.  */
/* Tapping an asymmetric tile → it flips horizontally (scaleX -1),     */
/* wobbles + toast «این شیء در آینه برعکس می‌شود!».                    */
/* After all 3 found → axis glows, tiles sparkle → win().              */
/* hintPulse: first not-yet-found symmetric tile (l583-hint).          */
/* DIFFERS from L579 (read a mirrored word) / L572 (beam routing):     */
/* here we PICK mirror-invariant shapes from clutter.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E8A8B8", "#FFD154", "#7CB56B"];

interface Tile {
  x: number;
  y: number;
  sym: boolean; // symmetric under vertical mirror
  label: { fa: string; en: string };
}

const TILES: Tile[] = [
  { x: 170, y: 140, sym: true, label: { fa: "پروانه", en: "butterfly" } },
  { x: 620, y: 120, sym: true, label: { fa: "دانهٔ برف", en: "snowflake" } },
  { x: 200, y: 320, sym: true, label: { fa: "توپ راه‌راه", en: "beach ball" } },
  { x: 360, y: 118, sym: false, label: { fa: "لیوان", en: "mug" } },
  { x: 800, y: 140, sym: false, label: { fa: "کفش", en: "shoe" } },
  { x: 78, y: 226, sym: false, label: { fa: "حلزون", en: "snail" } },
  { x: 660, y: 320, sym: false, label: { fa: "ماهی", en: "fish" } },
  { x: 420, y: 330, sym: false, label: { fa: "حرف K", en: "letter K" } },
];

const SYM_IDX = [0, 1, 2];
const FLIP_TOAST = {
  fa: "این شیء در آینه برعکس می‌شود!",
  en: "This object flips in the mirror!",
};

/** Object art inside each tile (viewBox 0 0 100 100). */
function tileArt(i: number): React.ReactNode {
  if (i === 0) {
    // butterfly — vertically symmetric
    return (
      <g>
        <path d="M50,34 C30,10 8,20 12,44 C15,60 32,62 46,56 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3" />
        <path d="M50,34 C70,10 92,20 88,44 C85,60 68,62 54,56 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3" />
        <path d="M50,58 C34,56 22,66 30,78 C36,86 46,80 50,72 Z" fill="#F2C4D0" stroke="#B06A7E" strokeWidth="3" />
        <path d="M50,58 C66,56 78,66 70,78 C64,86 54,80 50,72 Z" fill="#F2C4D0" stroke="#B06A7E" strokeWidth="3" />
        <ellipse cx="50" cy="52" rx="6" ry="24" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="2.5" />
        <circle cx="50" cy="28" r="7" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="2.5" />
        <path d="M46,24 Q40,14 34,14" fill="none" stroke="#5E3A1C" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M54,24 Q60,14 66,14" fill="none" stroke="#5E3A1C" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="47.5" cy="26" r="1.8" fill="#2E1A12" />
        <circle cx="52.5" cy="26" r="1.8" fill="#2E1A12" />
        <circle cx="30" cy="38" r="4" fill="#FFD154" opacity="0.9" />
        <circle cx="70" cy="38" r="4" fill="#FFD154" opacity="0.9" />
      </g>
    );
  }
  if (i === 1) {
    // snowflake — 6 spokes, vertical symmetric
    return (
      <g stroke="#2FA898" strokeWidth="4.5" strokeLinecap="round">
        {[90, 30, -30, -90, -150, 150].map((a, k) => {
          const r = (a * Math.PI) / 180;
          const x = 50 + 34 * Math.cos(r);
          const y = 50 - 34 * Math.sin(r);
          const b1x = 50 + 22 * Math.cos(r) - 7 * Math.sin(r);
          const b1y = 50 - 22 * Math.sin(r) - 7 * Math.cos(r);
          const b2x = 50 + 22 * Math.cos(r) + 7 * Math.sin(r);
          const b2y = 50 - 22 * Math.sin(r) + 7 * Math.cos(r);
          return (
            <g key={`sp${k}`}>
              <line x1="50" y1="50" x2={x} y2={y} />
              <line x1={50 + 22 * Math.cos(r)} y1={50 - 22 * Math.sin(r)} x2={b1x} y2={b1y} />
              <line x1={50 + 22 * Math.cos(r)} y1={50 - 22 * Math.sin(r)} x2={b2x} y2={b2y} />
            </g>
          );
        })}
        <circle cx="50" cy="50" r="7" fill="#7FD8CF" stroke="#2FA898" strokeWidth="3" />
      </g>
    );
  }
  if (i === 2) {
    // striped beach ball — vertical stripes are mirror-symmetric
    return (
      <g>
        <circle cx="50" cy="52" r="34" fill="#FFF6DC" stroke="#C9A227" strokeWidth="3.5" />
        <path d="M38,20.5 A34,34 0 0 0 38,83.5 Z" fill="#FF7B54" opacity="0.9" />
        <path d="M62,20.5 A34,34 0 0 1 62,83.5 Z" fill="#7CB56B" opacity="0.9" />
        <line x1="50" y1="18" x2="50" y2="86" stroke="#C9A227" strokeWidth="3" />
        <line x1="16.5" y1="52" x2="83.5" y2="52" stroke="#C9A227" strokeWidth="3" />
        <ellipse cx="39" cy="38" rx="8" ry="5" fill="#FFFFFF" opacity="0.75" transform="rotate(-25 39 38)" />
      </g>
    );
  }
  if (i === 3) {
    // mug — handle on the RIGHT (asymmetric!)
    return (
      <g>
        <rect x="26" y="32" width="38" height="40" rx="8" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3.5" />
        <ellipse cx="45" cy="34" rx="19" ry="5.5" fill="#FFF" stroke="#B06A7E" strokeWidth="3" />
        <path d="M64,42 C80,42 80,62 64,62" fill="none" stroke="#B06A7E" strokeWidth="6" strokeLinecap="round" />
        <path d="M36,20 Q34,12 40,8" fill="none" stroke="#C9BBA8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M48,20 Q46,12 52,8" fill="none" stroke="#C9BBA8" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
        <circle cx="40" cy="52" r="3" fill="#B06A7E" />
        <circle cx="50" cy="52" r="3" fill="#B06A7E" />
        <path d="M42,60 Q45,63 48,60" fill="none" stroke="#B06A7E" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }
  if (i === 4) {
    // shoe — toe points RIGHT (asymmetric)
    return (
      <g>
        <path d="M18,66 L18,52 Q30,50 40,42 Q48,36 58,36 L70,38 Q86,42 88,56 L88,66 Q88,70 82,70 L26,70 Q18,70 18,66 Z" fill="#FF7B54" stroke="#C74A2E" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M40,44 L52,50" stroke="#C74A2E" strokeWidth="3" strokeLinecap="round" />
        <path d="M46,40 L58,46" stroke="#C74A2E" strokeWidth="3" strokeLinecap="round" />
        <rect x="18" y="64" width="70" height="7" rx="3.5" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="2.5" />
        <circle cx="70" cy="46" r="4" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
      </g>
    );
  }
  if (i === 5) {
    // snail — spiral shell, eye stalks on the LEFT (asymmetric)
    return (
      <g>
        <path d="M18,74 L18,64 Q24,58 32,62 L74,62 Q84,62 84,70 Q84,76 76,76 L24,76 Z" fill="#9CCC65" stroke="#689F38" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="34" cy="40" r="21" fill="#E0A62B" stroke="#A9713B" strokeWidth="3.5" />
        <path d="M34,40 m0,-13 a13,13 0 0 1 11,6.5 a13,13 0 0 1 -1,14 a13,13 0 0 1 -14,5 a13,13 0 0 1 -8,-11" fill="none" stroke="#A9713B" strokeWidth="3" strokeLinecap="round" />
        <path d="M20,62 Q14,52 16,42" fill="none" stroke="#689F38" strokeWidth="4" strokeLinecap="round" />
        <path d="M28,62 Q26,52 30,44" fill="none" stroke="#689F38" strokeWidth="4" strokeLinecap="round" />
        <circle cx="15" cy="40" r="4" fill="#2E1A12" />
        <circle cx="30" cy="42" r="4" fill="#2E1A12" />
      </g>
    );
  }
  if (i === 6) {
    // fish — tail curves to the right, bubble on right (asymmetric)
    return (
      <g>
        <path d="M70,52 L88,36 Q92,44 88,52 Q92,60 88,68 Z" fill="#FFB84D" stroke="#C97B1D" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="44" cy="52" rx="28" ry="17" fill="#FFB84D" stroke="#C97B1D" strokeWidth="3.5" />
        <path d="M40,36 Q44,28 50,34" fill="none" stroke="#C97B1D" strokeWidth="3" strokeLinecap="round" />
        <circle cx="30" cy="48" r="4.5" fill="#2E1A12" />
        <circle cx="31.5" cy="46.5" r="1.5" fill="#FFF" />
        <path d="M52,52 Q60,46 68,52 Q60,58 52,52" fill="#FF7B54" opacity="0.85" />
        <circle cx="82" cy="24" r="4" fill="none" stroke="#8FB8D8" strokeWidth="2.5" />
        <circle cx="90" cy="14" r="2.5" fill="none" stroke="#8FB8D8" strokeWidth="2" />
      </g>
    );
  }
  // letter K — mirror turns it backwards (asymmetric)
  return (
    <g>
      <rect x="16" y="16" width="68" height="68" rx="12" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" />
      <text x="50" y="66" textAnchor="middle" fontSize="46" fontWeight="900" fill="#FFFDF5" fontFamily="Arial, sans-serif">
        K
      </text>
    </g>
  );
}

export default function Level583({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [found, setFound] = useState<number[]>([]);
  const [flipIdx, setFlipIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everTappedRef = useRef(false);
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

  function tapTile(i: number) {
    if (solved || celebrate || found.includes(i)) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.34);
    }
    const t = TILES[i];
    if (t.sym) {
      sfx.pop();
      const next = [...found, i];
      setFound(next);
      if (next.length >= SYM_IDX.length) {
        timers.current.push(window.setTimeout(() => win(), 450));
      } else {
        onProgress(next.length === 1 ? 0.4 : 0.7);
      }
    } else {
      setFlipIdx(i);
      timers.current.push(window.setTimeout(() => setFlipIdx(null), 900));
      wrong(FLIP_TOAST);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const hintIdx = SYM_IDX.find((i) => !found.includes(i));

  return (
    <Scene bg="#F6E9E5">
      <style>{`
        @keyframes l583-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l583-axis { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes l583-flip { 0% { transform: scaleX(1) rotate(0deg); } 40% { transform: scaleX(-1) rotate(4deg); } 70% { transform: scaleX(-1) rotate(-4deg); } 100% { transform: scaleX(1) rotate(0deg); } }
        @keyframes l583-ring { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l583-spark { 0%,100% { transform: scale(1); } 50% { transform: scale(1.18); } }
        @keyframes l583-wobble { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-3deg); } 75% { transform: rotate(3deg); } }
      `}</style>

      {/* hall backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF6F2" stroke="#8E3B46" strokeWidth="7" />
          {/* floor */}
          <rect x="20" y="398" width="860" height="42" rx="10" fill="#F2DCCF" />
          {/* mirror axis */}
          <line x1="450" y1="30" x2="450" y2="410" stroke="#E0A62B" strokeWidth="5" strokeDasharray="16 12" strokeLinecap="round" style={{ animation: "l583-axis 2.4s ease-in-out infinite" }} />
          {/* axis finials */}
          <circle cx="450" cy="28" r="8" fill="#E0A62B" />
          <circle cx="450" cy="412" r="8" fill="#E0A62B" />
          {/* tiny mirror icon at top of axis */}
          <g transform="translate(428,34)">
            <rect x="0" y="0" width="44" height="20" rx="10" fill="#E0A62B" />
            <text x="22" y="15" textAnchor="middle" fontSize="12" fontWeight="900" fill="#5E3A1C" fontFamily="Arial, sans-serif">
              ⇄
            </text>
          </g>
          {/* decorative sparkles */}
          <circle cx="120" cy="60" r="4" fill="#E8A8B8" style={{ animation: "l583-spark 2.2s ease-in-out infinite" }} />
          <circle cx="790" cy="330" r="4" fill="#E8A8B8" style={{ animation: "l583-spark 2.2s .6s ease-in-out infinite" }} />
          <circle cx="520" cy="250" r="3.5" fill="#E0A62B" style={{ animation: "l583-spark 2.8s 1.1s ease-in-out infinite" }} />
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #E0A62B", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `کدام ${num(3, fa ? "fa" : "en")} شیء در آینه تغییر نمی‌کنند؟` : `Which ${num(3, fa ? "fa" : "en")} objects don't change in the mirror?`}
          </span>
        </div>
      )}

      {/* object tiles */}
      {TILES.map((t, i) => {
        const isFound = found.includes(i);
        const flipping = flipIdx === i;
        return (
          <button
            type="button"
            key={`${t.label.en}${i}`}
            onClick={() => tapTile(i)}
            disabled={frozen || isFound}
            aria-label={fa ? t.label.fa : t.label.en}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(t.x)}%`,
              top: `${pctY(t.y)}%`,
              width: "15.2%",
              height: "26%",
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              cursor: frozen || isFound ? "default" : "pointer",
              animation: hl && hintIdx === i ? "l583-hint 1.1s ease-in-out infinite" : undefined,
              borderRadius: 18,
            }}
          >
            <span
              className="relative block h-full w-full rounded-2xl"
              style={{
                background: "#FFFDF5",
                border: `3.5px solid ${isFound ? "#E0A62B" : "#D8AFA2"}`,
                boxShadow: "0 3px 0 rgba(94,58,28,.18)",
                animation: flipping ? "l583-flip .9s ease both" : undefined,
              }}
            >
              <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: "block" }} aria-hidden>
                {tileArt(i)}
              </svg>
              {isFound && (
                <span
                  className="absolute flex items-center justify-center"
                  style={{ top: -12, right: -12, width: 30, height: 30, borderRadius: 999, background: "#E0A62B", border: "3px solid #FFFDF5", animation: "l583-ring .5s ease both", zIndex: 2 }}
                  aria-hidden
                >
                  <svg viewBox="0 0 14 14" width="14" height="14">
                    <path d="M2,7.5 L5.5,11 L12,3.5" fill="none" stroke="#FFFDF5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </span>
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "64%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "16%", top: "94.5%", width: "68%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#8E3B46]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "اشیای متقارن هرگز در آینه عوض نمی‌شوند!"
              : "Symmetric objects never change in the mirror!"
            : fa
              ? "به خط طلایی آینه نگاه کن؛ اشیایی را پیدا کن که برعکس‌شدنشان هیچ فرقی در شکل‌شان نمی‌دهد."
              : "Look at the golden mirror line; find objects whose shape stays the same when mirrored."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر سه شیء متقارن پیدا شدند!" : "All three symmetric objects found!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
