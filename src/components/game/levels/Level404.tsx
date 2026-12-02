"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 404 — The Safe Code («رمز گاوصندوق»). DOCX:                   */
/* «رمز گاوصندوق را پیدا کن.» — «تعداد قاب‌های روی دیوار را بشمار و     */
/* عدد را وارد کن.»                                                    */
/* Mechanic: Frame Count Keypad Entry (medium). Detective office:      */
/* WALL: exactly 4 picture frames in a 2×2 grid — (165,125) (285,125)  */
/* (165,225) (285,225) — cat, flower, house, magnifier. RIGHT: steel   */
/* SAFE (636,42)-(864,302) with a swinging door; a clue card pinned    */
/* beside it (595,120) reads «رمز: قاب‌ها ، شمع‌ها»/"Code: frames,     */
/* candles"; the door carries an LCD (750,90) and a 3×4 keypad of      */
/* round buttons — cols x=700/750/800, rows y=118/170/222/274. A desk  */
/* under the safe holds 3 lit kawaii candles (640,296) (715,296)       */
/* (790,296). CODE = 4 frames, 3 candles → "43".                       */
/* INTERACTION: press 4 → LCD shows «۴»/"4" (onProgress .5); press 3   */
/* → door swings open (rotateY), golden medal glows, chime→fanfare →   */
/* onSolved ~2s. Wrong 2-digit combo → LCD shakes, sfx.fail,           */
/* onMistake «رمز درست نیست؛ دوباره بشمار», display resets after       */
/* 600ms. Keypad buttons ≥44px tap targets. hintPulse → keyed gold     */
/* glow on the frames group + the clue card.                           */
/* KEY COORDS: frames (165,125)(285,125)(165,225)(285,225), clue card  */
/* (595,120), LCD (750,90), keypad (700/750/800 × 118/170/222/274).    */
/* DIFFERS from L397-style keypads: the code must be COUNTED from the  */
/* scene (frames then candles), not read from a note.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const FRAME_POS = [
  { x: 165, y: 125, p: 0 },
  { x: 285, y: 125, p: 1 },
  { x: 165, y: 225, p: 2 },
  { x: 285, y: 225, p: 3 },
];
const KEYS: Array<string | null> = ["1", "2", "3", "4", "5", "6", "7", "8", "9", null, "0", null];
const COL_PCT = [25, 50, 75];
const ROW_PCT = [26.9, 48.7, 70.6, 92.4];
const FA_DIGITS: Record<string, string> = { "0": "۰", "1": "۱", "2": "۲", "3": "۳", "4": "۴", "5": "۵", "6": "۶", "7": "۷", "8": "۸", "9": "۹" };
const CONFETTI_COLORS = ["#FFD54F", "#9FB2BC", "#F48FB1", "#7CB56B"];

function FramePicture({ p }: { p: number }) {
  if (p === 0) {
    return (
      <g>
        <path d="M 152 118 L 154 106 L 162 114 Z" fill="#E8A26B" stroke="#B05A3C" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 178 118 L 176 106 L 168 114 Z" fill="#E8A26B" stroke="#B05A3C" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="165" cy="128" r="15" fill="#E8A26B" stroke="#B05A3C" strokeWidth="2.5" />
        <circle cx="159" cy="126" r="2.2" fill="#4E342E" />
        <circle cx="171" cy="126" r="2.2" fill="#4E342E" />
        <path d="M 161 133 Q 165 136 169 133" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (p === 1) {
    return (
      <g>
        <line x1="285" y1="148" x2="285" y2="132" stroke="#5E9150" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="296" cy="121" r="7" fill="#F48FB1" stroke="#D16A97" strokeWidth="2" />
        <circle cx="288" cy="132" r="7" fill="#F48FB1" stroke="#D16A97" strokeWidth="2" />
        <circle cx="276" cy="127" r="7" fill="#F48FB1" stroke="#D16A97" strokeWidth="2" />
        <circle cx="276" cy="115" r="7" fill="#F48FB1" stroke="#D16A97" strokeWidth="2" />
        <circle cx="288" cy="110" r="7" fill="#F48FB1" stroke="#D16A97" strokeWidth="2" />
        <circle cx="285" cy="121" r="6" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
      </g>
    );
  }
  if (p === 2) {
    return (
      <g>
        <rect x="146" y="222" width="38" height="24" rx="4" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
        <path d="M 140 222 L 165 204 L 190 222 Z" fill="#D76A4A" stroke="#B05A3C" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="159" y="232" width="12" height="14" rx="3" fill="#6D4C41" />
        <circle cx="180" cy="212" r="6" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="282" cy="220" r="13" fill="#CFE6F5" stroke="#607D8B" strokeWidth="3.5" />
      <line x1="291" y1="229" x2="303" y2="241" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
      <path d="M 275 216 Q 280 211 286 213" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

function MedalArt() {
  return (
    <svg viewBox="0 0 100 110" className="block w-full" aria-hidden>
      <path d="M 32 6 L 46 34 L 22 40 Z" fill="#EF5350" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 68 6 L 54 34 L 78 40 Z" fill="#EF5350" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="62" r="34" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
      <circle cx="50" cy="62" r="24" fill="#FFE082" stroke="#C9A227" strokeWidth="2.5" />
      <path d="M 50 44 L 53 51 L 60 51 L 55 56 L 57 63 L 50 59 L 43 63 L 45 56 L 40 51 L 47 51 Z" fill="#FFC107" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="44" cy="70" r="2.4" fill="#4E342E" />
      <circle cx="56" cy="70" r="2.4" fill="#4E342E" />
      <path d="M 46 77 Q 50 81 54 77" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M 28 50 q 4 -4 8 -5" stroke="#FFFDF5" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

export default function Level404({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [entered, setEntered] = useState("");
  const [doorOpen, setDoorOpen] = useState(false);
  const [lcdShake, setLcdShake] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const openedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  function press(d: string) {
    if (solved || doneRef.current || openedRef.current) return;
    if (entered.length >= 2) return;
    sfx.tick();
    const next = entered + d;
    setEntered(next);
    if (next.length === 1) {
      if (d === "4" && !progRef.current) {
        progRef.current = true;
        onProgress(0.5);
      }
      return;
    }
    /* two digits entered — check the code */
    timers.current.push(
      setTimeout(() => {
        setEntered("");
      }, 600)
    );
    if (next === "43") {
      openedRef.current = true;
      setDoorOpen(true);
      onProgress(1);
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.coin(), 600));
      timers.current.push(setTimeout(() => sfx.chime(), 1000));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2100)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setLcdShake(true);
    timers.current.push(setTimeout(() => setLcdShake(false), 600));
    onMistake({ fa: "رمز درست نیست؛ دوباره بشمار", en: "Wrong code; count again." });
  }

  const hlFrames = hintPulse > 0 && !done && !solved;
  const hlCard = hintPulse > 0 && !done && !solved;
  const shown = entered === "" ? "" : entered.split("").map((c) => (fa ? FA_DIGITS[c] ?? c : c)).join("");

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l404-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l404-medal { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.7)); } 50% { filter: drop-shadow(0 0 16px rgba(255,209,84,1)); } }
        @keyframes l404-glow { 0%,100% { opacity: .18; } 50% { opacity: .34; } }
      `}</style>

      {/* detective-office scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="5" />
          <rect x="25" y="286" width="850" height="16" fill="#E8D5B5" />
          <rect x="25" y="302" width="850" height="133" rx="24" fill="#D9B08C" />
          {[120, 240, 360, 480].map((x) => (
            <line key={x} x1={x} y1="308" x2={x} y2="430" stroke="#C9A26B" strokeWidth="3" />
          ))}
          {/* four picture frames (2×2) — the hint pulses this group */}
          <g style={hlFrames ? { animation: `l404-hint 1.1s ease-in-out ${hintPulse}` } : undefined}>
            {FRAME_POS.map((f) => (
              <g key={`fr${f.p}`}>
                <rect x={f.x - 48} y={f.y - 42} width="96" height="84" rx="8" fill={f.p % 2 === 0 ? "#8D6E63" : "#C9A227"} stroke={f.p % 2 === 0 ? "#5D4037" : "#8D6E63"} strokeWidth="4" />
                <rect x={f.x - 38} y={f.y - 33} width="76" height="64" rx="5" fill="#FFF8E1" />
                <FramePicture p={f.p} />
              </g>
            ))}
          </g>
          {/* the safe (door is an HTML overlay above) */}
          <rect x="636" y="42" width="228" height="260" rx="20" fill="#9FB2BC" stroke="#5D4037" strokeWidth="5" />
          <circle cx="654" cy="60" r="5" fill="#607D8B" />
          <circle cx="846" cy="60" r="5" fill="#607D8B" />
          <circle cx="654" cy="284" r="5" fill="#607D8B" />
          <circle cx="846" cy="284" r="5" fill="#607D8B" />
          <rect x="656" y="54" width="188" height="236" rx="12" fill="#4A3660" stroke="#372A50" strokeWidth="3" />
          <rect x="664" y="218" width="172" height="10" rx="4" fill="#372A50" />
          {/* desk with three lit candles */}
          <rect x="560" y="296" width="310" height="22" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="584" y="318" width="18" height="110" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="828" y="318" width="18" height="110" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <g>
            <circle cx="640" cy="246" r="20" fill="#FFB74D" style={{ animation: "l404-glow 1.3s ease-in-out infinite" }} />
            <rect x="629" y="258" width="22" height="38" rx="5" fill="#FFF3D6" stroke="#E0C48F" strokeWidth="3" />
            <line x1="640" y1="252" x2="640" y2="258" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="640" cy="246" rx="6" ry="10" fill="#FFB74D" />
            <ellipse cx="640" cy="248" rx="3" ry="5.5" fill="#FFE082" />
            <circle cx="636" cy="282" r="1.8" fill="#4E342E" />
            <circle cx="644" cy="282" r="1.8" fill="#4E342E" />
            <path d="M 637 287 Q 640 290 643 287" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
          <g>
            <circle cx="715" cy="238" r="20" fill="#FFB74D" style={{ animation: "l404-glow 1.3s .3s ease-in-out infinite" }} />
            <rect x="704" y="250" width="22" height="46" rx="5" fill="#FFF3D6" stroke="#E0C48F" strokeWidth="3" />
            <line x1="715" y1="244" x2="715" y2="250" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="715" cy="238" rx="6" ry="10" fill="#FFB74D" />
            <ellipse cx="715" cy="240" rx="3" ry="5.5" fill="#FFE082" />
            <circle cx="711" cy="278" r="1.8" fill="#4E342E" />
            <circle cx="719" cy="278" r="1.8" fill="#4E342E" />
            <path d="M 712 283 Q 715 286 718 283" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
          <g>
            <circle cx="790" cy="242" r="20" fill="#FFB74D" style={{ animation: "l404-glow 1.3s .6s ease-in-out infinite" }} />
            <rect x="779" y="254" width="22" height="42" rx="5" fill="#FFF3D6" stroke="#E0C48F" strokeWidth="3" />
            <line x1="790" y1="248" x2="790" y2="254" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="790" cy="242" rx="6" ry="10" fill="#FFB74D" />
            <ellipse cx="790" cy="244" rx="3" ry="5.5" fill="#FFE082" />
            <circle cx="786" cy="280" r="1.8" fill="#4E342E" />
            <circle cx="794" cy="280" r="1.8" fill="#4E342E" />
            <path d="M 787 285 Q 790 288 793 285" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* clue card pinned beside the safe (hint pulses it) */}
      <div className="absolute" style={{ left: `${pctX(595)}%`, top: `${pctY(120)}%`, width: "13.5%", minWidth: 106, transform: "translate(-50%, -50%) rotate(-5deg)", zIndex: 14 }}>
        <div
          className="relative"
          style={{
            animation: hlCard ? `l404-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            background: "#FFFDF5",
            border: "3px solid #D9C6A6",
            borderRadius: 10,
            padding: "10px 6px 7px",
            boxShadow: "0 2px 5px rgba(0,0,0,.12)",
          }}
        >
          <div style={{ position: "absolute", left: "50%", top: -7, width: 12, height: 12, transform: "translateX(-50%)", background: "#EF5350", border: "2px solid #C62828", borderRadius: 999 }} />
          <p className="text-center text-[10.5px] font-black leading-snug text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "رمز: قاب‌ها ، شمع‌ها" : "Code: frames, candles"}
          </p>
        </div>
      </div>

      {/* golden medal revealed inside the safe */}
      {doorOpen && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(750)}%`, top: `${pctY(182)}%`, width: "12%", minWidth: 84, transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
          <div style={{ animation: "pop-in .5s ease both" }}>
            <div style={{ animation: "l404-medal 1.6s ease-in-out infinite" }}>
              <MedalArt />
            </div>
          </div>
        </div>
      )}

      {/* safe door — carries the LCD + keypad, swings open on the right code */}
      <div className="absolute" style={{ left: `${pctX(750)}%`, top: `${pctY(173)}%`, width: "21.3%", minWidth: 170, height: "42.4%", minHeight: 150, transform: "translate(-50%, -50%)", perspective: 700, zIndex: 20 }}>
        <div className="relative h-full w-full" style={{ transformOrigin: "left center", transform: doorOpen ? "rotateY(-106deg)" : "rotateY(0deg)", transition: "transform 1.1s cubic-bezier(.4,0,.2,1)", transformStyle: "preserve-3d" }}>
          <div className="relative h-full w-full" style={{ background: "#B7C6D1", border: "4px solid #607D8B", borderRadius: 14, boxShadow: "0 4px 10px rgba(0,0,0,.25)" }}>
            {[32, 56, 80].map((t) => (
              <div key={t} className="absolute" style={{ left: "8%", right: "8%", top: `${t}%`, height: 2, background: "rgba(255,255,255,.35)" }} />
            ))}
            <div className="absolute" style={{ left: -7, top: "24%", width: 10, height: "11%", background: "#455A64", borderRadius: 4 }} />
            <div className="absolute" style={{ left: -7, top: "66%", width: 10, height: "11%", background: "#455A64", borderRadius: 4 }} />
            <div className="absolute" style={{ right: "5%", top: "47%", width: 16, height: 16, background: "#FFD154", border: "3px solid #C9A227", borderRadius: 999 }} />
            {/* LCD display */}
            <div
              className="absolute flex items-center justify-center"
              style={{
                left: "50%",
                top: "12%",
                width: "62%",
                height: "12%",
                minHeight: 26,
                transform: "translateX(-50%)",
                background: "#101820",
                border: "3px solid #455A64",
                borderRadius: 8,
                animation: lcdShake ? "shake-hard .5s ease both" : undefined,
              }}
            >
              <span className="font-black" style={{ fontFamily: "monospace", fontSize: 17, letterSpacing: 4, color: doorOpen ? "#7CFF9B" : entered ? "#7CFF9B" : "#3D5A45" }} dir={fa ? "rtl" : "ltr"}>
                {doorOpen ? (fa ? "باز شد" : "OPEN") : entered === "" ? "--" : shown}
              </span>
            </div>
            {/* keypad: 1-9 + 0 on round buttons (≥44px tap targets) */}
            {KEYS.map((d, k) =>
              d === null ? null : (
                <button
                  key={k}
                  type="button"
                  onClick={() => press(d)}
                  aria-label={fa ? `کلید ${FA_DIGITS[d]}` : `key ${d}`}
                  disabled={solved || done || doorOpen}
                  className="absolute flex items-center justify-center border-none"
                  style={{
                    left: `${COL_PCT[k % 3]}%`,
                    top: `${ROW_PCT[Math.floor(k / 3)]}%`,
                    width: "22%",
                    minWidth: 44,
                    height: "17%",
                    minHeight: 44,
                    transform: "translate(-50%, -50%)",
                    background: "#FFF8E1",
                    border: "3px solid #C9A227",
                    borderRadius: 999,
                    color: "#5D4037",
                    fontWeight: 900,
                    fontSize: 17,
                    boxShadow: "0 2px 0 #C9A227",
                    cursor: solved || done || doorOpen ? "default" : "pointer",
                  }}
                >
                  {fa ? FA_DIGITS[d] : d}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "رمز درست بود! مدال طلایی داخل گاوصندوق بود."
              : "Correct code! A golden medal was inside the safe."
            : doorOpen
              ? fa
                ? "گاوصندوق باز شد!"
                : "The safe is open!"
              : fa
                ? "قاب‌های دیوار را بشمار، شمع‌ها را بشمار، بعد رمز را وارد کن!"
                : "Count the wall frames, count the candles, then enter the code!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "گاوصندوق باز شد! مدال طلایی پیدا شد 🏅✨" : "The safe opened! A golden medal inside 🏅✨"}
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
