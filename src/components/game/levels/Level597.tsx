"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 597 — The Bright Window («پنجرهٔ روشن»). DOCX (597):           */
/* «یک اتاق با چهار پنجره و یک در وجود دارد؛ نور فقط از یک پنجره وارد   */
/* می‌شود. منبع نور را پیدا کن.» solution: «پنجره‌ای را انتخاب کن که    */
/* سایهٔ اشیا به سمت مخالف آن افتاده است.» Mechanic: Shadow-Direction  */
/* Light Source (medium).                                              */
/* SCENE: a dark plum night room with a wooden floor, a closed arched  */
/* door on the far left and FOUR dim candidate windows on the back     */
/* wall (x 260/420/580/740). A center table holds a potted plant, a    */
/* stack of three books and a red ball — every object casts a clearly  */
/* visible dark shadow stretched to the LEFT, so the light must come   */
/* from the RIGHTMOST window (index 3).                                */
/* INTERACTION: tap a window. Correct → its glass floods warm gold, a  */
/* crown of rotating light-beam rays spins around it, the others dim   */
/* further and the shadows keep pointing left (consistent) → win.      */
/* Wrong → the window flashes white twice, a red X stamps over it and  */
/* a translucent ghost shows the shadows flipped the WRONG way.        */
/* DIFFERS from L120 curtain-shadow peek and L250 true-size shadows:   */
/* inverse shadow-direction deduction of the light source.             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#E0A62B", "#9A2C69", "#7FD8CF"];

const WIN_X = [260, 420, 580, 740];
const WIN_CY = 143; /* frames span y 88..198 */
const CORRECT_IDX = 3;

const WRONG_TOAST = { fa: "سایه‌ها جهت دیگری را نشان می‌دهند!", en: "The shadows point the other way!" };

