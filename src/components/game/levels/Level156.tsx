"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 156 — Sort the Books. DOCX: کتاب‌ها را بر اساس شمارهٔ جلد از   */
/* کوچک به بزرگ مرتب کن. Tap a floor book to pick it up, then tap the  */
/* shelf slot whose position matches its volume number (1..5). A wrong */
/* slot bounces the book back to the floor.                            */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

const VOL_COLORS = ["#FF6B81", "#FF8C42", "#FFD154", "#4CAF50", "#6C4AB6"];
/** floor display order (shuffled volumes) with scattered positions */
const FLOOR_ORDER = [3, 5, 1, 4, 2];
const FLOOR_POS = [
  { left: "9%", top: "60%" },
  { left: "30%", top: "70%" },
  { left: "50%", top: "58%" },
  { left: "71%", top: "68%" },
  { left: "47%", top: "82%" },
];

function BookSvg({ vol, lang }: { vol: number; lang: "fa" | "en" }) {
  const label = lang === "fa" ? `جلد ${FA_DIGITS[vol]}` : `Vol. ${vol}`;
  return (
    <svg viewBox="0 0 90 130" className="block w-full" aria-hidden>
      <rect x="8" y="8" width="74" height="114" rx="10" fill={VOL_COLORS[vol - 1]} stroke="#3B2E5A" strokeWidth="4" />
      <rect x="8" y="8" width="12" height="114" rx="6" fill="#3B2E5A" opacity="0.18" />
      <rect x="24" y="34" width="46" height="42" rx="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <text x="47" y="62" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
        {vol}
      </text>
      <text x="45" y="100" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FAFAFA">
        {label}
      </text>
    </svg>
  );
}

export default function Level156({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Array<number | null>>([null, null, null, null, null]);
  const [selected, setSelected] = useState<number | null>(null);
  const [slotShake, setSlotShake] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placed.filter((v) => v !== null).length;
  const firstEmpty = placed.findIndex((v) => v === null);
  const nextNeeded = firstEmpty === -1 ? null : firstEmpty + 1;

  const pickBook = (vol: number) => {
    if (solved || doneRef.current) return;
    sfx.click();
    setSelected(vol);
  };

  const tapSlot = (i: number) => {
    if (solved || doneRef.current) return;
    if (selected === null || placed[i] !== null) return;
    if (selected === i + 1) {
      const next = [...placed];
      next[i] = selected;
      setPlaced(next);
      setSelected(null);
      sfx.pop();
      const n = next.filter((v) => v !== null).length;
      onProgress(n / 5);
      if (n === 5) {
        doneRef.current = true;
        setDone(true);
        onProgress(1);
        sfx.sparkle();
        timers.current.push(setTimeout(() => sfx.cheer(), 450));
        timers.current.push(setTimeout(() => sfx.fanfare(), 850));
        timers.current.push(setTimeout(() => onSolved(), 1500));
      }
    } else {
      sfx.pop();
      setSlotShake(i);
      timers.current.push(setTimeout(() => setSlotShake(null), 500));
      onMistake(lang === "fa" ? { fa: "ترتیب: از کوچک به بزرگ!", en: "Order: smallest to biggest!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E3F2EA 0%,#D5ECDF 100%)">
      {/* shelf with 5 slots */}
      <div className="absolute inset-x-0 flex justify-center gap-[2%]" style={{ top: "7%", padding: "0 4%" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <button
            key={i}
            onClick={() => tapSlot(i)}
            aria-label={lang === "fa" ? `جای جلد ${FA_DIGITS[i + 1]}` : `slot for volume ${i + 1}`}
            className="relative cursor-pointer"
            style={{ width: "17%", aspectRatio: "90/130", touchAction: "manipulation", animation: slotShake === i ? "shake-hard .45s ease-in-out" : undefined }}
          >
            {/* dashed empty slot */}
            <svg viewBox="0 0 90 130" className="absolute inset-0 block w-full" aria-hidden>
              <rect x="5" y="5" width="80" height="120" rx="10" fill="#FAFAFA" opacity="0.55" />
              <rect x="5" y="5" width="80" height="120" rx="10" fill="none" stroke="#8B84A3" strokeWidth="3" strokeDasharray="7 7" />
            </svg>
            {/* placed book */}
            {placed[i] !== null && (
              <div className="absolute inset-0" style={{ animation: done ? "wobble .5s ease-in-out" : undefined }}>
                <BookSvg vol={placed[i] as number} lang={lang} />
              </div>
            )}
          </button>
        ))}
        {/* wooden shelf board */}
        <svg viewBox="0 0 400 22" className="absolute" style={{ bottom: "-14%", left: "2%", width: "96%" }} aria-hidden>
          <rect x="4" y="4" width="392" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
        </svg>
      </div>

      {/* helper hint line */}
      <div className="pointer-events-none absolute inset-x-0 text-center" style={{ top: "44%" }} aria-hidden>
        <span className="rounded-full border-2 border-[#3B2E5A] bg-white/80 px-3 py-1 text-[11px] font-black text-[#3B2E5A]">
          {lang === "fa" ? `قدم بعدی: جلد ${nextNeeded ? FA_DIGITS[nextNeeded] : "؟"}` : `Next: Vol. ${nextNeeded ?? "?"}`}
        </span>
      </div>

      {/* floor books */}
      {FLOOR_ORDER.map((vol, idx) => {
        const isPlaced = placed.includes(vol);
        return (
          <button
            key={vol}
            onClick={() => pickBook(vol)}
            aria-label={lang === "fa" ? `کتاب جلد ${FA_DIGITS[vol]}` : `volume ${vol} book`}
            className="absolute cursor-pointer"
            style={{
              left: FLOOR_POS[idx].left,
              top: FLOOR_POS[idx].top,
              width: "14%",
              touchAction: "manipulation",
              opacity: isPlaced ? 0 : 1,
              pointerEvents: isPlaced ? "none" : "auto",
              transform: selected === vol ? "translateY(-10px) scale(1.05)" : undefined,
              transition: "transform .18s ease, opacity .3s ease",
              filter: hintPulse > 0 && !solved && !done && vol === nextNeeded ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              zIndex: selected === vol ? 25 : 10,
            }}
          >
            <BookSvg vol={vol} lang={lang} />
            {selected === vol && (
              <svg viewBox="0 0 60 60" className="absolute" style={{ left: "-6%", top: "-14%", width: "42%", animation: "star-pop .5s ease-out both" }} aria-hidden>
                <path d="M30 6 L37 24 L56 24 L41 36 L47 54 L30 43 L13 54 L19 36 L4 24 L23 24 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
              </svg>
            )}
          </button>
        );
      })}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کتاب‌ها مرتب شدند!" : "All sorted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${18 + i * 20}%`, top: "44%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
