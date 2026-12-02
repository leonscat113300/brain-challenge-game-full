"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 356 — The Fairy in the Rose. DOCX: «پری کوچک پشت گلبرگ‌ها       */
/* پنهان شده است.» / راه‌حل: «گلبرگ‌ها را یکی‌یکی کنار بزن تا پری ظاهر    */
/* شود.» (Hidden Object) A daylight magic garden with one GIANT rose:   */
/* five large petals overlap in a spiral and fully hide a tiny fairy in */
/* the heart (only a faint sparkle leaks out). Tapping a petal — in ANY */
/* order — swings it aside (rotate + translate away with transition,    */
/* pop sfx, stays open). After the 3rd petal the fairy peeks out; after */
/* all 5 she is fully revealed (winged girl with a wand, glowing) →     */
/* TAP her: she spins up and hovers above the flower with trail         */
/* sparkles → win. Tapping the flower centre before the petals are      */
/* cleared = gentle nudge bubble, NO mistake. Progress = opened/5 then  */
/* 1 on the fairy tap. hintPulse targets the closed petals, then the    */
/* fairy. Differs from L351 (single topple-able book hiding one item):  */
/* a five-petal uncover on ONE flower with an order-free reveal + final */
/* rescue tap.                                                          */
/* ------------------------------------------------------------------ */

const CX = 450;
const CY = 245;
/* spiral angles of the five petals (with jitter) */
const ANGLES = [-8, 64, 140, 214, 288];
const PETAL_FILL = ["#F8BBD0", "#F48FB1", "#F8BBD0", "#F48FB1", "#F48FB1"];

/* rotated position helper (SVG degrees are clockwise) */
const petalBtn = (a: number): [number, number] => {
  const rad = (a * Math.PI) / 180;
  return [CX + 62 * Math.sin(rad), CY - 62 * Math.cos(rad)];
};

