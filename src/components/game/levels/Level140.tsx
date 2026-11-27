"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 140 — Whose Footprint? Three framed prints in the snow:       */
/* bird (slim pad + three forward toes), cat (pad + four side toes),   */
/* bear (wide round pad + five toes). Tap the bird print and the       */
/* little bird flies down onto it. Wrong taps shake the card.          */
/* ------------------------------------------------------------------ */

function BirdPrintSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="40" cy="58" rx="13" ry="9" fill="#6B6584" />
      <path d="M40 50 L20 16" stroke="#6B6584" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 50 L40 12" stroke="#6B6584" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 50 L60 16" stroke="#6B6584" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

function CatPrintSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="40" cy="56" rx="17" ry="12" fill="#6B6584" />
      <ellipse cx="16" cy="30" rx="6" ry="8" fill="#6B6584" />
      <ellipse cx="30" cy="22" rx="6" ry="8" fill="#6B6584" />
      <ellipse cx="48" cy="20" rx="6" ry="8" fill="#6B6584" />
      <ellipse cx="62" cy="30" rx="6" ry="8" fill="#6B6584" />
    </svg>
  );
}

function BearPrintSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="40" cy="56" rx="22" ry="16" fill="#6B6584" />
      <circle cx="10" cy="26" r="6" fill="#6B6584" />
      <circle cx="24" cy="16" r="6" fill="#6B6584" />
      <circle cx="40" cy="13" r="6" fill="#6B6584" />
      <circle cx="56" cy="16" r="6" fill="#6B6584" />
      <circle cx="70" cy="26" r="6" fill="#6B6584" />
    </svg>
  );
}

function BirdSvg() {
  return (
    <svg viewBox="0 0 90 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="46" cy="46" rx="26" ry="22" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="64" cy="30" r="16" fill="#FFE18A" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="68" cy="27" r="3.2" fill="#3B2E5A" />
      <path d="M79 30 L88 33 L79 37 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M28 44 Q36 52 46 50" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M36 22 Q30 12 24 12" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 68 L40 76 M52 68 L52 76" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

type CardKey = "bird" | "cat" | "bear";

const CARDS: { key: CardKey; l: string }[] = [
  { key: "bird", l: "7%" },
  { key: "cat", l: "37%" },
  { key: "bear", l: "67%" },
];

export default function Level140({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeKey, setShakeKey] = useState<CardKey | null>(null);
  const [birdLanded, setBirdLanded] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapCard = useCallback(
    (key: CardKey) => {
      if (solved || doneRef.current) return;
      if (key === "bird") {
        doneRef.current = true;
        sfx.fanfare();
        setBirdLanded(true);
        onProgress(1);
        timers.current.push(setTimeout(() => onSolved(), 1300));
      } else {
        sfx.boing();
        setShakeKey(key);
        onMistake({
          fa: "این ردپا سه انگشت رو به جلو ندارد!",
          en: "This print doesn't have three forward toes!",
        });
        timers.current.push(setTimeout(() => setShakeKey(null), 480));
      }
    },
    [solved, onMistake, onProgress, onSolved]
  );

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F6 0%,#FAFAFA 100%)">
      {/* falling snowflakes */}
      {[
        { l: "10%", t: "8%" },
        { l: "30%", t: "16%" },
        { l: "55%", t: "6%" },
        { l: "76%", t: "14%" },
        { l: "90%", t: "28%" },
        { l: "45%", t: "26%" },
      ].map((p, i) => (
        <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute w-[3%]" style={{ left: p.l, top: p.t, animation: `glow 2.2s ${i * 0.4}s ease-in-out infinite` }} aria-hidden>
          <path d="M12 2 V22 M2 12 H22 M5 5 L19 19 M19 5 L5 19" stroke="#BFE7F5" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      ))}

      {/* the little bird waits on a branch */}
      <div
        className="absolute z-20 w-[16%]"
        style={{
          left: "4%",
          top: "6%",
          transform: birdLanded ? "translate(180%, 430%) scale(.9)" : undefined,
          transition: birdLanded ? "transform 1s cubic-bezier(.34,1.2,.64,1)" : undefined,
          animation: birdLanded ? undefined : "bob 2.4s ease-in-out infinite",
        }}
      >
        <BirdSvg />
      </div>
      {!birdLanded && (
        <svg viewBox="0 0 140 30" className="absolute left-[2%] top-[22%] w-[26%]" aria-hidden>
          <path d="M0 16 Q70 26 140 10" fill="none" stroke="#8C5A2B" strokeWidth="8" strokeLinecap="round" />
        </svg>
      )}

      {/* footprint cards */}
      {CARDS.map((c) => {
        const isHinted = hintPulse > 0 && !solved && c.key === "bird";
        return (
          <div key={c.key} className="absolute bottom-[12%] w-[27%]" style={{ left: c.l }}>
            <Pulse active={isHinted}>
              <button
                type="button"
                onClick={() => tapCard(c.key)}
                disabled={solved || birdLanded}
                aria-label={lang === "fa" ? "کارت ردپا" : "footprint card"}
                className="grid aspect-[4/3] w-full place-items-center rounded-2xl border-[4px] border-[#3B2E5A] bg-white shadow-[0_6px_0_rgba(59,46,90,.25)]"
                style={{ animation: shakeKey === c.key ? "shake-hard .45s ease-in-out" : undefined }}
              >
                <div className="h-[74%] w-[74%]" dir="ltr">
                  {c.key === "bird" && <BirdPrintSvg />}
                  {c.key === "cat" && <CatPrintSvg />}
                  {c.key === "bear" && <BearPrintSvg />}
                </div>
              </button>
            </Pulse>
          </div>
        );
      })}

      {/* sparkles when the bird lands */}
      {birdLanded &&
        [
          { l: "12%", t: "56%" },
          { l: "24%", t: "66%" },
        ].map((p, i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[5%]" style={{ left: p.l, top: p.t, animation: `star-pop .6s ${i * 0.15}s ease-out both` }} aria-hidden>
            <path d="M12 2 L14.6 8.6 L21.5 9.2 L16.2 13.8 L17.9 20.6 L12 17 L6.1 20.6 L7.8 13.8 L2.5 9.2 L9.4 8.6 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
