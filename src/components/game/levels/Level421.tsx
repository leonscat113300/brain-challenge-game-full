"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 421 — The Hollow Wall («دیوار توخالی»). DOCX:                  */
/* «صدای عجیبی از پشت دیوار می‌آید.» — «جای توخالی دیوار را پیدا کن و   */
/* بشکن؛ جعبهٔ پنهان پشت دیوار است.»                                    */
/* Mechanic: Crack Tap Hollow Find (easy). Slate wallpapered wall      */
/* (stripes + dots), cream baseboard, wooden floor; side table (right) */
/* with a cute little radio (decor). FOUR solid zigzag CRACKS at       */
/* (180,150) (420,120) (600,200) (760,130) and ONE subtle HOLLOW patch */
/* at (500,252): a slightly lighter rounded bulge outline (dashed),    */
/* plaster dust specks at its base, NO crack on it.                    */
/* INTERACTION: tap a crack → wiggle + a small «تینگ»/"tink!" bubble   */
/* pops above it + sfx.click (bright, solid feedback — investigation,  */
/* no penalty); after all 4 cracks a chip appears: «هیچ‌کدام توخالی     */
/* نیستند!". Tap the hollow patch (1st) → deep «تُپ»/"thud!" bubble +  */
/* sfx.pop + dust particles fall + outline darkens + onProgress(.5).   */
/* Tap it again (2nd) → the wall section breaks: plaster chunks fall,  */
/* a dark hole reveals a glowing wooden box, sfx.boing + sparkle +     */
/* onProgress(.8). Tap the BOX → lid swings open showing a shiny gold  */
/* medal, sparkle burst, sfx.sparkle + fanfare → onSolved ~1.4s        */
/* (onProgress 1). Tapping the radio → sfx.laugh + music notes pop up  */
/* (no penalty). hintPulse → cracks+patch until hollow found, then the */
/* patch, then the box after the break.                                */
/* KEY SVG COORDS: cracks (180,150)(420,120)(600,200)(760,130); hollow */
/* patch (500,252); hole/box (500,252)-(500,272); radio (790,296).     */
/* DIFFERS from L403 (pick suspect): audio-flavored multi-tap survey — */
/* wrong-looking spots are safe to probe; the REAL spot needs two taps */
/* then a box tap (3-step chain).                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const CRACK_POS = [
  { x: 180, y: 150 },
  { x: 420, y: 120 },
  { x: 600, y: 200 },
  { x: 760, y: 130 },
];
const PATCH = { x: 500, y: 252 };
const BOX = { x: 500, y: 274 };
const RADIO = { x: 790, y: 296 };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function CrackArt() {
  return (
    <svg viewBox="0 0 70 56" className="block w-full" aria-hidden>
      <path d="M 6 30 L 18 16 L 24 32 L 38 12 L 44 30 L 56 20 L 64 36" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 38 12 L 42 4" fill="none" stroke="#263238" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function PatchArt({ found }: { found: boolean }) {
  return (
    <svg viewBox="0 0 96 72" className="block w-full" aria-hidden>
      <rect x="6" y="6" width="84" height="52" rx="18" fill="#526E7C" stroke={found ? "#FFD154" : "rgba(255,248,225,.4)"} strokeWidth={found ? 3.5 : 2.5} strokeDasharray={found ? undefined : "7 5"} />
      <ellipse cx="48" cy="32" rx="26" ry="12" fill="#5D7A88" opacity="0.8" />
      <circle cx="30" cy="62" r="2.4" fill="#D7CCC8" opacity="0.85" />
      <circle cx="44" cy="65" r="1.8" fill="#D7CCC8" opacity="0.7" />
      <circle cx="60" cy="63" r="2.1" fill="#D7CCC8" opacity="0.8" />
    </svg>
  );
}

function HoleArt() {
  return (
    <svg viewBox="0 0 96 88" className="block w-full" aria-hidden>
      <path d="M 12 26 L 26 12 L 42 22 L 58 10 L 74 20 L 84 14 L 84 76 Q 84 82 78 82 L 18 82 Q 12 82 12 76 Z" fill="#141B22" stroke="#263238" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="48" cy="72" rx="28" ry="6" fill="#1C2431" />
    </svg>
  );
}

function BoxArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 90 70" className="block w-full" aria-hidden>
      <rect x="10" y="28" width="70" height="36" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      {open && (
        <g>
          <path d="M 41 40 L 37 26 L 44 31 L 45 24 L 46 31 L 53 26 L 49 40 Z" fill="#F48FB1" />
          <circle cx="45" cy="46" r="12" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
          <circle cx="45" cy="46" r="5" fill="#FFF3C9" />
        </g>
      )}
      <g style={{ transform: open ? "rotate(-48deg) translate(-4px,-6px)" : "rotate(0deg)", transformOrigin: "12px 30px", transition: "transform .35s ease" }}>
        <rect x="10" y="18" width="70" height="14" rx="6" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
        <rect x="38" y="20" width="14" height="10" rx="3" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
      </g>
    </svg>
  );
}

function RadioArt() {
  return (
    <svg viewBox="0 0 84 60" className="block w-full" aria-hidden>
      <line x1="62" y1="14" x2="76" y2="2" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
      <circle cx="76" cy="2" r="2.5" fill="#5D4037" />
      <rect x="6" y="10" width="72" height="46" rx="10" fill="#F48FB1" stroke="#D96C92" strokeWidth="3" />
      <rect x="13" y="16" width="30" height="16" rx="4" fill="#B85C7E" opacity="0.55" />
      <line x1="17" y1="21" x2="39" y2="21" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
      <line x1="17" y1="26" x2="35" y2="26" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
      <circle cx="58" cy="23" r="6" fill="#FFF8E1" stroke="#D96C92" strokeWidth="2" />
      <circle cx="58" cy="40" r="6" fill="#FFF8E1" stroke="#D96C92" strokeWidth="2" />
      <circle cx="22" cy="44" r="2" fill="#FFF8E1" />
      <circle cx="32" cy="44" r="2" fill="#FFF8E1" />
      <path d="M 21 50 Q 27 54 33 50" stroke="#FFF8E1" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function MiniStar({ d }: { d: number }) {
  return (
    <svg viewBox="0 0 20 20" className="pointer-events-none absolute w-[36%]" style={{ animation: `float-up .8s ${d}s ease-out both` }} aria-hidden>
      <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
    </svg>
  );
}

export default function Level421({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [cracked, setCracked] = useState<boolean[]>([false, false, false, false]);
  const [stage, setStage] = useState(0); /* 0 = intact, 1 = hollow found, 2 = broken open */
  const [boxOpen, setBoxOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [pop, setPop] = useState<{ i: number; k: number } | null>(null); /* crack «تینگ» bubble */
  const [hPop, setHPop] = useState(0); /* «تُپ» bubble counter */
  const [radioK, setRadioK] = useState(0);
  const doneRef = useRef(false);
  const popKRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";
  const allCracked = cracked.every(Boolean);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function tapCrack(i: number) {
    if (solved || doneRef.current) return;
    sfx.click();
    popKRef.current += 1;
    setPop({ i, k: popKRef.current });
    setCracked((v) => {
      if (v[i]) return v;
      const n = [...v];
      n[i] = true;
      return n;
    });
  }

  function tapHollow() {
    if (solved || doneRef.current) return;
    if (stage === 0) {
      sfx.pop();
      setHPop((v) => v + 1);
      setStage(1);
      onProgress(0.5);
      return;
    }
    if (stage === 1) {
      sfx.boing();
      timers.current.push(window.setTimeout(() => sfx.sparkle(), 150));
      setStage(2);
      onProgress(0.8);
      return;
    }
    sfx.click();
  }

  function tapBox() {
    if (solved || doneRef.current || stage !== 2 || boxOpen) return;
    doneRef.current = true;
    setBoxOpen(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400)
    );
  }

  function tapRadio() {
    if (solved || doneRef.current) return;
    sfx.laugh();
    setRadioK((v) => v + 1);
  }

  const hlCracks = hintPulse > 0 && stage === 0 && !done && !solved;
  const hlPatch = hintPulse > 0 && stage < 2 && !done && !solved;
  const hlBox = hintPulse > 0 && stage === 2 && !done && !solved;

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l421-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l421-wig { 0%,100% { transform: rotate(0); } 30% { transform: rotate(-8deg); } 65% { transform: rotate(8deg); } }
        @keyframes l421-dust { 0% { transform: translate(0,0); opacity: 1; } 100% { transform: translate(6px, 54px); opacity: 0; } }
        @keyframes l421-chunk { 0% { transform: translate(0,0) rotate(0deg); opacity: 1; } 100% { transform: translate(16px, 92px) rotate(170deg); opacity: 0; } }
        @keyframes l421-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* wallpapered wall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#455A64" stroke="#1C2431" strokeWidth="5" />
          {/* wallpaper stripes + dot motifs */}
          {Array.from({ length: 19 }, (_, k) => 60 + k * 44).map((x) => (
            <line key={x} x1={x} y1="34" x2={x} y2="344" stroke="#50646F" strokeWidth="7" opacity="0.5" />
          ))}
          {[130, 310, 490, 670, 830].map((x) => (
            <circle key={x} cx={x} cy="80" r="2.5" fill="#5D7A88" opacity="0.8" />
          ))}
          {[210, 390, 570, 750].map((x) => (
            <circle key={`b${x}`} cx={x} cy="230" r="2.5" fill="#5D7A88" opacity="0.8" />
          ))}
          {/* baseboard + wooden floor */}
          <rect x="25" y="344" width="850" height="16" fill="#E8D5B5" />
          <rect x="25" y="360" width="850" height="75" rx="16" fill="#4E342E" />
          {[180, 360, 540, 720].map((x) => (
            <line key={`f${x}`} x1={x} y1="366" x2={x} y2="428" stroke="#3E2723" strokeWidth="3" />
          ))}
          {/* side table for the radio */}
          <rect x="728" y="320" width="128" height="10" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="738" y="330" width="10" height="52" rx="4" fill="#6D4C41" />
          <rect x="830" y="330" width="10" height="52" rx="4" fill="#6D4C41" />
        </svg>
      </div>

      {/* chip after all four cracks sounded solid */}
      {allCracked && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(450)}%`, top: `${pctY(62)}%`, transform: "translate(-50%, -50%)", zIndex: 26, background: "#FFF8E1", border: "3px solid #D9C6A6", borderRadius: 999, padding: "4px 12px", animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
          aria-hidden
        >
          <span className="text-[11px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "هیچ‌کدام توخالی نیستند!" : "None of them sound hollow!"}
          </span>
        </div>
      )}

      {/* the four solid cracks (investigation taps) */}
      {CRACK_POS.map((p, i) => (
        <button
          key={`cr${i}`}
          type="button"
          aria-label={fa ? "ترک دیوار" : "wall crack"}
          onClick={() => tapCrack(i)}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8%", minWidth: 54, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
        >
          {pop?.i === i && (
            <span
              key={`pp${pop.k}`}
              className="pointer-events-none absolute block whitespace-nowrap rounded-full border-2 border-[#D9C6A6] bg-[#FFF8E1] px-2 py-0.5 text-[10px] font-black text-[#5D4037]"
              style={{ left: "50%", top: "-64%", transform: "translateX(-50%)", animation: "float-up .8s ease-out both" }}
            >
              {fa ? "تینگ" : "tink!"}
            </span>
          )}
          <div style={{ animation: pop?.i === i ? `l421-wig .5s ease both ${pop.k}` : hlCracks ? `l421-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }}>
            <CrackArt />
          </div>
        </button>
      ))}

      {/* the hollow patch (first stage) / broken hole (second stage) */}
      {stage < 2 && (
        <button
          type="button"
          aria-label={fa ? "جای مشکوک دیوار" : "suspicious wall patch"}
          onClick={tapHollow}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(PATCH.x)}%`, top: `${pctY(PATCH.y)}%`, width: "11%", minWidth: 84, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
        >
          {hPop > 0 && (
            <span
              key={`hp${hPop}`}
              className="pointer-events-none absolute block whitespace-nowrap rounded-full border-2 border-[#D9C6A6] bg-[#FFF8E1] px-2 py-0.5 text-[10px] font-black text-[#5D4037]"
              style={{ left: "50%", top: "-58%", transform: "translateX(-50%)", animation: "float-up .9s ease-out both" }}
            >
              {fa ? "تُپ" : "thud!"}
            </span>
          )}
          <div style={{ animation: hlPatch ? `l421-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }}>
            <PatchArt found={stage >= 1} />
          </div>
        </button>
      )}

      {/* dust particles falling after the first hollow tap */}
      {stage >= 1 && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(PATCH.x)}%`, top: `${pctY(PATCH.y + 26)}%`, width: "11%", minWidth: 84, height: "12%", transform: "translate(-50%, -50%)", zIndex: 16 }} aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <span
              key={`du${k}`}
              className="absolute block rounded-full bg-[#D7CCC8]"
              style={{ left: `${12 + k * 14}%`, top: 0, width: 5, height: 5, animation: `l421-dust .9s ${k * 0.07}s ease-in both` }}
            />
          ))}
        </div>
      )}

      {/* the broken hole + falling plaster chunks */}
      {stage >= 2 && (
        <>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(PATCH.x)}%`, top: `${pctY(PATCH.y)}%`, width: "11.5%", minWidth: 88, transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
            <HoleArt />
          </div>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(PATCH.x)}%`, top: `${pctY(PATCH.y)}%`, width: "11.5%", minWidth: 88, height: "16%", transform: "translate(-50%, -50%)", zIndex: 16 }} aria-hidden>
            {[0, 1, 2, 3, 4].map((k) => (
              <span
                key={`ch${k}`}
                className="absolute block rounded-[3px] bg-[#B0BEC5]"
                style={{ left: `${8 + k * 18}%`, top: 0, width: 9, height: 7, animation: `l421-chunk 1s ${k * 0.08}s ease-in both` }}
              />
            ))}
          </div>
        </>
      )}

      {/* the hidden wooden box */}
      {stage >= 2 && (
        <button
          type="button"
          aria-label={fa ? "جعبهٔ پنهان" : "hidden box"}
          onClick={tapBox}
          disabled={solved || done || boxOpen}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(BOX.x)}%`, top: `${pctY(BOX.y)}%`, width: "9.5%", minWidth: 70, transform: "translate(-50%, -50%)", zIndex: 18, cursor: solved || done || boxOpen ? "default" : "pointer" }}
        >
          <div style={{ filter: boxOpen ? "drop-shadow(0 0 10px rgba(255,209,84,.9))" : "drop-shadow(0 0 6px rgba(255,209,84,.45))", animation: hlBox ? `l421-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <BoxArt open={boxOpen} />
          </div>
        </button>
      )}

      {/* sparkle burst when the wall breaks / box opens */}
      {(stage >= 2 || boxOpen) && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(BOX.x)}%`, top: `${pctY(BOX.y - 26)}%`, width: "14%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 22 }} aria-hidden>
          <MiniStar d={0} />
          <MiniStar d={0.12} />
          <MiniStar d={0.24} />
        </div>
      )}

      {/* the cute radio (decor) */}
      <button
        type="button"
        aria-label={fa ? "رادیوی کوچک" : "little radio"}
        onClick={tapRadio}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(RADIO.x)}%`, top: `${pctY(RADIO.y)}%`, width: "9%", minWidth: 64, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
      >
        {radioK > 0 && (
          <span key={`rn${radioK}`} className="pointer-events-none absolute text-sm font-black text-[#FFF3C9]" style={{ left: "38%", top: "-70%", animation: "float-up .9s ease-out both" }} aria-hidden>
            ♪
          </span>
        )}
        <div style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }}>
          <RadioArt />
        </div>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "جعبهٔ پنهان باز شد!"
              : "The hidden box is open!"
            : boxOpen
              ? fa
                ? "مدال طلایی پشت دیوار پیدا شد!"
                : "The golden medal was hidden behind the wall!"
            : stage === 2
              ? fa
                ? "جعبه را باز کن!"
                : "Open the box!"
            : stage === 1
              ? fa
                ? "همین جا را دوباره ضربه بزن تا دیوار باز شود!"
                : "Tap this spot again to break the wall open!"
            : fa
              ? "روی ترک‌ها ضربه بزن و به صداها گوش کن؛ جای توخالی را پیدا کن"
              : "Tap the cracks and listen to the sounds; find the hollow spot!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#37474F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راز دیوار توخالی کشف شد! 📦✨" : "The hollow wall's secret is found! 📦✨"}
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
