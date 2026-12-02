"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 474 — The Spinning Face («صفحهٔ چرخان») — World 50.            */
/* DOCX question: «یک ساعت سه زمان مختلف نشان می‌دهد.» /                 */
/* "One clock shows three different times."                             */
/* DOCX solution: «صفحهٔ ساعت را بچرخان تا عقربه‌ها با اعداد نمایشگر      */
/* هماهنگ شوند.» / "Rotate the clock face so the hands match the        */
/* display numbers."                                                    */
/* Mechanic: Full-Face Rotation Sync (hard).                            */
/* SCENE: cozy room tint; big wall clock centered (450,235, Ø ~46%      */
/* width). The OUTER bezel is fixed and carries numerals 12/3/6/9 +     */
/* tick dots (never rotate). The inner FACE disc is loose and carries   */
/* painted hands (hour → 4 o'clock, minute → 12); it starts rotated     */
/* +150° off so three-plus wrong times flash by while spinning. A       */
/* digital display at (760,120) shows the target «۴:۰۰» / "4:00" with   */
/* the label «زمان هدف» / "Target time". A tiny bell sits on top.       */
/* INTERACTION: drag anywhere on the face disc to rotate it around its  */
/* center (pointer-angle delta; a plain tap nudges +30°). Rotation      */
/* snaps to 30° steps on release. A release that is NOT aligned → the   */
/* face wiggles (NOT a mistake). Tapping the display → throttled        */
/* mistake toast «صفحه را بچرخان تا عقربه‌ها با من هماهنگ شوند!».        */
/* Aligned exactly (painted hands on bezel 4/12 positions, offset ≡ 0)  */
/* → face glows, bell wiggles, chime, badge «ساعت درست شد!» → win.      */
/* hintPulse: 1→glow the digital display · 2→glow the face disc ·       */
/* 3→glow face + display.                                               */
/* KEY LAYOUT: clock (450,235) · display (760,120) · bell (450,22).     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

/* fixed bezel: numerals 12/3/6/9 + tick dots — never rotates */
function BezelArt() {
  return (
    <svg viewBox="0 0 200 200" className="block h-full w-full" aria-hidden>
      <circle cx="100" cy="100" r="92" fill="#C08A5E" stroke="#8A5A38" strokeWidth="7" />
      <circle cx="100" cy="100" r="76" fill="#FFFDF6" stroke="#D9C3A6" strokeWidth="2.5" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <circle key={i} cx={100 + Math.sin(a) * 70} cy={100 - Math.cos(a) * 70} r={i % 3 === 0 ? 3.4 : 2.2} fill="#B9825E" />;
      })}
      <text x="100" y="20" textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="900" fill="#5B4234">
        12
      </text>
      <text x="180" y="100" textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="900" fill="#5B4234">
        3
      </text>
      <text x="100" y="180" textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="900" fill="#5B4234">
        6
      </text>
      <text x="20" y="100" textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="900" fill="#5B4234">
        9
      </text>
    </svg>
  );
}

/* loose face disc: painted hour hand → 4 o'clock, minute hand → 12 */
function FaceArt() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="50" r="46" fill="#FFFDF6" stroke="#E3D3BC" strokeWidth="3" />
      <circle cx="50" cy="50" r="39" fill="none" stroke="#EFE2CB" strokeWidth="2" strokeDasharray="4 5" opacity="0.85" />
      <line x1="50" y1="50" x2="70.8" y2="62" stroke="#8A5A38" strokeWidth="7" strokeLinecap="round" />
      <line x1="50" y1="50" x2="43.9" y2="53.5" stroke="#8A5A38" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
      <line x1="50" y1="50" x2="50" y2="24" stroke="#A9703F" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="50" y1="50" x2="50" y2="57" stroke="#A9703F" strokeWidth="5.5" strokeLinecap="round" opacity="0.85" />
      <circle cx="50" cy="50" r="5" fill="#8A5A38" />
      <circle cx="30" cy="64" r="3.5" fill="#F48FB1" opacity="0.5" />
      <circle cx="63" cy="68" r="3.5" fill="#F48FB1" opacity="0.5" />
      <path d="M 44 70 Q 50 75 56 70" fill="none" stroke="#B9825E" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/* tiny bell on top of the clock — wiggles when the clock is fixed */
