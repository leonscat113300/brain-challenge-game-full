"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — Today's Ticket («بلیت امروز»). DOCX:                         */
/* «قطار زمان فقط یک‌بار حرکت می‌کند؛ کدام مسافر باید سوار شود؟» /      */
/* "The time train departs only once; which passenger should board?"   */
/* Mechanic: Ticket-Flip Boarding Match (easy). Soft red-pink space    */
/* station on #FBE7E7, world color #C62828.                            */
/* SCENE: cute flat time-train bottom-left (200,330) w 30% with glow   */
/* and open doors; departure board top-center (450,80) w 26% showing   */
/* «امروز: ۱۴۰۳/۰۷/۱۵» via num() digits (en: "Today: 1403/07/15");     */
/* THREE cute passengers in a row (360/450/540, y 240, w 12%) each     */
/* holding a face-down ticket («؟») and a boarding button «سوار کن».   */
/* INTERACTION: tap a ticket → scaleX flip reveals its date            */
/* (past ۱۴۰۲/۰۳/۱۰ · TODAY ۱۴۰۳/۰۷/۱۵ · future ۱۴۰۵/۰۱/۰۲),           */
/* sfx.click, onProgress(flips/3 * 0.6). Board button: ticket not      */
/* flipped yet → mistake «اول بلیت را برگردان تا تاریخش را ببینی!»;    */
/* wrong date → mistake «بلیت او برای امروز نیست!» + button shake;     */
/* today's date → whoosh, passenger slides into the train, doors       */
/* close, badge «سوار شد! 🚂» + confetti → onSolved.                    */
/* MISTAKE PATHS: boarding before inspecting; boarding the wrong       */
/* passenger.                                                          */
/* hintPulse: the tickets until all 3 are flipped, then the correct    */
/* passenger's boarding button.                                        */
/* KEY LAYOUT: board (450,80) w 26%; train (200,330) w 30%;            */
/* passengers (360/450/540,240) w 12%; tickets at (x+58,196);          */
/* board buttons at (x,300).                                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const CORRECT = 1; /* the middle passenger holds today's ticket */
const TICKET_DATES: Array<[number, number, number]> = [
  [1402, 3, 10],
  [1403, 7, 15],
  [1405, 1, 2],
];
const PASSENGERS: Array<{ x: number; shirt: string; shirtDark: string; hair: string }> = [
  { x: 360, shirt: "#7CB56B", shirtDark: "#5E9150", hair: "#4E342E" },
  { x: 450, shirt: "#64B5F6", shirtDark: "#4E86C6", hair: "#6D4C41" },
  { x: 540, shirt: "#BA68C8", shirtDark: "#9C4DB0", hair: "#A14D4D" },
];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function PassArt({ shirt, shirtDark, hair }: { shirt: string; shirtDark: string; hair: string }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="42" r="27" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 30 36 Q 36 14 58 17 Q 76 20 79 34 Q 64 26 50 28 Q 38 30 30 36 Z" fill={hair} />
      <circle cx="47" cy="44" r="3" fill="#4E342E" />
      <circle cx="63" cy="44" r="3" fill="#4E342E" />
      <path d="M 48 55 Q 55 61 62 55" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      <rect x="33" y="72" width="44" height="54" rx="15" fill={shirt} stroke={shirtDark} strokeWidth="3" />
      <circle cx="26" cy="94" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="84" cy="94" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      {/* little suitcase in hand */}
      <rect x="76" y="100" width="20" height="15" rx="3.5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <path d="M 81 100 Q 86 93 91 100" fill="none" stroke="#5D4037" strokeWidth="2.5" />
      <rect x="40" y="126" width="12" height="16" rx="5" fill="#5D4037" />
      <rect x="58" y="126" width="12" height="16" rx="5" fill="#5D4037" />
    </svg>
  );
}

