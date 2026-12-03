"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 556 — The Picture Memory («حافظهٔ تصویری»). DOCX (556):         */
/* «استاد تصویری را برای چند ثانیه نشان می‌دهد و سپس آن را می‌پوشاند؛    */
/* جای دو شیء عوض شده است.» solution: «دو شیء جابه‌جاشده را لمس کن.»     */
/* Mechanic: Swap-Spot Memory Trial (medium). Deterministic.            */
/* SCENE: 8 cute flat objects on two shelf rows (apple, book, cup,      */
/* star, key, flower, ball, fish at fixed slots), each hidden under a   */
/* «?» card cover with its slot number in Persian digits.               */
/* PHASES (timers in timers.current, cleared on unmount):               */
/* watch 0-3000ms — covers off, countdown ۳→۲→۱, «Memorize!».           */
/* swap 3000-4600ms — covers fade in at 3000; at 3400 the objects in    */
/* slots 1 (book) and 5 (flower) swap UNDER the covers instantly;       */
/* «Eyes closed…»; pick begins at 4600 (onProgress 0.35).               */
/* INTERACTION (pick): tap a cover → sfx.pop + l556-flip reveal for     */
/* 900ms then re-cover; selecting 2 cards → after 700ms: pair {1,5} ⇒   */
/* both stay gold + sfx.chime → win; else mistake + re-cover after      */
/* 900ms. First reveal of a swapped slot → onProgress 0.7.              */
/* hintPulse: covers of slots 1 and 5 in pick phase (l556-hint).        */
/* DIFFERS from L544/L555 constraint levels and pure card-match games:  */
/* a watch→swap→pick memory phase machine with a hidden deterministic   */
/* swap instead of symbol matching.                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

type Phase = "watch" | "swap" | "pick";

const SLOTS: Array<{ x: number; y: number }> = [
  { x: 150, y: 150 },
  { x: 300, y: 150 },
  { x: 450, y: 150 },
  { x: 600, y: 150 },
  { x: 300, y: 300 },
  { x: 450, y: 300 },
  { x: 600, y: 300 },
  { x: 750, y: 300 },
];

/* slot i holds object i; the hidden swap moves book (1) and flower (5) */
const IDENTITY_MAP = [0, 1, 2, 3, 4, 5, 6, 7];
const SWAPPED_MAP = [0, 5, 2, 3, 4, 1, 6, 7];

