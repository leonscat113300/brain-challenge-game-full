"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 524 — The Mirror Clock («ساعت در آینه»). DOCX:                */
/* «یک ساعت در آینه ۱۰:۱۰ نشان می‌دهد؛ زمان واقعی چیست؟» — 12:00 −     */
/* 10:10 = 1:50.                                                      */
/* Mechanic: Mirror-Time Card Drag (special). Mind Lab.               */
/* SCENE: lab wall; a big oval mirror (450,165) whose glass shows a    */
/* mini clock reading ۱۰:۱۰. Behind the glass hides the REAL clock    */
/* (same spot). A row of six draggable time-cards at y≈370:           */
/* ۱:۵۰ (answer) · ۲:۲۰ · ۸:۵۰ · ۱:۱۰ (digit-flip trap) · ۱۰:۱۰ ·     */
/* ۱۲:۴۰.                                                             */
/* INTERACTION: drag a card onto the mirror. Wrong card → bounces     */
/* back + mistake (۱:۱۰ gets a special toast about the digit-flip     */
/* trap). Correct ۱:۵۰ → the mirror glass fades away revealing the    */
/* real clock ticking to ۱:۵۰ → confetti → onSolved.                  */
/* hintPulse: the mirror until any card tried, then the answer card.  */
/* KEY LAYOUT: mirror (450,165) w 40%; cards x 130..705 y 370.        */
/* DIFFERS from L461 (hand-drag clock) and L428 (rotate mirror):      */
/* whole-card drag onto the mirror — new mechanism.                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const CARDS = ["1:50", "2:20", "8:50", "1:10", "10:10", "12:40"];
const ANSWER = "1:50";
const CARD_X = [130, 245, 360, 475, 590, 705];
const CARD_Y = 370;

/* 10:10 mirrored reads 1:50 in reality */
function labelOf(v: string, fa: boolean): string {
  if (!fa) return v;
  const [h, m] = v.split(":");
  const faDigits = (s: string) => s.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  return `${faDigits(h)}:${faDigits(m)}`;
}

function ClockFace({ hour, minute, small }: { hour: number; minute: number; small?: boolean }) {
  const hAng = (hour % 12) * 30 + minute * 0.5;
  const mAng = minute * 6;
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="50" r={small ? 40 : 44} fill="#FFFDF5" stroke="#8D6E63" strokeWidth={small ? 5 : 6} />
      <circle cx="50" cy="50" r={small ? 30 : 33} fill="none" stroke="#C9BBA4" strokeWidth="2" />
      {[12, 3, 6, 9].map((h, i) => (
        <text key={h} x={50 + [0, 24, 0, -24][i]} y={50 + [-20, 6, 28, 6][i] + 5} textAnchor="middle" fontSize="12" fontWeight={800} fill="#5D4037">
          {h}
        </text>
      ))}
      <g transform={`rotate(${hAng} 50 50)`}>
        <line x1="50" y1="50" x2="50" y2="30" stroke="#4E342E" strokeWidth="5.5" strokeLinecap="round" />
      </g>
      <g transform={`rotate(${mAng} 50 50)`}>
        <line x1="50" y1="50" x2="50" y2="24" stroke="#4E342E" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <circle cx="50" cy="50" r="3.5" fill="#4E342E" />
    </svg>
  );
}

interface CardProps {
  value: string;
  x: number;
  revealed: boolean;
  hl: boolean;
  hintPulse: number;
  onDrop: (value: string, ok: boolean) => void;
}

