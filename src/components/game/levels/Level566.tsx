"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 566 — The Round-Shape Hunt («شکار چیزهای گرد»). DOCX (566):    */
/* «تمام اشیای گرد را پیدا کن و لمس کن؛ حتی آن‌هایی که بخشی از آن‌ها     */
/* پنهان شده‌اند.» — find ALL round things, even partly hidden ones.    */
/* Mechanic: Round-Shape Object Hunt (medium).                          */
/* SCENE: cozy attic (#FFF4E0 walls, #D9A970 wooden floor). SIX round   */
/* targets: soccer ball half-hidden BEHIND a chair leg, apple on the    */
/* small table, wall clock, big button on the teddy's belly, soap       */
/* bubble floating, copper coin half tucked UNDER the rug corner.       */
/* FIVE non-round distractors: square book, triangular sandwich,        */
/* rectangular ruler, square picture frame, cube box.                   */
/* INTERACTION: tap a round target → gold ring burst + green check +    */
/* sfx.pop + counter chip «۳ از ۶». Tap a distractor → shake + mistake. */
/* All 6 found → happy bounce wave across the found items → win().      */
/* hintPulse: glow the hidden soccer ball (l566-hint).                  */
/* DIFFERS from L562 (3 named gears, then order them) and L538          */
/* (spotlight sweep): a shape-CLASS multi-target hunt with occlusion.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

interface HuntItem {
  id: string;
  fa: string;
  en: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const ROUND: HuntItem[] = [
  { id: "ball", fa: "توپ فوتبال", en: "soccer ball", x: 150, y: 338, w: 58, h: 58 },
  { id: "apple", fa: "سیب", en: "apple", x: 335, y: 314, w: 46, h: 46 },
  { id: "clock", fa: "ساعت دیواری", en: "wall clock", x: 450, y: 112, w: 86, h: 86 },
  { id: "belly", fa: "دکمهٔ عروسک", en: "teddy button", x: 700, y: 342, w: 36, h: 36 },
  { id: "bubble", fa: "حباب صابون", en: "soap bubble", x: 728, y: 170, w: 62, h: 62 },
  { id: "coin", fa: "سکهٔ مسی", en: "copper coin", x: 530, y: 402, w: 44, h: 44 },
];

const FAKE: HuntItem[] = [
  { id: "book", fa: "کتاب مربعی", en: "square book", x: 150, y: 120, w: 56, h: 66 },
  { id: "sandwich", fa: "ساندویچ مثلثی", en: "triangle sandwich", x: 398, y: 318, w: 60, h: 48 },
  { id: "ruler", fa: "خط‌کش", en: "ruler", x: 560, y: 350, w: 104, h: 26 },
  { id: "frame", fa: "قاب مربعی", en: "square frame", x: 812, y: 118, w: 66, h: 72 },
  { id: "cube", fa: "جعبهٔ مکعبی", en: "cube box", x: 224, y: 398, w: 56, h: 56 },
];

function RoundArt({ id }: { id: string }) {
  return (
    <svg viewBox={`0 0 ${ROUND.find((r) => r.id === id)!.w} ${ROUND.find((r) => r.id === id)!.h}`} className="block h-full w-full" aria-hidden>
      {id === "ball" && (
        <>
          <circle cx="29" cy="29" r="24" fill="#FFFDF5" stroke="#6B7B8C" strokeWidth="4" />
          <path d="M 29 17 L 40 25 L 36 38 L 22 38 L 18 25 Z" fill="#3E4C59" />
          <path d="M 29 17 L 29 6 M 40 25 L 51 21 M 36 38 L 44 48 M 22 38 L 14 48 M 18 25 L 7 21" stroke="#6B7B8C" strokeWidth="2.5" />
          <circle cx="8" cy="12" r="6" fill="#3E4C59" />
          <circle cx="50" cy="14" r="6" fill="#3E4C59" />
          <circle cx="30" cy="50" r="6" fill="#3E4C59" />
        </>
      )}
      {id === "apple" && (
        <>
          <circle cx="23" cy="27" r="17" fill="#E57373" stroke="#C0392B" strokeWidth="4" />
          <path d="M 14 21 Q 16 17 21 16" stroke="#FFFDF5" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M 23 11 Q 24 6 28 4" fill="none" stroke="#6D4C41" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="9" rx="7" ry="4" fill="#7CB56B" stroke="#5B8F4C" strokeWidth="2.5" transform="rotate(-24 32 9)" />
        </>
      )}
      {id === "clock" && (
        <>
          <circle cx="43" cy="43" r="36" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="5" />
          <circle cx="43" cy="43" r="28" fill="none" stroke="#E8D2AC" strokeWidth="2.5" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => {
            const a = (h * Math.PI) / 6;
            return (
              <line key={`tk${h}`} x1={43 + Math.cos(a) * 24} y1={43 + Math.sin(a) * 24} x2={43 + Math.cos(a) * 29} y2={43 + Math.sin(a) * 29} stroke="#8C5A2B" strokeWidth="2.5" strokeLinecap="round" />
            );
          })}
          <line x1="43" y1="43" x2="43" y2="22" stroke="#4A3421" strokeWidth="4" strokeLinecap="round" />
          <line x1="43" y1="43" x2="58" y2="50" stroke="#4A3421" strokeWidth="4" strokeLinecap="round" />
          <circle cx="43" cy="43" r="4" fill="#C0392B" />
        </>
      )}
      {id === "belly" && (
        <>
          <circle cx="18" cy="18" r="15" fill="#FFD154" stroke="#B07A2B" strokeWidth="4" />
          <line x1="13" y1="14" x2="23" y2="22" stroke="#B07A2B" strokeWidth="2" />
          <line x1="23" y1="14" x2="13" y2="22" stroke="#B07A2B" strokeWidth="2" />
          <circle cx="13" cy="14" r="2.6" fill="#8C5A2B" />
          <circle cx="23" cy="14" r="2.6" fill="#8C5A2B" />
          <circle cx="13" cy="22" r="2.6" fill="#8C5A2B" />
          <circle cx="23" cy="22" r="2.6" fill="#8C5A2B" />
        </>
      )}
      {id === "bubble" && (
        <>
          <circle cx="31" cy="31" r="26" fill="rgba(144,202,249,0.38)" stroke="#64B5F6" strokeWidth="3" />
          <path d="M 18 24 Q 22 12 34 11" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
          <circle cx="41" cy="21" r="3" fill="#FFFFFF" opacity="0.85" />
        </>
      )}
      {id === "coin" && (
        <>
          <circle cx="22" cy="22" r="18" fill="#FFD154" stroke="#C9A227" strokeWidth="4.5" />
          <circle cx="22" cy="22" r="12" fill="none" stroke="#C9A227" strokeWidth="2.5" />
          <path d="M 22 14 L 24.4 20 L 30.5 20.4 L 25.8 24.4 L 27.3 30.4 L 22 27 L 16.7 30.4 L 18.2 24.4 L 13.5 20.4 L 19.6 20 Z" fill="#E0A62B" />
        </>
      )}
    </svg>
  );
}

function FakeArt({ id }: { id: string }) {
  return (
    <svg viewBox={`0 0 ${FAKE.find((r) => r.id === id)!.w} ${FAKE.find((r) => r.id === id)!.h}`} className="block h-full w-full" aria-hidden>
      {id === "book" && (
        <>
          <rect x="6" y="5" width="44" height="56" rx="5" fill="#90CAF9" stroke="#5C86B8" strokeWidth="4" />
          <line x1="14" y1="5" x2="14" y2="61" stroke="#5C86B8" strokeWidth="3" />
          <rect x="18" y="20" width="26" height="12" rx="3" fill="#5C86B8" opacity="0.4" />
          <line x1="20" y1="42" x2="46" y2="42" stroke="#5C86B8" strokeWidth="2.5" />
          <line x1="20" y1="48" x2="46" y2="48" stroke="#5C86B8" strokeWidth="2.5" />
        </>
      )}
      {id === "sandwich" && (
        <>
          <path d="M 30 6 L 54 40 L 6 40 Z" fill="#E8C489" stroke="#B07A2A" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 14 30 L 46 30" stroke="#7CB56B" strokeWidth="4" strokeLinecap="round" />
          <path d="M 17 35 L 43 35" stroke="#E57373" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 6 40 L 54 40" stroke="#B07A2A" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {id === "ruler" && (
        <g transform="rotate(-6 52 13)">
          <rect x="4" y="4" width="96" height="18" rx="4" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="3.5" />
          {[14, 24, 34, 44, 54, 64, 74, 84].map((x) => (
            <line key={`rt${x}`} x1={x} y1="4" x2={x} y2={x % 20 === 14 ? 14 : 10} stroke="#8C5A2B" strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </g>
      )}
      {id === "frame" && (
        <>
          <rect x="5" y="5" width="56" height="62" rx="6" fill="#A9713B" stroke="#7A4A21" strokeWidth="4" />
          <rect x="14" y="14" width="38" height="44" fill="#DFF0F7" stroke="#C98F5F" strokeWidth="3" />
          <rect x="24" y="28" width="18" height="18" fill="#90CAF9" stroke="#5C86B8" strokeWidth="2.5" />
        </>
      )}
      {id === "cube" && (
        <>
          <rect x="6" y="8" width="44" height="42" rx="6" fill="#CE93D8" stroke="#8E5BA6" strokeWidth="4" />
          <path d="M 6 20 Q 28 30 50 20" fill="none" stroke="#8E5BA6" strokeWidth="3" />
          <rect x="24" y="8" width="8" height="42" fill="#8E5BA6" opacity="0.3" />
        </>
      )}
    </svg>
  );
}

export default function Level566({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [found, setFound] = useState<string[]>(() => (solved ? ROUND.map((r) => r.id) : []));
  const [wave, setWave] = useState(() => solved);
  const [shakeTok, setShakeTok] = useState<{ id: string; t: number }>({ id: "", t: 0 });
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

  function tapRound(id: string) {
    if (solved || celebrate || found.includes(id)) return;
    const nf = [...found, id];
    sfx.pop();
    setFound(nf);
    onProgress(nf.length / ROUND.length);
    if (nf.length === ROUND.length) {
      setWave(true);
      timers.current.push(window.setTimeout(() => win(), 1000));
    }
  }

  function tapFake(id: string) {
    if (solved || celebrate) return;
    setShakeTok((p) => ({ id, t: p.t + 1 }));
    timers.current.push(window.setTimeout(() => setShakeTok((p) => ({ id: "", t: p.t })), 550));
    wrong({ fa: "این گرد نیست! شکل‌های مربع و مثلث نمی‌شمارند.", en: "That is not round! Squares and triangles don't count." });
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#E8D2AC">
      <style>{`
        @keyframes l566-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l566-ring { 0% { transform: translate(-50%, -50%) scale(.45); opacity: .95; } 100% { transform: translate(-50%, -50%) scale(1.7); opacity: 0; } }
        @keyframes l566-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes l566-bounce { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-11px); } 70% { transform: translateY(-4px); } }
        @keyframes l566-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 50% { transform: translateX(6px); } 75% { transform: translateX(-4px); } }
      `}</style>

      {/* attic scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF4E0" stroke="#B87333" strokeWidth="7" />
          {/* wall dots */}
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 11 }, (_, c) => (
              <circle key={`wd${r}-${c}`} cx={70 + c * 78} cy={40 + r * 52} r="3.5" fill="#F0E0C4" />
            ))
          )}
          {/* floor */}
          <rect x="12" y="300" width="876" height="148" fill="#D9A970" />
          <line x1="12" y1="300" x2="888" y2="300" stroke="#B9854E" strokeWidth="5" />
          {[340, 380, 420].map((y) => (
            <line key={`pl${y}`} x1="12" y1={y} x2="888" y2={y} stroke="#C08D55" strokeWidth="3" />
          ))}
          {Array.from({ length: 12 }, (_, i) => 60 + i * 76).map((x) => (
            <line key={`pv${x}`} x1={x} y1="302" x2={x} y2={x % 152 === 60 ? 340 : 446} stroke="#C08D55" strokeWidth="3" />
          ))}
          {/* bookshelf board */}
          <rect x="96" y="158" width="150" height="10" rx="5" fill="#A9713B" stroke="#7A4A21" strokeWidth="3" />
          <rect x="110" y="168" width="8" height="12" fill="#7A4A21" />
          <rect x="224" y="168" width="8" height="12" fill="#7A4A21" />
          {/* small table + plate */}
          <rect x="270" y="335" width="170" height="14" rx="6" fill="#A9713B" stroke="#7A4A21" strokeWidth="3.5" />
          <rect x="286" y="349" width="12" height="44" rx="4" fill="#8D5B2F" stroke="#6D4A28" strokeWidth="3" />
          <rect x="412" y="349" width="12" height="44" rx="4" fill="#8D5B2F" stroke="#6D4A28" strokeWidth="3" />
          <ellipse cx="398" cy="340" rx="27" ry="6" fill="#FFFDF5" stroke="#B9C8D8" strokeWidth="3" />
          {/* teddy bear */}
          <g>
            <circle cx="676" cy="248" r="10" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" />
            <circle cx="724" cy="248" r="10" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" />
            <circle cx="676" cy="248" r="4" fill="#E8C9A0" />
            <circle cx="724" cy="248" r="4" fill="#E8C9A0" />
            <circle cx="700" cy="272" r="26" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="4" />
            <ellipse cx="700" cy="282" rx="12" ry="9" fill="#E8C9A0" stroke="#C9A06B" strokeWidth="2.5" />
            <circle cx="700" cy="277" r="3.5" fill="#4A3421" />
            <path d="M 695 285 Q 700 289 705 285" fill="none" stroke="#4A3421" strokeWidth="2" strokeLinecap="round" />
            <circle cx="690" cy="266" r="3" fill="#4A3421" />
            <circle cx="710" cy="266" r="3" fill="#4A3421" />
            <ellipse cx="700" cy="334" rx="34" ry="36" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="4" />
            <ellipse cx="700" cy="340" rx="20" ry="22" fill="#E8C9A0" stroke="#C9A06B" strokeWidth="2.5" />
            <ellipse cx="664" cy="318" rx="10" ry="16" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" transform="rotate(24 664 318)" />
            <ellipse cx="736" cy="318" rx="10" ry="16" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" transform="rotate(-24 736 318)" />
            <ellipse cx="672" cy="368" rx="12" ry="9" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" />
            <ellipse cx="728" cy="368" rx="12" ry="9" fill="#B98A5C" stroke="#8D5B2F" strokeWidth="3.5" />
          </g>
        </svg>
      </div>

      {/* occluders: chair over the ball, rug over the coin */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <g fill="#A9713B" stroke="#7A4A21" strokeWidth="3.5">
            <rect x="206" y="216" width="14" height="76" rx="5" />
            <rect x="136" y="284" width="92" height="14" rx="5" />
            <rect x="152" y="298" width="14" height="64" rx="5" />
            <rect x="200" y="298" width="14" height="64" rx="5" />
          </g>
          <rect x="382" y="374" width="148" height="58" rx="14" fill="#C97B4A" stroke="#9C5A32" strokeWidth="4" />
          <rect x="394" y="384" width="124" height="38" rx="8" fill="none" stroke="#E8B48C" strokeWidth="3" strokeDasharray="7 5" />
          <circle cx="412" cy="404" r="6" fill="#E8B48C" opacity="0.75" />
          <circle cx="500" cy="404" r="6" fill="#E8B48C" opacity="0.75" />
        </svg>
      </div>

      {/* round targets */}
      {ROUND.map((it, i) => {
        const isFound = found.includes(it.id);
        return (
          <button
            key={`rt${it.id}`}
            type="button"
            onClick={() => tapRound(it.id)}
            disabled={frozen}
            aria-label={fa ? it.fa : it.en}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(it.x)}%`,
              top: `${pctY(it.y)}%`,
              width: it.w,
              height: it.h,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              cursor: frozen ? "default" : "pointer",
              animation: hl && it.id === "ball" && !isFound ? "l566-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <span
              className="block h-full w-full"
              style={{
                animation: isFound && wave ? `l566-bounce .55s ease-in-out ${i * 0.09}s 2` : it.id === "bubble" ? "l566-bob 2.6s ease-in-out infinite" : undefined,
              }}
            >
              <RoundArt id={it.id} />
            </span>
            {isFound && (
              <>
                <span className="pointer-events-none absolute" style={{ left: "50%", top: "50%", width: "100%", height: "100%", border: "4px solid #FFD154", borderRadius: 999, animation: "l566-ring .55s ease-out forwards" }} />
                <span className="absolute flex items-center justify-center rounded-full" style={{ right: -8, top: -8, width: 22, height: 22, background: "#4CAF50", border: "3px solid #FFFDF5", animation: "pop-in .3s ease both" }}>
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
                    <path d="M 3 8.5 L 6.5 12 L 13 4.5" fill="none" stroke="#FFFDF5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </>
            )}
          </button>
        );
      })}

      {/* non-round distractors */}
      {FAKE.map((it) => {
        const bad = shakeTok.id === it.id;
        return (
          <button
            key={`fk${it.id}`}
            type="button"
            onClick={() => tapFake(it.id)}
            disabled={frozen}
            aria-label={fa ? it.fa : it.en}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(it.x)}%`,
              top: `${pctY(it.y)}%`,
              width: it.w,
              height: it.h,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              cursor: frozen ? "default" : "pointer",
            }}
          >
            <span key={`fa${bad ? shakeTok.t : 0}`} className="block h-full w-full" style={bad ? { animation: "l566-shake .45s ease" } : undefined}>
              <FakeArt id={it.id} />
            </span>
          </button>
        );
      })}

      {/* found counter */}
      <div className="pointer-events-none absolute" style={{ right: "3.5%", top: "3.2%", zIndex: 16 }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFFDF5", border: "2.5px solid #8C5A2B", color: "#8C5A2B" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `پیدا شده: ${num(found.length, "fa")} از ${num(6, "fa")}` : `Found: ${found.length} of 6`}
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
              ? "هر شش شیء گرد پیدا شد؛ حتی آن‌ها که پنهان بودند!"
              : "All six round things found — even the hidden ones!"
            : fa
              ? "اشیای گرد را لمس کن؛ بعضی‌ها پشت صندلی و زیر قالی پنهان‌اند!"
              : "Tap the round things; some hide behind the chair and under the rug!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#6d4a10", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همهٔ اشیای گرد پیدا شدند!" : "Every round thing found!"}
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
