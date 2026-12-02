"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 373 — The Test Mushroom. DOCX: «کدام قارچ جادویی سمی نیست؟»   */
/* راه‌حل: «قارچی را انتخاب کن که رنگ و علامت آن با تصویر راهنمای کتاب  */
/* مطابقت دارد.» Enchanted forest glade (teal-green gradient, canopy   */
/* blobs, mossy ground, grass tufts, drifting fireflies). On a tree    */
/* stump at the right an open guide book shows the REFERENCE mushroom: */
/* a RED cap with THREE WHITE SPOTS. Three tappable mushrooms grow on  */
/* the moss: purple-with-spots (wrong color), red-without-spots        */
/* (missing marks), red-with-three-spots (the match). Tapping the      */
/* match → happy bounce, golden glow, a firefly swarm, win banner.     */
/* Tapping a poisonous one → wobble, gray spore puff and a rate-       */
/* limited mistake tip. hintPulse glows the book first, then softly    */
/* pulses the correct mushroom. Pure observation + tap — the pictured  */
/* reference is the only rule.                                         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

type MushId = "a" | "b" | "c";

const MUSHROOMS: Array<{ id: MushId; x: number; y: number; cap: string; capDark: string; spots: boolean; fa: string; en: string }> = [
  { id: "a", x: 205, y: 374, cap: "#AB47BC", capDark: "#7B1FA2", spots: true, fa: "قارچ بنفش", en: "purple mushroom" },
  { id: "b", x: 400, y: 396, cap: "#E53935", capDark: "#B71C1C", spots: false, fa: "قارچ قرمز ساده", en: "plain red mushroom" },
  { id: "c", x: 585, y: 376, cap: "#E53935", capDark: "#B71C1C", spots: true, fa: "قارچ همسان با کتاب", en: "book-matching mushroom" },
];

const AMBIENT_FLIES = [
  { x: 90, y: 96 },
  { x: 320, y: 66 },
  { x: 470, y: 124 },
  { x: 620, y: 60 },
  { x: 848, y: 118 },
  { x: 150, y: 240 },
  { x: 430, y: 210 },
];

const SWARM_FLIES = [
  { x: 525, y: 318 },
  { x: 648, y: 322 },
  { x: 540, y: 430 },
  { x: 632, y: 432 },
  { x: 585, y: 294 },
  { x: 702, y: 380 },
];

export default function Level373({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [wrongId, setWrongId] = useState<MushId | null>(null);
  const [wrongT, setWrongT] = useState(0);
  const [safeFound, setSafeFound] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBook = hintPulse > 0 && !safeFound && !done && !solved;
  const hlMush = hintPulse > 1 && !safeFound && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setSafeFound(true);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.chime(), 420));
    timers.current.push(setTimeout(() => sfx.pop(), 820));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1250));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1800));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2500)
    );
  }

  function pick(mid: MushId) {
    if (solved || doneRef.current || safeFound) return;
    if (mid === "c") {
      winSeq();
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWrongId(mid);
    setWrongT(now);
    onMistake({
      fa: "این قارچ سمی است! با کتاب راهنما مقایسه کن.",
      en: "That mushroom is poisonous! Compare with the guidebook.",
    });
  }

  const wrongMush = wrongId ? MUSHROOMS.find((m) => m.id === wrongId) : null;

  return (
    <Scene bg="linear-gradient(180deg,#0F3D33 0%,#1E5C46 55%,#2E7D5B 100%)">
      {/* drifting ambient fireflies */}
      {AMBIENT_FLIES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(s.x)}%`,
            top: `${pctY(s.y)}%`,
            width: "1.2%",
            opacity: 0.6,
            zIndex: 2,
            animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite`,
          }}
          aria-hidden
        >
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* glade scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* canopy blobs + edge trunks */}
          <circle cx="70" cy="28" r="74" fill="#1B4A35" />
          <circle cx="225" cy="8" r="64" fill="#215A40" />
          <circle cx="385" cy="40" r="78" fill="#1B4A35" />
          <circle cx="545" cy="12" r="66" fill="#215A40" />
          <circle cx="705" cy="36" r="82" fill="#1B4A35" />
          <circle cx="862" cy="16" r="64" fill="#215A40" />
          <rect x="50" y="58" width="26" height="300" rx="10" fill="#123B2B" />
          <rect x="826" y="48" width="26" height="310" rx="10" fill="#123B2B" />

          {/* mossy ground */}
          <rect x="0" y="338" width="900" height="122" fill="#2C5E44" />
          <rect x="0" y="338" width="900" height="8" fill="#234E38" />
          <ellipse cx="180" cy="382" rx="92" ry="20" fill="#3E7E50" opacity="0.5" />
          <ellipse cx="470" cy="412" rx="120" ry="24" fill="#3E7E50" opacity="0.42" />
          <ellipse cx="742" cy="394" rx="100" ry="20" fill="#3E7E50" opacity="0.48" />
          {[120, 260, 330, 480, 560, 660, 820].map((x, i) => (
            <path key={i} d={`M ${x} 400 q 4 -13 8 0 M ${x + 11} 402 q 4 -11 8 0`} stroke="#66BB6A" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          ))}
          {[
            [155, 372],
            [500, 386],
            [688, 374],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="3.4" fill="#F48FB1" />
              <circle cx={x} cy={y} r="1.4" fill="#FFF3C4" />
            </g>
          ))}

          {/* tree stump */}
          <ellipse cx="747" cy="354" rx="60" ry="12" fill="#1F4A36" opacity="0.7" />
          <path d="M 700 352 Q 703 300 707 280 L 787 280 Q 791 300 794 352 Z" fill="#8D6E63" stroke="#6D4C41" strokeWidth="5" />
          <ellipse cx="747" cy="280" rx="44" ry="12" fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
          <ellipse cx="747" cy="280" rx="28" ry="6.5" fill="none" stroke="#8D6E63" strokeWidth="2.5" opacity="0.7" />

          {/* open guide book with the reference mushroom (red cap + three white spots) */}
          <g style={{ filter: hlBook ? "drop-shadow(0 0 12px #FFD154)" : undefined, transition: "filter .3s ease" }}>
            <path d="M 653 206 Q 747 186 841 206 L 841 270 Q 747 290 653 270 Z" fill="#256B45" stroke="#1B4D31" strokeWidth="5" />
            <path d="M 662 213 Q 704 203 745 213 L 745 272 Q 704 281 662 272 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="2.5" />
            <path d="M 749 213 Q 790 203 832 213 L 832 272 Q 790 281 749 272 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="2.5" />
            <line x1="747" y1="209" x2="747" y2="276" stroke="#D9C08A" strokeWidth="2.5" />
            {/* left page: field notes */}
            <path d="M 672 230 h 26 M 706 230 h 14 M 672 242 h 20 M 700 242 h 18 M 672 254 h 24" stroke="#C9B48A" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="3 4" fill="none" />
            <circle cx="703" cy="254" r="3" fill="#FFD154" opacity="0.9" />
            {/* right page: the pictured safe mushroom */}
            <path d="M 778 256 L 778 274 Q 790 279 802 274 L 802 256 Z" fill="#FFF3DC" stroke="#E3CFA5" strokeWidth="2.5" />
            <path d="M 754 256 Q 756 224 790 221 Q 824 224 826 256 Q 808 263 790 260 Q 772 263 754 256 Z" fill="#E53935" stroke="#B71C1C" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="772" cy="240" r="5" fill="#FFF8E1" />
            <circle cx="790" cy="233" r="5.5" fill="#FFF8E1" />
            <circle cx="808" cy="244" r="4.5" fill="#FFF8E1" />
            <path d="M 836 220 l 1.6 4 4 0.6 -2.9 2.7 0.8 4 -3.5 -2.1 -3.5 2.1 0.8 -4 -2.9 -2.7 4 -0.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
            <path d="M 764 286 h 24 M 794 286 h 16" stroke="#C9B48A" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 4" fill="none" />
          </g>
        </svg>
      </div>

      {/* firefly swarm gathers around the safe mushroom on win */}
      {safeFound &&
        SWARM_FLIES.map((p, i) => (
          <svg
            key={i}
            viewBox="0 0 12 12"
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: "1.7%",
              zIndex: 9,
              animation: `pop-in .4s ${i * 0.1}s ease both, breathe ${1.1 + (i % 3) * 0.25}s ${0.4 + i * 0.1}s ease-in-out infinite`,
            }}
            aria-hidden
          >
            <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
          </svg>
        ))}

      {/* the three candidate mushrooms */}
      {MUSHROOMS.map((m) => {
        const isWrong = wrongId === m.id;
        const isSafe = m.id === "c" && safeFound;
        return (
          <div key={m.id} className="absolute" style={{ left: `${pctX(m.x)}%`, top: `${pctY(m.y)}%`, width: "12.5%", transform: "translate(-50%, -50%)", zIndex: 8 }}>
            <button
              type="button"
              aria-label={fa ? m.fa : m.en}
              disabled={solved || done || safeFound}
              onClick={() => pick(m.id)}
              className="block w-full rounded-full border-none bg-transparent p-0"
              style={{
                cursor: solved || done || safeFound ? "default" : "pointer",
                filter: isSafe
                  ? "drop-shadow(0 0 12px #FFD154)"
                  : hlMush && m.id === "c"
                    ? "drop-shadow(0 0 10px rgba(255,209,84,.7))"
                    : undefined,
              }}
            >
              <div key={isWrong ? wrongT : 0} style={{ animation: isWrong ? "wobble .55s ease" : isSafe ? "bob .5s ease-in-out 3" : undefined }}>
                <MushroomArt cap={m.cap} capDark={m.capDark} spots={m.spots} happy={isSafe} />
              </div>
            </button>
          </div>
        );
      })}

      {/* gray spore puff on a poisonous pick */}
      {wrongMush && (
        <div
          key={wrongT}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(wrongMush.x)}%`, top: `${pctY(wrongMush.y)}%`, width: "12.5%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          {[0, 1, 2].map((k) => (
            <svg
              key={k}
              viewBox="0 0 20 20"
              className="absolute"
              style={{ left: `${16 + k * 26}%`, top: `${12 + (k % 2) * 30}%`, width: "36%", animation: `float-up .75s ${k * 0.09}s ease-out both` }}
              aria-hidden
            >
              <circle cx="10" cy="10" r="8" fill="#9E9E9E" opacity="0.7" />
            </svg>
          ))}
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8F3E4]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "قارچ بی‌خطر پیدا شد!"
              : "The safe mushroom is found!"
            : safeFound
              ? fa
                ? "این قارچ با تصویر کتاب راهنما مطابقت دارد!"
                : "It matches the guidebook picture!"
              : fa
                ? "کدام قارچ جادویی سمی نیست؟ با تصویر کتاب راهنما مقایسه کن!"
                : "Which magic mushroom is NOT poisonous? Compare with the guidebook picture!"}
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
            <span className="text-sm font-black">{fa ? "قارچ بی‌خطر پیدا شد! 🍄✨" : "The safe mushroom is found! 🍄✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* cute flat mushroom: cap color + optional white spots + happy face */
function MushroomArt({ cap, capDark, spots, happy }: { cap: string; capDark: string; spots: boolean; happy: boolean }) {
  return (
    <svg viewBox="0 0 100 110" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }} aria-hidden>
      {/* stem */}
      <path d="M 38 60 Q 35 88 40 100 Q 50 107 60 100 Q 65 88 62 60 Z" fill="#FFF3DC" stroke="#E3CFA5" strokeWidth="3" />
      {/* cap */}
      <path d="M 8 60 Q 10 16 50 12 Q 90 16 92 60 Q 71 69 50 66 Q 29 69 8 60 Z" fill={cap} stroke={capDark} strokeWidth="4" strokeLinejoin="round" />
      <path d="M 16 50 Q 22 26 50 20" stroke="#FFFFFF" strokeWidth="3" opacity="0.35" fill="none" strokeLinecap="round" />
      {spots && (
        <g fill="#FFF8E1">
          <circle cx="32" cy="36" r="7" />
          <circle cx="55" cy="26" r="7.5" />
          <circle cx="73" cy="44" r="6" />
        </g>
      )}
      {/* face on the stem */}
      {happy ? (
        <g>
          <path d="M 40 77 q 3.5 -4.5 7 0" stroke="#5D4037" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M 53 77 q 3.5 -4.5 7 0" stroke="#5D4037" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M 44 85 Q 50 92 56 85" stroke="#5D4037" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <circle cx="38" cy="84" r="3" fill="#F8BBD0" opacity="0.8" />
          <circle cx="62" cy="84" r="3" fill="#F8BBD0" opacity="0.8" />
        </g>
      ) : (
        <g>
          <circle cx="43" cy="79" r="2.6" fill="#5D4037" />
          <circle cx="57" cy="79" r="2.6" fill="#5D4037" />
          <path d="M 45 87 Q 50 91 55 87" stroke="#5D4037" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