function TimeCard({ value, x, revealed, hl, hintPulse, onDrop }: CardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (revealed || !d.everMoved) {
      if (revealed) api.reset();
      return;
    }
    /* live center from deltas (DOM transform is one frame behind) */
    const box = cardRef.current?.parentElement?.getBoundingClientRect();
    const bx = box ? box.x + ((x / 900) * 0.96 + 0.02) * box.width + d.x : 0;
    const by = box ? box.y + ((CARD_Y / 460) * 0.82 + 0.02) * box.height + d.y : 0;
    const mirror = cardRef.current?.parentElement?.querySelector("[data-mirror]")?.getBoundingClientRect();
    let ok = false;
    if (mirror) {
      ok = bx >= mirror.left - 24 && bx <= mirror.right + 24 && by >= mirror.top - 24 && by <= mirror.bottom + 24;
    }
    if (!ok) {
      api.reset();
      return;
    }
    api.reset();
    onDrop(value, value === ANSWER);
  });
  return (
    <div
      ref={(el) => {
        cardRef.current = el;
      }}
      role="button"
      aria-label={labelOf(value, true)}
      {...(revealed ? {} : drag.bind)}
      className="absolute"
      style={{
        touchAction: "none",
        left: `${pctX(x)}%`,
        top: `${pctY(CARD_Y)}%`,
        width: "11%",
        minWidth: 54,
        aspectRatio: "1 / 0.72",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 22,
        cursor: revealed ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .35s ease",
        animation: hl ? `l524-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        filter: "drop-shadow(0 3px 5px rgba(0,0,0,.18))",
        opacity: revealed && value !== ANSWER ? 0.35 : 1,
      }}
    >
      <div className="flex h-full w-full items-center justify-center rounded-xl" style={{ background: "#FFFDF5", border: "3.5px solid #9C6B8E" }}>
        <span className="text-sm font-black text-[#5D4037]" dir="ltr">
          {labelOf(value, true)}
        </span>
      </div>
    </div>
  );
}

/* tiny wrapper so TimeCard can own a useDragMove hook */
export default function Level524({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [revealed, setRevealed] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [tried, setTried] = useState(() => solved);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setRevealed(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function handleDrop(value: string, ok: boolean) {
    if (revealed || celebrate) return;
    if (!tried) {
      setTried(true);
      onProgress(0.5);
    }
    if (ok) {
      win();
      return;
    }
    if (value === "1:10") {
      wrong({ fa: "وارونهٔ سادهٔ رقم‌ها فریب می‌دهد!", en: "The simple digit flip is a trap!" });
    } else {
      wrong({ fa: "آینه دروغ نمی‌گوید؛ دوباره حساب کن!", en: "Mirrors never lie; calculate again!" });
    }
  }

  const frozen = solved || celebrate;
  const hlMirror = hintPulse > 0 && !frozen && !tried;
  const hlAnswer = hintPulse > 0 && !frozen && tried && !revealed;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l524-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l524-tick { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l524-glass { 0% { opacity: 1; } 100% { opacity: .12; } }
      `}</style>

      {/* lab backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* wall stripes */}
          <rect x="30" y="30" width="840" height="8" rx="4" fill="#E7D5E2" />
          <rect x="30" y="422" width="840" height="8" rx="4" fill="#E7D5E2" />
        </svg>
      </div>

      {/* the real clock sits BEHIND the mirror glass */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(165)}%`, width: "30%", minWidth: 110, aspectRatio: "1 / 1.25", transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
        <div style={{ transform: revealed ? "scale(1)" : "scale(.9)", opacity: revealed ? 1 : 0, transition: "opacity .8s ease .3s, transform .8s ease .3s" }} className="h-full w-full">
          <div style={{ width: "72%", margin: "0 auto", aspectRatio: "1 / 1" }}>
            <ClockFace hour={1} minute={50} />
          </div>
          <p className="mt-1 text-center text-xs font-black text-[#5D4037]" dir="ltr">
            {fa ? `زمان واقعی: ${labelOf("1:50", true)}` : "real: 1:50"}
          </p>
        </div>
      </div>

      {/* the mirror with the 10:10 clock */}
      <div
        data-mirror="1"
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(165)}%`,
          width: "32%",
          minWidth: 118,
          aspectRatio: "1 / 1.25",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          opacity: revealed ? 0.12 : 1,
          transition: "opacity .9s ease",
          animation: hlMirror ? `l524-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          pointerEvents: "none",
        }}
        aria-hidden
      >
        <svg viewBox="0 0 200 250" className="block h-full w-full">
          <ellipse cx="100" cy="115" rx="86" ry="112" fill="#DCE9F2" stroke="#C9A227" strokeWidth="9" />
          <ellipse cx="100" cy="115" rx="72" ry="98" fill="#EDF5FA" />
          {/* shine */}
          <path d="M 45 55 Q 65 90 52 130" fill="none" stroke="#FFFFFF" strokeWidth="8" opacity="0.7" strokeLinecap="round" />
          <path d="M 150 70 Q 160 100 148 135" fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.6" strokeLinecap="round" />
          {/* mini clock inside the glass */}
          <circle cx="100" cy="115" r="52" fill="#FFFDF5" stroke="#8D6E63" strokeWidth="5" />
          <g transform="translate(100 115) scale(0.78) translate(-50 -50)">
            <ClockFace hour={10} minute={10} small />
          </g>
          <text x="100" y="238" textAnchor="middle" fontSize="17" fontWeight={900} fill="#9C6B8E">
            {fa ? "آینه" : "MIRROR"}
          </text>
        </svg>
      </div>

      {/* time cards */}
      {CARDS.map((v, i) => (
        <TimeCard key={v} value={v} x={CARD_X[i]} revealed={revealed || frozen} hl={v === ANSWER ? hlAnswer : false} hintPulse={hintPulse} onDrop={handleDrop} />
      ))}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `آینه ۱۰:۱۰ را نشان می‌دهد؛ زمان واقعی چیست؟` : "The mirror shows 10:10; what is the real time?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "56%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "۱۲:۰۰ منهای ۱۰:۱۰ می‌شود ۱:۵۰؛ آینه برق زد و ساعت واقعی پیدا شد!"
              : "12:00 minus 10:10 is 1:50; the mirror cleared and the real clock appeared!"
            : fa
              ? "کارت زمان درست را بگیر و روی آینه بگذار."
              : "Drag the correct time card onto the mirror."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `زمان واقعی: ${labelOf("1:50", true)}!` : "Real time: 1:50!"}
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
