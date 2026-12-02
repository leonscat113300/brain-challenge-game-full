"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 362 — The Picture Recipe. DOCX: «جادوگر باید به یک معجون جدید */
/* دست پیدا کند.» / راه‌حل: «سه ماده را مطابق تصویر کتاب جادو در دیگ    */
/* ترکیب کن.» (ترکیب اشیا) Wizard workshop: a big bubbling cauldron    */
/* center-right; an open spellbook on a stand at the left shows a      */
/* vertical 3-step PICTURE recipe — step 1 MUSHROOM (red cap), step 2  */
/* CRYSTAL (teal gem), step 3 HERB (green sprig) — each with a number  */
/* badge. Three draggable ingredients sit shuffled on a bottom shelf   */
/* (herb, mushroom, crystal). Kid drags them INTO the cauldron in the  */
/* EXACT book order: each correct drop sinks with a colorful splash    */
/* (brew tints), the book's badge ticks green (pop sfx, progress n/3); */
/* a WRONG ingredient flies back to the shelf = rate-limited mistake   */
/* («ترتیب کتاب را رعایت کن! اول قارچ، بعد بلور، بعد گیاه.»). After    */
/* the 3rd, the brew flashes rainbow, a potion bottle pops out and the */
/* wizard's hand grabs it → win. hintPulse targets the spellbook and   */
/* the NEXT required ingredient. Differs from L202 (two-jar color      */
/* mixing to CREATE a color): ordered multi-ingredient drag judged     */
/* against a picture-recipe reference.                                 */
/* ------------------------------------------------------------------ */

