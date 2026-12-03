"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 565 — The Master's Candles («شمع‌های استاد»). DOCX (565):      */
/* «سه شمع روشن هستند؛ با خاموش کردن یکی، دو شمع باقی می‌مانند.          */
/* چگونه؟» — blow out the MIDDLE candle; the two side candles stay lit. */
/* Mechanic: Middle-Candle Logic Tap (easy).                            */
/* SCENE: dusk room — warm dusk lavender outer (#5C4A6B), light inner   */
/* frame (#FFF3E4), crescent moon + stars, wooden table with a gold     */
/* candelabra holding THREE candles at x 300/450/600 (base y 300,       */
/* ~70px tall) with flickering flames (phase-shifted 1.2s wobble) and   */
/* soft glow halos. The master watches from the bottom-right.           */
/* INTERACTION: tap a candle → sfx.whoosh + rising smoke puff (700ms):  */
/* side candle → flame out, chip «فقط یک شمع روشن ماند!», relight pop   */
/* after 900ms + mistake toast; middle candle → flame out with smoke,   */
/* the two side flames bounce happily, gold sparkles rise → win().      */
/* hintPulse: glow around the MIDDLE flame (l565-hint).                 */
/* DIFFERS from L535 (single-press insight) and L553 (staged riddle):   */
/* direct flame-state manipulation with visible consequence feedback.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const CANDLES = [
  { x: 300, d: "0s", fa: "شمع چپ", en: "left candle" },
  { x: 450, d: "-0.5s", fa: "شمع وسط", en: "middle candle" },
  { x: 600, d: "-0.9s", fa: "شمع راست", en: "right candle" },
];
const FLAME_Y = 208;
const SPARKS = [
  { x: 414, y: 250 },
  { x: 444, y: 238 },
  { x: 470, y: 252 },
  { x: 496, y: 242 },
  { x: 456, y: 228 },
];

function FlameArt() {
  return (
    <svg viewBox="0 0 30 34" width="30" height="34" aria-hidden>
      <path d="M 15 2 C 23 13 25 21 15 31 C 5 21 7 13 15 2 Z" fill="#FFB74D" stroke="#E8890C" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M 15 12 C 19 18 20 23 15 28 C 10 23 11 18 15 12 Z" fill="#FFE082" />
    </svg>
  );
}

export default function Level565({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [out, setOut] = useState<number[]>(() => (solved ? [1] : []));
  const [smokeTok, setSmokeTok] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
  const [relightTok, setRelightTok] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
  const [danceTok, setDanceTok] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
  const [sideMsg, setSideMsg] = useState(false);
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

  function tapCandle(i: number) {
    if (solved || celebrate) return;
    if (out.includes(i)) return;
    if (i === 1) {
      sfx.whoosh();
      setOut((o) => [...o, 1]);
      setSmokeTok((s) => ({ i: 1, t: s.t + 1 }));
      setDanceTok((s) => ({ i: 0, t: s.t + 1 }));
      timers.current.push(window.setTimeout(() => setSmokeTok((s) => ({ i: -1, t: s.t })), 800));
      win();
    } else {
      sfx.whoosh();
      setOut((o) => [...o, i]);
      setSmokeTok((s) => ({ i, t: s.t + 1 }));
      setSideMsg(true);
      timers.current.push(window.setTimeout(() => setSmokeTok((s) => ({ i: -1, t: s.t })), 800));
      timers.current.push(
        window.setTimeout(() => {
          setOut((o) => o.filter((v) => v !== i));
          setRelightTok((s) => ({ i, t: s.t + 1 }));
        }, 900)
      );
      timers.current.push(window.setTimeout(() => setSideMsg(false), 1900));
      timers.current.push(
        window.setTimeout(() => {
          wrong({ fa: "شمع کنار را خاموش کنی فقط یکی روشن می‌ماند!", en: "Blow out a side candle and only one stays lit!" });
        }, 950)
      );
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  function flameAnim(i: number): string {
    const parts = [`l565-flicker 1.2s ease-in-out ${CANDLES[i].d} infinite`];
    if (danceTok.i === 0 && (i === 0 || i === 2)) parts.push("l565-dance .55s ease-in-out 2");
    if (relightTok.i === i) parts.push("l565-relight .45s ease");
    return parts.join(", ");
  }

  return (
    <Scene bg="#5C4A6B">
      <style>{`
        @keyframes l565-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l565-flicker { 0%,100% { transform: scale(1,1) skewX(0deg); } 30% { transform: scale(1.08,.92) skewX(4deg); } 65% { transform: scale(.94,1.1) skewX(-4deg); } }
        @keyframes l565-dance { 0%,100% { transform: translateY(0) scale(1); } 40% { transform: translateY(-9px) scale(1.12); } 70% { transform: translateY(-3px) scale(1.05); } }
        @keyframes l565-relight { 0% { transform: scale(0); } 55% { transform: scale(1.25); } 100% { transform: scale(1); } }
        @keyframes l565-smoke { 0% { transform: translateY(6px) scale(.6); opacity: .8; } 100% { transform: translateY(-34px) scale(1.9); opacity: 0; } }
        @keyframes l565-spark { 0% { transform: translateY(0) scale(.4); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-60px) scale(1.15); opacity: 0; } }
      `}</style>

      {/* dusk room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF3E4" stroke="#B87333" strokeWidth="7" />
          {/* crescent moon + stars */}
          <path d="M 748 52 A 18 18 0 1 0 748 88 A 13.5 13.5 0 1 1 748 52 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
          {[
            { x: 664, y: 76, s: 1 },
            { x: 818, y: 62, s: 0.8 },
            { x: 596, y: 52, s: 0.7 },
          ].map((st) => (
            <path
              key={`st${st.x}`}
              d={`M ${st.x} ${st.y - 7 * st.s} L ${st.x + 2 * st.s} ${st.y - 2 * st.s} L ${st.x + 7 * st.s} ${st.y} L ${st.x + 2 * st.s} ${st.y + 2 * st.s} L ${st.x} ${st.y + 7 * st.s} L ${st.x - 2 * st.s} ${st.y + 2 * st.s} L ${st.x - 7 * st.s} ${st.y} L ${st.x - 2 * st.s} ${st.y - 2 * st.s} Z`}
              fill="#FFD154"
              stroke="#C9A227"
              strokeWidth="1.6"
            />
          ))}
          {/* floor */}
          <rect x="12" y="408" width="876" height="40" fill="#EFDCC0" />
          <line x1="12" y1="408" x2="888" y2="408" stroke="#D9BE9A" strokeWidth="4" />
          {/* rug */}
          <ellipse cx="450" cy="430" rx="200" ry="13" fill="#E8C9D0" opacity="0.55" />
          {/* table */}
          <rect x="230" y="352" width="440" height="16" rx="8" fill="#A9713B" stroke="#7A4A21" strokeWidth="4" />
          <rect x="250" y="368" width="16" height="52" rx="5" fill="#8D5B2F" stroke="#6D4A28" strokeWidth="3" />
          <rect x="634" y="368" width="16" height="52" rx="5" fill="#8D5B2F" stroke="#6D4A28" strokeWidth="3" />
          {/* gold candelabra */}
          <ellipse cx="450" cy="348" rx="54" ry="9" fill="#E0A62B" stroke="#B07A2A" strokeWidth="3.5" />
          <rect x="440" y="304" width="20" height="46" rx="5" fill="#E0A62B" stroke="#B07A2A" strokeWidth="3" />
          <rect x="292" y="296" width="316" height="12" rx="6" fill="#E0A62B" stroke="#B07A2A" strokeWidth="3" />
          <circle cx="360" cy="302" r="6" fill="#FFD154" stroke="#B07A2A" strokeWidth="2.5" />
          <circle cx="540" cy="302" r="6" fill="#FFD154" stroke="#B07A2A" strokeWidth="2.5" />
          {CANDLES.map((c) => (
            <path key={`cup${c.x}`} d={`M ${c.x - 16} 300 L ${c.x + 16} 300 L ${c.x + 10} 284 L ${c.x - 10} 284 Z`} fill="#E0A62B" stroke="#B07A2A" strokeWidth="3" strokeLinejoin="round" />
          ))}
          {/* candle bodies */}
          {CANDLES.map((c) => (
            <g key={`cd${c.x}`}>
              <rect x={c.x - 13} y="230" width="26" height="70" rx="7" fill="#FFF8EC" stroke="#D9B87A" strokeWidth="3" />
              <path d={`M ${c.x - 13} 244 Q ${c.x - 9} 252 ${c.x - 13} 258`} fill="none" stroke="#D9B87A" strokeWidth="2.5" />
              <line x1={c.x} y1="230" x2={c.x} y2="222" stroke="#6D4C41" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
          {/* the master watching, bottom-right */}
          <g>
            <path d="M 780 418 Q 780 392 800 388 Q 820 392 820 418 Z" fill="#9575CD" stroke="#6A4FA3" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="800" cy="372" r="17" fill="#FFDCB8" stroke="#C68A4F" strokeWidth="3.5" />
            <path d="M 786 376 Q 785 394 800 396 Q 815 394 814 376 Q 807 384 800 384 Q 793 384 786 376 Z" fill="#FFFDF5" stroke="#C9C2B8" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 786 364 Q 788 352 800 350 Q 812 352 814 364 Q 800 358 786 364 Z" fill="#7E57C2" stroke="#5B3FA0" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="794" cy="368" r="2.2" fill="#4A3421" />
            <circle cx="806" cy="368" r="2.2" fill="#4A3421" />
          </g>
        </svg>
      </div>

      {/* flames + halos + smoke (HTML so transforms stay reliable) */}
      {CANDLES.map((c, i) => {
        const lit = !out.includes(i);
        return (
          <div key={`fw${i}`}>
            {lit && (
              <div
                className="absolute"
                style={{
                  left: `${pctX(c.x)}%`,
                  top: `${pctY(FLAME_Y)}%`,
                  width: 34,
                  height: 40,
                  transform: "translate(-50%, -50%)",
                  borderRadius: 999,
                  zIndex: 20,
                  animation: hl && i === 1 ? "l565-hint 1.1s ease-in-out infinite" : undefined,
                }}
              >
                <div
                  className="absolute rounded-full"
                  style={{
                    left: "50%",
                    top: "50%",
                    width: 64,
                    height: 64,
                    transform: "translate(-50%, -50%)",
                    background: "radial-gradient(circle, rgba(255,209,84,.42), rgba(255,209,84,0) 70%)",
                    pointerEvents: "none",
                  }}
                />
                <div
                  key={`fl${i}-${relightTok.i === i ? relightTok.t : 0}`}
                  className="flex h-full w-full items-end justify-center"
                  style={{ transformOrigin: "50% 100%", animation: flameAnim(i) }}
                >
                  <FlameArt />
                </div>
              </div>
            )}
            {smokeTok.i === i && (
              <div className="absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(FLAME_Y - 6)}%`, transform: "translate(-50%, -50%)", zIndex: 21, pointerEvents: "none" }}>
                <div className="block" style={{ animation: "l565-smoke .7s ease-out forwards" }}>
                  <svg viewBox="0 0 40 30" width="40" height="30" aria-hidden>
                    <ellipse cx="20" cy="16" rx="13" ry="9" fill="#B0BEC5" opacity="0.75" />
                    <ellipse cx="14" cy="12" rx="6" ry="4.5" fill="#CFD8DC" opacity="0.7" />
                  </svg>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* invisible candle tap targets */}
      {CANDLES.map((c, i) => (
        <button
          key={`ct${i}`}
          type="button"
          onClick={() => tapCandle(i)}
          disabled={frozen}
          aria-label={fa ? c.fa : c.en}
          className="absolute block rounded-2xl border-0 bg-transparent p-0"
          style={{
            left: `${pctX(c.x)}%`,
            top: `${pctY(258)}%`,
            width: 54,
            height: 112,
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            cursor: frozen ? "default" : "pointer",
          }}
        />
      ))}

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(44)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "«سه شمع روشن هستند؛ با خاموش کردن یکی، دو شمع باقی می‌مانند. چگونه؟»" : "“Three candles burn; by blowing out ONE, two must stay lit — how?”"}
        </span>
      </div>

      {/* side-blow feedback chip */}
      {sideMsg && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(140)}%`, margin: "0 auto", width: "fit-content", zIndex: 26, animation: "pop-in .3s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[12px] font-black" style={{ background: "#FFF8E1", border: "2.5px solid #E57373", color: "#BF360C" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "فقط یک شمع روشن ماند!" : "Only one candle is still lit!"}
          </span>
        </div>
      )}

      {/* gold sparkles on win */}
      {celebrate &&
        SPARKS.map((s, i) => (
          <svg key={`sp${i}`} viewBox="0 0 16 16" width="18" height="18" className="pointer-events-none absolute z-30" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, animation: `l565-spark 1s ease-out ${i * 0.12}s forwards` }} aria-hidden>
            <path d="M 8 0 L 10 6 L 16 8 L 10 10 L 8 16 L 6 10 L 0 8 L 6 6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.2" />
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
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#8C5A2B]" style={{ textShadow: "0 1px 2px rgba(255,255,255,.65)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "همین! شمعِ وسط که خاموش شود، دو شمع کناری روشن می‌مانند."
              : "Exactly! Blow out the middle one and the two sides stay lit."
            : fa
              ? "یک شمع را لمس کن تا خاموش شود؛ دو شمع باید روشن بمانند."
              : "Tap a candle to blow it out; two candles must stay lit."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#6d4a10", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دو شمع روشن ماند! شمع وسط راز کار بود." : "Two candles stay lit! The middle one was the trick."}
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
