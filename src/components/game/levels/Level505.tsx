"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 505 — Six or Nine? («شش یا نه؟»). World 53: a study desk with  */
/* three standing cards showing big flat digits: «۶», «۸» and «۱۰».     */
/* Each card carries a small round spin button; every tap rotates that  */
/* card's digit 90° more (sfx.click). Card ۶ after 180° reads «۹» →     */
/* golden glow + one sparkle burst; «۸» just wiggles; «۱۰» ends upside  */
/* down («۰۱») with a tiny shake and a gentle toast (no mistake).       */
/* Drag a card into the dashed «قاب عدد چرخان» frame: only the ۶ card   */
/* at exactly 180° snaps in (scale .72), the frame turns green, a       */
/* golden seam sparkles and winSequence fires 700ms later. Any other    */
/* card — or the ۶ not yet at 180° — shakes the frame + mistake.        */
/* Mechanic: Card-Spin Digit Discovery Drag (medium).                   */
/* SCENE: bg #F6EFE2; cards (230/450/670, 215) w15% on a shelf (y 310); */
/* frame (450,385) w26%; books, lamp and pencil decorations.            */
/* hintPulse: 1→glow all three cards; 2→glow the three spin buttons;    */
/* 3→strong glow card ۶ + strong glow the frame.                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const CARDS: { x: number; y: number }[] = [
  { x: 230, y: 215 },
  { x: 450, y: 215 },
  { x: 670, y: 215 },
];
const DIGITS = ["6", "8", "10"];
const FRAME = { x: 450, y: 385 };
const FRAMED_POS = { x: 450, y: 381 };

export default function Level505({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [rot, setRot] = useState<number[]>(() => (solved ? [180, 0, 0] : [0, 0, 0]));
  const [framed, setFramed] = useState<number | null>(() => (solved ? 0 : null));
  const [burst, setBurst] = useState(0);
  const [wig1, setWig1] = useState(0);
  const [shk2, setShk2] = useState(0);
  const [frameShake, setFrameShake] = useState(0);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const spunRef = useRef(false);
  const sixRef = useRef(false);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;
  const busy = frozen || framed !== null;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  /* gentle toast WITHOUT a mistake (used for the upside-down «۱۰») */
  function gentleToast(msg: { fa: string; en: string }) {
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tap a spin button: +90° per tap */
  function spin(i: number) {
    if (winRef.current || busy) return;
    sfx.click();
    const nr = (rot[i] + 90) % 360;
    setRot(rot.map((r, k) => (k === i ? nr : r)));
    if (!spunRef.current) {
      spunRef.current = true;
      onProgress(0.4);
    }
    if (i === 0 && nr === 180) {
      sfx.sparkle();
      setBurst((b) => b + 1);
      if (!sixRef.current) {
        sixRef.current = true;
        onProgress(0.7);
      }
    }
    if (i === 1) setWig1((t) => t + 1);
    if (i === 2) {
      setShk2((t) => t + 1);
      gentleToast({ fa: "این یکی فقط سر و ته شد!", en: "This one just turned upside down!" });
    }
  }

  /* drop resolution: bring the truly spin-changed card to the frame */
  function handleDrop(i: number, d: { everMoved: boolean }) {
    if (winRef.current || busy) return;
    if (!d.everMoved) return;
    if (!overElement(cardRefs.current[i], frameRef, 26)) return;
    if (i === 0 && rot[0] === 180) {
      setFramed(0);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => winSequence(), 700));
    } else {
      setFrameShake((t) => t + 1);
      wrong({ fa: "این عدد با چرخش تغییر نکرد! اول بچرخان، بعد بیاور.", en: "That number didn't change by spinning! Spin it first, then bring it." });
    }
  }

  const drag0 = useDragMove((d, api) => {
    api.reset();
    handleDrop(0, d);
  });
  const drag1 = useDragMove((d, api) => {
    api.reset();
    handleDrop(1, d);
  });
  const drag2 = useDragMove((d, api) => {
    api.reset();
    handleDrop(2, d);
  });
  const drags = [drag0, drag1, drag2];

  function cardHintAnim(i: number): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 1) return `l505-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3 && i === 0) return "l505-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  function btnHintAnim(): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 2) return `l505-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  }

  const hlFrameStrong = hintPulse >= 3 && !frozen && framed === null;

  return (
    <Scene bg="#F6EFE2">
      <style>{`
        @keyframes l505-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l505-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l505-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-7px) rotate(-2deg); } 75% { transform: translateX(7px) rotate(2deg); } }
        @keyframes l505-wiggle { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-7deg); } 50% { transform: rotate(6deg); } 75% { transform: rotate(-4deg); } }
        @keyframes l505-burst { 0% { transform: scale(.2); opacity: 0; } 40% { transform: scale(1.2); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
        @keyframes l505-seam { 0% { stroke-dashoffset: 100; opacity: 1; } 80% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
      `}</style>

      {/* study desk scenery: shelf, books, lamp, pencil */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EFE2" stroke="#8A7550" strokeWidth="7" />
          {/* shelf the cards stand on */}
          <rect x="60" y="308" width="780" height="14" rx="7" fill="#C9B48E" />
          <rect x="96" y="322" width="12" height="16" rx="4" fill="#B49B72" />
          <rect x="792" y="322" width="12" height="16" rx="4" fill="#B49B72" />
          {/* desk lamp */}
          <path d="M 806 96 L 806 60 L 770 44" stroke="#6D1A36" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M 744 40 Q 770 20 796 44 L 784 58 L 756 58 Z" fill="#F4B942" stroke="#C98F1E" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="770" cy="62" r="7" fill="#FFF3D6" />
          {/* book stack */}
          <rect x="58" y="386" width="56" height="16" rx="5" fill="#E57373" stroke="#B84A5C" strokeWidth="3" />
          <rect x="64" y="370" width="52" height="16" rx="5" fill="#7CB56B" stroke="#4E7D64" strokeWidth="3" />
          <rect x="60" y="354" width="48" height="16" rx="5" fill="#90CAF9" stroke="#5C86B8" strokeWidth="3" />
          {/* pencil */}
          <g transform="rotate(-5 210 430)">
            <rect x="176" y="424" width="64" height="12" rx="4" fill="#FFD154" stroke="#C98F1E" strokeWidth="3" />
            <path d="M 240 424 L 254 430 L 240 436 Z" fill="#FFE3C2" stroke="#C98F1E" strokeWidth="3" strokeLinejoin="round" />
            <rect x="170" y="424" width="10" height="12" rx="3" fill="#E57373" />
          </g>
        </svg>
      </div>

      {/* the spinning-number frame */}
      <div
        ref={(el) => {
          frameRef.current = el;
        }}
        role="button"
        aria-label={fa ? "قاب عدد چرخان" : "spinning-number frame"}
        onClick={() => {
          if (!frozen && framed === null) wrong({ fa: "کارتِ ۶ِ چرخیده را به این قاب بکش!", en: "Drag the spun 6 card into this frame!" });
        }}
        style={{
          position: "absolute",
          left: `${pctX(FRAME.x)}%`,
          top: `${pctY(FRAME.y)}%`,
          width: "26%",
          minWidth: 190,
          aspectRatio: "240 / 150",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          animation: hlFrameStrong ? "l505-hintstrong 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <div
          className="absolute inset-0"
          key={`fr${frameShake}`}
          style={{
            borderRadius: 18,
            border: framed !== null ? "4px solid #66BB6A" : "4px dashed #6D1A36",
            background: framed !== null ? "rgba(102,187,106,.14)" : "rgba(109,26,54,.05)",
            boxShadow: framed !== null ? "0 0 16px rgba(102,187,106,.6)" : "none",
            transition: "border-color .4s ease, background .4s ease, box-shadow .4s ease",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 4,
            animation: frameShake > 0 ? "l505-shake .5s ease" : undefined,
          }}
        >
          <span className="text-[10px] font-black text-[#6D1A36]" dir={fa ? "rtl" : "ltr"}>
            {framed !== null ? (fa ? "۹ در قاب!" : "9 in the frame!") : fa ? "قاب عدد چرخان" : "spinning-number frame"}
          </span>
        </div>
        {/* golden seam sparkle when the card snaps in */}
        {framed !== null && (
          <svg viewBox="0 0 240 150" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <path d="M 30 20 L 210 130" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" fill="none" pathLength={100} strokeDasharray={100} strokeDashoffset={100} style={{ animation: "l505-seam .9s ease forwards" }} />
          </svg>
        )}
      </div>

      {/* the three digit cards */}
      {CARDS.map((p, i) => {
        const dg = drags[i];
        const isDrag = dg.dragging && !busy;
        const inFrame = framed === i;
        const pos = inFrame ? FRAMED_POS : p;
        const gold = i === 0 && rot[0] === 180;
        return (
          <div
            key={`cd${i}`}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            role="button"
            aria-label={fa ? `کارت عدد ${num(DIGITS[i])}` : `card number ${DIGITS[i]}`}
            {...(busy || inFrame ? {} : dg.bind)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "15%",
              minWidth: 104,
              aspectRatio: "150 / 200",
              transform: inFrame ? "translate(-50%, -50%) scale(.72)" : isDrag ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))` : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : inFrame ? 24 : 20,
              cursor: busy || inFrame ? "default" : isDrag ? "grabbing" : "grab",
              transition: isDrag ? "none" : "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1), transform .4s ease",
              filter: gold ? "drop-shadow(0 0 12px rgba(255,209,84,.85))" : "drop-shadow(0 4px 6px rgba(0,0,0,.2))",
              animation: cardHintAnim(i),
            }}
          >
            <div style={{ position: "relative", width: "100%", height: "100%", background: "#FFFDF4", border: "5px solid #6D1A36", borderRadius: 16 }}>
              <div
                className="absolute inset-0"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `rotate(${rot[i]}deg)`,
                  transition: "transform .45s cubic-bezier(.5,1.6,.4,1)",
                }}
              >
                <div
                  key={`wg${i === 1 ? wig1 : i === 2 ? shk2 : 0}`}
                  style={{ animation: i === 1 && wig1 > 0 ? "l505-wiggle .5s ease" : i === 2 && shk2 > 0 ? "l505-shake .45s ease" : undefined }}
                >
                  <span style={{ fontSize: i === 2 ? 52 : 76, fontWeight: 900, color: "#6D1A36", lineHeight: 1 }} dir="ltr">
                    {num(DIGITS[i])}
                  </span>
                </div>
              </div>
              {/* spin button */}
              <div
                role="button"
                aria-label={fa ? "چرخاندن کارت" : "spin card"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  spin(i);
                }}
                style={{
                  position: "absolute",
                  right: "3%",
                  bottom: "3%",
                  width: "27%",
                  aspectRatio: "1 / 1",
                  borderRadius: 999,
                  background: "#F4E6EB",
                  border: "3px solid #6D1A36",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: busy || inFrame ? "default" : "pointer",
                  opacity: busy || inFrame ? 0.55 : 1,
                  zIndex: 3,
                  animation: btnHintAnim(),
                }}
              >
                <svg viewBox="0 0 24 24" className="w-[72%]" aria-hidden>
                  <path d="M 19 12 A 7 7 0 1 1 12 5" fill="none" stroke="#6D1A36" strokeWidth="3" strokeLinecap="round" />
                  <path d="M 12 1 L 12 9 L 18 5 Z" fill="#6D1A36" />
                </svg>
              </div>
            </div>
          </div>
        );
      })}

      {/* one-time sparkle burst above the freshly spun ۹ */}
      {burst > 0 && (
        <svg key={`bu${burst}`} viewBox="0 0 160 90" className="pointer-events-none absolute" style={{ left: `${pctX(230)}%`, top: `${pctY(120)}%`, width: "16%", minWidth: 110, aspectRatio: "160 / 90", transform: "translate(-50%, -50%)", zIndex: 26 }} aria-hidden>
          {[
            [30, 22, 10],
            [80, 12, 13],
            [128, 26, 10],
            [104, 62, 8],
          ].map(([sx, sy, sr], i) => (
            <path
              key={`bsp${i}`}
              d={`M ${sx} ${sy - sr} L ${sx + sr * 0.3} ${sy - sr * 0.3} L ${sx + sr} ${sy} L ${sx + sr * 0.3} ${sy + sr * 0.3} L ${sx} ${sy + sr} L ${sx - sr * 0.3} ${sy + sr * 0.3} L ${sx - sr} ${sy} L ${sx - sr * 0.3} ${sy - sr * 0.3} Z`}
              fill="#FFD154"
              stroke="#C98F1E"
              strokeWidth="2"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l505-burst .7s ease ${(i * 0.07).toFixed(2)}s forwards` }}
            />
          ))}
        </svg>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B573D]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "۶ را چرخاندم، شد ۹ و در قاب نشست!"
              : "I spun the 6 into a 9 and snapped it into the frame!"
            : fa
              ? "کدام عدد با چرخاندن صفحه به عدد دیگری تبدیل می‌شود؟"
              : "Which number turns into another number when you spin it?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5C4636", border: "3px solid #8A7550", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "۶ چرخید و ۹ شد!" : "The 6 spun into a 9!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8A7550" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