export default function Level597({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }, idx: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setWrongIdx(idx);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setWrongIdx(null);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapWindow(i: number) {
    if (solved || celebrate || picked !== null) return;
    if (!everRef.current) {
      everRef.current = true;
      onProgress(0.5);
    }
    if (i === CORRECT_IDX) {
      sfx.whoosh();
      setPicked(i);
      timers.current.push(window.setTimeout(() => win(), 1100));
    } else {
      wrong(WRONG_TOAST, i);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const lit = picked === CORRECT_IDX;

  return (
    <Scene bg="#2A1B2E">
      <style>{`
        @keyframes l597-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l597-beam { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l597-flash { 0% { opacity: 0; } 16% { opacity: .9; } 30% { opacity: .05; } 46% { opacity: .9; } 62% { opacity: 0; } 100% { opacity: 0; } }
        @keyframes l597-xpop { 0% { transform: scale(0) rotate(-30deg); } 70% { transform: scale(1.25) rotate(6deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes l597-ghost { 0% { opacity: 0; transform: translateX(8px); } 30% { opacity: .95; } 100% { opacity: 0; transform: translateX(30px); } }
        @keyframes l597-glow { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
        @keyframes l597-spark { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .95; transform: scale(1.3); } }
      `}</style>

      {/* night-room backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2436" stroke="#1C0F1F" strokeWidth="7" />
          {/* faint wallpaper stripes */}
          {[60, 170, 280, 390, 500, 610, 720, 830].map((wx) => (
            <rect key={`wp${wx}`} x={wx} y="24" width="22" height="352" rx="8" fill="#422A3E" opacity="0.5" />
          ))}
          {/* wooden floor */}
          <rect x="20" y="380" width="860" height="66" rx="10" fill="#5A3A46" />
          <rect x="20" y="380" width="860" height="9" rx="4.5" fill="#7A5260" />
          {[140, 260, 380, 500, 620, 740].map((fx) => (
            <line key={`fl${fx}`} x1={fx} y1="392" x2={fx} y2="442" stroke="#4A2E3A" strokeWidth="2.5" />
          ))}
          {/* rug under the table */}
          <ellipse cx="470" cy="396" rx="140" ry="12" fill="#4E2A3E" opacity="0.85" />
          <ellipse cx="470" cy="395" rx="102" ry="8" fill="#5E3448" opacity="0.85" />
          {/* closed arched door on the far left */}
          <ellipse cx="75" cy="382" rx="36" ry="5" fill="rgba(0,0,0,0.35)" />
          <path d="M45,380 L45,262 C45,238 58,230 75,230 C92,230 105,238 105,262 L105,380 Z" fill="#6B431F" stroke="#3E2E26" strokeWidth="5" />
          {[57, 69, 81, 93].map((px) => (
            <line key={`dk${px}`} x1={px} y1="238" x2={px} y2="378" stroke="#5A3A28" strokeWidth="2.5" />
          ))}
          <line x1="47" y1="272" x2="103" y2="272" stroke="#5A3A28" strokeWidth="3.5" />
          <line x1="47" y1="332" x2="103" y2="332" stroke="#5A3A28" strokeWidth="3.5" />
          <circle cx="95" cy="312" r="4.5" fill="#E0A62B" stroke="#C9A227" strokeWidth="1.5" />
          {/* warm wash from the found window onto the room */}
          {lit && (
            <g>
              <polygon points="694,190 786,190 560,332 380,332" fill="#FFD154" opacity="0.14" />
              <ellipse cx="470" cy="386" rx="128" ry="11" fill="#FFD154" opacity="0.22" style={{ animation: "l597-glow 1.6s ease-in-out infinite" }} />
            </g>
          )}
          {/* center table */}
          <rect x="392" y="338" width="11" height="42" rx="3" fill="#5E3A1C" />
          <rect x="537" y="338" width="11" height="42" rx="3" fill="#5E3A1C" />
          <rect x="392" y="352" width="156" height="7" rx="3" fill="#6B431F" opacity="0.9" />
          <rect x="380" y="326" width="180" height="12" rx="6" fill="#7A4A36" stroke="#5E3A1C" strokeWidth="2.5" />
          {/* LEFT-pointing shadows — evidence of the right-side light source */}
          <ellipse cx="374" cy="329" rx="34" ry="7" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="346" cy="330" rx="14" ry="4" fill="rgba(0,0,0,0.4)" />
          <ellipse cx="448" cy="329" rx="40" ry="7" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="410" cy="330" rx="14" ry="4" fill="rgba(0,0,0,0.4)" />
          <ellipse cx="512" cy="329" rx="27" ry="6.5" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="480" cy="330" rx="11" ry="3.5" fill="rgba(0,0,0,0.4)" />
          {/* potted plant */}
          <line x1="411" y1="300" x2="411" y2="291" stroke="#2E7D5B" strokeWidth="2.5" />
          <circle cx="405" cy="292" r="8" fill="#43AA8B" stroke="#2E7D5B" strokeWidth="2" />
          <circle cx="418" cy="291" r="7" fill="#43AA8B" stroke="#2E7D5B" strokeWidth="2" />
          <circle cx="411" cy="281" r="8.5" fill="#4FBF9F" stroke="#2E7D5B" strokeWidth="2" />
          <path d="M399,306 L423,306 L419,328 L403,328 Z" fill="#B26144" stroke="#8C4A30" strokeWidth="2" />
          <rect x="396" y="300" width="30" height="6" rx="3" fill="#C9714F" stroke="#8C4A30" strokeWidth="1.5" />
          {/* stack of three books */}
          <rect x="457" y="318" width="58" height="9" rx="3" fill="#9A2C69" stroke="#6E1E4C" strokeWidth="1.5" />
          <rect x="460" y="309" width="52" height="9" rx="3" fill="#E0A62B" stroke="#B26A00" strokeWidth="1.5" />
          <rect x="463" y="300" width="46" height="9" rx="3" fill="#43AA8B" stroke="#2E7D5B" strokeWidth="1.5" />
          {/* red ball */}
          <circle cx="540" cy="317" r="13" fill="#E0507C" stroke="#B23A5C" strokeWidth="2.5" />
          <circle cx="536" cy="312" r="3.5" fill="rgba(255,255,255,0.7)" />
        </svg>
      </div>

      {/* rotating light-beam crown around the found window */}
      {lit && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(740)}%`, top: `${pctY(143)}%`, width: "33%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 20 }}>
          <div style={{ width: "100%", height: "100%", animation: "l597-beam 8s linear infinite" }}>
            <svg viewBox="-120 -120 240 240" className="block h-full w-full" aria-hidden>
              {Array.from({ length: 8 }, (_, k) => (
                <path key={`ry${k}`} d="M0,-16 L104,-7 L104,7 L0,16 Z" transform={`rotate(${k * 45})`} fill="#FFD154" opacity="0.28" />
              ))}
            </svg>
          </div>
        </div>
      )}

      {/* the four candidate windows */}
      {WIN_X.map((x, i) => {
        const isLit = lit && i === CORRECT_IDX;
        const dimmed = lit && i !== CORRECT_IDX;
        const flashing = wrongIdx === i;
        return (
          <div
            key={`wn${i}`}
            className="absolute"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(WIN_CY)}%`,
              width: "10.2%",
              minWidth: 78,
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              opacity: dimmed ? 0.5 : 1,
              transition: "opacity .5s ease",
            }}
          >
            <button
              type="button"
              onClick={() => tapWindow(i)}
              disabled={frozen}
              aria-label={fa ? `پنجرهٔ ${num(i + 1, "fa")}` : `window ${num(i + 1, "en")}`}
              className="relative block w-full border-0 bg-transparent p-0"
              style={{
                cursor: frozen ? "default" : "pointer",
                overflow: "hidden",
                borderRadius: "46px 46px 10px 10px",
                filter: isLit ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : undefined,
                animation: hl && i === CORRECT_IDX ? "l597-hint 1.1s ease-in-out infinite" : undefined,
                outline: hl && i === CORRECT_IDX ? "4px dashed #FFD154" : undefined,
                outlineOffset: 5,
              }}
            >
              <svg viewBox="0 0 92 112" className="block w-full h-auto" aria-hidden>
                <path d="M3,109 L3,48 C3,14 22,4 46,4 C70,4 89,14 89,48 L89,109" fill="none" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
                <path d="M10,104 L10,50 C10,20 24,12 46,12 C68,12 82,20 82,50 L82,104 Z" fill={isLit ? "#FFD154" : "#1E2A33"} stroke="#C9A227" strokeWidth="4" />
                <line x1="46" y1="12" x2="46" y2="104" stroke="#C9A227" strokeWidth="3" />
                <line x1="10" y1="56" x2="82" y2="56" stroke="#C9A227" strokeWidth="3" />
                {isLit && <circle cx="38" cy="44" r="10" fill="#FFFDF5" opacity="0.5" />}
                <rect x="0" y="106" width="92" height="6" rx="3" fill="#C9A227" />
              </svg>
              {flashing && (
                <span
                  className="pointer-events-none absolute inset-0 block"
                  style={{ background: "#FFFDF5", animation: "l597-flash .8s ease both" }}
                  aria-hidden
                />
              )}
            </button>
            {flashing && (
              <div className="pointer-events-none absolute" style={{ top: -18, left: "50%", marginLeft: -17, zIndex: 6, animation: "l597-xpop .45s ease both" }} aria-hidden>
                <svg viewBox="0 0 34 34" width="34" height="34">
                  <circle cx="17" cy="17" r="15" fill="#E57373" stroke="#FFF8E1" strokeWidth="3" />
                  <path d="M11,11 L23,23 M23,11 L11,23" stroke="#FFF8E1" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
        );
      })}

      {/* ghost: the shadows flipped the WRONG way (pointing right), fading out */}
      {wrongIdx !== null && (
        <svg
          viewBox="0 0 216 30"
          className="pointer-events-none absolute"
          style={{ left: `${pctX(340)}%`, top: `${pctY(304)}%`, width: "24%", zIndex: 24, animation: "l597-ghost 1.5s ease both" }}
          aria-hidden
        >
          <ellipse cx="70" cy="15" rx="32" ry="6.5" fill="rgba(0,0,0,0.42)" />
          <ellipse cx="108" cy="15" rx="14" ry="4" fill="rgba(0,0,0,0.42)" />
          <ellipse cx="130" cy="15" rx="36" ry="6.5" fill="rgba(0,0,0,0.42)" />
          <ellipse cx="172" cy="15" rx="14" ry="4" fill="rgba(0,0,0,0.42)" />
          <ellipse cx="186" cy="15" rx="20" ry="5.5" fill="rgba(0,0,0,0.42)" />
          <ellipse cx="210" cy="15" rx="9" ry="3.5" fill="rgba(0,0,0,0.42)" />
        </svg>
      )}

      {/* sparkles around the lit window */}
      {lit &&
        [0, 1, 2].map((k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute"
            style={{ left: `${pctX(700 + k * 26)}%`, top: `${pctY(58 + k * 24)}%`, width: "2.6%", zIndex: 26, animation: `l597-spark .9s ${k * 0.15}s ease-in-out infinite` }}
            aria-hidden
          >
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E7CFB2]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "پرتوها از پنجرهٔ راست وارد شدند؛ سایه‌ها راست می‌گفتند!"
              : "The rays pour from the right window — the shadows told the truth!"
            : fa
              ? "سایهٔ گلدان، کتاب‌ها و توپ را ببین؛ نور از کدام پنجره می‌تابد؟"
              : "Study the shadows of the plant, books and ball; which window casts the light?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E2440", border: "3px solid #9A2C69", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "منبع نور پیدا شد!" : "Light source found!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E2440" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
