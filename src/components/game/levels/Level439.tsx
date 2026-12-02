"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Telltale Reaction («واکنش آشکار»). DOCX:                */
/* «چه کسی رمز ورود را می‌داند؟» — display a WRONG code and watch the  */
/* reactions; only the informed suspect flinches. Mechanic: Wrong-Code */
/* Reaction Watch (special).                                           */
/* SCENE: wall + floor; a wooden door on the left with a keypad panel  */
/* (small dark screen + big «آزمایش» / "Test" button); three cute flat */
/* suspects in a row on the right, labeled «مظنون ۱/۲/۳».              */
/* INTERACTION: suspects are NOT tappable before the test — tapping    */
/* one fires a rate-limited onMistake + hint toast. Pressing Test once */
/* → screen shows the wrong code (1 2 3 ✗) glowing red, then staggered */
/* reactions (~300ms apart): suspects 1 & 2 shrug (arms up + floating  */
/* question marks), suspect 3 flinches (jumps, wide eyes, sweat drop)  */
/* — he knows the code. After reactions finish, tapping suspect 3 →   */
/* red dashed outline + bubble «او رمز را می‌داند!» → onProgress(1) → */
/* success badge «رمزدانا پیدا شد!» + confetti → onSolved ~1.4s.       */
/* Tapping a shrugging suspect → onMistake + head shake.               */
/* hintPulse: the Test button pulses until pressed; afterwards         */
/* suspect 3 pulses.                                                   */
/* KEY LAYOUT: door (70,110)-(240,400); keypad panel (256,168)-(358,   */
/* 300) — screen (272,186,70x40), Test at (307,262); suspects centers  */
/* (500,300)(660,300)(820,300) w 15%, suspect svg viewBox 130x160.     */
/* DIFFERS from L439-style: observation/social-deduction level — the   */
/* answer is revealed by an animation, not by the player's directly.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const SUSPECTS = [
  { x: 500, coat: "#E57373", coatDark: "#C04848", hat: "#EF5350" },
  { x: 660, coat: "#81C784", coatDark: "#5E9150", hat: "#4E9A55" },
  { x: 820, coat: "#FFB74D", coatDark: "#DB8E2A", hat: "#EAA23B" },
];

function SuspectArt({ i, mode }: { i: number; mode: "idle" | "shrug" | "flinch" | "jump" }) {
  const s = SUSPECTS[i];
  const shrug = mode === "shrug";
  const flinched = mode === "flinch" || mode === "jump";
  return (
    <svg viewBox="0 0 130 160" className="block h-full w-full" aria-hidden>
      <g style={{ animation: mode === "jump" ? "l439-jump .45s ease-in-out infinite alternate" : undefined }}>
        {/* question marks for shruggers */}
        {shrug && (
          <g fill="#E57373" fontSize="20" fontWeight="900" style={{ animation: "l439-q 1.4s ease-in-out infinite" }}>
            <text x="6" y="56">?</text>
            <text x="110" y="50">?</text>
          </g>
        )}
        {/* flinch sweat drop */}
        {flinched && (
          <path d="M 102 16 C 98 24 95 28 102 32 C 109 28 106 24 102 16 Z" fill="#A9D3E8" stroke="#7FB3C8" strokeWidth="1.5" style={{ animation: "l439-drop 1.2s ease-in-out infinite" }} />
        )}
        {/* body + arms */}
        <rect x="38" y="74" width="54" height="52" rx="16" fill={s.coat} stroke={s.coatDark} strokeWidth="3" />
        {shrug ? (
          <g stroke={s.coatDark} strokeWidth="7" strokeLinecap="round" fill="none">
            <path d="M 44 88 Q 22 94 26 66" />
            <path d="M 86 88 Q 108 94 104 66" />
            <circle cx="26" cy="62" r="6" fill="#FFE3C2" stroke="#C8A27A" strokeWidth="2" />
            <circle cx="104" cy="62" r="6" fill="#FFE3C2" stroke="#C8A27A" strokeWidth="2" />
          </g>
        ) : (
          <g stroke={s.coatDark} strokeWidth="7" strokeLinecap="round" fill="none">
            <line x1="44" y1="88" x2="32" y2="116" />
            <line x1="86" y1="88" x2="98" y2="116" />
            <circle cx="32" cy="120" r="5.5" fill="#FFE3C2" stroke="#C8A27A" strokeWidth="2" />
            <circle cx="98" cy="120" r="5.5" fill="#FFE3C2" stroke="#C8A27A" strokeWidth="2" />
          </g>
        )}
        {/* head */}
        <g>
          <circle cx="65" cy="42" r="26" fill="#FFE3C2" stroke="#C8A27A" strokeWidth="3" />
          {/* hats */}
          {i === 0 && <path d="M 40 34 Q 40 14 65 14 Q 90 14 90 34 L 90 38 L 40 38 Z" fill={s.hat} stroke={s.coatDark} strokeWidth="2.5" />}
          {i === 1 && (
            <g>
              <path d="M 40 36 Q 40 16 65 16 Q 90 16 90 36 Z" fill={s.hat} stroke={s.coatDark} strokeWidth="2.5" />
              <circle cx="65" cy="14" r="6" fill="#FFFDF5" stroke={s.coatDark} strokeWidth="2" />
            </g>
          )}
          {i === 2 && <path d="M 38 36 L 38 28 Q 38 14 65 14 Q 92 14 92 28 L 92 36 L 78 32 L 52 32 Z" fill={s.hat} stroke={s.coatDark} strokeWidth="2.5" />}
          {/* eyes */}
          {flinched ? (
            <g>
              <circle cx="55" cy="42" r="6" fill="#FFFDF5" stroke="#4E342E" strokeWidth="1.5" />
              <circle cx="75" cy="42" r="6" fill="#FFFDF5" stroke="#4E342E" strokeWidth="1.5" />
              <circle cx="55" cy="42" r="2.4" fill="#4E342E" />
              <circle cx="75" cy="42" r="2.4" fill="#4E342E" />
            </g>
          ) : (
            <g fill="#4E342E">
              <circle cx="55" cy="41" r="3" />
              <circle cx="75" cy="41" r="3" />
            </g>
          )}
          {/* mouth */}
          {flinched ? <circle cx="65" cy="56" r="4.5" fill="#8D6E63" /> : <path d="M 59 55 Q 65 58 71 55" fill="none" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  );
}