export default function Level454({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [revealed, setRevealed] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [flipT, setFlipT] = useState<boolean[]>([false, false, false]);
  const [boarding, setBoarding] = useState(false);
  const [boarded, setBoarded] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeIdx, setShakeIdx] = useState(-1);
  const [shakeSeq, setShakeSeq] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const revealedRef = useRef<boolean[]>(solved ? [true, true, true] : [false, false, false]);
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

  const dateText = (y: number, m: number, d: number) => {
    const s = `${y}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
    return fa ? s.replace(/\d/g, (ch) => num(Number(ch), lang)) : s;
  };

  /* tap a face-down ticket: scaleX 1 → 0 → 1 flip, then reveal the date */
  function flipTicket(i: number) {
    if (solved || celebrate || boarding) return;
    if (revealedRef.current[i] || flipT[i]) {
      sfx.tick();
      return;
    }
    sfx.click();
    setFlipT((t) => {
      const n = [...t];
      n[i] = true;
      return n;
    });
    timers.current.push(
      window.setTimeout(() => {
        const n = [...revealedRef.current];
        n[i] = true;
        revealedRef.current = n;
        setRevealed(n);
        setFlipT((t) => {
          const m = [...t];
          m[i] = false;
          return m;
        });
        onProgress((n.filter(Boolean).length / 3) * 0.6);
      }, 190)
    );
  }

  /* boarding button press */
  function board(i: number) {
    if (solved || celebrate || boarding) return;
    if (!revealedRef.current[i]) {
      setShakeIdx(i);
      setShakeSeq((s) => s + 1);
      wrong({ fa: "اول بلیت را برگردان تا تاریخش را ببینی!", en: "Flip the ticket first to see its date!" });
      return;
    }
    if (i !== CORRECT) {
      setShakeIdx(i);
      setShakeSeq((s) => s + 1);
      wrong({ fa: "بلیت او برای امروز نیست!", en: "His ticket isn't for today!" });
      return;
    }
    /* the right passenger boards the time train */
    sfx.whoosh();
    setBoarding(true);
    onProgress(1);
    timers.current.push(window.setTimeout(() => setBoarded(true), 1050));
    timers.current.push(
      window.setTimeout(() => {
        setCelebrate(true);
        sfx.unlock();
        sfx.chime();
      }, 1150)
    );
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1550));
    timers.current.push(window.setTimeout(() => onSolved(), 2200));
  }

  const frozen = solved || celebrate;
  const allFlipped = revealed.every(Boolean);
  const hlTickets = hintPulse > 0 && !frozen && !boarding && !allFlipped;
  const hlBoard = hintPulse > 0 && !frozen && !boarding && allFlipped;

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l454-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l454-shake { 0%,100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-6px) rotate(-4deg); } 45% { transform: translateX(6px) rotate(4deg); } 70% { transform: translateX(-3px) rotate(-2deg); } }
        @keyframes l454-puff { 0% { opacity: .75; transform: translateY(0) scale(.7); } 100% { opacity: 0; transform: translateY(-22px) scale(1.3); } }
        @keyframes l454-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* soft red-pink space station scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBE7E7" stroke="#EBA9A9" strokeWidth="7" />
          {/* station platform under the passengers */}
          <rect x="296" y="311" width="330" height="40" rx="12" fill="#F6D5D5" stroke="#E7B9B9" strokeWidth="4" />
          {/* cute flat stars + planet */}
          {[
            [130, 90],
            [250, 60],
            [640, 130],
            [760, 70],
            [830, 170],
            [180, 190],
          ].map(([sx, sy], k) => (
            <path key={`st${k}`} d={star(sx, sy, k % 2 ? 5 : 7)} fill="#F2A6A6" style={k % 2 ? { animation: `l454-twinkle 1.3s ease-in-out ${k * 0.3}s infinite alternate` } : undefined} />
          ))}
          <circle cx="810" cy="255" r="20" fill="#F4B3B3" stroke="#E08E8E" strokeWidth="4" />
          <ellipse cx="810" cy="255" rx="31" ry="8" fill="none" stroke="#E08E8E" strokeWidth="3.5" transform="rotate(-16 810 255)" />
          {/* dotted track for the train */}
          <rect x="30" y="392" width="330" height="12" rx="6" fill="#E7B9B9" />
          <line x1="46" y1="398" x2="344" y2="398" stroke="#D19191" strokeWidth="3" strokeDasharray="14 10" strokeLinecap="round" />
        </svg>
      </div>

      {/* departure board: today's date */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(80)}%`, width: "26%", minWidth: 190, aspectRatio: "220 / 110", transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
        <svg viewBox="0 0 220 110" className="block h-full w-full">
          <rect x="4" y="4" width="212" height="102" rx="16" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="16" y="16" width="188" height="78" rx="10" fill="#FFF8E1" stroke="#C9A227" strokeWidth="3" />
          <circle cx="30" cy="30" r="4.5" fill="#E57373" />
          <circle cx="30" cy="80" r="4.5" fill="#7CB56B" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center gap-2 px-4">
          <span className="text-sm font-black text-[#4E342E]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "امروز:" : "Today:"}
          </span>
          <span className="text-sm font-black text-[#C62828]" dir="ltr">
            {dateText(1403, 7, 15)}
          </span>
        </div>
      </div>

      {/* cute flat time-train with glow + doors */}
      <div className="absolute" style={{ left: `${pctX(200)}%`, top: `${pctY(330)}%`, width: "30%", minWidth: 230, aspectRatio: "260 / 150", transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <svg viewBox="0 0 260 150" className="block h-full w-full">
          <ellipse cx="130" cy="86" rx="118" ry="58" fill="#FFE082" opacity={boarded ? 0.45 : 0.2} style={{ transition: "opacity .5s ease" }} />
          {/* smoke puffs */}
          {(
            [
              [61, 32, 0],
              [72, 26, 0.5],
              [52, 24, 1],
            ] as [number, number, number][]
          ).map(([px, py, dl], k) => (
            <circle key={`pf${k}`} cx={px} cy={py} r="7" fill="#EBA9A9" style={{ animation: `l454-puff 1.6s ease-out ${dl}s infinite` }} />
          ))}
          <rect x="52" y="40" width="18" height="26" rx="5" fill="#C62828" />
          {/* boiler */}
          <rect x="18" y="62" width="150" height="58" rx="14" fill="#E57373" stroke="#C62828" strokeWidth="4" />
          <line x1="60" y1="66" x2="60" y2="116" stroke="#C62828" strokeWidth="3" opacity="0.5" />
          <line x1="104" y1="66" x2="104" y2="116" stroke="#C62828" strokeWidth="3" opacity="0.5" />
          {/* cabin + roof */}
          <rect x="144" y="22" width="94" height="16" rx="8" fill="#C62828" />
          <rect x="150" y="34" width="82" height="88" rx="12" fill="#EF9A9A" stroke="#C62828" strokeWidth="4" />
          <circle cx="172" cy="52" r="12" fill="#FFF8E1" stroke="#C62828" strokeWidth="3" />
          {/* dark door opening + sliding panels (close once boarded) */}
          <rect x="190" y="56" width="36" height="62" rx="7" fill="#5D4037" />
          <rect x="190" y="56" width="18" height="62" rx="6" fill="#EF9A9A" stroke="#C62828" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "left center", transform: `scaleX(${boarded ? 1 : 0.18})`, transition: "transform .5s ease-in-out" }} />
          <rect x="208" y="56" width="18" height="62" rx="6" fill="#EF9A9A" stroke="#C62828" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "right center", transform: `scaleX(${boarded ? 1 : 0.18})`, transition: "transform .5s ease-in-out" }} />
          {/* cowcatcher + wheels */}
          <path d="M 18 118 L 2 134 L 30 134 Z" fill="#C62828" />
          {[
            [45, 0],
            [85, 0.12],
            [125, 0.24],
          ].map(([wx, dl], k) => (
            <g key={`wh${k}`}>
              <circle cx={wx} cy="124" r="13" fill="#5D4037" stroke="#3E2723" strokeWidth="3" />
              <circle cx={wx} cy="124" r="5" fill="#8D6E63" />
            </g>
          ))}
        </svg>
      </div>

      {/* the three passengers, their tickets and boarding buttons */}
      {PASSENGERS.map((p, i) => {
        const gone = i === CORRECT && boarded;
        const moving = i === CORRECT && boarding;
        return (
          <div key={`pc${i}`}>
            {/* passenger (the right one slides into the train) */}
            <div
              className="absolute"
              style={{
                left: `${pctX(moving || gone ? 255 : p.x)}%`,
                top: `${pctY(moving || gone ? 318 : 240)}%`,
                width: "12%",
                minWidth: 84,
                aspectRatio: "110 / 150",
                transform: `translate(-50%, -50%) scale(${moving || gone ? 0.72 : 1})`,
                opacity: gone ? 0 : 1,
                transition: "left 1.05s ease-in-out, top 1.05s ease-in-out, transform 1.05s ease-in-out, opacity .35s ease",
                zIndex: 14,
                pointerEvents: "none",
              }}
              aria-hidden
            >
              <PassArt shirt={p.shirt} shirtDark={p.shirtDark} hair={p.hair} />
            </div>

            {/* face-down ticket (tap to flip) */}
            <button
              type="button"
              aria-label={fa ? "بلیت مسافر" : "passenger ticket"}
              onClick={() => flipTicket(i)}
              disabled={frozen || boarding || gone}
              className="absolute block border-0 bg-transparent p-0"
              style={{
                left: `${pctX(p.x + 58)}%`,
                top: `${pctY(196)}%`,
                width: "10%",
                minWidth: 68,
                aspectRatio: "100 / 76",
                transform: "translate(-50%, -50%)",
                zIndex: 18,
                cursor: frozen || boarding || gone ? "default" : "pointer",
                animation: hlTickets && !revealed[i] ? `l454-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <div style={{ width: "100%", height: "100%", transform: `scaleX(${flipT[i] ? 0 : 1})`, transition: "transform .18s ease-in" }}>
                <svg viewBox="0 0 100 76" className="block h-full w-full" aria-hidden>
                  <rect x="3" y="3" width="94" height="70" rx="10" fill="#FFF8E1" stroke="#B08930" strokeWidth="4" />
                  <line x1="72" y1="3" x2="72" y2="73" stroke="#B08930" strokeWidth="2.5" strokeDasharray="4 4" />
                  <circle cx="85" cy="20" r="3.5" fill="#E0B45C" />
                  <circle cx="85" cy="38" r="3.5" fill="#E0B45C" />
                  {revealed[i] ? (
                    <text x="37" y="43" textAnchor="middle" fill="#4E342E" fontSize="12.5" fontWeight={800}>
                      {dateText(TICKET_DATES[i][0], TICKET_DATES[i][1], TICKET_DATES[i][2])}
                    </text>
                  ) : (
                    <text x="37" y="46" textAnchor="middle" fill="#B08930" fontSize="28" fontWeight={800}>
                      ؟
                    </text>
                  )}
                </svg>
              </div>
            </button>

            {/* boarding button */}
            <button
              type="button"
              aria-label={fa ? "دکمهٔ سوار کردن مسافر" : "board the passenger"}
              onClick={() => board(i)}
              disabled={frozen || boarding || gone}
              className="absolute block border-0 bg-transparent p-0"
              style={{
                left: `${pctX(p.x)}%`,
                top: `${pctY(300)}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 16,
                cursor: frozen || boarding || gone ? "default" : "pointer",
                animation: hlBoard && i === CORRECT ? `l454-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <span
                key={`bs${i}-${shakeIdx === i ? shakeSeq : 0}`}
                className="block rounded-full px-3 py-1 text-[11px] font-black"
                style={{
                  background: "#FFD154",
                  border: "3px solid #C9A227",
                  color: "#4E342E",
                  whiteSpace: "nowrap",
                  animation: shakeIdx === i && shakeSeq > 0 ? "l454-shake .5s ease" : undefined,
                  opacity: gone ? 0.45 : 1,
                }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "سوار کن" : "Board"}
              </span>
            </button>
          </div>
        );
      })}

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
              ? "بلیت‌ها را برگرداندم؛ فقط بلیت مسافر دوم تاریخ امروز را داشت و او سوار قطار شد."
              : "I flipped the tickets; only the second passenger's ticket bore today's date and he boarded the train."
            : fa
              ? "قطار زمان فقط یک‌بار حرکت می‌کند؛ کدام مسافر باید سوار شود؟"
              : "The time train departs only once; which passenger should board?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سوار شد! 🚂" : "All aboard! 🚂"}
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
