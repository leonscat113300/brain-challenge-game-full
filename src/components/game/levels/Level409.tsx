"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 409 — The Incident Clock. DOCX: «کدام ساعت زمان حادثه را      */
/* نشان می‌دهد؟» / «ساعت متوقف‌شده‌ای را انتخاب کن که با زمان           */
/* گزارش‌شده مطابقت دارد.» / "Which clock shows the incident time?" /  */
/* "Pick the stopped clock that matches the reported time."            */
/* Mechanic: Stopped Clock Time Match (easy). A hallway with cream     */
/* walls + wood floor: TOP-CENTER a cork report board (x 318-582,      */
/* y 44-148, gold pins) showing «گزارش: ساعت ۵:۰۰» / "Report: 5:00"    */
/* plus big 5:00 digits. WALL: three big stopped clocks (r ≈ 85) at    */
/* (180,250), (450,250), (720,250): Clock A shows 7:30 (hour 225°,     */
/* minute 180°), Clock B shows 2:15 (hour 67.5°, minute 90°), Clock C  */
/* shows 5:00 (hour 150°, minute 0° — the match). Tapping clock C →    */
/* it RINGS: wiggle + expanding gold ring waves + sparkling hands,     */
/* sfx.chime → sparkle → fanfare → pill + confetti → onSolved ≈2s.     */
/* Tapping A or B → rate-limited mistake «این ساعت زمان دیگری را       */
/* نشان می‌دهد» + clock shake. hintPulse pulses the report board and   */
/* clock C.                                                            */
/* KEY COORDS: report board (450,97); clock A (180,250); clock B       */
/* (450,250); clock C (720,250).                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD54F", "#7FCB8F", "#F48FB1", "#E8A26B"];
const CORRECT = 2;

const CLOCKS = [
  { x: 180, hourAng: 225, minAng: 180, fa: "ساعت اول", en: "clock one" },
  { x: 450, hourAng: 67.5, minAng: 90, fa: "ساعت دوم", en: "clock two" },
  { x: 720, hourAng: 150, minAng: 0, fa: "ساعت سوم", en: "clock three" },
];

function handPt(cx: number, cy: number, ang: number, len: number) {
  const a = (ang * Math.PI) / 180;
  return { x: cx + len * Math.sin(a), y: cy - len * Math.cos(a) };
}

function ClockArt({ hourAng, minAng }: { hourAng: number; minAng: number }) {
  const hr = handPt(85, 85, hourAng, 36);
  const mn = handPt(85, 85, minAng, 52);
  return (
    <svg viewBox="0 0 170 170" className="block h-full w-full" aria-hidden>
      <circle cx="85" cy="85" r="80" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
      <circle cx="85" cy="85" r="66" fill="#FFF8EC" stroke="#C9A227" strokeWidth="3" />
      {Array.from({ length: 12 }).map((_, k) => {
        const a = (k * 30 * Math.PI) / 180;
        const x1 = 85 + 55 * Math.sin(a);
        const y1 = 85 - 55 * Math.cos(a);
        const x2 = 85 + 62 * Math.sin(a);
        const y2 = 85 - 62 * Math.cos(a);
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B98E5A" strokeWidth={k % 3 === 0 ? 4 : 2.5} strokeLinecap="round" />;
      })}
      {[
        { n: "12", x: 85, y: 40 },
        { n: "3", x: 130, y: 85 },
        { n: "6", x: 85, y: 130 },
        { n: "9", x: 40, y: 85 },
      ].map((t) => (
        <text key={t.n} x={t.x} y={t.y} textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="bold" fill="#8D6E63">
          {t.n}
        </text>
      ))}
      <line x1="85" y1="85" x2={hr.x} y2={hr.y} stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      <line x1="85" y1="85" x2={mn.x} y2={mn.y} stroke="#6D4C41" strokeWidth="5" strokeLinecap="round" />
      <circle cx="85" cy="85" r="6.5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
    </svg>
  );
}

function Sparkle({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="pointer-events-none absolute z-20 w-[2.8%] min-w-[20px]"
      style={{ left: `${pctX(x)}%`, top: `${pctY(y)}%`, transform: "translate(-50%, -50%)", animation: `l409-spark .5s ${delay}s ease both` }}
      aria-hidden
    >
      <path d="M 12 1 L 14.2 8.2 L 22 10 L 14.2 11.8 L 12 19 L 9.8 11.8 L 2 10 L 9.8 8.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
    </svg>
  );
}

export default function Level409({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBoard = hintPulse > 0 && !done && !solved && !picked;
  const hlClock = hintPulse > 0 && !done && !solved && !picked;

  function tapClock(i: number) {
    if (solved || doneRef.current) return;
    if (i === CORRECT) {
      doneRef.current = true;
      setPicked(true);
      onProgress(1);
      sfx.chime();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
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
      fa: "این ساعت زمان دیگری را نشان می‌دهد",
      en: "That clock shows a different time",
    });
  }

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l409-no { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l409-ring-shake { 0%,100% { transform: rotate(0deg); } 20% { transform: rotate(-8deg); } 45% { transform: rotate(7deg); } 70% { transform: rotate(-5deg); } }
        @keyframes l409-ring { 0% { transform: translate(-50%,-50%) scale(.7); opacity: .95; } 100% { transform: translate(-50%,-50%) scale(1.75); opacity: 0; } }
        @keyframes l409-hint { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l409-spark { 0% { transform: translate(-50%,-50%) scale(.2) rotate(-30deg); opacity: 0; } 60% { transform: translate(-50%,-50%) scale(1.2) rotate(15deg); opacity: 1; } 100% { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: .95; } }
      `}</style>

      {/* hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="6" />
          {/* wooden floor */}
          <rect x="25" y="330" width="850" height="105" rx="28" fill="#E3C9A0" />
          {[130, 250, 370, 490, 610, 730, 850].map((x) => (
            <line key={x} x1={x} y1="338" x2={x} y2="428" stroke="#CBA96E" strokeWidth="3" />
          ))}
          <line x1="25" y1="330" x2="875" y2="330" stroke="#B98E5A" strokeWidth="5" />
          {/* rug */}
          <ellipse cx="450" cy="410" rx="210" ry="15" fill="#EAD9C0" stroke="#D9C3A4" strokeWidth="3" />
          {/* cork report board pinned top-center */}
          <rect x="318" y="44" width="264" height="104" rx="12" fill="#D9A86C" stroke="#8D6E63" strokeWidth="5" />
          <rect x="330" y="56" width="240" height="80" rx="8" fill="#E4BC85" opacity=".85" />
          <circle cx="334" cy="60" r="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          <circle cx="566" cy="60" r="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          <circle cx="334" cy="132" r="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          <circle cx="566" cy="132" r="4.5" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          {/* little potted plant on the right */}
          <ellipse cx="850" cy="312" rx="16" ry="6" fill="#7FCB8F" />
          <ellipse cx="838" cy="304" rx="12" ry="5" fill="#7FCB8F" transform="rotate(-30 838 304)" />
          <ellipse cx="862" cy="304" rx="12" ry="5" fill="#7FCB8F" transform="rotate(30 862 304)" />
          <path d="M 836 318 L 864 318 L 858 352 L 842 352 Z" fill="#D76A4A" stroke="#B05A3C" strokeWidth="3" />
        </svg>
      </div>

      {/* board text overlay (bilingual + big digits) */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(97)}%`,
          width: "30%",
          minWidth: 250,
          transform: "translate(-50%, -50%)",
          zIndex: 11,
          border: hlBoard ? "4px dashed #FFD154" : undefined,
          borderRadius: 14,
          background: hlBoard ? "rgba(255,209,84,.12)" : undefined,
          filter: hlBoard ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
        aria-hidden
      >
        <p className="text-center text-[.92rem] font-black text-[#4A3660]" style={{ margin: 0, ...CAPTION_STYLE }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "گزارش: ساعت ۵:۰۰" : "Report: 5:00"}
        </p>
        <p className="text-center font-black text-[#6D4C41]" style={{ margin: 0, fontSize: "1.65rem", lineHeight: 1.15, letterSpacing: "1px" }} dir="ltr">
          {fa ? "۵:۰۰" : "5:00"}
        </p>
      </div>

      {/* the three stopped wall clocks */}
      {CLOCKS.map((c, i) => (
        <div
          key={`ck${i}`}
          className="absolute"
          style={{ left: `${pctX(c.x)}%`, top: `${pctY(250)}%`, width: "19.5%", minWidth: 132, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          <button
            type="button"
            aria-label={fa ? c.fa : c.en}
            onClick={() => tapClock(i)}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              style={{
                borderRadius: "50%",
                filter: picked && i === CORRECT ? "drop-shadow(0 0 16px rgba(255,209,84,.95))" : "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
                animation:
                  picked && i === CORRECT
                    ? "l409-ring-shake .8s ease-in-out 3"
                    : shakeIdx === i
                      ? "l409-no .5s ease both"
                      : hlClock && i === CORRECT
                        ? "l409-hint 1s ease-in-out infinite"
                        : undefined,
                border: hlClock && i === CORRECT ? "4px dashed #FFD154" : undefined,
              }}
            >
              <ClockArt hourAng={c.hourAng} minAng={c.minAng} />
            </div>
          </button>
        </div>
      ))}

      {/* ring waves + hand sparkles when the right clock rings */}
      {picked && !done && (
        <>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(720)}%`, top: `${pctY(250)}%`, width: "19.5%", minWidth: 132, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 18, border: "5px solid #FFD154", borderRadius: "50%", animation: "l409-ring .9s ease-out .1s 2" }} aria-hidden />
          <div className="pointer-events-none absolute" style={{ left: `${pctX(720)}%`, top: `${pctY(250)}%`, width: "19.5%", minWidth: 132, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 18, border: "5px solid #FFE082", borderRadius: "50%", animation: "l409-ring .9s ease-out .45s 2" }} aria-hidden />
          <Sparkle x={652} y={186} delay={0.05} />
          <Sparkle x={788} y={192} delay={0.2} />
          <Sparkle x={722} y={136} delay={0.35} />
        </>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "ساعت ۵:۰۰، همان زمان حادثه بود! ⏰✨"
              : "The 5:00 clock was the incident time! ⏰✨"
            : fa
              ? "کدام ساعت زمان حادثه را نشان می‌دهد؟ با گزارش ۵:۰۰ مقایسه کن!"
              : "Which clock shows the incident time? Compare with the 5:00 report!"}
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
              {fa ? "ساعت ۵:۰۰، همان زمان حادثه بود! ⏰✨" : "The 5:00 clock was the incident time! ⏰✨"}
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
