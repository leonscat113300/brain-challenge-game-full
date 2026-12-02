"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 493 — Tomorrow's Clock («ساعتِ فردا»). World 52:               */
/* «دروازهٔ نهایی» — a dark pine night observatory under green          */
/* auroras. A reference card at the top shows TODAY («۱۵ مهر» /         */
/* Mehr 15); three clock cards below each carry a cute analog face      */
/* and a date banner: yesterday (14), today (15), tomorrow (16), with   */
/* sun / sun-and-moon / moon icons. The player must pick the clock      */
/* that belongs to the future. The right card glows green and the       */
/* gate to tomorrow opens. Mechanic: Tomorrow-Date Clock Pick (easy).   */
/* SCENE: bg #223A31; today card (450,92) w24%; clock cards at          */
/* (230,255) (450,255) (670,255) w20%; aurora arcs; twinkling stars;    */
/* floor band #2C4A3E.                                                  */
/* INTERACTION: click card2 (tomorrow) → sfx.click, green glow,         */
/* onProgress(.6), win after 500ms. card0 → mistake "in the past!",     */
/* card1 → mistake "that is today!" + shake on the tapped card.         */
/* hintPulse: 1→glow today-card; 2→today + all clock cards mild;        */
/* 3→strong glow correct card only.                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const TODAY = { x: 450, y: 92 };
const CARDS = [
  { x: 230, y: 255, day: 14, sky: "sun" as const, hour: -60 },
  { x: 450, y: 255, day: 15, sky: "duo" as const, hour: 0 },
  { x: 670, y: 255, day: 16, sky: "moon" as const, hour: 60 },
];

/* cute analog clock card: sky icon + face + tick dots + hands */
function ClockCardArt({ sky, hour }: { sky: "sun" | "duo" | "moon"; hour: number }) {
  return (
    <svg viewBox="0 0 200 240" className="block h-full w-full" aria-hidden>
      {/* sky icon */}
      {sky === "sun" && (
        <g>
          <circle cx="100" cy="28" r="10" fill="#FFD154" stroke="#E0A63C" strokeWidth="3" />
          {Array.from({ length: 6 }).map((_, r) => {
            const a = (r * 60 * Math.PI) / 180;
            return (
              <line
                key={`ray${r}`}
                x1={100 + Math.sin(a) * 14}
                y1={28 - Math.cos(a) * 14}
                x2={100 + Math.sin(a) * 19}
                y2={28 - Math.cos(a) * 19}
                stroke="#E0A63C"
                strokeWidth="3"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
      {sky === "duo" && (
        <g>
          <circle cx="88" cy="28" r="10" fill="#FFD154" stroke="#E0A63C" strokeWidth="3" />
          <g transform="translate(104 16) scale(1.05)">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" fill="#BFD4E6" stroke="#8FA6C0" strokeWidth="2" />
          </g>
        </g>
      )}
      {sky === "moon" && (
        <g>
          <g transform="translate(88 12) scale(1.35)">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" fill="#BFD4E6" stroke="#8FA6C0" strokeWidth="2" />
          </g>
          <circle cx="128" cy="20" r="2.5" fill="#BFD4E6" opacity="0.8" />
          <circle cx="68" cy="38" r="2" fill="#BFD4E6" opacity="0.7" />
        </g>
      )}
      {/* clock face */}
      <circle cx="100" cy="118" r="54" fill="#FFF7E0" stroke="#35604B" strokeWidth="6" />
      {Array.from({ length: 12 }).map((_, t) => {
        const a = (t * 30 * Math.PI) / 180;
        const tx = 100 + Math.sin(a) * 44;
        const ty = 118 - Math.cos(a) * 44;
        return <circle key={`tk${t}`} cx={tx} cy={ty} r={t % 3 === 0 ? 3.5 : 2} fill="#8FAE9B" />;
      })}
      <line x1="100" y1="118" x2="100" y2="94" stroke="#35604B" strokeWidth="6" strokeLinecap="round" transform={`rotate(${hour} 100 118)`} />
      <line x1="100" y1="118" x2="100" y2="84" stroke="#C25E5E" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="118" r="5" fill="#C25E5E" />
    </svg>
  );
}

export default function Level493({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [picked, setPicked] = useState(() => (solved ? 2 : -1));
  const [shakeIdx, setShakeIdx] = useState(-1);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* pick the clock that belongs to tomorrow */
  function tapCard(i: number) {
    if (winRef.current || solved || celebrate || picked >= 0) return;
    if (i === 2) {
      setPicked(2);
      sfx.click();
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => winSequence(), 500));
      return;
    }
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(-1), 450));
    wrong(
      i === 0
        ? { fa: "این تاریخ گذشته است!", en: "That date is in the past!" }
        : { fa: "این امروز است، نه فردا!", en: "That is today, not tomorrow!" }
    );
  }

  const frozen = solved || celebrate;
  const hlToday = (hintPulse === 1 || hintPulse === 2) && !frozen;
  const hlCards = hintPulse === 2 && !frozen;
  const hlCorrect = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#223A31">
      <style>{`
        @keyframes l493-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l493-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l493-win { 0%,100% { filter: drop-shadow(0 0 5px rgba(102,187,106,.6)); } 50% { filter: drop-shadow(0 0 16px #66BB6A); } }
        @keyframes l493-shake { 0%,100% { transform: translate(-50%, -50%) translateX(0); } 25% { transform: translate(-50%, -50%) translateX(-6px); } 50% { transform: translate(-50%, -50%) translateX(6px); } 75% { transform: translate(-50%, -50%) translateX(-6px); } }
        @keyframes l493-twinkle { 0% { opacity: .25; } 100% { opacity: .85; } }
      `}</style>

      {/* scenery: dark pine night with auroras */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#223A31" stroke="#3E5C4E" strokeWidth="7" />
          {/* faint aurora arcs */}
          <path d="M -30 150 Q 200 30 460 110 T 930 70" stroke="#5E9C78" strokeWidth="44" fill="none" opacity="0.14" strokeLinecap="round" />
          <path d="M -30 210 Q 260 90 520 160 T 930 130" stroke="#7BE0AE" strokeWidth="30" fill="none" opacity="0.10" strokeLinecap="round" />
          <path d="M -30 90 Q 300 -10 620 60 T 930 20" stroke="#4E8A6A" strokeWidth="26" fill="none" opacity="0.12" strokeLinecap="round" />
          {/* floor band */}
          <rect x="6" y="368" width="888" height="86" fill="#2C4A3E" opacity="0.9" />
          <path d="M 6 372 L 894 372" stroke="#3E5C4E" strokeWidth="4" opacity="0.8" />
          {/* twinkling stars */}
          {(
            [
              [120, 70, 3],
              [320, 150, 4],
              [560, 60, 3],
              [760, 120, 4],
              [850, 220, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#BFD8C7" style={{ animation: `l493-twinkle ${1.7 + (si % 3) * 0.6}s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* TODAY reference card */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(TODAY.x)}%`,
          top: `${pctY(TODAY.y)}%`,
          width: "24%",
          minWidth: 220,
          aspectRatio: "300 / 74",
          transform: "translate(-50%, -50%)",
          zIndex: 10,
          background: "#F3EFD9",
          border: "3px solid #35604B",
          borderRadius: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
          animation: hlToday ? `l493-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <span className="text-xs font-black" style={{ background: "#35604B", color: "#F3EFD9", borderRadius: 999, padding: "2px 12px" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "امروز" : "TODAY"}
        </span>
        <span className="text-lg font-black text-[#2C4A3E]" dir={fa ? "rtl" : "ltr"}>
          {fa ? num("15 مهر") : "Mehr 15"}
        </span>
      </div>

      {/* three clock cards */}
      {CARDS.map((c, i) => {
        const isPicked = picked === i;
        return (
          <div
            key={`card${i}`}
            role="button"
            aria-label={fa ? `ساعت ${num(`${c.day} مهر`)}` : `clock showing Mehr ${c.day}`}
            onClick={() => tapCard(i)}
            style={{
              position: "absolute",
              left: `${pctX(c.x)}%`,
              top: `${pctY(c.y)}%`,
              width: "20%",
              minWidth: 150,
              aspectRatio: "200 / 240",
              transform: "translate(-50%, -50%)",
              zIndex: 14,
              background: isPicked ? "#F0F9EF" : "#FFFDF4",
              border: `4px solid ${isPicked ? "#66BB6A" : "#35604B"}`,
              borderRadius: 18,
              cursor: frozen || picked >= 0 ? "default" : "pointer",
              transition: "border-color .4s ease, background .4s ease",
              filter: "drop-shadow(0 5px 7px rgba(0,0,0,.35))",
              animation: shakeIdx === i ? "l493-shake .4s ease" : isPicked ? "l493-win 1.4s ease-in-out infinite" : hlCorrect && i === 2 ? "l493-strong 1.1s ease-in-out infinite" : hlCards ? `l493-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <ClockCardArt sky={c.sky} hour={c.hour} />
            <div style={{ position: "absolute", left: "8%", right: "8%", bottom: "6%", height: "17%", background: "#F3EFD9", border: "2.5px solid #35604B", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span className="text-xs font-black text-[#2C4A3E]" dir={fa ? "rtl" : "ltr"}>
                {fa ? num(`${c.day} مهر`) : `Mehr ${c.day}`}
              </span>
            </div>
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#CFE3D6]" style={{ textShadow: "0 1px 3px rgba(8,16,12,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "تاریخ فردا را پیدا کردم؛ دروازهٔ آینده باز شد."
              : "I found tomorrow's date; the gate to the future opened."
            : fa
              ? "کدام ساعت متعلق به آینده است؟"
              : "Which clock belongs to the future?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#223A31", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ساعت آینده پیدا شد!" : "Tomorrow's clock found!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#35604B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
