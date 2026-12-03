"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 564 — The Symbol Lock («قفل نمادها»). DOCX (564):              */
/* «یک قفل با پنج نماد وجود دارد؛ رمز آن را از روی دیوار پیدا کن»       */
/* — read the 5 carved wall glyphs left→right (moon, star, sun, leaf,   */
/* drop) and enter the same order into the lock.                        */
/* Mechanic: Wall-Glyph Sequence Lock (medium).                         */
/* SCENE: ancient temple sandstone wall (#E8D9C0, brick lines), carved  */
/* glyph band near the top with the code in THIS order; a chisel +      */
/* rope decor. Center: big iron lock plate (300×78, gray) with 5 round  */
/* slots (dark holes) and a shackle arc that pops open on success.      */
/* Bottom ledge: 5 round glyph buttons SHUFFLED (sun, drop, moon,       */
/* leaf, star) + a small reset arrow beside the lock.                   */
/* INTERACTION: tap a glyph button → it pops into the next empty slot   */
/* (pop-in + sfx.pop, counter chip ۲ از ۵). Reset arrow clears the     */
/* slots (sfx.whoosh). All 5 filled → check: correct order → shackle    */
/* rotates open, gold glow, win(). Wrong → slots flash red, lock        */
/* shakes, auto-clear after ~650ms + mistake toast.                     */
/* hintPulse: the wall glyph band (SVG drop-shadow glow l564-glow).     */
/* DIFFERS from L540/L544 keypads (inferred numeric/lamp constraints)   */
/* and L535 (single insight): pure left→right transcription of a carved */
/* glyph order with shuffled buttons.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

type Glyph = "moon" | "star" | "sun" | "leaf" | "drop";

const ORDER: Glyph[] = ["moon", "star", "sun", "leaf", "drop"];
const BUTTON_GLYPHS: Glyph[] = ["sun", "drop", "moon", "leaf", "star"];
const BTN_X = [170, 310, 450, 590, 730];
const BTN_Y = 400;
const SLOT_X = [352, 401, 450, 499, 548];
const SLOT_Y = 285;
const WALL_X = [170, 310, 450, 590, 730];
const WALL_Y = 109;
const GLYPH_FA: Record<Glyph, string> = { moon: "ماه", star: "ستاره", sun: "خورشید", leaf: "برگ", drop: "قطره" };
const GLYPH_EN: Record<Glyph, string> = { moon: "moon", star: "star", sun: "sun", leaf: "leaf", drop: "drop" };
const GLYPH_COLOR: Record<Glyph, string> = { moon: "#9575CD", star: "#FFD154", sun: "#E57373", leaf: "#7CB56B", drop: "#64B5F6" };

function GlyphShape({ g, fill, stroke }: { g: Glyph; fill: string; stroke: string }) {
  return (
    <g fill={fill} stroke={stroke} strokeWidth="3" strokeLinejoin="round">
      {g === "moon" && <path d="M 27 4 A 16 16 0 1 0 27 36 A 12.5 12.5 0 1 1 27 4 Z" />}
      {g === "star" && <path d="M 20 2.5 L 24.8 14.2 L 37.5 15.2 L 27.7 23.6 L 30.8 36 L 20 28.8 L 9.2 36 L 12.3 23.6 L 2.5 15.2 L 15.2 14.2 Z" />}
      {g === "sun" && (
        <g>
          <circle cx="20" cy="20" r="9.5" />
          <line x1="20" y1="3" x2="20" y2="8.5" />
          <line x1="20" y1="31.5" x2="20" y2="37" />
          <line x1="3" y1="20" x2="8.5" y2="20" />
          <line x1="31.5" y1="20" x2="37" y2="20" />
          <line x1="8.1" y1="8.1" x2="11.9" y2="11.9" />
          <line x1="28.1" y1="28.1" x2="31.9" y2="31.9" />
          <line x1="8.1" y1="31.9" x2="11.9" y2="28.1" />
          <line x1="28.1" y1="11.9" x2="31.9" y2="8.1" />
        </g>
      )}
      {g === "leaf" && (
        <g>
          <path d="M 20 3 C 30 8 35 20 21 37 C 8 24 9 10 20 3 Z" />
          <path d="M 19 9 Q 20 22 20 34" fill="none" strokeWidth="2.2" />
        </g>
      )}
      {g === "drop" && <path d="M 20 3 C 20 3 30 15 30 24 A 10 10 0 0 1 10 24 C 10 15 20 3 20 3 Z" />}
    </g>
  );
}

function GlyphIcon({ g, size = 34 }: { g: Glyph; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <GlyphShape g={g} fill={GLYPH_COLOR[g]} stroke="#4A3421" />
    </svg>
  );
}

/* carved wall glyph: dark shadow copy beneath a chiselled face */
function CarvedGlyph({ g, x, y }: { g: Glyph; x: number; y: number }) {
  return (
    <g transform={`translate(${x - 22} ${y - 22}) scale(1.1)`}>
      <g transform="translate(1.8 2.4)">
        <GlyphShape g={g} fill="#5C4527" stroke="#5C4527" />
      </g>
      <GlyphShape g={g} fill="#7A5C3A" stroke="#553D24" />
    </g>
  );
}