export default function Level439({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [tested, setTested] = useState(() => solved);
  const [stage, setStage] = useState(() => (solved ? 3 : 0));
  const [jump, setJump] = useState(false);
  const [caught, setCaught] = useState(() => solved);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function runTest() {
    if (solved || celebrate || tested) return;
    setTested(true);
    sfx.tick();
    onProgress(0.5);
    timers.current.push(window.setTimeout(() => { setStage(1); sfx.pop(); }, 300));
    timers.current.push(window.setTimeout(() => { setStage(2); sfx.pop(); }, 600));
    timers.current.push(
      window.setTimeout(() => {
        setStage(3);
        setJump(true);
        sfx.boing();
      }, 900)
    );
    timers.current.push(window.setTimeout(() => setJump(false), 1450));
  }

  function tapSuspect(i: number) {
    if (solved || celebrate) return;
    if (!tested) {
      wrong({
        fa: "اول دکمهٔ آزمایش را بزن تا واکنش‌ها را ببینی!",
        en: "Press the Test button first to watch the reactions!",
      });
      return;
    }
    if (i === 2) {
      if (stage < 3) return; /* reactions still playing */
      /* the informed one — catch him */
      setCaught(true);
      setCelebrate(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
      return;
    }
    /* a shrugging suspect knows nothing */
    sfx.click();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 650));
    wrong({
      fa: "او فقط شانه بالا می‌اندازد؛ او رمز را نمی‌داند.",
      en: "He just shrugs; he doesn't know the code.",
    });
  }

  const frozen = solved || celebrate;
  const hlTest = hintPulse > 0 && !frozen && !tested;
  const hlSuspect3 = hintPulse > 0 && !frozen && tested && !caught;

  return (
    <Scene bg="#F1E7D4">
      <style>{`
        @keyframes l439-jump { from { transform: translateY(0); } to { transform: translateY(-14px); } }
        @keyframes l439-q { 0%,100% { opacity: .55; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-5px); } }
        @keyframes l439-drop { 0%,100% { opacity: .6; } 50% { opacity: 1; } }
        @keyframes l439-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l439-glow { 0%,100% { filter: drop-shadow(0 0 2px rgba(229,57,53,.2)); } 50% { filter: drop-shadow(0 0 9px rgba(229,57,53,.8)); } }
        @keyframes l439-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
      `}</style>

      {/* wall + floor + door scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EDDD" stroke="#C9B896" strokeWidth="7" />
          <rect x="14" y="368" width="872" height="78" rx="14" fill="#E0CDA8" stroke="#C9B187" strokeWidth="4" />
          {/* door */}
          <rect x="70" y="110" width="170" height="290" rx="14" fill="#B08968" stroke="#8D6E63" strokeWidth="6" />
          <rect x="90" y="134" width="130" height="104" rx="10" fill="none" stroke="#8D6E63" strokeWidth="4" />
          <rect x="90" y="254" width="130" height="118" rx="10" fill="none" stroke="#8D6E63" strokeWidth="4" />
          <circle cx="216" cy="268" r="7" fill="#C9A227" stroke="#A8871F" strokeWidth="2.5" />
          {/* keypad panel */}
          <rect x="256" y="168" width="102" height="132" rx="14" fill="#ECEFF1" stroke="#90A4AE" strokeWidth="4" />
          <rect x="272" y="186" width="70" height="40" rx="8" fill="#263238" stroke="#37474F" strokeWidth="3" />
          <text x="307" y="213" textAnchor="middle" fontSize="19" fontWeight="900" fill={tested ? "#FF8A80" : "#B0BEC5"} style={tested ? { animation: "l439-glow 1.1s ease-in-out infinite" } : undefined}>
            {tested ? "123 ✗" : "••••"}
          </text>
        </svg>
      </div>

      {/* test button */}
      <button
        type="button"
        aria-label={fa ? "آزمایش رمز" : "test the code"}
        onClick={runTest}
        disabled={frozen || tested}
        className="absolute border-0"
        style={{
          left: `${pctX(307)}%`,
          top: `${pctY(262)}%`,
          width: "9.5%",
          minWidth: 66,
          height: "8.5%",
          transform: "translate(-50%, -50%)",
          background: tested ? "#CFD4CF" : "#FFD154",
          borderRadius: 999,
          boxShadow: "0 3px 0 rgba(0,0,0,.15)",
          outline: "3px solid",
          outlineColor: tested ? "#9AA39B" : "#C9A227",
          cursor: tested || frozen ? "default" : "pointer",
          zIndex: 14,
          animation: hlTest ? `l439-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <span className="text-xs font-black text-[#4E342E]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "آزمایش" : "Test"}
        </span>
      </button>

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div key={`sus${i}`} className="absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(300)}%`, width: "15%", minWidth: 104, aspectRatio: "130 / 160", transform: "translate(-50%, -50%)", zIndex: 12 }}>
          <button
            type="button"
            aria-label={fa ? `مظنون ${["اول", "دوم", "سوم"][i]}` : `suspect ${i + 1}`}
            onClick={() => tapSuspect(i)}
            disabled={frozen || (i === 2 && caught)}
            className="relative block h-full w-full border-0 bg-transparent p-0"
            style={{
              cursor: frozen ? "default" : "pointer",
              outline: i === 2 && caught ? "3.5px dashed #E53935" : undefined,
              outlineOffset: 4,
              borderRadius: 18,
              filter: i === 2 && caught ? "drop-shadow(0 0 8px rgba(229,57,53,.55))" : undefined,
              animation: shakeIdx === i ? "l439-no .55s ease both" : i === 2 && hlSuspect3 ? `l439-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <SuspectArt i={i} mode={i === 2 ? (jump ? "jump" : stage >= 3 ? "flinch" : "idle") : stage >= i + 1 ? "shrug" : "idle"} />
            {/* catch bubble above suspect 3 */}
            {i === 2 && caught && (
              <div className="pointer-events-none absolute z-30 w-max px-3 py-1" style={{ left: 0, right: 0, top: "-14%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E53935", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
                <span className="text-[11px] font-black text-[#C62828]" dir={fa ? "rtl" : "ltr"}>
                  {fa ? "او رمز را می‌داند!" : "He knows the code!"}
                </span>
              </div>
            )}
          </button>
          {/* label chip */}
          <div className="pointer-events-none absolute" style={{ left: "50%", bottom: "-16%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #C9B896", borderRadius: 999, padding: "1px 10px", whiteSpace: "nowrap" }} aria-hidden>
            <span className="text-[10px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
              {fa ? `مظنون ${["۱", "۲", "۳"][i]}` : `Suspect ${i + 1}`}
            </span>
          </div>
        </div>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "12%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "40%", top: "1.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "واکنش‌ها رمز را لو دادند! 🕵️"
              : "The reactions gave the code away! 🕵️"
            : !tested
              ? fa
                ? "رمز اشتباهی روی صفحه نشان بده و صورت‌ها را زیر نظر بگیر."
                : "Show a wrong code on the screen and watch their faces."
              : stage < 3
                ? fa
                  ? "دقت کن... کی دارد واکنش نشان می‌دهد؟"
                  : "Look closely... who is reacting?"
                : fa
                  ? "مظنونی که جا خورد، رمز را می‌داند؛ او را پیدا کن!"
                  : "The suspect who flinched knows the code — find him!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رمزدانا پیدا شد! 🕵️✨" : "Found who knows the code! 🕵️✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
