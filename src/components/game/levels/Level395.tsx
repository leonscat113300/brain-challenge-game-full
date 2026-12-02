"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 395 — The Stopped Clock. DOCX: «ساعت جادویی زمان را متوقف      */
/* کرده است.» / "The magic clock has stopped time."                    */
/* Mechanic: Clock Hands Ordered Spin (medium). A cozy clockmaker room  */
/* (plum-brown panel) with a BIG ornate magical clock: cream face, 12   */
/* tick dots, a sleepy kawaii face (closed eyes, zzz) and THREE colored */
/* hands resting at random angles — HOUR (short, red-orange), MINUTE    */
/* (longer, amber), SECOND (thinnest, teal). Each hand has an invisible */
/* circular tap BUTTON near where it points (with a visible colored dot */
/* marker + bilingual aria-label). The player must TAP-TO-SPIN them in  */
/* the strict ORDER hour → minute → second: a correct tap spins the     */
/* hand with a CSS rotation animation (transformBox view-box) to 12     */
/* o'clock (sfx.whoosh + pop, onProgress((stage+1)/3)); a tap OUT of    */
/* order makes that hand wiggle and refuse (l395-refuse), sfx.fail +    */
/* rate-limited stage-specific onMistake. When all three hands point at */
/* 12 the clock lights up (gold glow ring), the face wakes, gears begin */
/* rotating, sfx.chime → sparkle → fanfare, onSolved after ~2s.         */
/* NO dragging and NO time matching — strictly ordered tap-to-spin.     */
/* hintPulse gives the NEXT required hand a dashed gold outline.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const HANDS = [
  { angle: 128, len: 72, w: 11, color: "#EF5350", dark: "#C62828", tip: { x: 507, y: 272 }, fa: "عقربهٔ ساعت", en: "hour hand" },
  { angle: 247, len: 108, w: 8.5, color: "#FFB300", dark: "#E8960C", tip: { x: 350, y: 270 }, fa: "عقربهٔ دقیقه", en: "minute hand" },
  { angle: 61, len: 122, w: 5, color: "#26A69A", dark: "#00796B", tip: { x: 557, y: 169 }, fa: "عقربهٔ ثانیه", en: "second hand" },
];
const STAGE_MSGS: Array<{ fa: string; en: string }> = [
  { fa: "اول باید عقربهٔ ساعت را بچرخانی!", en: "Spin the hour hand first!" },
  { fa: "حالا نوبت عقربهٔ دقیقه است!", en: "Now the minute hand is next!" },
  { fa: "آخرین عقربه، عقربهٔ ثانیه است!", en: "The second hand is the last one!" },
];
const TICKS = Array.from({ length: 12 }, (_, k) => {
  const a = (k * 30 * Math.PI) / 180;
  return { x: 450 + 118 * Math.sin(a), y: 228 - 118 * Math.cos(a), major: k % 3 === 0 };
});
const GEARS = [
  { x: 252, y: 118, r: 30 },
  { x: 652, y: 342, r: 26 },
];
const CONFETTI_COLORS = ["#EF5350", "#FFB300", "#26A69A", "#FFD154"];

export default function Level395({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [spun, setSpun] = useState<boolean[]>([false, false, false]);
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const [refuse, setRefuse] = useState<{ i: number; t: number } | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const awake = stage >= 3;
  const hlHand = (i: number) => hintPulse > 0 && !done && !solved && !spun[i] && i === stage;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 850));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  function tapHand(i: number) {
    if (solved || doneRef.current) return;
    if (spun[i]) {
      sfx.click();
      return;
    }
    if (i === stage) {
      const nb = [...spun];
      nb[i] = true;
      setSpun(nb);
      sfx.whoosh();
      timers.current.push(setTimeout(() => sfx.pop(), 500));
      const ns = stage + 1;
      setStage(ns);
      onProgress(ns / 3);
      if (ns >= 3) winSeq();
      return;
    }
    /* out of order: that hand wiggles and refuses */
    setRefuse({ i, t: Date.now() });
    timers.current.push(setTimeout(() => setRefuse(null), 700));
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) {
      sfx.click();
      return;
    }
    lastWrongRef.current = now;
    sfx.fail();
    onMistake(STAGE_MSGS[stage]);
  }

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l395-refuse { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-14deg) scale(1.15); } 55% { transform: rotate(12deg) scale(1.15); } 80% { transform: rotate(-8deg); } }
        @keyframes l395-gear { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l395-zzz { 0%, 100% { opacity: .35; transform: translateY(0) rotate(12deg); } 50% { opacity: .9; transform: translateY(-6px) rotate(12deg); } }
      `}</style>

      {/* clockmaker room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#46303A" stroke="#331F2A" strokeWidth="6" />
          <rect x="42" y="42" width="816" height="376" rx="20" fill="none" stroke="#5A4450" strokeWidth="3" opacity="0.8" />
          {/* tool shelf with tiny gear, oil can and hammer */}
          <rect x="60" y="66" width="210" height="12" rx="5" fill="#6D4C41" stroke="#5D4037" strokeWidth="2.5" />
          <rect x="72" y="78" width="9" height="14" rx="3" fill="#5D4037" />
          <rect x="248" y="78" width="9" height="14" rx="3" fill="#5D4037" />
          <circle cx="102" cy="54" r="10" fill="none" stroke="#8A6D5B" strokeWidth="3.5" />
          <circle cx="102" cy="54" r="3" fill="#8A6D5B" />
          <rect x="140" y="46" width="18" height="20" rx="4" fill="#7FCB8F" stroke="#4E9455" strokeWidth="2.5" />
          <path d="M 158 52 L 172 46" stroke="#4E9455" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="202" y="50" width="8" height="16" rx="3" fill="#8D6E63" />
          <rect x="198" y="42" width="16" height="9" rx="3" fill="#6D4C41" />
          {/* wall dots */}
          {[90, 300, 620, 800].map((x, i) => (
            <circle key={`wd${x}`} cx={x} cy={i % 2 ? 350 : 90} r="3.5" fill="#5A4450" />
          ))}
          {/* wooden floor */}
          <rect x="40" y="404" width="820" height="32" fill="#3A2833" />
          <rect x="40" y="404" width="820" height="6" fill="#2E1D28" />
          {/* gears behind the clock — start rotating when time flows again */}
          {GEARS.map((g, k) => (
            <g key={`gear${k}`} style={awake ? { animation: `l395-gear ${3 + k}s linear infinite`, transformBox: "fill-box", transformOrigin: "50% 50%" } : undefined}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <rect key={`th${a}`} x={g.x - 4.5} y={g.y - g.r - 9} width="9" height="15" rx="3.5" fill="#8A6D5B" stroke="#5D4037" strokeWidth="2" transform={`rotate(${a} ${g.x} ${g.y})`} />
              ))}
              <circle cx={g.x} cy={g.y} r={g.r} fill="#8A6D5B" stroke="#5D4037" strokeWidth="3" />
              <circle cx={g.x} cy={g.y} r={g.r * 0.4} fill="none" stroke="#5D4037" strokeWidth="2.5" />
            </g>
          ))}
          {/* warm gold glow ring when the clock wakes */}
          {awake && (
            <circle cx="450" cy="228" r="158" fill="none" stroke="#FFD154" strokeWidth="8" opacity="0.9" style={{ animation: "breathe 1.6s ease-in-out infinite", filter: "drop-shadow(0 0 14px rgba(255,209,84,.85))" }} />
          )}
          {/* the big ornate clock */}
          <circle cx="450" cy="228" r="150" fill="#FFF4DF" stroke="#C9A87F" strokeWidth="12" />
          <circle cx="450" cy="228" r="130" fill="none" stroke="#E8D9B8" strokeWidth="3" />
          {TICKS.map((t, k) => (
            <circle key={`tk${k}`} cx={t.x} cy={t.y} r={t.major ? 5 : 3.5} fill={t.major ? "#B07B4F" : "#D9C8A8"} />
          ))}
          {/* the three hands — each spins (CSS rotation) to 12 o'clock when tapped in order */}
          {HANDS.map((h, i) => (
            <g
              key={`hand${i}`}
              style={{
                transform: `rotate(${spun[i] ? 720 : h.angle}deg)`,
                transformBox: "view-box",
                transformOrigin: "450px 228px",
                transition: "transform 1s cubic-bezier(.3,1.25,.45,1)",
                willChange: "transform",
              }}
            >
              <line x1="450" y1="242" x2="450" y2={228 - h.len} stroke={h.color} strokeWidth={h.w} strokeLinecap="round" />
              <circle cx="450" cy={228 - h.len} r={h.w * 0.62} fill={h.dark} />
            </g>
          ))}
          <circle cx="450" cy="228" r="9" fill="#FFF4DF" stroke="#B07B4F" strokeWidth="3" />
          {/* the dial face: asleep → awake */}
          {awake ? (
            <g>
              <circle cx="430" cy="204" r="4.5" fill="#4E342E" />
              <circle cx="470" cy="204" r="4.5" fill="#4E342E" />
              <circle cx="432" cy="202" r="1.5" fill="#FFFFFF" />
              <circle cx="472" cy="202" r="1.5" fill="#FFFFFF" />
              <path d="M 438 216 Q 450 226 462 216" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="414" cy="212" r="4.5" fill="#F8BBD0" opacity="0.75" />
              <circle cx="486" cy="212" r="4.5" fill="#F8BBD0" opacity="0.75" />
            </g>
          ) : (
            <g>
              <path d="M 424 204 Q 430 209 436 204" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M 464 204 Q 470 209 476 204" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
              <ellipse cx="450" cy="218" rx="4" ry="5" fill="#4E342E" />
              <circle cx="414" cy="212" r="4.5" fill="#F8BBD0" opacity="0.6" />
              <circle cx="486" cy="212" r="4.5" fill="#F8BBD0" opacity="0.6" />
              <text x="486" y="176" fontSize="15" fontWeight="bold" fill="#B9A8D6" transform="rotate(12 486 176)" style={{ animation: "l395-zzz 1.8s ease-in-out infinite" }}>
                z z z
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* invisible circular tap buttons near each hand, with a colored dot marker */}
      {HANDS.map((h, i) => (
        <button
          key={`hb${i}`}
          type="button"
          aria-label={fa ? h.fa : h.en}
          disabled={solved || done}
          onClick={() => tapHand(i)}
          className="absolute flex items-center justify-center border-none bg-transparent p-0"
          style={{
            left: `${pctX(h.tip.x)}%`,
            top: `${pctY(h.tip.y)}%`,
            width: "10%",
            minWidth: 74,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            borderRadius: 999,
            cursor: solved || done ? "default" : "pointer",
            border: hlHand(i) ? "4px dashed #FFD154" : undefined,
            filter: hlHand(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <span
            key={`dot${i}-${refuse && refuse.i === i ? refuse.t : 0}`}
            style={{
              display: "block",
              width: "34%",
              aspectRatio: "1 / 1",
              borderRadius: 999,
              background: h.color,
              border: "3px solid #FFF4DF",
              boxShadow: "0 1px 3px rgba(0,0,0,.3)",
              animation: refuse && refuse.i === i ? "l395-refuse .45s ease" : undefined,
            }}
          />
        </button>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E4D8]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done || awake
            ? fa
              ? "زمان دوباره جاری شد!"
              : "Time flows again!"
            : stage === 1
              ? fa
                ? "آفرین! حالا عقربهٔ دقیقه را بچرخان."
                : "Great! Now spin the minute hand."
              : stage === 2
                ? fa
                  ? "عالی! آخرین عقربه: ثانیه."
                  : "Nice! Last one: the second hand."
                : fa
                  ? "عقربه‌ها را به ترتیب ساعت، دقیقه و ثانیه بچرخان!"
                  : "Spin the hands in order: hour, minute, then second!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2E1F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زمان دوباره جاری شد!" : "Time flows again!"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