function ObjArt({ o }: { o: number }) {
  return (
    <g>
      {o === 0 && (
        <g>
          <line x1="0" y1="-14" x2="0" y2="-6" stroke="#6D4C41" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="8" cy="-11" rx="6" ry="3.5" fill="#7CB342" stroke="#558B2F" strokeWidth="2" transform="rotate(-24 8 -11)" />
          <circle cx="0" cy="5" r="14" fill="#EF6C60" stroke="#B23B31" strokeWidth="4" />
          <path d="M -6 0 Q -9 4 -7 9" fill="none" stroke="#FBD3CE" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {o === 1 && (
        <g>
          <rect x="-16" y="-12" width="32" height="24" rx="4" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" />
          <line x1="-9" y1="-12" x2="-9" y2="12" stroke="#4A2C6D" strokeWidth="3" />
          <line x1="2" y1="-5" x2="11" y2="-5" stroke="#EDE7F6" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="2" y1="0" x2="11" y2="0" stroke="#EDE7F6" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="2" y1="5" x2="11" y2="5" stroke="#EDE7F6" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {o === 2 && (
        <g>
          <path d="M -4 -12 q 3 -4 0 -8" fill="none" stroke="#7FD1C8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 3 -12 q 3 -4 0 -8" fill="none" stroke="#7FD1C8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M -11 -8 L 11 -8 L 8 10 Q 0 14 -8 10 Z" fill="#4DB6AC" stroke="#2E7D71" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 11 -4 Q 18 -2 14 6 Q 12 9 8 8" fill="none" stroke="#2E7D71" strokeWidth="3.5" />
        </g>
      )}
      {o === 3 && <path d="M 0 -17 L 5 -6.5 L 16.5 -5.5 L 8 2.5 L 10.5 14 L 0 8 L -10.5 14 L -8 2.5 L -16.5 -5.5 L -5 -6.5 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />}
      {o === 4 && (
        <g>
          <circle cx="-8" cy="-4" r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
          <circle cx="-8" cy="-4" r="2.5" fill="#FFFDF5" />
          <rect x="0" y="-2" width="20" height="6" rx="3" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <rect x="12" y="4" width="5" height="8" rx="2" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
          <rect x="18" y="4" width="5" height="6" rx="2" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
        </g>
      )}
      {o === 5 && (
        <g>
          {[[0, -9], [8.6, -2.8], [5.3, 7.3], [-5.3, 7.3], [-8.6, -2.8]].map(([px, py], i) => (
            <circle key={`pt${i}`} cx={px} cy={py} r="5.5" fill="#B39DDB" stroke="#7E57C2" strokeWidth="3" />
          ))}
          <circle cx="0" cy="0" r="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
        </g>
      )}
      {o === 6 && (
        <g>
          <circle cx="0" cy="0" r="15" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="4" />
          <path d="M 0 -15 A 15 15 0 0 1 13 -7.5 L 0 0 Z" fill="#FFD154" />
          <path d="M 0 15 A 15 15 0 0 1 -13 7.5 L 0 0 Z" fill="#9575CD" />
        </g>
      )}
      {o === 7 && (
        <g>
          <path d="M 10 -2 L 20 -9 L 20 9 Z" fill="#4DB6AC" stroke="#2E7D71" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="-3" cy="0" rx="13" ry="9" fill="#4DB6AC" stroke="#2E7D71" strokeWidth="4" />
          <circle cx="-9" cy="-2" r="2.2" fill="#26534E" />
        </g>
      )}
    </g>
  );
}

export default function Level556({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [phase, setPhase] = useState<Phase>(() => (solved ? "pick" : "watch"));
  const [count, setCount] = useState(3);
  const [coversOn, setCoversOn] = useState(() => solved);
  const [swapped, setSwapped] = useState(() => solved);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>(() => (solved ? [1, 5] : []));
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const evalLockRef = useRef(false);
  const swapFoundRef = useRef(false);
  const timers = useRef<number[]>([]);
  const progRef = useRef(onProgress);

  useEffect(() => {
    progRef.current = onProgress;
  });

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* deterministic phase machine — no timers at all when solved initially */
  useEffect(() => {
    if (solved) return;
    timers.current.push(window.setTimeout(() => setCount(2), 1000));
    timers.current.push(window.setTimeout(() => setCount(1), 2000));
    timers.current.push(window.setTimeout(() => {
      setPhase("swap");
      setCoversOn(true);
      sfx.tick();
    }, 3000));
    timers.current.push(window.setTimeout(() => setSwapped(true), 3400));
    timers.current.push(window.setTimeout(() => {
      setPhase("pick");
      progRef.current(0.35);
    }, 4600));
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [solved]);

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

  function tap(slot: number) {
    if (solved || celebrate || phase !== "pick") return;
    if (found.includes(slot) || open.includes(slot) || evalLockRef.current) return;
    sfx.pop();
    const next = [...open, slot];
    setOpen(next);
    if ((slot === 1 || slot === 5) && !swapFoundRef.current) {
      swapFoundRef.current = true;
      onProgress(0.7);
    }
    if (next.length === 2) {
      evalLockRef.current = true;
      timers.current.push(
        window.setTimeout(() => {
          const isPair = next.includes(1) && next.includes(5);
          if (isPair) {
            setFound([1, 5]);
            setOpen([]);
            sfx.chime();
            win();
          } else {
            wrong({ fa: "این دو جابه‌جا نشده بودند! دوباره نگاه کن.", en: "Those two weren't swapped — look again!" });
            timers.current.push(
              window.setTimeout(() => {
                setOpen([]);
                evalLockRef.current = false;
              }, 900)
            );
          }
        }, 700)
      );
    }
    /* first pick stays revealed until the second card is tapped —
       auto-recovering after 900ms made pairing impossible */
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const objAtSlot = swapped ? SWAPPED_MAP : IDENTITY_MAP;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l556-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l556-flip { 0% { transform: perspective(320px) rotateY(0deg); } 50% { transform: perspective(320px) rotateY(90deg) scale(1.06); } 100% { transform: perspective(320px) rotateY(0deg); } }
        @keyframes l556-cover-in { 0% { opacity: 0; transform: scale(.7); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes l556-count { 0%,100% { transform: scale(1); } 50% { transform: scale(1.16); } }
      `}</style>

      {/* shelves + objects */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* the master's little framed picture */}
          <g>
            <rect x="42" y="34" width="58" height="46" rx="8" fill="#FFEFC9" stroke="#4A2C6D" strokeWidth="4" />
            <circle cx="71" cy="54" r="11" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            <circle cx="67" cy="52" r="1.8" fill="#4A2C6D" />
            <circle cx="75" cy="52" r="1.8" fill="#4A2C6D" />
            <path d="M 66 58 q 5 4 10 0" fill="none" stroke="#4A2C6D" strokeWidth="2" strokeLinecap="round" />
            <rect x="52" y="68" width="38" height="6" rx="3" fill="#B39DDB" />
          </g>
          <path d="M 770 60 l 6 12 l 12 6 l -12 6 l -6 12 l -6 -12 l -12 -6 l 12 -6 Z" fill="#B39DDB" opacity="0.7" />
          {/* shelf rows */}
          <rect x="90" y="100" width="570" height="100" rx="18" fill="#EFE6F9" stroke="#C9B6E6" strokeWidth="4" />
          <rect x="240" y="250" width="570" height="100" rx="18" fill="#EFE6F9" stroke="#C9B6E6" strokeWidth="4" />
          {/* objects (the hidden swap moves slots 1 and 5 under the covers) */}
          {objAtSlot.map((oi, slot) => (
            <g key={`obj${slot}`} transform={`translate(${SLOTS[slot].x} ${SLOTS[slot].y})`}>
              <ObjArt o={oi} />
            </g>
          ))}
        </svg>
      </div>

      {/* task chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(34)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام دو شیء جابه‌جا شده‌اند؟" : "Which two objects were swapped?"}
        </span>
      </div>

      {/* countdown numeral (watch phase) */}
      {phase === "watch" && !frozen && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "64%", margin: "0 auto", width: "fit-content", zIndex: 30 }}>
          <div
            className="flex items-center justify-center rounded-full"
            style={{ width: 74, height: 74, background: "radial-gradient(circle at 34% 30%, #FFE792, #E8B93B 80%)", border: "4px solid #4A2C6D", animation: "l556-count .95s ease-in-out infinite" }}
          >
            <span className="text-[34px] font-black" style={{ color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
              {num(count, lang)}
            </span>
          </div>
        </div>
      )}

      {/* card covers (fade in at the swap phase, stay through pick) */}
      {coversOn &&
        SLOTS.map((s, slot) => {
          const isFound = found.includes(slot);
          const isOpen = isFound || open.includes(slot);
          const wantHint = hl && phase === "pick" && !isFound && (slot === 1 || slot === 5);
          const blocked = frozen || phase !== "pick" || isFound || open.includes(slot) || evalLockRef.current;
          return (
            <button
              key={`cov${slot}`}
              type="button"
              onClick={() => tap(slot)}
              disabled={blocked}
              aria-label={fa ? `کارت ${num(slot + 1, "fa")}` : `card ${slot + 1}`}
              className="absolute flex items-center justify-center rounded-2xl border-0 p-0"
              style={{
                left: `${pctX(s.x - 55)}%`,
                top: `${pctY(s.y - 55)}%`,
                width: `${(110 / 900) * 96}%`,
                height: `${(110 / 460) * 82}%`,
                background: isFound ? "radial-gradient(circle at 34% 30%, #FFE792, #E8B93B 80%)" : isOpen ? "#FFFDF5" : "#B39DDB",
                border: `3px solid ${isFound ? "#C9A227" : "#4A2C6D"}`,
                borderRadius: 16,
                boxShadow: "0 3px 0 rgba(74,44,109,.35)",
                zIndex: 22,
                cursor: blocked ? "default" : "pointer",
                animation: wantHint ? "l556-hint 1.1s ease-in-out infinite" : isOpen && !isFound ? "l556-flip .5s ease" : "l556-cover-in .4s ease both",
              }}
            >
              {isOpen ? (
                <>
                  <svg viewBox="-26 -26 52 52" className="h-[72%] w-[72%]" aria-hidden>
                    <ObjArt o={objAtSlot[slot]} />
                  </svg>
                  {isFound && (
                    <svg viewBox="0 0 16 16" className="absolute" style={{ top: 3, right: 4, width: 15, height: 15 }} aria-hidden>
                      <circle cx="8" cy="8" r="7" fill="#4CAF50" stroke="#FFFDF5" strokeWidth="1.5" />
                      <path d="M 5 8 L 7 10 L 11 5.5" fill="none" stroke="#FFFDF5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </>
              ) : (
                <>
                  <span className="text-[26px] font-black leading-none" style={{ color: "#FFFDF5" }}>
                    {fa ? "؟" : "?"}
                  </span>
                  <span className="absolute rounded-full px-1.5 text-[9px] font-black" style={{ bottom: 3, left: 0, right: 0, margin: "0 auto", width: "fit-content", background: "#4A2C6D", color: "#FFFDF5" }} dir={fa ? "rtl" : "ltr"}>
                    {num(slot + 1, lang)}
                  </span>
                </>
              )}
            </button>
          );
        })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "66%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "جفت درست: کتاب و گل!"
              : "Correct pair: the book and the flower!"
            : phase === "watch"
              ? fa
                ? "به‌خاطر بسپار!"
                : "Memorize!"
              : phase === "swap"
                ? fa
                  ? "یک لحظه چشم بردار…"
                  : "Eyes closed for a moment…"
                : fa
                  ? "دو شیء جابه‌جاشده را لمس کن!"
                  : "Tap the two swapped objects!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #4A2C6D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عالی! دو شیء جابه‌جا را یافتی" : "Great — you found the swapped pair!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
