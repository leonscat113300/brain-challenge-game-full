"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 367 — The Flight Potion. DOCX: «کدام معجون قدرت پرواز         */
/* می‌دهد؟» / راه‌حل: «بطری دارای نماد بال را انتخاب کن و به جادوگر     */
/* بده.» (مشاهده) Warm wizard interior: a long wooden shelf holds      */
/* FIVE bottles of different shapes/colors (round red, tall purple,    */
/* flask teal, heart-shape pink, slim orange), each with a tiny etched */
/* emblem at ~35% opacity: heart, WING (the correct one — three        */
/* feather strokes on the TALL PURPLE bottle, 2nd from left), moon,    */
/* lightning bolt, flower. The cute wizard (purple robe, star hat,     */
/* beard) stands at the right with hopeful raised hands. Click a       */
/* bottle: a WRONG one shakes with a puff of mismatched gray smoke     */
/* (sfx.fail + rate-limited onMistake); the WING bottle pops off the   */
/* shelf, flies to the wizard (CSS transition), he tilts it and drinks */
/* (sfx.pop), sparkles burst, tiny white wings sprout on his back and  */
/* he lifts off and hovers with a happy face → win. hintPulse glows    */
/* the shelf/bottles then the wing-emblem bottle. Differs from L355    */
/* (transparent-label bottle pour) and L363 (rune cards): squint-and-  */
/* spot faint etched emblem observation with a single click.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;

const BOTTLE_LEFTS = ["9%", "21%", "33%", "45%", "57%"];
const SHAKE_ROT = [0, -7, 6, -4];
const FLY_LEFT = pctX(780).toFixed(1) + "%";

export default function Level367({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [drinking, setDrinking] = useState(false);
  const [gulped, setGulped] = useState(false);
  const [wings, setWings] = useState(false);
  const [float, setFloat] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [shakeStep, setShakeStep] = useState(0);
  const [smoke, setSmoke] = useState<number | null>(null);
  const [smokeTick, setSmokeTick] = useState(0);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlShelf = hintPulse > 0 && chosen === null && !done && !solved;
  const hlWingBottle = (i: number) => hintPulse > 0 && i === 1 && chosen === null && !done && !solved;

  function winSeq(i: number) {
    if (doneRef.current) return;
    doneRef.current = true;
    setChosen(i);
    onProgress(1);
    sfx.click();
    timers.current.push(
      setTimeout(() => {
        setDrinking(true);
        sfx.pop();
      }, 900)
    );
    timers.current.push(
      setTimeout(() => {
        setGulped(true);
        sfx.sparkle();
      }, 1500)
    );
    timers.current.push(
      setTimeout(() => {
        setWings(true);
        sfx.pop();
      }, 1750)
    );
    timers.current.push(
      setTimeout(() => {
        setFloat(true);
        sfx.sparkle();
      }, 2050)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 2500));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2800)
    );
  }

  function pickBottle(i: number) {
    if (solved || doneRef.current || chosen !== null) return;
    if (i !== 1) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "این معجون پرواز نمی‌دهد؛ نشان روی شیشه‌ها را دقیق نگاه کن!",
        en: "This one won't make you fly; look closely at the emblems on the glass!",
      });
      setShakeIdx(i);
      setShakeStep(0);
      timers.current.push(setTimeout(() => setShakeStep(1), 90));
      timers.current.push(setTimeout(() => setShakeStep(2), 180));
      timers.current.push(setTimeout(() => setShakeStep(3), 270));
      timers.current.push(
        setTimeout(() => {
          setShakeIdx(null);
          setShakeStep(0);
        }, 380)
      );
      setSmoke(i);
      setSmokeTick((t) => t + 1);
      timers.current.push(setTimeout(() => setSmoke(null), 1050));
      return;
    }
    winSeq(i);
  }

  return (
    <Scene bg="linear-gradient(180deg,#4E342E 0%,#6D4C41 55%,#5D4037 100%)">
      {/* wizard's workshop wall */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* warm brick wall */}
          <rect x="0" y="0" width="900" height="392" fill="#5D4037" />
          <line x1="0" y1="60" x2="900" y2="60" stroke="#4E342E" strokeWidth="4" />
          <line x1="0" y1="110" x2="900" y2="110" stroke="#4E342E" strokeWidth="4" />
          <line x1="0" y1="160" x2="900" y2="160" stroke="#4E342E" strokeWidth="4" />
          <line x1="0" y1="210" x2="900" y2="210" stroke="#4E342E" strokeWidth="4" />
          <line x1="0" y1="260" x2="900" y2="260" stroke="#4E342E" strokeWidth="4" />
          <line x1="0" y1="310" x2="900" y2="310" stroke="#4E342E" strokeWidth="4" />
          {[150, 320, 490, 660, 80, 240, 410, 580].map((x, i) => (
            <line key={i} x1={x} y1={i % 2 === 0 ? 10 : 60} x2={x} y2={i % 2 === 0 ? 60 : 110} stroke="#4E342E" strokeWidth="4" opacity="0.8" />
          ))}
          {/* soft warm glow on the wall */}
          <circle cx="420" cy="240" r="290" fill="#FFD54F" opacity="0.07" />
          {/* hanging star charm */}
          <line x1="620" y1="0" x2="620" y2="46" stroke="#8A6D3B" strokeWidth="3" />
          <g transform="translate(620 62)">
            <path d="M 0 -14 L 4.1 -4.6 L 14 -3.8 L 6.6 3 L 8.8 12.8 L 0 7.6 L -8.8 12.8 L -6.6 3 L -14 -3.8 L -4.1 -4.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.4" style={{ animation: "breathe 1.6s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" }} />
          </g>
          {/* floor */}
          <rect x="0" y="388" width="900" height="72" fill="#4E342E" />
          <rect x="0" y="388" width="900" height="8" fill="#3E2723" />

          {/* ===== the cute wizard (drinks, sprouts wings and lifts off) ===== */}
          <g transform="translate(780 240)">
            <g style={{ transform: float ? "translateY(-44px)" : "translateY(0px)", transition: "transform .95s cubic-bezier(.34,1.2,.5,1)" }}>
              <g style={{ animation: float ? "bob 2s ease-in-out infinite" : undefined }}>
                {/* sprouted white wings behind his back */}
                {wings && (
                  <g style={{ animation: "pop-in .45s ease both" }}>
                    <path d="M -10 14 C -30 30 -48 26 -54 14 C -57 5 -50 0 -40 3 C -36 -7 -18 -6 -10 8 Z" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="3" strokeLinejoin="round" />
                    <path d="M 10 14 C 30 30 48 26 54 14 C 57 5 50 0 40 3 C 36 -7 18 -6 10 8 Z" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="3" strokeLinejoin="round" />
                  </g>
                )}
                {/* hopeful raised hands */}
                <path d="M -20 16 Q -38 6 -42 -12" stroke="#7E57C2" strokeWidth="11" fill="none" strokeLinecap="round" />
                <path d="M 20 16 Q 38 6 42 -12" stroke="#7E57C2" strokeWidth="11" fill="none" strokeLinecap="round" />
                <circle cx="-43" cy="-15" r="7.5" fill="#FFDFB8" stroke="#D9A066" strokeWidth="3" />
                <circle cx="43" cy="-15" r="7.5" fill="#FFDFB8" stroke="#D9A066" strokeWidth="3" />
                {/* robe */}
                <path d="M -30 66 Q 0 80 30 66 L 20 4 L -20 4 Z" fill="#7E57C2" stroke="#5E35B1" strokeWidth="5" strokeLinejoin="round" />
                <circle cx="-8" cy="40" r="2.6" fill="#FFD54F" />
                <circle cx="10" cy="52" r="2.6" fill="#FFD54F" />
                {/* head + beard */}
                <circle cx="0" cy="-16" r="19" fill="#FFDFB8" stroke="#D9A066" strokeWidth="4" />
                <path d="M -15 -8 Q -13 18 0 18 Q 13 18 15 -8 Q 8 -2 0 -2 Q -8 -2 -15 -8 Z" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3" />
                {/* face: hopeful → happy after the potion */}
                {!wings ? (
                  <>
                    <circle cx="-8" cy="-20" r="4" fill="#FFFFFF" />
                    <circle cx="8" cy="-20" r="4" fill="#FFFFFF" />
                    <circle cx="-10" cy="-20" r="2.4" fill="#4E342E" />
                    <circle cx="6" cy="-20" r="2.4" fill="#4E342E" />
                    <path d="M -14 -27 q 6 -3 11 0 M 3 -27 q 6 -3 11 0" fill="none" stroke="#4E342E" strokeWidth="2.2" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <path d="M -12 -20 Q -8 -25 -4 -20 M 4 -20 Q 8 -25 12 -20" fill="none" stroke="#4E342E" strokeWidth="2.6" strokeLinecap="round" />
                    <circle cx="-13" cy="-13" r="3.2" fill="#F8BBD0" opacity="0.75" />
                    <circle cx="13" cy="-13" r="3.2" fill="#F8BBD0" opacity="0.75" />
                  </>
                )}
                {/* star hat */}
                <path d="M -22 -32 L -2 -78 L 22 -32 Z" fill="#5E35B1" stroke="#4527A0" strokeWidth="4" strokeLinejoin="round" />
                <ellipse cx="0" cy="-32" rx="28" ry="7.5" fill="#4527A0" stroke="#37277A" strokeWidth="3" />
                <path d="M -2 -58 l 2.2 5.4 5.4 .8 -3.9 3.8 .9 5.4 -4.6 -2.7 -4.6 2.7 .9 -5.4 -3.9 -3.8 5.4 -.8 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.8" />
                {/* sparkle burst when he drinks */}
                {gulped &&
                  [0, 1, 2, 3].map((i) => (
                    <g key={i} transform={`translate(${-34 + i * 22} ${-46 - (i % 2) * 16})`}>
                      <circle r={3.5 + (i % 2)} fill="#FFE082" style={{ animation: `float-up .8s ${i * 0.07}s ease-out both` }} />
                    </g>
                  ))}
              </g>
            </g>
          </g>

          {/* hovering sparkles while he floats */}
          {float &&
            [
              { x: 726, y: 152 },
              { x: 824, y: 168 },
              { x: 772, y: 118 },
            ].map((s, i) => (
              <g key={i} transform={`translate(${s.x} ${s.y})`}>
                <circle r={4 - (i % 2)} fill="#FFE082" style={{ animation: `float-up 1.3s ${i * 0.35}s ease-out infinite` }} />
              </g>
            ))}
        </svg>
      </div>

      {/* the long wooden shelf */}
      <div className="absolute" style={{ left: "3%", width: "62%", top: "69%", height: "3.2%", background: "#8A6D3B", border: "4px solid #5D4037", borderRadius: 10, zIndex: 10, filter: hlShelf ? "drop-shadow(0 0 12px #FFD154)" : undefined }} aria-hidden />

      {/* the five potion bottles */}
      {[
        { i: 0, label: { fa: "معجون قرمز گرد", en: "round red potion" }, Art: BottleRoundArt },
        { i: 1, label: { fa: "معجون بنفش بلند", en: "tall purple potion" }, Art: BottleTallArt },
        { i: 2, label: { fa: "معجون فیروزه‌ای", en: "teal flask potion" }, Art: BottleFlaskArt },
        { i: 3, label: { fa: "معجون صورتی قلبی", en: "pink heart potion" }, Art: BottleHeartArt },
        { i: 4, label: { fa: "معجون نارنجی باریک", en: "slim orange potion" }, Art: BottleSlimArt },
      ].map(({ i, label, Art }) => {
        const flying = chosen === i;
        const rot = flying ? (drinking ? -42 : 0) : shakeIdx === i ? SHAKE_ROT[shakeStep] : 0;
        const locked = chosen !== null || done || solved;
        return (
          <div
            key={i}
            className="absolute"
            style={{
              left: flying ? FLY_LEFT : BOTTLE_LEFTS[i],
              bottom: flying ? "44%" : "31.2%",
              width: flying ? "7.5%" : "10%",
              minWidth: 58,
              zIndex: flying ? 35 : 20,
              transform: `translate(-50%, 0) rotate(${rot}deg) scale(${flying && gulped ? 0.55 : 1})`,
              opacity: flying && gulped ? 0 : 1,
              transition: flying
                ? "left .85s ease-in-out, bottom .85s ease-in-out, width .85s ease, transform .45s ease, opacity .35s ease"
                : "transform .12s ease",
              filter: hlWingBottle(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <button
              type="button"
              aria-label={fa ? label.fa : label.en}
              disabled={locked}
              onClick={() => pickBottle(i)}
              className="block w-full rounded-xl border-none bg-transparent p-0"
              style={{ cursor: locked ? "default" : "pointer" }}
            >
              <Art />
            </button>
            {/* puff of mismatched smoke on a wrong pick */}
            {smoke === i && (
              <div className="pointer-events-none absolute" key={smokeTick} style={{ left: "50%", bottom: "92%", width: "130%", transform: "translateX(-50%)", animation: "pop-in .25s ease both, float-up .8s .2s ease-out both" }}>
                <SmokeArt />
              </div>
            )}
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFE9C8]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "جادوگر پرواز کرد! 🧙✨"
              : "The wizard flies! 🧙✨"
            : fa
              ? "کدام معجون قدرت پرواز می‌دهد؟ نشان روی شیشه‌ها را خوب نگاه کن!"
              : "Which potion grants flight? Look closely at the emblems on the glass!"}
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
            <span className="text-sm font-black">{fa ? "جادوگر پرواز کرد! 🧙✨" : "The wizard flies! 🧙✨"}</span>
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

/* five bottle shapes, each with its faint etched emblem (35% opacity) */

function BottleRoundArt() {
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="36" y="6" width="18" height="14" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
      <rect x="39" y="18" width="12" height="18" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="3" />
      <circle cx="45" cy="80" r="36" fill="#EF5350" stroke="#C62828" strokeWidth="4.5" />
      <path d="M 26 66 Q 30 52 42 50" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 45 88 C 36 80 34 72 39 68 C 42 65.5 45 67.5 45 70.5 C 45 67.5 48 65.5 51 68 C 56 72 54 80 45 88 Z" />
      </g>
    </svg>
  );
}

function BottleTallArt() {
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="37" y="4" width="16" height="12" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
      <rect x="39" y="14" width="12" height="16" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="3" />
      <rect x="27" y="30" width="36" height="86" rx="15" fill="#9575CD" stroke="#5E35B1" strokeWidth="4.5" />
      <line x1="34" y1="42" x2="34" y2="104" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
      {/* the WING emblem: three feather strokes — the flight potion mark */}
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="3.2" fill="none" strokeLinecap="round">
        <path d="M 34 82 Q 42 60 58 64" />
        <path d="M 34 90 Q 44 72 60 74" />
        <path d="M 36 98 Q 46 84 60 86" />
      </g>
    </svg>
  );
}

function BottleFlaskArt() {
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="37" y="4" width="16" height="12" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
      <rect x="39" y="14" width="12" height="18" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="3" />
      <path d="M 36 30 L 54 30 L 72 100 Q 45 116 18 100 Z" fill="#4DD0E1" stroke="#00838F" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M 30 88 Q 34 72 42 66" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 51 64 A 15 15 0 1 0 51 92 A 11.5 11.5 0 1 1 51 64 Z" />
      </g>
    </svg>
  );
}

function BottleHeartArt() {
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="39" y="30" width="12" height="12" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
      <path d="M 45 114 C 14 88 8 56 24 42 C 34 33 44 38 45 48 C 46 38 56 33 66 42 C 82 56 76 88 45 114 Z" fill="#F48FB1" stroke="#C2185B" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M 26 54 Q 30 44 38 42" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 49 62 L 40 76 L 46 76 L 39 90 L 52 72 L 46 72 Z" />
      </g>
    </svg>
  );
}

function BottleSlimArt() {
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="36" y="4" width="18" height="12" rx="4" fill="#8A6D3B" stroke="#5D4037" strokeWidth="3" />
      <rect x="40" y="14" width="10" height="12" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="3" />
      <rect x="36" y="26" width="18" height="92" rx="9" fill="#FFB74D" stroke="#E65100" strokeWidth="4.5" />
      <line x1="41" y1="36" x2="41" y2="108" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" opacity="0.4" />
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="45" cy="70" r="4.5" />
        <circle cx="45" cy="60" r="4.5" />
        <circle cx="54" cy="67" r="4.5" />
        <circle cx="50.5" cy="78" r="4.5" />
        <circle cx="39.5" cy="78" r="4.5" />
        <circle cx="36" cy="67" r="4.5" />
      </g>
    </svg>
  );
}

/* dizzy gray smoke puff for a mismatched potion */
function SmokeArt() {
  return (
    <svg viewBox="0 0 90 60" className="block w-full" aria-hidden>
      <circle cx="28" cy="36" r="14" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" />
      <circle cx="48" cy="28" r="17" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" />
      <circle cx="66" cy="38" r="12" fill="#CFD8DC" stroke="#78909C" strokeWidth="3" />
      <path d="M 40 26 l 5 5 M 45 26 l -5 5" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 54 24 l 5 5 M 59 24 l -5 5" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 44 36 q 5 4 10 0" fill="none" stroke="#37474F" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
