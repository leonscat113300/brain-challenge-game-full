"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 168 — The Lost Math Book. DOCX: کتاب ریاضی گم شده است. /      */
/* کتاب را از داخل کیف قرمز بیرون بیاور. Three bags on the floor.      */
/* Tap the red backpack: it opens and shows its contents (bottle,      */
/* notebook, ruler and — half-hidden behind the bottle — the orange    */
/* math book). Tap the math book to win. Tapping any other item        */
/* inside an open bag is a mistake; other bags just open harmlessly.   */
/* ------------------------------------------------------------------ */

function MathBookSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 60 70" className={`block ${className}`} style={style}>
      <rect x="6" y="6" width="48" height="58" rx="7" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3.2" />
      <rect x="12" y="6" width="6" height="58" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="2.6" />
      <text x="36" y="32" textAnchor="middle" fontSize="17" fontWeight="900" fill="#3B2E5A">
        ÷
      </text>
      <text x="36" y="52" textAnchor="middle" fontSize="15" fontWeight="900" fill="#3B2E5A">
        ×
      </text>
    </svg>
  );
}

export default function Level168({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [openBags, setOpenBags] = useState<{ red: boolean; teal: boolean; yellow: boolean }>({ red: false, teal: false, yellow: false });
  const [took, setTook] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeItem, setShakeItem] = useState<string | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const openBag = (b: "red" | "teal" | "yellow") => {
    if (solved || doneRef.current || took) return;
    setOpenBags((o) => ({ ...o, [b]: true }));
    sfx.unlock();
    if (b === "red") onProgress(0.5);
  };

  const wrongItem = (id: string, msg: { fa: string; en: string }) => {
    if (solved || doneRef.current || took) return;
    setShakeItem(id);
    timers.current.push(setTimeout(() => setShakeItem(null), 450));
    sfx.pop();
    onMistake(lang === "fa" ? msg : undefined);
  };

  const takeBook = () => {
    if (solved || doneRef.current || took) return;
    doneRef.current = true;
    setTook(true);
    sfx.chime();
    onProgress(1);
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 850));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1600)
    );
  };

  const itemStyle = (id: string, glow?: boolean): React.CSSProperties => ({
    animation: shakeItem === id ? "shake-hard .4s ease-in-out" : undefined,
    filter: glow ? "drop-shadow(0 0 10px #FFD154)" : undefined,
    cursor: "pointer",
  });

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F6E3C9 100%)">
      {/* floor */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "10%" }} aria-hidden>
        <rect width="400" height="50" fill="#D9CFC4" />
        <path d="M0 3 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* yellow tote (harmless) */}
      <div className="absolute" style={{ left: "5%", bottom: "9%", width: "26%" }}>
        <svg viewBox="0 0 90 100" className="block w-full" style={{ filter: hintPulse > 0 && !solved && !openBags.red && !openBags.yellow ? "drop-shadow(0 0 8px #FFD154)" : undefined }}>
          <path d="M22 34 Q22 8 45 8 Q68 8 68 34" fill="none" stroke="#8C5A2B" strokeWidth="6" strokeLinecap="round" />
          <rect x="10" y="34" width="70" height="56" rx="12" fill={openBags.yellow ? "#FFE08A" : "#FFD154"} stroke="#3B2E5A" strokeWidth="3.4" />
          {openBags.yellow && (
            <g>
              <rect x="20" y="40" width="20" height="24" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
              <rect x="46" y="44" width="24" height="16" rx="4" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.6" />
            </g>
          )}
        </svg>
        {openBags.yellow && (
          <button aria-label={lang === "fa" ? "مداد رنگی" : "crayon box"} className="absolute" style={{ left: "18%", top: "-18%", width: "34%", ...itemStyle("crayon") }} onClick={() => wrongItem("crayon", { fa: "این کتاب ریاضی نیست!", en: "That is not the math book!" })}>
            <svg viewBox="0 0 40 40" className="block w-full">
              <rect x="6" y="8" width="28" height="26" rx="5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.8" />
              <path d="M12 16 h16 M12 22 h16" stroke="#FAFAFA" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <button aria-label={lang === "fa" ? "کیف زرد" : "yellow bag"} onClick={() => openBag("yellow")} className="absolute inset-0 h-full w-full cursor-pointer" disabled={solved}>
          <span className="sr-only">{lang === "fa" ? "باز کردن کیف زرد" : "open the yellow bag"}</span>
        </button>
      </div>

      {/* red backpack (the one!) */}
      <div className="absolute" style={{ left: "36%", bottom: "8%", width: "32%" }}>
        {/* contents revealed above the backpack when open */}
        {openBags.red && !took && (
          <div className="absolute inset-x-0" style={{ top: "-52%", zIndex: 20 }}>
            {/* water bottle (wrong) */}
            <button
              aria-label={lang === "fa" ? "بطری آب" : "water bottle"}
              className="absolute"
              style={{ left: "2%", top: "22%", width: "24%", ...itemStyle("bottle") }}
              onClick={() => wrongItem("bottle", { fa: "این کتاب ریاضی نیست!", en: "That is not the math book!" })}
            >
              <svg viewBox="0 0 40 70" className="block w-full">
                <rect x="12" y="4" width="16" height="10" rx="3" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.6" />
                <rect x="8" y="14" width="24" height="50" rx="9" fill="#9FE3F0" stroke="#3B2E5A" strokeWidth="2.8" />
                <path d="M12 34 h16" stroke="#3B2E5A" strokeWidth="2" opacity="0.4" />
              </svg>
            </button>
            {/* math book (half hidden behind the bottle) — the answer */}
            <button
              aria-label={lang === "fa" ? "کتاب ریاضی" : "math book"}
              className="absolute"
              style={{ left: "20%", top: "0%", width: "34%", ...itemStyle("book", true), animation: shakeItem === "book" ? "shake-hard .4s ease-in-out" : "breathe 1.6s ease-in-out infinite" }}
              onClick={takeBook}
            >
              <MathBookSvg />
            </button>
            {/* notebook (wrong) */}
            <button
              aria-label={lang === "fa" ? "دفتر" : "notebook"}
              className="absolute"
              style={{ left: "58%", top: "14%", width: "32%", ...itemStyle("notebook") }}
              onClick={() => wrongItem("notebook", { fa: "این دفتر است، نه کتاب ریاضی!", en: "That is a notebook, not the math book!" })}
            >
              <svg viewBox="0 0 56 44" className="block w-full">
                <rect x="4" y="6" width="48" height="32" rx="6" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.8" />
                <path d="M10 14 h36 M10 22 h36 M10 30 h24" stroke="#FAFAFA" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
        {/* backpack body */}
        <svg viewBox="0 0 110 120" className="block w-full" style={{ filter: hintPulse > 0 && !solved && !openBags.red ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <path d="M30 26 Q30 4 55 4 Q80 4 80 26" fill="none" stroke="#B02E44" strokeWidth="9" strokeLinecap="round" />
          <rect x="12" y="24" width="86" height="84" rx="20" fill={openBags.red ? "#E86A80" : "#FF6B81"} stroke="#3B2E5A" strokeWidth="3.6" />
          {/* zipper line — becomes an open mouth */}
          {openBags.red ? (
            <g>
              <path d="M24 52 Q55 40 86 52" fill="none" stroke="#3B2E5A" strokeWidth="4" />
              <path d="M22 52 Q55 38 88 52 L84 64 Q55 54 26 64 Z" fill="#4A2E88" />
            </g>
          ) : (
            <g>
              <path d="M24 52 h62" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
              <path d="M24 52 h10 M34 52 v6 M44 52 h10 M54 52 v6 M64 52 h10 M74 52 v6" stroke="#FAFAFA" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
          <rect x="34" y="82" width="42" height="18" rx="8" fill="#E86A80" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        <button aria-label={lang === "fa" ? "کیف قرمز" : "red backpack"} onClick={() => openBag("red")} className="absolute inset-0 h-full w-full cursor-pointer" disabled={solved}>
          <span className="sr-only">{lang === "fa" ? "باز کردن کیف قرمز" : "open the red backpack"}</span>
        </button>
      </div>

      {/* teal duffel (harmless) */}
      <div className="absolute" style={{ right: "5%", bottom: "9%", width: "27%" }}>
        <svg viewBox="0 0 90 100" className="block w-full">
          <path d="M16 40 Q10 12 45 12 Q80 12 74 40" fill="none" stroke="#12869C" strokeWidth="7" strokeLinecap="round" />
          <rect x="8" y="38" width="74" height="52" rx="18" fill={openBags.teal ? "#3FD4DB" : "#1EC8CF"} stroke="#3B2E5A" strokeWidth="3.4" />
          {openBags.teal && (
            <g>
              <circle cx="30" cy="56" r="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
              <rect x="46" y="46" width="26" height="22" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
            </g>
          )}
        </svg>
        {openBags.teal && (
          <button aria-label={lang === "fa" ? "توپ" : "ball"} className="absolute" style={{ left: "12%", top: "-22%", width: "36%", ...itemStyle("ball") }} onClick={() => wrongItem("ball", { fa: "این کتاب ریاضی نیست!", en: "That is not the math book!" })}>
            <svg viewBox="0 0 40 40" className="block w-full">
              <circle cx="20" cy="20" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" />
              <path d="M8 12 Q20 20 32 12 M8 28 Q20 20 32 28" stroke="#E8A81C" strokeWidth="2.4" fill="none" />
            </svg>
          </button>
        )}
        <button aria-label={lang === "fa" ? "کیف آبی" : "teal bag"} onClick={() => openBag("teal")} className="absolute inset-0 h-full w-full cursor-pointer" disabled={solved}>
          <span className="sr-only">{lang === "fa" ? "باز کردن کیف فیروزه‌ای" : "open the teal bag"}</span>
        </button>
      </div>

      {/* math book flying to the desk on success */}
      {took && (
        <div className="pointer-events-none absolute" style={{ left: "40%", bottom: "30%", width: "24%", zIndex: 40 }}>
          <MathBookSvg style={{ animation: "float-up 1.2s ease-out forwards" }} />
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کتاب ریاضی پیدا شد!" : "Found the math book!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
