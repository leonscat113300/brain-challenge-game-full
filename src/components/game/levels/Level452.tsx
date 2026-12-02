"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Pocket Watch («ساعت جیبی»). DOCX:                       */
/* «شخصیت در گذشته گیر افتاده است؛ راه برگشت را پیدا کن.» — set the    */
/* golden pocket watch to the present hour, then carry it to the gate. */
/* Mechanic: Time-Set Gate Drag (special). Sepia past / mint present.  */
/* SCENE: sepia "past" zone on the left with a sad cute character      */
/* (160,300) and a wall clock top-left (150,90) showing the present    */
/* 3:00 (analog + digital tag via num()). Mint "present" glow zone on  */
/* the right with a closed stone gate portal (720,250, w 22%): dark    */
/* opening, two pillars, dormant sparkles. Center: big golden pocket   */
/* watch (450,250, w 24%): ring, crown button on the right (tap        */
/* target), white face with ONE bold hour hand + 12/3/6/9 numerals.    */
/* INTERACTION (two-phase): PHASE 1 — tapping the crown advances the   */
/* hour hand 30° per step (sfx.tick, hours cycle 12→1→2→3…→12).        */
/* Reaching 3 (matches the wall clock) → face glows green, sfx.unlock, */
/* tag «زمان حال!», onProgress(.5). PHASE 2 — the set watch becomes    */
/* draggable (useDragMove); dropping it ON the gate via                */
/* overElement(watchRef, gateRef, 16) → gate doors swing open, the     */
/* character slides through, badge «به حال برگشت!» + confetti →        */
/* onSolved.                                                           */
/* MISTAKE PATHS: (a) watch dropped on the gate before being set →     */
/* mistake + watch returns to center; (b) tapping the wall clock →     */
/* gentle mistake «تنظیم کردن با تاج ساعت جیبی است!».                  */
/* hintPulse: crown until hour 3, then the watch, then the gate while  */
/* the watch is being dragged.                                         */
/* KEY LAYOUT: character (160,300); wall clock (150,90) w 15%; watch   */
/* (450,250) w 24% (viewBox 220x210); gate (720,250) w 22% (190x220).  */
/* DIFFERS from L451 (free sweep): discrete hour stepping gates the    */
/* drag phase; one fixed drop target.                                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function CharArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="44" r="28" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 28 38 Q 34 12 58 16 Q 78 20 80 36 Q 66 26 52 28 Q 38 30 28 38 Z" fill="#6D4C41" />
      <circle cx="46" cy="46" r="3" fill="#4E342E" />
      <circle cx="64" cy="46" r="3" fill="#4E342E" />
      <path d="M 47 58 Q 55 51 63 58" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      <rect x="34" y="74" width="42" height="52" rx="14" fill="#C04872" stroke="#A33B5E" strokeWidth="3" />
      <circle cx="26" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="84" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <rect x="40" y="126" width="12" height="16" rx="5" fill="#5D4037" />
      <rect x="58" y="126" width="12" height="16" rx="5" fill="#5D4037" />
    </svg>
  );
}

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

export default function Level452({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  /* 0 = 12 o'clock … 3 = the present hour */
  const [steps, setSteps] = useState(() => (solved ? 3 : 0));
  const [tagVisible, setTagVisible] = useState(() => false);
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [charAtGate, setCharAtGate] = useState(() => solved);
  const [charFade, setCharFade] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const watchRef = useRef<HTMLDivElement | null>(null);
  const gateRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef(0);
  const lastWrongRef = useRef(0);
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

  function win() {
    setGateOpen(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => setCharAtGate(true), 250));
    timers.current.push(window.setTimeout(() => setCharFade(true), 1750));
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* PHASE 1: crown taps step the hour hand forward */
  function tapCrown() {
    if (solved || celebrate) return;
    if (steps === 3) {
      sfx.tick();
      return;
    }
    const next = (steps + 1) % 12;
    setSteps(next);
    sfx.tick();
    if (next === 3) {
      setTagVisible(true);
      timers.current.push(window.setTimeout(() => setTagVisible(false), 1400));
      sfx.unlock();
      onProgress(0.5);
    }
  }

  function tapWallClock() {
    if (solved || celebrate) return;
    wrong({ fa: "تنظیم کردن با تاج ساعت جیبی است!", en: "Set it with the pocket watch's crown!" });
  }

  /* PHASE 2: the (set) watch can be carried to the gate */
  const drag = useDragMove((d, api) => {
    if (d.everMoved) justDraggedRef.current = Date.now();
    if (solved || celebrate) {
      api.reset();
      return;
    }
    /* HARD RULE: pass the ref itself, not the bare array */
    if (!overElement(watchRef, gateRef, 16)) {
      api.reset();
      return;
    }
    if (steps === 3) {
      win();
      return;
    }
    api.reset();
    wrong({ fa: "ساعت هنوز زمان گذشته را نشان می‌دهد!", en: "The watch still shows a past hour!" });
  });

  const frozen = solved || celebrate;
  const set3 = steps === 3;
  const hlCrown = hintPulse > 0 && !frozen && !set3;
  const hlWatch = hintPulse > 0 && !frozen && set3 && !drag.dragging;
  const hlGate = hintPulse > 0 && !frozen && set3 && drag.dragging;

  return (
    <Scene bg="#F6EFDD">
      <style>{`
        @keyframes l452-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l452-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
        @keyframes l452-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
      `}</style>

      {/* past / present zone scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EFDD" stroke="#C9B187" strokeWidth="7" />
          {/* sepia past zone */}
          <rect x="22" y="24" width="390" height="412" rx="24" fill="#EFE0C3" stroke="#D8C49A" strokeWidth="5" />
          <text x="330" y="46" textAnchor="middle" fill="#A98E5F" fontSize="15" fontWeight={800}>
            {fa ? "گذشته" : "the past"}
          </text>
          {/* mint present zone */}
          <rect x="488" y="24" width="390" height="412" rx="24" fill="#E2F4EA" stroke="#A8D8BC" strokeWidth="5" />
          <text x="700" y="46" textAnchor="middle" fill="#5E9150" fontSize="15" fontWeight={800}>
            {fa ? "زمان حال" : "the present"}
          </text>
        </svg>
      </div>

      {/* wall clock showing the present 3:00 (wrong tap path) */}
      <button
        type="button"
        aria-label={fa ? "ساعت دیواری" : "wall clock"}
        onClick={tapWallClock}
        disabled={frozen}
        className="absolute block border-0 bg-transparent p-0"
        style={{ left: `${pctX(150)}%`, top: `${pctY(90)}%`, width: "15%", minWidth: 110, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12, cursor: frozen ? "default" : "pointer" }}
      >
        <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
          <circle cx="50" cy="50" r="44" fill="#FFFDF5" stroke="#8D6E63" strokeWidth="6" />
          <circle cx="50" cy="50" r="33" fill="#FFFDF5" stroke="#C9BBA4" strokeWidth="2" />
          <line x1="50" y1="50" x2="71" y2="50" stroke="#4E342E" strokeWidth="5" strokeLinecap="round" />
          <line x1="50" y1="50" x2="50" y2="29" stroke="#4E342E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="50" r="3.5" fill="#4E342E" />
        </svg>
        <div className="absolute" style={{ left: "50%", bottom: "-24%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #8D6E63", borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap" }} aria-hidden>
          <span className="text-[10px] font-black text-[#5D4037]" dir="ltr">
            {fa ? `${num(3, lang)}:${num(0, lang)}${num(0, lang)}` : "3:00"}
          </span>
        </div>
      </button>

      {/* sad character stuck in the past */}
      <div
        className="absolute"
        style={{
          left: `${pctX(charAtGate ? 720 : 160)}%`,
          top: `${pctY(charAtGate ? 250 : 300)}%`,
          width: "13%",
          minWidth: 96,
          aspectRatio: "110 / 150",
          transform: `translate(-50%, -50%) scale(${charFade ? 0.5 : 1})`,
          opacity: charFade ? 0 : 1,
          transition: "left 1.4s ease-in-out, top 1.4s ease-in-out, opacity .45s ease, transform .45s ease",
          zIndex: charAtGate ? 30 : 14,
        }}
      >
        <CharArt />
      </div>

      {/* the stone gate portal */}
      <div
        ref={(el) => {
          gateRef.current = el;
        }}
        className="absolute"
        style={{ left: `${pctX(720)}%`, top: `${pctY(250)}%`, width: "22%", minWidth: 170, aspectRatio: "190 / 220", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlGate ? `l452-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
      >
        <svg viewBox="0 0 190 220" className="block h-full w-full" aria-hidden>
          {/* mint glow when open */}
          <ellipse cx="95" cy="115" rx="84" ry="100" fill="#BDEED2" opacity={gateOpen ? 0.8 : 0} style={{ transition: "opacity .6s ease" }} />
          {/* pillars */}
          <rect x="8" y="26" width="34" height="186" rx="10" fill="#B7B7A4" stroke="#8A8A76" strokeWidth="4" />
          <rect x="148" y="26" width="34" height="186" rx="10" fill="#B7B7A4" stroke="#8A8A76" strokeWidth="4" />
          {/* top beam */}
          <rect x="8" y="18" width="174" height="26" rx="10" fill="#A5A58D" stroke="#8A8A76" strokeWidth="4" />
          {/* floor step */}
          <rect x="26" y="204" width="138" height="12" rx="6" fill="#A5A58D" stroke="#8A8A76" strokeWidth="3" />
          {/* dark opening */}
          <rect x="42" y="48" width="106" height="160" rx="14" fill="#3E4A44" />
          {/* stone doors (swing open via scaleX) */}
          <rect x="42" y="48" width="53" height="160" rx="10" fill="#8A9B8E" stroke="#6E7F72" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "left center", transform: gateOpen ? "scaleX(0.1)" : "scaleX(1)", transition: "transform .7s ease-in-out" }} />
          <rect x="95" y="48" width="53" height="160" rx="10" fill="#8A9B8E" stroke="#6E7F72" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "right center", transform: gateOpen ? "scaleX(0.1)" : "scaleX(1)", transition: "transform .7s ease-in-out" }} />
          {/* dormant / twinkling sparkles */}
          {(
            [
              [62, 84],
              [128, 104],
              [88, 150],
            ] as [number, number][]
          ).map(([sx, sy], si) => (
            <path key={`sp${si}`} d={star(sx, sy)} fill="#FFD154" opacity={gateOpen ? 1 : 0.3} style={gateOpen ? { animation: `l452-twinkle .9s ease-in-out ${si * 0.25}s infinite alternate` } : undefined} />
          ))}
        </svg>
      </div>

      {/* «Present time!» tag after setting the watch */}
      {tagVisible && !celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: "24%", transform: "translateX(-50%)", zIndex: 42, animation: "pop-in .3s ease both" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#E2F4EA", border: "3px solid #7CB56B", color: "#2E7D32", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "زمان حال!" : "Present time!"}
          </span>
        </div>
      )}

      {/* the golden pocket watch (tap crown, then drag) */}
      <div
        ref={(el) => {
          watchRef.current = el;
        }}
        className="absolute"
        aria-label={fa ? "ساعت جیبی طلایی" : "golden pocket watch"}
        role="img"
        {...(frozen ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(450)}%`,
          top: `${pctY(250)}%`,
          width: "24%",
          minWidth: 190,
          aspectRatio: "220 / 210",
          transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
          zIndex: 20,
          cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "transform .35s ease",
          animation: hlWatch ? `l452-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 5px 8px rgba(0,0,0,.2))",
        }}
      >
        <svg viewBox="0 0 220 210" className="block h-full w-full" aria-hidden>
          {/* ring + stem */}
          <circle cx="110" cy="17" r="13" fill="none" stroke="#B08930" strokeWidth="7" />
          <rect x="103" y="26" width="14" height="14" rx="3" fill="#E6C15A" stroke="#B08930" strokeWidth="3" />
          {/* case + face */}
          <circle cx="110" cy="118" r="86" fill="#E6C15A" stroke="#B08930" strokeWidth="5" />
          <circle cx="110" cy="118" r="72" fill="#FFFDF5" stroke="#C9A227" strokeWidth="3" />
          {/* green glow once the present hour is set */}
          {set3 && <circle cx="110" cy="118" r="79" fill="none" stroke="#7CB56B" strokeWidth="5" style={{ animation: "l452-glow 1.2s ease-in-out infinite" }} />}
          {/* numerals */}
          <text x="110" y="68" textAnchor="middle" fill="#5D4037" fontSize="18" fontWeight={800}>
            {num(12, lang)}
          </text>
          <text x="168" y="125" textAnchor="middle" fill="#5D4037" fontSize="18" fontWeight={800}>
            {num(3, lang)}
          </text>
          <text x="110" y="181" textAnchor="middle" fill="#5D4037" fontSize="18" fontWeight={800}>
            {num(6, lang)}
          </text>
          <text x="52" y="125" textAnchor="middle" fill="#5D4037" fontSize="18" fontWeight={800}>
            {num(9, lang)}
          </text>
          {/* one bold hour hand, 30° per hour step */}
          <g transform={`rotate(${steps * 30} 110 118)`}>
            <line x1="110" y1="118" x2="110" y2="70" stroke="#4E342E" strokeWidth="9" strokeLinecap="round" />
          </g>
          <circle cx="110" cy="118" r="7" fill="#C9A227" stroke="#A8871F" strokeWidth="2.5" />
          {/* crown knob on the right */}
          <rect x="194" y="107" width="20" height="22" rx="6" fill="#E6C15A" stroke="#B08930" strokeWidth="3.5" />
          <line x1="200" y1="112" x2="200" y2="124" stroke="#B08930" strokeWidth="2.5" />
          <line x1="206" y1="112" x2="206" y2="124" stroke="#B08930" strokeWidth="2.5" />
          <line x1="212" y1="112" x2="212" y2="124" stroke="#B08930" strokeWidth="2.5" />
        </svg>
        {/* crown tap target (stops the drag from starting) */}
        <button
          type="button"
          aria-label={fa ? "تاج ساعت جیبی" : "pocket watch crown"}
          onClick={tapCrown}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: "84%", top: "44%", width: "17%", height: "20%", zIndex: 3, cursor: frozen ? "default" : "pointer", animation: hlCrown ? `l452-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        />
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
      <div className="absolute" style={{ left: "27%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ساعت جیبی را روی ۳ تنظیم کردم و روی دروازه گذاشتم؛ دروازه باز شد و شخصیت به زمان حال برگشت."
              : "I set the watch to 3 and dropped it on the gate; it opened and the character came home to the present."
            : fa
              ? "شخصیت در گذشته گیر افتاده است؛ راه برگشت را پیدا کن."
              : "The character is stuck in the past; find the way back."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "به حال برگشت! ⏱️✨" : "Back to the present! ⏱️✨"}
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
