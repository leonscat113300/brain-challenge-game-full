"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 429 — The Getaway Car («خودروی فراری»). DOCX:                 */
/* «کدام خودرو از صحنه فرار کرده است؟» / "Which car fled the scene?"    */
/* Solution: the second car's tread matched the parking-lot track.     */
/* Mechanic: Tread Pattern Match (medium, pure tap). Parking lot on    */
/* grey-green asphalt: TOP a row of 4 parking spots (x130/300/470/640, */
/* y≈150) — spots 1/3/4 hold cute flat cars (red/yellow/green) and the */
/* 2nd spot is EMPTY (dashed outline + «جای خالی» sign). From the      */
/* empty spot a curving DOUBLE dashed track runs to the exit GATE at   */
/* bottom-right (800,400). A white evidence board (718,101) labelled   */
/* «طرح رد لاستیک» shows the track's tread: ZIGZAG chevrons. BOTTOM:   */
/* 3 candidate cars (250/450/650, y≈370) each with a white tread plate */
/* under it: car1 = vertical bars, car2 = ZIGZAG (matches!),           */
/* car3 = dots. INTERACTION: tap car1 → mistake «آجش راه‌راه است…» +    */
/* shake; tap car3 → «آجش نقطه‌ای است…» + shake; tap car2 → headlights */
/* blink, track strokes turn green glow, check badge, success flow.    */
/* Empty spot / board taps → sfx.tick only. onProgress: 0.4 on first   */
/* car tap, 1 on solve. hintPulse: board+track pulse first, then car2. */
/* KEY SVG COORDS: spots y106..192; track curves 300,196 → 800,398;    */
/* board (600..836, 58..144); gate (760..856, 296..398); cars bottom.  */
/* DIFFERS from L422 (timeline bands): here a zoomed pattern board is  */
/* compared against small plates under each candidate.                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#4DB6AC", "#F48FB1", "#7CB56B"];
const CARS_POS = [
  { x: 250, y: 358 },
  { x: 450, y: 358 },
  { x: 650, y: 358 },
];
const CAND_COLORS = [
  { body: "#7EA8D8", dark: "#5D86B5" },
  { body: "#4DB6AC", dark: "#338E85" },
  { body: "#B39DDB", dark: "#8E7CC3" },
];
const ORDINALS_FA = ["اول", "دوم", "سوم"];

function ParkedCar({ x, y, body, dark }: { x: number; y: number; body: string; dark: string }) {
  return (
    <g transform={`translate(${x - 52} ${y - 36})`} aria-hidden>
      <rect x="26" y="4" width="44" height="22" rx="9" fill={body} stroke={dark} strokeWidth="3" />
      <rect x="32" y="8" width="32" height="14" rx="5" fill="#DCEAF2" stroke={dark} strokeWidth="2" />
      <rect x="2" y="22" width="100" height="26" rx="11" fill={body} stroke={dark} strokeWidth="3" />
      <circle cx="100" cy="32" r="4.5" fill="#FFF3C4" stroke="#C9A227" strokeWidth="1.5" />
      <circle cx="24" cy="50" r="11" fill="#37474F" />
      <circle cx="24" cy="50" r="5" fill="#90A4AE" />
      <circle cx="80" cy="50" r="11" fill="#37474F" />
      <circle cx="80" cy="50" r="5" fill="#90A4AE" />
    </g>
  );
}

function CarArt({ i, flash }: { i: number; flash: boolean }) {
  const c = CAND_COLORS[i];
  return (
    <svg viewBox="0 0 130 84" className="block w-full" aria-hidden>
      <rect x="30" y="4" width="52" height="26" rx="10" fill={c.body} stroke={c.dark} strokeWidth="3.5" />
      <rect x="37" y="9" width="38" height="16" rx="6" fill="#DCEAF2" stroke={c.dark} strokeWidth="2" />
      <rect x="4" y="26" width="122" height="30" rx="13" fill={c.body} stroke={c.dark} strokeWidth="3.5" />
      <circle cx="121" cy="36" r="5" fill={flash ? "#FFD154" : "#FFF3C4"} stroke="#C9A227" strokeWidth="2" style={flash ? { animation: "l429-blink .45s ease-in-out 5" } : undefined} />
      <circle cx="121" cy="47" r="4" fill={flash ? "#FFD154" : "#FFF3C4"} stroke="#C9A227" strokeWidth="2" style={flash ? { animation: "l429-blink .45s ease-in-out 5" } : undefined} />
      <rect x="4" y="34" width="6" height="10" rx="3" fill="#C25454" />
      <circle cx="32" cy="60" r="12" fill="#37474F" />
      <circle cx="32" cy="60" r="5.5" fill="#90A4AE" />
      <circle cx="98" cy="60" r="12" fill="#37474F" />
      <circle cx="98" cy="60" r="5.5" fill="#90A4AE" />
    </svg>
  );
}

function PlateArt({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 110 20" className="block w-full" aria-hidden>
      {i === 0 && (
        <g fill="#4E5B50">
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={22 + k * 15} y="4" width="5" height="12" rx="2" />
          ))}
        </g>
      )}
      {i === 1 && <path d="M 16 14 L 30 5 L 44 14 L 58 5 L 72 14 L 86 5 L 100 14" fill="none" stroke="#4E5B50" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
      {i === 2 && (
        <g fill="#4E5B50">
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={24 + k * 16} cy="10" r="3.6" />
          ))}
        </g>
      )}
    </svg>
  );
}

export default function Level429({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [firstTap, setFirstTap] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const doneRef = useRef(false);
  const firstTapRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function tapCar(i: number) {
    if (solved || doneRef.current) return;
    if (!firstTapRef.current) {
      firstTapRef.current = true;
      setFirstTap(true);
      onProgress(0.4);
    }
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake(
      i === 0
        ? { fa: "آج لاستیکش راه‌راه است؛ رد، زیگزاگ دارد.", en: "Its tread is striped; the track shows zigzag." }
        : { fa: "آجش نقطه‌ای است؛ به طرح روی تابلو دقت کن.", en: "Its tread is dotted; check the board's pattern." }
    );
  }

  function tapSpot() {
    if (solved || doneRef.current) return;
    sfx.tick();
  }

  const hlTrack = hintPulse > 0 && !firstTap && !done && !solved;
  const hlCar2 = hintPulse > 0 && firstTap && picked !== 1 && !done && !solved;
  const trackStyle = picked === 1
    ? { stroke: "#5E9150", animation: "l429-glow 1.2s ease-in-out infinite" }
    : hlTrack
      ? { stroke: "#7E8B80", animation: `l429-hint 1.1s ease-in-out ${hintPulse}` }
      : { stroke: "#7E8B80" };

  return (
    <Scene bg="#D8DCD3">
      <style>{`
        @keyframes l429-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l429-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(124,181,107,.4)); } 50% { filter: drop-shadow(0 0 12px #7CB56B); } }
        @keyframes l429-blink { 0%,100% { opacity: 1; } 50% { opacity: .15; } }
        @keyframes l429-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
      `}</style>

      {/* parking lot scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#E2E6DD" stroke="#9AA69B" strokeWidth="5" />
          {/* parking row slots */}
          {[130, 300, 470, 640].map((x, k) => (
            <rect key={`slot${k}`} x={x - 55} y="106" width="110" height="88" rx="10" fill="#CBD3C7" opacity="0.35" stroke={k === 1 ? "#7E8B80" : "#A8B3A6"} strokeWidth="4" strokeDasharray={k === 1 ? "10 8" : undefined} />
          ))}
          <text x="300" y="156" textAnchor="middle" fill="#4E5B50" fontSize="14" fontWeight={900}>
            {fa ? "جای خالی" : "empty spot"}
          </text>
          {/* parked cars in spots 1, 3, 4 */}
          <ParkedCar x={130} y={150} body="#E57373" dark="#C25454" />
          <ParkedCar x={470} y={150} body="#FFD54F" dark="#D9A93B" />
          <ParkedCar x={640} y={150} body="#81C784" dark="#5E9E62" />
          {/* curving tire track: two parallel dashed strokes */}
          <path d="M 302 196 C 380 240 470 250 560 288 C 650 326 730 352 786 386" fill="none" strokeWidth="4.5" strokeDasharray="12 9" strokeLinecap="round" style={trackStyle} />
          <path d="M 288 210 C 370 254 462 266 552 304 C 644 342 724 366 778 400" fill="none" strokeWidth="4.5" strokeDasharray="12 9" strokeLinecap="round" style={trackStyle} />
          {/* exit gate */}
          <rect x="768" y="296" width="80" height="32" rx="7" fill="#FFFDF5" stroke="#8D6E63" strokeWidth="3" />
          <text x="808" y="317" textAnchor="middle" fill="#5D4037" fontSize="13" fontWeight={900}>
            {fa ? "دروازه" : "gate"}
          </text>
          <rect x="760" y="332" width="96" height="14" rx="7" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
          <rect x="764" y="346" width="12" height="52" rx="4" fill="#A98274" stroke="#6D4C41" strokeWidth="2.5" />
          <rect x="840" y="346" width="12" height="52" rx="4" fill="#A98274" stroke="#6D4C41" strokeWidth="2.5" />
          {/* evidence board with the track tread */}
          <rect x="600" y="58" width="236" height="86" rx="12" fill="#FFFDF5" stroke="#B8AE9E" strokeWidth="4" style={hlTrack ? { animation: `l429-hint 1.1s ease-in-out ${hintPulse}` } : undefined} />
          <text x="718" y="82" textAnchor="middle" fill="#4E5B50" fontSize="13" fontWeight={900}>
            {fa ? "طرح رد لاستیک" : "track tread"}
          </text>
          <path d="M 622 112 L 640 92 L 658 112 L 676 92 L 694 112 L 712 92 L 730 112 L 748 92 L 766 112 L 784 92 L 802 112" fill="none" stroke="#4E5B50" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* little hedge decor */}
          <ellipse cx="80" cy="300" rx="52" ry="26" fill="#A5C6A0" />
          <ellipse cx="112" cy="292" rx="34" ry="20" fill="#8FBF8C" />
        </svg>
      </div>

      {/* empty spot tap (no penalty) */}
      <button
        type="button"
        aria-label={fa ? "جای خالی پارک" : "the empty parking spot"}
        onClick={tapSpot}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(300)}%`, top: `${pctY(149)}%`, width: "13%", height: "22%", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer" }}
      >
        <span className="sr-only">{fa ? "جای خالی" : "empty spot"}</span>
      </button>

      {/* board tap (no penalty) */}
      <button
        type="button"
        aria-label={fa ? "تابلوی طرح رد لاستیک" : "the tread pattern board"}
        onClick={tapSpot}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(718)}%`, top: `${pctY(101)}%`, width: "25%", height: "19%", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer" }}
      >
        <span className="sr-only">{fa ? "طرح رد لاستیک" : "track tread"}</span>
      </button>

      {/* the three candidate cars with tread plates */}
      {CARS_POS.map((p, i) => (
        <div key={`car${i}`} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "16%", minWidth: 108, transform: "translate(-50%, -50%)", zIndex: 18 }}>
          <button
            type="button"
            aria-label={fa ? `خودروی ${ORDINALS_FA[i]}` : `car ${i + 1}`}
            onClick={() => tapCar(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              className="rounded-2xl"
              style={{
                background: "rgba(255,253,245,.55)",
                animation: shakeIdx === i ? "l429-no .55s ease both" : hlCar2 && i === 1 ? `l429-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))",
              }}
            >
              <CarArt i={i} flash={picked === 1 && i === 1} />
              <div className="mx-auto mb-1.5 w-[86%] rounded-lg px-1 py-0.5" style={{ background: "#FFFDF5", border: "2.5px solid #B8AE9E" }}>
                <PlateArt i={i} />
              </div>
            </div>
          </button>
        </div>
      ))}

      {/* green check over the getaway car */}
      {picked === 1 && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(306)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5B50]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "خودروی دوم فرار کرده بود؛ آج لاستیکش جور بود! 🚗💨"
              : "Car 2 was the getaway car; its tread matched! 🚗💨"
            : picked === 1
              ? fa
                ? "آفرین! آج خودروی دوم با رد پارکینگ جور بود."
                : "Great! Car 2's tread matched the parking-lot track."
              : fa
                ? "رد لاستیک از جای خالی تا دروازه کشیده شده؛ آج کدام خودرو با آن جور است؟"
                : "A tire track runs from the empty spot to the gate; which car's tread matches it?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E5B50", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "آج لاستیک جور شد! 🚗✨" : "The tread matched! 🚗✨"}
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