export default function Level564({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [slots, setSlots] = useState<Glyph[]>(() => (solved ? [...ORDER] : []));
  const [open, setOpen] = useState(() => solved);
  const [bad, setBad] = useState(false);
  const [shakeTok, setShakeTok] = useState(0);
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

  function tapGlyph(g: Glyph) {
    if (solved || celebrate || open || bad || slots.length >= ORDER.length) return;
    const next = [...slots, g];
    sfx.pop();
    setSlots(next);
    onProgress(next.length / ORDER.length);
    if (next.length === ORDER.length) {
      if (next.every((v, i) => v === ORDER[i])) {
        timers.current.push(
          window.setTimeout(() => {
            setOpen(true);
            sfx.unlock();
            win();
          }, 420)
        );
      } else {
        timers.current.push(
          window.setTimeout(() => {
            setBad(true);
            setShakeTok((t) => t + 1);
            wrong({ fa: "ترتیب با حکاکی دیوار نمی‌خواند!", en: "That order does not match the wall carving!" });
            timers.current.push(
              window.setTimeout(() => {
                setSlots([]);
                setBad(false);
              }, 650)
            );
          }, 420)
        );
      }
    }
  }

  function resetLock() {
    if (solved || celebrate || open || bad || slots.length === 0 || slots.length >= ORDER.length) return;
    sfx.whoosh();
    setSlots([]);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#CBAD85">
      <style>{`
        @keyframes l564-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l564-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 45% { transform: translateX(7px); } 70% { transform: translateX(-4px); } }
      `}</style>

      {/* temple wall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E8D9C0" stroke="#B87333" strokeWidth="7" />
          {/* brick lines */}
          {Array.from({ length: 9 }, (_, r) => 34 + r * 50).map((y) => (
            <line key={`bh${y}`} x1="12" y1={y} x2="888" y2={y} stroke="#DFCBA9" strokeWidth="2.5" />
          ))}
          {Array.from({ length: 9 }, (_, r) =>
            Array.from({ length: 8 }, (_, c) => {
              const x = 60 + c * 110 + (r % 2 === 0 ? 0 : 55);
              const y = 34 + r * 50;
              return <line key={`bv${r}-${c}`} x1={x} y1={y} x2={x} y2={y + 50} stroke="#DFCBA9" strokeWidth="2.5" />;
            })
          )}
          {/* rope coil decor */}
          <g fill="none" stroke="#C68A4F" strokeWidth="3.5">
            <circle cx="62" cy="200" r="15" />
            <circle cx="62" cy="200" r="9.5" />
            <circle cx="62" cy="200" r="4.5" />
          </g>
          {/* chisel decor */}
          <g transform="rotate(28 830 190)">
            <line x1="830" y1="160" x2="830" y2="204" stroke="#8D6E63" strokeWidth="7" strokeLinecap="round" />
            <path d="M 824 204 L 836 204 L 833 226 L 827 226 Z" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" strokeLinejoin="round" />
          </g>
          {/* carved glyph band */}
          <g style={hl ? { animation: "l564-glow 1.1s ease-in-out infinite" } : undefined}>
            <rect x="100" y="74" width="700" height="70" rx="16" fill="#DBC7A6" stroke="#B49B72" strokeWidth="5" />
            <rect x="112" y="84" width="676" height="50" rx="10" fill="rgba(0,0,0,0.07)" />
            {ORDER.map((g, i) => (
              <CarvedGlyph key={`wg${g}`} g={g} x={WALL_X[i]} y={WALL_Y} />
            ))}
          </g>
          {/* stone ledge under the buttons */}
          <rect x="60" y="352" width="780" height="84" rx="18" fill="#DFC9A4" stroke="#B49B72" strokeWidth="4" />
          <rect x="80" y="364" width="740" height="6" rx="3" fill="#CBB28A" opacity="0.7" />
        </svg>
      </div>

      {/* the iron lock plate with shackle */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(255)}%`, width: 320, height: 150, transform: "translate(-50%, -50%)", zIndex: 14 }}>
        <div key={`lk${shakeTok}`} className="relative h-full w-full" style={bad ? { animation: "l564-shake .5s ease" } : undefined}>
          <svg viewBox="0 0 320 150" className="block h-full w-full" aria-hidden>
            <g transform="translate(60 66)">
              <g
                style={{
                  transform: open ? "rotate(-26deg)" : "rotate(0deg)",
                  transformOrigin: "0px 0px",
                  transition: "transform .8s cubic-bezier(.34,1.56,.64,1)",
                }}
              >
                <path d="M 0 0 L 0 -34 Q 0 -58 24 -58 L 176 -58 Q 200 -58 200 -34 L 200 0" fill="none" stroke="#546E7A" strokeWidth="20" strokeLinecap="round" />
                <path d="M 0 0 L 0 -34 Q 0 -58 24 -58 L 176 -58 Q 200 -58 200 -34 L 200 0" fill="none" stroke="#90A4AE" strokeWidth="11" strokeLinecap="round" />
              </g>
            </g>
            <g style={open ? { filter: "drop-shadow(0 0 12px rgba(255,209,84,.9))" } : undefined}>
              <rect x="10" y="66" width="300" height="78" rx="14" fill="#78909C" stroke="#546E7A" strokeWidth="6" />
              <rect x="20" y="76" width="280" height="58" rx="9" fill="#8FA3B0" opacity="0.45" />
              <circle cx="26" cy="82" r="4.5" fill="#546E7A" />
              <circle cx="294" cy="82" r="4.5" fill="#546E7A" />
              <circle cx="26" cy="128" r="4.5" fill="#546E7A" />
              <circle cx="294" cy="128" r="4.5" fill="#546E7A" />
            </g>
          </svg>
        </div>
      </div>

      {/* five lock slots */}
      {SLOT_X.map((x, i) => {
        const g = slots[i];
        return (
          <div
            key={`sl${i}`}
            className="pointer-events-none absolute flex items-center justify-center rounded-full"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(SLOT_Y)}%`,
              width: 38,
              height: 38,
              transform: "translate(-50%, -50%)",
              background: bad ? "#E57373" : "#37474F",
              border: "3px solid #263238",
              boxShadow: "inset 0 2px 5px rgba(0,0,0,.55)",
              zIndex: 18,
            }}
          >
            {g && (
              <span key={`sg${i}-${slots.length}`} className="flex items-center justify-center" style={{ animation: "pop-in .3s ease both" }}>
                <GlyphIcon g={g} size={26} />
              </span>
            )}
          </div>
        );
      })}

      {/* shuffled glyph buttons */}
      {BUTTON_GLYPHS.map((g, i) => {
        if (slots.includes(g)) return null;
        const dead = frozen || open || bad || slots.length >= ORDER.length;
        return (
          <button
            key={`bg${g}`}
            type="button"
            onClick={() => tapGlyph(g)}
            disabled={dead}
            aria-label={fa ? `نماد ${GLYPH_FA[g]}` : `${GLYPH_EN[g]} glyph`}
            className="absolute flex items-center justify-center rounded-full p-0"
            style={{
              left: `${pctX(BTN_X[i])}%`,
              top: `${pctY(BTN_Y)}%`,
              width: 64,
              height: 64,
              transform: "translate(-50%, -50%)",
              background: "radial-gradient(circle at 34% 30%, #FFFDF5, #F5E3C0 78%)",
              border: "4px solid #8C5A2B",
              boxShadow: "0 4px 0 rgba(140,90,43,.45)",
              zIndex: 22,
              cursor: dead ? "default" : "pointer",
            }}
          >
            <GlyphIcon g={g} size={36} />
          </button>
        );
      })}

      {/* reset arrow */}
      <button
        type="button"
        onClick={resetLock}
        disabled={frozen || open || bad || slots.length === 0 || slots.length >= ORDER.length}
        aria-label={fa ? "پاک کردن قفل" : "reset lock"}
        className="absolute flex items-center justify-center rounded-full p-0"
        style={{
          left: `${pctX(660)}%`,
          top: `${pctY(255)}%`,
          width: 46,
          height: 46,
          transform: "translate(-50%, -50%)",
          background: "#FFF6DF",
          border: "3.5px solid #8C5A2B",
          boxShadow: "0 3px 0 rgba(140,90,43,.45)",
          zIndex: 22,
          cursor: frozen || open || bad || slots.length === 0 || slots.length >= ORDER.length ? "default" : "pointer",
        }}
      >
        <svg viewBox="0 0 46 46" width="28" height="28" aria-hidden>
          <path d="M 30 12 A 12.5 12.5 0 1 0 34.5 25" fill="none" stroke="#8C5A2B" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M 23 3 L 34 12.5 L 22 17 Z" fill="#8C5A2B" />
        </svg>
      </button>

      {/* filled counter */}
      <div className="pointer-events-none absolute" style={{ right: "3.5%", top: "3.2%", zIndex: 16 }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#F7EFDD", border: "2.5px solid #8C5A2B", color: "#8C5A2B" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `پُر شده: ${num(slots.length, "fa")} از ${num(5, "fa")}` : `Filled: ${slots.length} of 5`}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#8C5A2B]" style={{ textShadow: "0 1px 2px rgba(255,255,255,.65)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قفل با ترتیب حکاکی باز شد!"
              : "The lock opened in the carving's order!"
            : fa
              ? "حکاکی دیوار را از چپ به راست بخوان و همان ترتیب را وارد کن."
              : "Read the wall carving left to right and enter the same order."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#6d4a10", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قفل باز شد! رمز با حکاکی می‌خواند." : "Unlocked! The code matches the carving."}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
