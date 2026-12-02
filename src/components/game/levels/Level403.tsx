"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 403 — The Lying Suspect («مظنون دروغگو»). DOCX:               */
/* «کدام مظنون دروغ می‌گوید؟» — «گفته‌های مظنون‌ها را با زمان ثبت‌شده    */
/* روی ساعت و دوربین تطبیق بده.»                                       */
/* Mechanic: Statement Clock Cross-Check (medium). Interrogation room  */
/* with cream wall #FBF3E7 + wooden floor. TOP-LEFT: security-camera   */
/* monitor (130,100) — dark screen, green timestamp «۳:۰۰"/"3:00",     */
/* blinking REC dot, grainy silhouette of a suspect wearing a FLAT     */
/* CAP. TOP-RIGHT: kawaii wall clock (765,112) with hands at 3:00.     */
/* BOTTOM: three kid suspects (180/450/720, y≈338), each with a speech */
/* bubble above (y≈210):                                               */
/*   A (red shirt, plain hair): "At 3:00 I was at my desk."  (honest)  */
/*   B (green shirt, FLAT CAP): "I was outside the whole time."        */
/*        ← THE LIAR: the camera photo shows the same flat cap at 3:00 */
/*   C (yellow shirt, curly hair): "At 3:00 I was in the library."     */
/* INTERACTION: tap suspect B → camera flash + caught-bounce +         */
/* sparkle→chime→fanfare → onSolved after ~2s, onProgress(1). Tap A or */
/* C → rate-limited sfx.fail + head-shake + onMistake «گفته‌اش با       */
/* دوربین نمی‌خواند؛ یکی دیگر را بزن». hintPulse → keyed gold glow     */
/* pulse on the camera monitor and on suspect B.                       */
/* KEY SVG COORDS: monitor (130,100), clock (765,112), suspects        */
/* (180,338) (450,338) (720,338), speech bubbles y≈210.                */
/* DIFFERS from L402 (shoe-print match): statement-vs-evidence         */
/* cross-check using a photo-silhouette clue.                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const SUSPECTS = [
  { x: 180, y: 338, fa: "مظنون پیراهن‌قرمز", en: "suspect in the red shirt" },
  { x: 450, y: 338, fa: "مظنون کلاه‌دار", en: "suspect with the flat cap" },
  { x: 720, y: 338, fa: "مظنون مو‌فرفری", en: "curly-haired suspect" },
];
const BUBBLES = [
  { fa: "من ساعت ۳ پشت میزم بودم", en: "At 3:00 I was at my desk." },
  { fa: "من همهٔ وقت بیرون بودم", en: "I was outside the whole time." },
  { fa: "ساعت ۳ در کتابخانه بودم", en: "At 3:00 I was in the library." },
];
const CONFETTI_COLORS = ["#E57373", "#81C784", "#FFD154", "#546E7A"];
const SPARKS = [
  { x: 450, y: 250, d: 0 },
  { x: 505, y: 275, d: 0.12 },
  { x: 395, y: 280, d: 0.24 },
  { x: 450, y: 305, d: 0.36 },
];

function SuspectArt({ i }: { i: number }) {
  const shirt = i === 0 ? { fill: "#E57373", stroke: "#C64949" } : i === 1 ? { fill: "#81C784", stroke: "#4E9455" } : { fill: "#FFD54F", stroke: "#E0B23F" };
  return (
    <svg viewBox="0 0 120 160" className="block w-full" aria-hidden>
      <rect x="46" y="118" width="12" height="24" rx="4" fill="#4E342E" />
      <rect x="62" y="118" width="12" height="24" rx="4" fill="#4E342E" />
      <ellipse cx="50" cy="144" rx="10" ry="5" fill="#3E2723" />
      <ellipse cx="70" cy="144" rx="10" ry="5" fill="#3E2723" />
      <path d="M 38 64 Q 30 100 42 122 L 78 122 Q 90 100 82 64 Q 60 57 38 64 Z" fill={shirt.fill} stroke={shirt.stroke} strokeWidth="3" />
      <circle cx="47" cy="84" r="3" fill="#FFFDF5" opacity="0.55" />
      <circle cx="73" cy="84" r="3" fill="#FFFDF5" opacity="0.55" />
      <circle cx="60" cy="42" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      {i === 0 && <path d="M 40 36 Q 42 19 60 19 Q 78 19 80 36 Q 70 29 60 30 Q 50 29 40 36 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="2" />}
      {i === 1 && (
        <g>
          <path d="M 44 30 Q 60 12 76 30 L 76 34 Q 60 28 44 34 Z" fill="#546E7A" stroke="#37474F" strokeWidth="2.5" />
          <path d="M 74 29 Q 90 29 92 35 Q 78 38 73 34 Z" fill="#546E7A" stroke="#37474F" strokeWidth="2.5" />
        </g>
      )}
      {i === 2 && (
        <g fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5">
          <circle cx="44" cy="27" r="9" />
          <circle cx="54" cy="20" r="10" />
          <circle cx="66" cy="19" r="10" />
          <circle cx="77" cy="27" r="9" />
        </g>
      )}
      <circle cx="53" cy="42" r="2.4" fill="#4E342E" />
      <circle cx="67" cy="42" r="2.4" fill="#4E342E" />
      <path d="M 55 49 Q 60 53 65 49" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="47" r="3" fill="#F8BBD0" opacity="0.85" />
      <circle cx="74" cy="47" r="3" fill="#F8BBD0" opacity="0.85" />
    </svg>
  );
}

export default function Level403({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2000)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(setTimeout(() => setShakeIdx(null), 700));
    onMistake({
      fa: "گفته‌اش با دوربین نمی‌خواند؛ یکی دیگر را بزن",
      en: "His claim doesn't match the camera; try another.",
    });
  }

  const hlMonitor = hintPulse > 0 && !done && !solved;
  const hlB = hintPulse > 0 && picked !== 1 && !done && !solved;

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l403-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l403-hop { 0%,100% { transform: translateY(0) scale(1); } 35% { transform: translateY(-26px) scale(1.08); } 62% { transform: translateY(0) scale(.95); } 82% { transform: translateY(-10px) scale(1.03); } }
        @keyframes l403-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l403-rec { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l403-flash { 0% { opacity: .95; } 100% { opacity: 0; } }
        @keyframes l403-spark { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* interrogation-room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="5" />
          {/* baseboard + wooden floor */}
          <rect x="25" y="292" width="850" height="14" fill="#E8D5B5" />
          <rect x="25" y="306" width="850" height="129" rx="24" fill="#D9B08C" />
          {[110, 230, 350, 470, 590, 710, 830].map((x) => (
            <line key={x} x1={x} y1="312" x2={x} y2="430" stroke="#C9A26B" strokeWidth="3" />
          ))}
          <line x1="25" y1="368" x2="875" y2="368" stroke="#CBA96E" strokeWidth="3" opacity="0.7" />
          {/* suspect shadows */}
          <ellipse cx="180" cy="428" rx="42" ry="8" fill="rgba(93,64,55,.14)" />
          <ellipse cx="450" cy="428" rx="42" ry="8" fill="rgba(93,64,55,.14)" />
          <ellipse cx="720" cy="428" rx="42" ry="8" fill="rgba(93,64,55,.14)" />
          {/* security camera monitor (top-left) */}
          <g style={hlMonitor ? { animation: `l403-hint 1.1s ease-in-out ${hintPulse}` } : undefined}>
            <rect x="122" y="138" width="16" height="10" fill="#372A50" />
            <rect x="110" y="148" width="40" height="6" rx="3" fill="#372A50" />
            <rect x="48" y="34" width="164" height="104" rx="10" fill="#4A3660" stroke="#372A50" strokeWidth="4" />
            <rect x="60" y="46" width="140" height="82" rx="6" fill="#1C2431" />
            {/* grainy silhouette wearing a flat cap */}
            <circle cx="130" cy="100" r="12" fill="#90A4AE" opacity="0.75" />
            <path d="M 119 94 Q 130 82 141 94 L 141 97 Q 130 92 119 97 Z" fill="#607D8B" opacity="0.9" />
            <path d="M 139 93 Q 149 93 151 97 Q 142 99 138 96 Z" fill="#607D8B" opacity="0.9" />
            <path d="M 110 128 Q 130 108 150 128 Z" fill="#78909C" opacity="0.75" />
            <circle cx="76" cy="118" r="1.6" fill="#B0BEC5" opacity="0.5" />
            <circle cx="192" cy="112" r="1.6" fill="#B0BEC5" opacity="0.5" />
            <circle cx="80" cy="62" r="1.4" fill="#B0BEC5" opacity="0.45" />
            <circle cx="150" cy="70" r="1.4" fill="#B0BEC5" opacity="0.45" />
            {/* blinking REC dot */}
            <rect x="176" y="52" width="18" height="14" rx="3" fill="none" stroke="#EF5350" strokeWidth="2" />
            <circle cx="185" cy="59" r="4" fill="#EF5350" style={{ animation: "l403-rec 1.2s ease-in-out infinite" }} />
          </g>
          {/* wall clock showing 3:00 (top-right) */}
          <g>
            <circle cx="765" cy="112" r="50" fill="#FFF8E1" stroke="#8D6E63" strokeWidth="6" />
            <line x1="765" y1="68" x2="765" y2="76" stroke="#B08968" strokeWidth="3" strokeLinecap="round" />
            <line x1="809" y1="112" x2="801" y2="112" stroke="#B08968" strokeWidth="3" strokeLinecap="round" />
            <line x1="765" y1="156" x2="765" y2="148" stroke="#B08968" strokeWidth="3" strokeLinecap="round" />
            <line x1="721" y1="112" x2="729" y2="112" stroke="#B08968" strokeWidth="3" strokeLinecap="round" />
            <line x1="765" y1="112" x2="791" y2="112" stroke="#4E342E" strokeWidth="6" strokeLinecap="round" />
            <line x1="765" y1="112" x2="765" y2="80" stroke="#4E342E" strokeWidth="5" strokeLinecap="round" />
            <circle cx="765" cy="112" r="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
            <circle cx="751" cy="126" r="2.2" fill="#4E342E" />
            <circle cx="779" cy="126" r="2.2" fill="#4E342E" />
            <path d="M 757 132 Q 765 138 773 132" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* monitor timestamp (green digits) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(130)}%`, top: `${pctY(58)}%`, transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <span style={{ fontFamily: "monospace", fontWeight: 900, fontSize: 16, color: "#7CFF9B", textShadow: "0 0 7px rgba(124,255,155,.85)", letterSpacing: 2 }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "۳:۰۰" : "3:00"}
        </span>
      </div>

      {/* speech bubbles */}
      {SUSPECTS.map((s, i) => (
        <div
          key={`bb${i}`}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(210)}%`, width: "21%", minWidth: 140, transform: "translate(-50%, -50%)", zIndex: 12 }}
          aria-hidden
        >
          <div className="relative" style={{ background: "#FFFDF5", border: "3px solid #D9C6A6", borderRadius: 14, padding: "6px 10px" }}>
            <p className="text-center text-[11px] font-black leading-snug text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
              {fa ? BUBBLES[i].fa : BUBBLES[i].en}
            </p>
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: -8,
                width: 12,
                height: 12,
                background: "#FFFDF5",
                borderRight: "3px solid #D9C6A6",
                borderBottom: "3px solid #D9C6A6",
                transform: "translateX(-50%) rotate(45deg)",
              }}
            />
          </div>
        </div>
      ))}

      {/* camera flash on solve */}
      {picked === 1 && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(130)}%`, top: `${pctY(87)}%`, width: "16.5%", minWidth: 110, height: "19%", minHeight: 60, transform: "translate(-50%, -50%)", background: "#FFFFFF", borderRadius: 8, zIndex: 14, animation: "l403-flash .6s ease both" }}
          aria-hidden
        />
      )}

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div
          key={`su${i}`}
          className="absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "16%", minWidth: 100, transform: "translate(-50%, -50%)", zIndex: 15 }}
        >
          <button
            type="button"
            aria-label={fa ? SUSPECTS[i].fa : SUSPECTS[i].en}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              style={{
                animation:
                  picked === 1 && i === 1
                    ? "l403-hop .8s ease both"
                    : shakeIdx === i
                      ? "l403-no .5s ease both"
                      : hlB && i === 1
                        ? `l403-hint 1.1s ease-in-out ${hintPulse}`
                        : undefined,
                borderRadius: 18,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
              }}
            >
              <SuspectArt i={i} />
            </div>
          </button>
        </div>
      ))}

      {/* sparkles over the caught liar */}
      {done &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l403-spark 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "دوربین دروغگو را لو داد!"
              : "The camera caught the liar!"
            : picked === 1
              ? fa
                ? "آفرین! کلاهِ او در عکسِ دوربین دیده شد."
                : "Great! His flat cap showed up in the camera photo."
              : fa
                ? "گفته‌ها را با ساعتِ ۳ و دوربین بسنج؛ کدام مظنون دروغ می‌گوید؟"
                : "Match the claims with the 3:00 clock and the camera; which suspect is lying?"}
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
              {fa ? "دروغگو پیدا شد! دوربین او را لو داد 📸✨" : "The liar is found! The camera caught him 📸✨"}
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