function BellArt({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 70 46" className="block h-full w-full" aria-hidden>
      <g style={{ transformBox: "view-box", transformOrigin: "35px 40px", animation: active ? "l474-bell .5s ease-in-out 3" : undefined }}>
        <path d="M 35 8 Q 20 8 18 26 L 16 34 L 54 34 L 52 26 Q 50 8 35 8 Z" fill="#E8A832" stroke="#C98A3E" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="35" cy="7" r="4" fill="#C98A3E" />
        <circle cx="35" cy="40" r="5" fill="#8A5A38" />
      </g>
    </svg>
  );
}

export default function Level474({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [rot, setRot] = useState(() => (solved ? 0 : 150));
  const [dragging, setDragging] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [wiggle, setWiggle] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef<number>(solved ? 0 : 150);
  const dragRef = useRef({ active: false, cx: 0, cy: 0, startAngle: 0, startRot: 0, moved: false });
  const lastStepRef = useRef(Math.round((solved ? 0 : 150) / 30));
  const lastWrongRef = useRef(0);
  const winRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* drag anywhere on the face disc → rotate around the clock center */
  function faceDown(e: React.PointerEvent) {
    if (solved || winRef.current || celebrate) return;
    const el = faceRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      cx,
      cy,
      startAngle: (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI,
      startRot: rotRef.current,
      moved: false,
    };
    setDragging(true);
  }

  function faceMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d.active) return;
    const a = (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180) / Math.PI;
    let delta = a - d.startAngle;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    const nr = d.startRot + delta;
    d.moved = true;
    if (Math.abs(nr - rotRef.current) < 0.01) return;
    rotRef.current = nr;
    setRot(nr);
    const step = Math.round(nr / 30);
    if (step !== lastStepRef.current) {
      lastStepRef.current = step;
      sfx.tick();
    }
  }

  function faceUp() {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);
    /* a plain tap (no drag) nudges +30°; otherwise snap the release */
    snapTo(d.moved ? rotRef.current : rotRef.current + 30);
  }

  function snapTo(v: number) {
    const snapped = Math.round(v / 30) * 30;
    rotRef.current = snapped;
    setRot(snapped);
    const aligned = (((snapped % 360) + 360) % 360) === 0;
    if (aligned) {
      winSequence();
      return;
    }
    setWiggle((w) => w + 1);
    sfx.pop();
  }

  /* tapping the display = it complains (throttled mistake) */
  function tapDisplay() {
    if (solved || winRef.current || celebrate) return;
    wrong({ fa: "صفحه را بچرخان تا عقربه‌ها با من هماهنگ شوند!", en: "Rotate the face so the hands match me!" });
  }

  const frozen = solved || celebrate;
  const hlDisplay = !frozen && (hintPulse === 1 || hintPulse === 3);
  const hlFace = !frozen && (hintPulse === 2 || hintPulse === 3);

  return (
    <Scene bg="#F7EFDF">
      <style>{`
        @keyframes l474-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); transform: scale(1); } 50% { filter: drop-shadow(0 0 10px #FFD154); transform: scale(1.05); } }
        @keyframes l474-glow { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.55)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l474-wiggle { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-3.5deg); } 75% { transform: rotate(3.5deg); } }
        @keyframes l474-bell { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-14deg); } 75% { transform: rotate(14deg); } }
        @keyframes l474-tick { from { opacity: .25; } to { opacity: .7; } }
      `}</style>

      {/* scenery: cozy room */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF4E6" stroke="#D9B98C" strokeWidth="7" />
          {/* wallpaper dots */}
          {(
            [
              [90, 60], [190, 90], [290, 55], [620, 70], [720, 100], [830, 65],
              [60, 180], [140, 240], [240, 190], [700, 220], [800, 180], [850, 270],
              [90, 330], [210, 320], [700, 330], [820, 350],
            ] as [number, number][]
          ).map(([dx, dy], i) => (
            <circle key={`wd${i}`} cx={dx} cy={dy} r="5" fill="#F0E3CC" style={{ animation: `l474-tick ${1.6 + (i % 3) * 0.4}s ease-in-out ${(i % 4) * 0.3}s infinite alternate` }} />
          ))}
          {/* floor + wainscot */}
          <rect x="30" y="404" width="840" height="44" rx="14" fill="#EAD9BC" />
          <line x1="48" y1="404" x2="852" y2="404" stroke="#D9B98C" strokeWidth="5" strokeLinecap="round" />
          <line x1="40" y1="352" x2="860" y2="352" stroke="#EBDDC2" strokeWidth="4" strokeDasharray="14 10" />
          {/* small picture frame */}
          <g transform="translate(120 150)">
            <rect x="-34" y="-26" width="68" height="52" rx="8" fill="#FFFDF6" stroke="#C98A3E" strokeWidth="4.5" />
            <path d="M -24 14 L -6 -8 L 6 6 L 16 -4 L 24 14 Z" fill="#A8D8B0" stroke="#6FA887" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="14" cy="-12" r="6" fill="#FFD154" stroke="#E8A832" strokeWidth="2.5" />
          </g>
          {/* potted plant */}
          <g transform="translate(810 380)">
            <path d="M -20 0 L 20 0 L 14 32 L -14 32 Z" fill="#D98AAC" stroke="#B0607E" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 0 -4 Q -18 -18 -26 -40 M 0 -4 Q 0 -26 2 -44 M 0 -4 Q 18 -18 26 -40" fill="none" stroke="#7CB56B" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* tiny bell on top of the clock */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(450)}%`, top: `${pctY(22)}%`, width: "6.5%", minWidth: 46, aspectRatio: "70 / 46", transform: "translate(-50%, -50%)", zIndex: 13 }}>
        <BellArt active={celebrate && !solved} />
      </div>

      {/* fixed outer bezel with numerals + tick dots */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "قاب ساعت با اعداد" : "clock bezel with numerals"}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(235)}%`,
          width: "46%",
          minWidth: 250,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,.18))",
        }}
      >
        <BezelArt />
      </div>

      {/* loose rotating face disc */}
      <div
        className="absolute"
        ref={(el) => {
          faceRef.current = el;
        }}
        role="img"
        aria-label={fa ? "صفحهٔ چرخان ساعت" : "rotating clock face"}
        {...(frozen ? {} : { onPointerDown: faceDown, onPointerMove: faceMove, onPointerUp: faceUp, onPointerCancel: faceUp })}
        style={{
          touchAction: "none",
          left: `${pctX(450)}%`,
          top: `${pctY(235)}%`,
          width: "30%",
          minWidth: 165,
          aspectRatio: "1 / 1",
          transform: `translate(-50%, -50%) rotate(${rot}deg)`,
          zIndex: 14,
          cursor: frozen ? "default" : dragging ? "grabbing" : "grab",
          transition: dragging ? "none" : "transform .35s cubic-bezier(.4,1.4,.6,1)",
        }}
      >
        <div
          key={wiggle}
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            animation: celebrate ? "l474-glow 1.3s ease-in-out infinite" : wiggle > 0 ? "l474-wiggle .55s ease" : hlFace ? `l474-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            filter: "drop-shadow(0 3px 5px rgba(0,0,0,.14))",
          }}
        >
          <FaceArt />
        </div>
      </div>

      {/* digital target display */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "نمایشگر زمان هدف" : "target time display"}
        onClick={tapDisplay}
        style={{
          left: `${pctX(760)}%`,
          top: `${pctY(120)}%`,
          width: "17%",
          minWidth: 128,
          aspectRatio: "170 / 96",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: frozen ? "default" : "pointer",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "#1A1A2E",
            border: "3px solid #4DB6AC",
            borderRadius: 18,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            boxShadow: "0 4px 8px rgba(0,0,0,.22)",
            animation: hlDisplay ? `l474-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <span style={{ color: "#FFD154", fontWeight: 900, fontSize: "clamp(16px, 2.6vw, 27px)", fontFamily: "ui-monospace, monospace", letterSpacing: "0.06em", lineHeight: 1 }} dir="ltr">
            {fa ? "۴:۰۰" : "4:00"}
          </span>
          <span className="text-[10px] font-black" style={{ color: "#C9B8E8" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "زمان هدف" : "Target time"}
          </span>
        </div>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "88%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C2E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "صفحهٔ ساعت را چرخاندم تا عقربه‌ها با اعداد نمایشگر هماهنگ شدند؛ ساعت درست شد."
              : "I rotated the face until the hands matched the display numbers; the clock was fixed."
            : fa
              ? "یک ساعت سه زمان مختلف نشان می‌دهد."
              : "One clock shows three different times."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #8A5A38", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ساعت درست شد!" : "The clock is fixed!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8A5A38" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