export default function Level356({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [opened, setOpened] = useState<boolean[]>([false, false, false, false, false]);
  const [flying, setFlying] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const openedCount = opened.filter(Boolean).length;
  const allOpen = openedCount === 5;
  const hlPetals = hintPulse > 0 && !allOpen && !flying && !done && !solved;
  const hlFairy = hintPulse > 0 && allOpen && !flying && !done && !solved;

  const tapPetal = (i: number) => {
    if (solved || doneRef.current || opened[i]) return;
    sfx.pop();
    const next = [...opened];
    next[i] = true;
    setOpened(next);
    const n = next.filter(Boolean).length;
    onProgress(n / 5);
  };

  /* centre tap: nudge while petals remain; the rescue tap once she is out */
  const tapCentre = () => {
    if (solved || doneRef.current || flying) return;
    if (!allOpen) {
      sfx.click();
      setNudge(true);
      timers.current.push(setTimeout(() => setNudge(false), 1300));
      return;
    }
    doneRef.current = true;
    setFlying(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const pctX = (x: number) => (x / 900) * 96 + 2;
  const pctY = (y: number) => (y / 460) * 82 + 2;

  return (
    <Scene bg="linear-gradient(180deg,#7EC8E3 0%,#A8D8B9 60%,#CDEBC9 100%)">
      {/* local keyframes for the fairy's spin-up flight (not in globals.css) */}
      <style>{`@keyframes l356-fly { 0% { transform: translateY(0px) rotate(0deg); } 100% { transform: translateY(-155px) rotate(360deg); } }`}</style>

      {/* magic sparkles */}
      {[
        { l: "8%", t: "12%" },
        { l: "22%", t: "7%" },
        { l: "70%", t: "8%" },
        { l: "88%", t: "14%" },
        { l: "80%", t: "34%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.75, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* faraway pastel castle */}
          <g opacity="0.55">
            <rect x="96" y="96" width="66" height="52" fill="#D8C6F0" stroke="#9F86C9" strokeWidth="4" />
            <rect x="76" y="66" width="26" height="82" fill="#D8C6F0" stroke="#9F86C9" strokeWidth="4" />
            <rect x="156" y="66" width="26" height="82" fill="#D8C6F0" stroke="#9F86C9" strokeWidth="4" />
            <path d="M 74 66 L 89 44 L 104 66 Z M 154 66 L 169 44 L 184 66 Z" fill="#C24B78" stroke="#9F5B84" strokeWidth="4" />
            <rect x="118" y="112" width="12" height="18" rx="6" fill="#9F86C9" />
            <rect x="142" y="112" width="12" height="18" rx="6" fill="#9F86C9" />
          </g>

          {/* meadow */}
          <ellipse cx="200" cy="368" rx="300" ry="52" fill="#BFDCA6" opacity="0.85" />
          <ellipse cx="730" cy="360" rx="300" ry="58" fill="#B2D89E" opacity="0.85" />
          <rect x="0" y="366" width="900" height="94" fill="#A5D6A7" />
          <path d="M 70 448 q 3 -10 6 0 M 76 448 q 3 -8 6 0 M 320 452 q 3 -10 6 0 M 326 452 q 3 -8 6 0 M 610 448 q 3 -10 6 0 M 856 446 q 3 -10 6 0" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" fill="none" />
          {[
            { x: 140, y: 430, petal: "#FFF176", mid: "#F48FB1" },
            { x: 700, y: 436, petal: "#F48FB1", mid: "#FFF176" },
            { x: 800, y: 424, petal: "#FFF176", mid: "#F48FB1" },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <line x1="0" y1="0" x2="0" y2="-13" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx="0" cy="-18" r="4.2" fill={f.petal} transform={`rotate(${a} 0 -13) translate(0 -5)`} />
              ))}
              <circle cx="0" cy="-18" r="3" fill={f.mid} />
            </g>
          ))}

          {/* stem + leaves */}
          <path d="M 450 456 C 444 400 446 340 450 288" fill="none" stroke="#4E9E63" strokeWidth="12" strokeLinecap="round" />
          <path d="M 446 402 C 412 398 396 378 400 362 C 424 360 444 376 446 402 Z" fill="#7FCB8F" stroke="#4E9E63" strokeWidth="4.5" />
          <path d="M 452 372 C 486 366 502 348 498 332 C 474 330 454 348 452 372 Z" fill="#7FCB8F" stroke="#4E9E63" strokeWidth="4.5" />

          {/* flower heart (the fairy hides inside) */}
          <circle cx={CX} cy={CY} r="42" fill="#F06292" stroke="#C24B78" strokeWidth="6" />
          <circle cx={CX} cy={CY} r="22" fill="#F8BBD0" opacity="0.85" />
          <path d="M 434 245 q 16 -14 32 0" fill="none" stroke="#C24B78" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />

          {/* ---------------- the little fairy hiding under the petals ---------------- */}
          <g
            style={{
              display: flying ? "none" : undefined,
              opacity: openedCount >= 3 ? 1 : 0,
              transition: "opacity .5s ease",
              filter: allOpen ? (hlFairy ? "drop-shadow(0 0 12px #FFD154)" : "drop-shadow(0 0 9px rgba(255,209,84,.75))") : undefined,
            }}
          >
            <FairyArt revealed={openedCount >= 3} />
          </g>

          {/* ---------------- five petals covering the heart ---------------- */}
          {ANGLES.map((a, i) => {
            const isOpen = opened[i];
            const hl = hlPetals && !isOpen;
            return (
              <g key={i} transform={`rotate(${a} ${CX} ${CY})`}>
                <g
                  style={{
                    transform: isOpen ? "translate(0px, -130px) rotate(38deg)" : "translate(0px, 0px)",
                    opacity: isOpen ? 0.85 : 1,
                    transition: "transform .65s cubic-bezier(.4,1.25,.55,1), opacity .65s ease",
                    transformBox: "fill-box",
                    transformOrigin: "center",
                    filter: hl ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                  }}
                >
                  <path d="M 450 150 C 396 168 388 238 450 262 C 512 238 504 168 450 150 Z" fill={PETAL_FILL[i]} stroke="#C24B78" strokeWidth="5.5" strokeLinejoin="round" />
                  <path d="M 450 168 C 430 192 428 224 450 248" fill="none" stroke="#C24B78" strokeWidth="3.5" opacity="0.45" strokeLinecap="round" />
                </g>
              </g>
            );
          })}

          {/* faint magic leaking from the heart while covered */}
          {!allOpen && (
            <path d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="#FFE082" transform={`translate(${CX} ${CY})`} style={{ animation: "breathe 1.3s ease-in-out infinite" }} />
          )}

          {/* ---------------- flying fairy layer (on top of everything) ---------------- */}
          {flying && (
            <g
              style={{
                animation: "l356-fly .9s cubic-bezier(.4,1.2,.6,1) forwards",
                transformBox: "fill-box",
                transformOrigin: "center",
                filter: "drop-shadow(0 0 12px #FFD154)",
              }}
            >
              <g style={{ animation: "bob 1.6s .9s ease-in-out infinite" }}>
                {[
                  [428, 318],
                  [472, 350],
                  [436, 384],
                  [466, 414],
                ].map(([x, y], i) => (
                  <path key={`tr-${i}`} d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="#FFE082" transform={`translate(${x} ${y})`} style={{ animation: `star-pop .5s ${i * 0.14}s ease both` }} />
                ))}
                <FairyArt revealed />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* petal tap targets */}
      {ANGLES.map((a, i) => {
        const [bx, by] = petalBtn(a);
        const isOpen = opened[i];
        return (
          <button
            key={i}
            type="button"
            onClick={() => tapPetal(i)}
            disabled={solved || done || flying || isOpen}
            className="absolute rounded-full"
            style={{
              left: `${pctX(bx)}%`,
              top: `${pctY(by)}%`,
              width: "12%",
              height: "21%",
              minWidth: 44,
              transform: "translate(-50%,-50%)",
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: solved || done || flying || isOpen ? "default" : "pointer",
              pointerEvents: isOpen ? "none" : "auto",
            }}
            aria-label={fa ? `گلبرگ ${i + 1}` : `petal ${i + 1}`}
          />
        );
      })}

      {/* centre / fairy tap target (topmost: centre taps nudge, then rescue the fairy) */}
      <button
        type="button"
        onClick={tapCentre}
        disabled={solved || done || flying}
        className="absolute rounded-full"
        style={{
          left: `${pctX(CX)}%`,
          top: `${pctY(CY)}%`,
          width: "9%",
          height: "16%",
          minWidth: 44,
          transform: "translate(-50%,-50%)",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: solved || done || flying ? "default" : "pointer",
        }}
        aria-label={fa ? (allOpen ? "پری کوچک" : "قلب گل") : allOpen ? "little fairy" : "flower heart"}
      />

      {/* gentle nudge bubble (non-mistake) */}
      {nudge && (
        <div className="absolute z-30" style={{ left: "50%", top: "24%", transform: "translateX(-50%)", animation: "pop-in .3s ease both" }} role="status">
          <div className="rounded-2xl px-3 py-1.5" style={{ background: "#FFF7E8", border: "3px solid #C9A227", color: "#4A3660" }}>
            <span className="text-xs font-black">{fa ? "اول گلبرگ‌ها را کنار بزن!" : "Push the petals aside first!"}</span>
          </div>
        </div>
      )}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: allOpen ? "#7FCB8F" : "#2A3A55", color: allOpen ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `گلبرگ‌های بازشده: ${openedCount}/5` : `Petals opened: ${openedCount}/5`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33513C]">
          {done
            ? fa ? "پری کوچک آزاد شد و پرواز کرد!" : "The little fairy is free and flying!"
            : allOpen
              ? fa ? "پری ظاهر شد؛ روی او بزن تا پرواز کند!" : "The fairy is out; tap her to fly up!"
              : fa ? "گلبرگ‌های گل را یکی‌یکی کنار بزن تا پری کوچک پیدایش شود." : "Push the flower's petals aside one by one to find the little fairy."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پری آزاد شد! 🧚" : "Fairy freed! 🧚"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#B3E5FC", "#FFD154", "#F8BBD0"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* the tiny winged fairy with her star wand, centered around (450, ~240) */
function FairyArt({ revealed }: { revealed: boolean }) {
  return (
    <g>
      {/* wings (flutter once revealed) */}
      <g style={revealed ? { animation: "wobble 1s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 60%" } : undefined}>
        <ellipse cx="414" cy="226" rx="26" ry="13" fill="#B3E5FC" opacity="0.9" stroke="#81D4FA" strokeWidth="3.5" transform="rotate(-24 414 226)" />
        <ellipse cx="486" cy="226" rx="26" ry="13" fill="#B3E5FC" opacity="0.9" stroke="#81D4FA" strokeWidth="3.5" transform="rotate(24 486 226)" />
      </g>
      {/* dress */}
      <path d="M 450 226 L 426 274 Q 450 285 474 274 Z" fill="#F06292" stroke="#C24B78" strokeWidth="4.5" strokeLinejoin="round" />
      {/* head + hair bun */}
      <circle cx="450" cy="207" r="17" fill="#FFE0B2" stroke="#C98850" strokeWidth="3.5" />
      <path d="M 434 200 A 17 17 0 0 1 466 200 Q 458 192 450 192 Q 442 192 434 200 Z" fill="#8D6E63" />
      <circle cx="450" cy="187" r="8" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
      {/* face */}
      <circle cx="444" cy="206" r="2.6" fill="#33513C" />
      <circle cx="456" cy="206" r="2.6" fill="#33513C" />
      <path d="M 445 213 q 5 5 10 0" fill="none" stroke="#33513C" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="438" cy="211" r="3.4" fill="#F8BBD0" />
      <circle cx="462" cy="211" r="3.4" fill="#F8BBD0" />
      {/* arm + wand with a star tip */}
      <line x1="460" y1="234" x2="476" y2="216" stroke="#FFE0B2" strokeWidth="6" strokeLinecap="round" />
      <line x1="476" y1="216" x2="490" y2="198" stroke="#C9A227" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 493 190 L 496 197 L 503 198 L 497.5 203 L 499 210 L 493 206 L 487 210 L 488.5 203 L 483 198 L 490 197 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.4" style={revealed ? { animation: "breathe 1.4s ease-in-out infinite" } : undefined} />
      {/* other little arm */}
      <line x1="440" y1="234" x2="424" y2="222" stroke="#FFE0B2" strokeWidth="6" strokeLinecap="round" />
      {/* feet */}
      <line x1="442" y1="276" x2="438" y2="288" stroke="#FFE0B2" strokeWidth="6" strokeLinecap="round" />
      <line x1="458" y1="276" x2="462" y2="288" stroke="#FFE0B2" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}