type IngId = "mushroom" | "crystal" | "herb";
const REQUIRED: IngId[] = ["mushroom", "crystal", "herb"];
const BREWS = ["#2F8F5B", "#7C9E52", "#3FAE9E", "#5FBF6E"];
const SPLASH = ["#EF5350", "#4DD0E1", "#7FCB8F", "#FFD154", "#B39DDB"];

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level362({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [step, setStep] = useState(0);
  const [brew, setBrew] = useState(BREWS[0]);
  const [rainbow, setRainbow] = useState(false);
  const [splashTick, setSplashTick] = useState(0);
  const [bottleOut, setBottleOut] = useState(false);
  const [handIn, setHandIn] = useState(false);
  const [done, setDone] = useState(false);
  const cauldronRef = useRef<HTMLDivElement | null>(null);
  const mushroomRef = useRef<HTMLDivElement | null>(null);
  const crystalRef = useRef<HTMLDivElement | null>(null);
  const herbRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBook = hintPulse > 0 && step < 3 && !done && !solved;
  const hlIng = (id: IngId) => hintPulse > 0 && REQUIRED[step] === id && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setRainbow(true);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        setBottleOut(true);
        sfx.pop();
      }, 250)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => setHandIn(true), 550));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  }

  /* (the brew flashes rainbow via the `rainbow` state on the final drop) */

  function dropIng(id: IngId, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = overElement(ref, cauldronRef, 18);
    api.reset(); // flies back to the shelf with the springy transition
    if (!hit) {
      sfx.click();
      return;
    }
    if (id !== REQUIRED[step]) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "ترتیب کتاب را رعایت کن! اول قارچ، بعد بلور، بعد گیاه.",
        en: "Follow the book's order! Mushroom first, then crystal, then herb.",
      });
      return;
    }
    const n = step + 1;
    setStep(n);
    setSplashTick((t) => t + 1);
    sfx.pop();
    if (n >= 3) {
      winSeq();
    } else {
      setBrew(BREWS[n]);
      onProgress(n / 3);
    }
  }

  const dragMushroom = useDragMove((_d, api) => dropIng("mushroom", mushroomRef, api));
  const dragCrystal = useDragMove((_d, api) => dropIng("crystal", crystalRef, api));
  const dragHerb = useDragMove((_d, api) => dropIng("herb", herbRef, api));

  const ROWS: { id: IngId; y: number; art: React.ReactNode }[] = [
    { id: "mushroom", y: 108, art: <MushroomArt /> },
    { id: "crystal", y: 166, art: <CrystalArt /> },
    { id: "herb", y: 224, art: <HerbArt /> },
  ];

  return (
    <Scene bg="linear-gradient(180deg,#3B2A55 0%,#5A3E7E 60%,#6B4E9B 100%)">
      {/* floating sparkles */}
      {[
        { x: 320, y: 190 },
        { x: 430, y: 60 },
        { x: 540, y: 130 },
        { x: 780, y: 90 },
        { x: 860, y: 200 },
        { x: 60, y: 300 },
        { x: 250, y: 90 },
        { x: 700, y: 40 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* workshop scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l362-rb" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F48FB1" />
              <stop offset="22%" stopColor="#FFB74D" />
              <stop offset="42%" stopColor="#FFF176" />
              <stop offset="62%" stopColor="#7FCB8F" />
              <stop offset="82%" stopColor="#4DD0E1" />
              <stop offset="100%" stopColor="#B39DDB" />
            </linearGradient>
          </defs>
          {/* round window */}
          <g transform="translate(430 90)">
            <circle r="42" fill="#241A4D" stroke="#8A6D3B" strokeWidth="7" />
            <line x1="-42" y1="0" x2="42" y2="0" stroke="#8A6D3B" strokeWidth="6" />
            <line x1="0" y1="-42" x2="0" y2="42" stroke="#8A6D3B" strokeWidth="6" />
            <path d="M -12 -10 L -8 -3 L 0 -2 L -5 3 L -3 11 L -12 6 L -21 11 L -19 3 L -24 -2 L -16 -3 Z" fill="#FFE9A8" opacity="0.9" />
            <circle cx="16" cy="-14" r="6" fill="#B39DDB" opacity="0.85" />
          </g>
          {/* floor */}
          <rect x="0" y="372" width="900" height="88" fill="#4A3368" />
          <rect x="0" y="372" width="900" height="8" fill="#3E2B58" />
          <ellipse cx="640" cy="420" rx="110" ry="14" fill="#2F2143" opacity="0.6" />

          {/* the big cauldron */}
          <g>
            {/* legs */}
            <path d="M 594 376 L 582 410" stroke="#26343B" strokeWidth="11" strokeLinecap="round" />
            <path d="M 686 376 L 698 410" stroke="#26343B" strokeWidth="11" strokeLinecap="round" />
            {/* body */}
            <path d="M 556 298 Q 556 382 640 386 Q 724 382 724 298 Z" fill="#37474F" stroke="#26343B" strokeWidth="6" />
            {/* cute face on the pot */}
            <circle cx="620" cy="338" r="6" fill="#B0BEC5" />
            <circle cx="660" cy="338" r="6" fill="#B0BEC5" />
            <circle cx="622" cy="336" r="2.2" fill="#26343B" />
            <circle cx="662" cy="336" r="2.2" fill="#26343B" />
            <path d="M 630 352 q 10 9 20 0" fill="none" stroke="#B0BEC5" strokeWidth="4" strokeLinecap="round" />
            {/* rim + brew */}
            <ellipse cx="640" cy="296" rx="84" ry="15" fill="#455A64" stroke="#26343B" strokeWidth="6" />
            <ellipse cx="640" cy="297" rx="71" ry="11" fill={rainbow ? "url(#l362-rb)" : brew} stroke="#26343B" strokeWidth="3" style={{ transition: "fill .45s ease", filter: rainbow ? "drop-shadow(0 0 12px rgba(255,209,84,.9))" : undefined }} />
            {/* bubbles */}
            <circle cx="610" cy="272" r="7" fill="#A5D6A7" opacity="0.75" style={{ animation: "bob 1.6s ease-in-out infinite" }} />
            <circle cx="650" cy="258" r="5.5" fill="#C8E6C9" opacity="0.75" style={{ animation: "bob 1.9s .3s ease-in-out infinite" }} />
            <circle cx="678" cy="272" r="5" fill="#A5D6A7" opacity="0.75" style={{ animation: "bob 1.7s .5s ease-in-out infinite" }} />
            {/* colorful splash on each drop */}
            {splashTick > 0 &&
              SPLASH.map((c, i) => (
                <g key={`${splashTick}-${i}`} transform={`translate(${596 + i * 22} ${266 - (i % 2) * 14})`}>
                  <circle r={5 + (i % 3)} fill={c} opacity="0.9" style={{ animation: `float-up .8s ${i * 0.06}s ease-out both` }} />
                </g>
              ))}
          </g>

          {/* potion bottle pops out after the 3rd ingredient */}
          {bottleOut && (
            <g transform="translate(640 232)">
              <g style={{ animation: "pop-in .45s ease both" }}>
                <rect x="-9" y="-34" width="18" height="14" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
                <rect x="-13" y="-22" width="26" height="12" rx="4" fill="#FFF3C4" stroke="#C9A227" strokeWidth="3" />
                <path d="M -13 -10 Q -34 16 -26 38 Q -20 52 0 52 Q 20 52 26 38 Q 34 16 13 -10 Z" fill="#F8BBD0" stroke="#C24B78" strokeWidth="5" />
                <path d="M -12 14 Q -20 30 -14 40 Q -6 48 4 46" fill="none" stroke="#F48FB1" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
                <circle cx="-6" cy="22" r="2.6" fill="#37474F" />
                <circle cx="6" cy="22" r="2.6" fill="#37474F" />
                <path d="M -4 30 q 4 4 8 0" fill="none" stroke="#37474F" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M 18 -2 l 2.6 6 6.4 0.8 -4.6 4.4 1.2 6.4 -5.6 -3.2 -5.6 3.2 1.2 -6.4 -4.6 -4.4 6.4 -0.8 Z" fill="#FFE082" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
              </g>
            </g>
          )}

          {/* the wizard's hand reaches in and grabs the bottle */}
          {bottleOut && (
            <g style={{ transform: handIn ? "translateX(0px)" : "translateX(180px)", transition: "transform .5s cubic-bezier(.3,1.3,.5,1)" }}>
              <path d="M 900 262 Q 830 228 712 238" fill="none" stroke="#6A4FA3" strokeWidth="20" strokeLinecap="round" />
              <rect x="806" y="216" width="30" height="44" rx="10" fill="#5E4B8B" />
              <circle cx="700" cy="240" r="15" fill="#FFDFB8" stroke="#D9A066" strokeWidth="4" />
              <path d="M 688 232 q 6 -6 12 -1 M 688 244 q 6 6 12 1" fill="none" stroke="#D9A066" strokeWidth="3.4" strokeLinecap="round" />
            </g>
          )}
        </svg>
      </div>

      {/* invisible cauldron drop zone */}
      <div ref={cauldronRef} className="pointer-events-none absolute" style={{ left: `${pctX(640)}%`, top: `${pctY(318)}%`, width: "22%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }} aria-hidden />

      {/* the spellbook on its stand (picture recipe) */}
      <div className="absolute" style={{ left: "4%", top: "13%", width: "23%", minWidth: 130, zIndex: 15 }}>
        <div style={{ filter: hlBook ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <svg viewBox="0 0 230 310" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
            {/* stand */}
            <line x1="115" y1="256" x2="72" y2="304" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
            <line x1="115" y1="256" x2="158" y2="304" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
            <line x1="86" y1="284" x2="144" y2="284" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" />
            {/* cover + pages */}
            <path d="M 22 64 Q 115 44 208 64 L 208 252 Q 115 270 22 252 Z" fill="#8E24AA" stroke="#5E35B1" strokeWidth="6" />
            <path d="M 32 74 Q 73 64 113 74 L 113 246 Q 73 254 32 246 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
            <path d="M 113 74 Q 157 64 198 74 L 198 246 Q 157 254 113 246 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
            <path d="M 115 52 L 118.4 61 L 128 61.8 L 120.8 68 L 123.4 77 L 115 71.6 L 106.6 77 L 109.2 68 L 102 61.8 L 111.6 61 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.6" />
            {/* three picture steps with number badges */}
            {ROWS.map((r, i) => (
              <g key={r.id}>
                <g transform={`translate(74 ${r.y}) scale(0.52)`}>{r.art}</g>
                <g transform={`translate(162 ${r.y})`}>
                  <circle r="14" fill={step > i ? "#7FCB8F" : "#B0BEC5"} stroke={step > i ? "#1B5E20" : "#78909C"} strokeWidth="4" style={{ transition: "fill .3s ease" }} />
                  {step > i ? (
                    <path d="M -6 0 L -1.5 5 L 7 -5.5" fill="none" stroke="#1B5E20" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <text y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#37474F">{i + 1}</text>
                  )}
                </g>
                {i < 2 && <line x1="46" y1={r.y + 29} x2="186" y2={r.y + 29} stroke="#D9C08A" strokeWidth="3" strokeDasharray="6 8" />}
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* shelf */}
      <div className="absolute" style={{ left: "17%", right: "30%", bottom: "17.5%", height: "3.2%", background: "#8A6D3B", border: "4px solid #5D4037", borderRadius: 10, zIndex: 10 }} aria-hidden />

      {/* draggable ingredients (shuffled: herb, mushroom, crystal) */}
      {([
        { id: "herb" as IngId, left: "24%", fa: "گیاه", en: "herb", drag: dragHerb, refEl: herbRef },
        { id: "mushroom" as IngId, left: "39%", fa: "قارچ", en: "mushroom", drag: dragMushroom, refEl: mushroomRef },
        { id: "crystal" as IngId, left: "54%", fa: "بلور", en: "crystal", drag: dragCrystal, refEl: crystalRef },
      ]).map(({ id, left, fa: faLabel, en, drag, refEl }) => {
        return (
          <div
            key={id}
            ref={refEl}
            {...(solved || done ? {} : drag.bind)}
            className="absolute"
            style={{
              left,
              bottom: "20.5%",
              width: "11%",
              minWidth: 54,
              zIndex: drag.dragging ? 35 : 20,
              transform: `translate(${drag.x}px, ${drag.y}px)`,
              transition: drag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            }}
          >
            <button type="button" aria-label={fa ? faLabel : en} disabled={solved || done} className="block w-full rounded-full border-none bg-transparent p-0" style={{ cursor: drag.dragging ? "grabbing" : "grab", filter: hlIng(id) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
              <svg viewBox="0 0 84 96" className="block w-full" style={{ animation: "bob 2.2s ease-in-out infinite alternate" }} aria-hidden>
                <g transform="translate(42 50)">{id === "mushroom" ? <MushroomArt /> : id === "crystal" ? <CrystalArt /> : <HerbArt />}</g>
              </svg>
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "معجون جدید ساخته شد!" : "The new potion is brewed!"
            : step === 0
              ? fa ? "طبق کتاب جادو: اول قارچ را در دیگ بگذار!" : "Follow the magic book: first drag the mushroom in!"
              : step === 1
                ? fa ? "عالی! حالا بلور را در دیگ بگذار." : "Nice! Now the crystal goes in."
                : fa ? "آخرین ماده: گیاه را در دیگ بگذار!" : "Last one: drag the herb in!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "معجون جدید آماده شد! 🧪✨" : "New potion brewed! 🧪✨"}</span>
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

function MushroomArt() {
  return (
    <g>
      <rect x="-11" y="4" width="22" height="30" rx="9" fill="#FFE0B2" stroke="#D9A066" strokeWidth="4" />
      <path d="M -32 6 Q -30 -30 0 -32 Q 30 -30 32 6 Q 0 16 -32 6 Z" fill="#EF5350" stroke="#B34A42" strokeWidth="5" />
      <circle cx="-14" cy="-14" r="5" fill="#FFF7E0" />
      <circle cx="10" cy="-20" r="4" fill="#FFF7E0" />
      <circle cx="18" cy="-6" r="4.5" fill="#FFF7E0" />
      <circle cx="-4" cy="16" r="2.6" fill="#37474F" />
      <circle cx="6" cy="16" r="2.6" fill="#37474F" />
      <path d="M -2 24 q 5 5 10 0" fill="none" stroke="#37474F" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

function CrystalArt() {
  return (
    <g>
      <path d="M 0 -34 L 26 -6 L 18 30 L -18 30 L -26 -6 Z" fill="#4DD0E1" stroke="#00838F" strokeWidth="5" strokeLinejoin="round" />
      <path d="M 0 -34 L 0 30 M -26 -6 L 0 4 L 26 -6" stroke="#00ACC1" strokeWidth="3.5" opacity="0.8" />
      <path d="M -14 -20 l 2 5 5 1 -3.6 3 1 5 -4.4 -2.6 -4.4 2.6 1 -5 -3.6 -3 5 -1 Z" fill="#fff" opacity="0.85" />
      <circle cx="-6" cy="16" r="2.6" fill="#26343B" />
      <circle cx="6" cy="16" r="2.6" fill="#26343B" />
      <path d="M -3 23 q 4 4 8 0" fill="none" stroke="#26343B" strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
}

function HerbArt() {
  return (
    <g>
      <path d="M 0 34 L 0 -6" stroke="#2E7D32" strokeWidth="5" strokeLinecap="round" />
      <path d="M 0 8 C -14 4 -22 -6 -24 -18 C -12 -16 -4 -8 0 2" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3.5" />
      <path d="M 0 0 C 14 -4 22 -14 24 -26 C 12 -24 4 -14 0 -6" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3.5" />
      <circle cx="0" cy="-36" r="8" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3.5" />
      <circle cx="-4" cy="18" r="2.6" fill="#37474F" />
      <circle cx="4" cy="18" r="2.6" fill="#37474F" />
      <path d="M -2 25 q 3 3.6 6 0" fill="none" stroke="#37474F" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}
