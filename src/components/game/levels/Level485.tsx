"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 485 — The Lost Minute («دقیقهٔ گم‌شده»). World 51:               */
/* «یک دقیقه از ساعت حذف شده است.» — a clockmaker shop with a giant      */
/* cute clock face showing 10:35. The number 7 chunk is missing from     */
/* the dial (dashed empty circle at its ring position). Three wooden     */
/* number tiles lie around: «۳» (115,390), «۹» (790,390) and the         */
/* correct «۷» (130,115). Drag a tile onto the gap: only 7 snaps in      */
/* (scale into face, dashed circle removed, hands wiggle-tick, face      */
/* glows → win «ساعت کامل شد!»); 3/9 → «این عدد این‌جا نیست!» + spring   */
/* back; anywhere else → gentle «قطعه را روی جای خالی بگذار!». Tap the   */
/* face → «جای عدد ۷ خالی است؛ قطعه‌اش را پیدا کن!».                     */
/* Mechanic: Dial-Piece Gap Fill (easy).                                 */
/* SCENE: bg #3A2E26 clockmaker shop; face center (450,222) r~150 cream  */
/* face + dark rim + chunky ring numbers (radius 112, no 7); short/long  */
/* hands at 10:35; swinging pendulum below; wall shelves with little     */
/* clocks. After the win the chime-tick pattern plays.                   */
/* hintPulse: 1→gap glows; 2→all three tiles glow; 3→tile 7 strongly.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const CLOCK = { x: 450, y: 222 };
const GAP = { x: 394, y: 319 }; /* ring position of missing 7 (210°) */

function ringPos(n: number): [number, number] {
  const rad = (n * 30 * Math.PI) / 180;
  return [112 * Math.sin(rad), -112 * Math.cos(rad)];
}

/* giant cute clock face (1 viewBox unit ≈ 1 logical px, 300 wide) */
function ClockFaceArt({ sevenIn, faDigits }: { sevenIn: boolean; faDigits: (n: number) => string }) {
  return (
    <svg viewBox="0 0 300 300" className="block h-full w-full" aria-hidden>
      {/* dark rim + cream face */}
      <circle cx="150" cy="150" r="146" fill="#5C4636" stroke="#3E2F24" strokeWidth="6" />
      <circle cx="150" cy="150" r="130" fill="#FFF3DC" stroke="#8B5A2B" strokeWidth="5" />
      {/* brass bell caps on top */}
      <circle cx="150" cy="8" r="10" fill="#FFD154" stroke="#B8860B" strokeWidth="4" />
      {/* hour ticks */}
      {Array.from({ length: 12 }).map((_, i) => {
        const rad = ((i + 1) * 30 * Math.PI) / 180;
        const x1 = 150 + 120 * Math.sin(rad);
        const y1 = 150 - 120 * Math.cos(rad);
        const x2 = 150 + 130 * Math.sin(rad);
        const y2 = 150 - 130 * Math.cos(rad);
        return <line key={`tk${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#C9B295" strokeWidth="4" strokeLinecap="round" />;
      })}
      {/* chunky ring numbers (7 missing) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const n = i + 1;
        if (n === 7) return null;
        const [dx, dy] = ringPos(n);
        return (
          <text key={`nm${n}`} x={150 + dx} y={150 + dy} textAnchor="middle" dominantBaseline="central" fontSize="34" fontWeight="900" fill="#4E342E">
            {faDigits(n)}
          </text>
        );
      })}
      {/* hands: 10:35 — wiggle-tick once the dial is whole */}
      <g
        style={{
          transformBox: "view-box",
          transformOrigin: "150px 150px",
          animation: sevenIn ? "l485-tick .55s ease-in-out 3" : undefined,
        }}
      >
        <line x1="150" y1="150" x2="104" y2="230" stroke="#4E342E" strokeWidth="8" strokeLinecap="round" />
        <line x1="150" y1="150" x2="107" y2="103" stroke="#6B4423" strokeWidth="11" strokeLinecap="round" />
      </g>
      <circle cx="150" cy="150" r="9" fill="#8B5A2B" stroke="#3E2F24" strokeWidth="3" />
    </svg>
  );
}

/* swinging pendulum */
function PendulumArt() {
  return (
    <svg viewBox="0 0 60 150" className="block h-full w-full" aria-hidden>
      <rect x="26" y="0" width="8" height="112" rx="4" fill="#B87333" />
      <circle cx="30" cy="126" r="20" fill="#FFD154" stroke="#B8860B" strokeWidth="5" />
      <circle cx="24" cy="120" r="6" fill="#FFF3DC" opacity="0.7" />
    </svg>
  );
}

/* wooden number tile */
function TileArt({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <rect x="4" y="4" width="72" height="72" rx="14" fill="#C99A5B" stroke="#8B5A2B" strokeWidth="6" />
      <rect x="12" y="12" width="56" height="56" rx="9" fill="#D9B075" opacity="0.7" />
      <text x="40" y="43" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="900" fill="#FFF3DC" stroke="#6B4423" strokeWidth="1.5">
        {label}
      </text>
    </svg>
  );
}

/* little shelf clocks for the shop wall */
function ShelfClocks() {
  return (
    <svg viewBox="0 0 220 70" className="block h-full w-full" aria-hidden>
      <rect x="4" y="52" width="212" height="10" rx="5" fill="#6B4423" />
      <circle cx="44" cy="26" r="20" fill="#FFF3DC" stroke="#8B5A2B" strokeWidth="5" />
      <line x1="44" y1="26" x2="44" y2="14" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
      <line x1="44" y1="26" x2="52" y2="30" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="110" cy="22" r="17" fill="#FFF3DC" stroke="#C25E5E" strokeWidth="5" />
      <line x1="110" y1="22" x2="110" y2="12" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="110" y1="22" x2="117" y2="26" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="176" cy="27" r="21" fill="#FFF3DC" stroke="#7CB56B" strokeWidth="5" />
      <line x1="176" y1="27" x2="176" y2="15" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
      <line x1="176" y1="27" x2="184" y2="32" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

type TileId = "3" | "7" | "9";

export default function Level485({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [sevenIn, setSevenIn] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const gapRef = useRef<HTMLDivElement | null>(null);
  const t3Ref = useRef<HTMLDivElement | null>(null);
  const t7Ref = useRef<HTMLDivElement | null>(null);
  const t9Ref = useRef<HTMLDivElement | null>(null);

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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.tick(), 900));
    timers.current.push(window.setTimeout(() => sfx.tick(), 1100));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function placeSeven() {
    if (winRef.current || solved || celebrate || sevenIn) return;
    setSevenIn(true);
    sfx.click();
    onProgress(0.5);
    timers.current.push(window.setTimeout(() => winSequence(), 520));
  }

  function tileDrop(which: TileId, d: DragState, api: { reset: () => void }) {
    api.reset();
    if (winRef.current || solved || celebrate) return;
    if (!d.everMoved) return;
    const ref = which === "3" ? t3Ref : which === "7" ? t7Ref : t9Ref;
    if (overElement(ref, gapRef, 30)) {
      if (which === "7") placeSeven();
      else wrong({ fa: "این عدد این‌جا نیست!", en: "That number doesn't belong here!" });
    } else {
      wrong({ fa: "قطعه را روی جای خالی بگذار!", en: "Drop the piece on the empty gap!" });
    }
  }

  const tileDrag3 = useDragMove((d, api) => tileDrop("3", d, api));
  const tileDrag7 = useDragMove((d, api) => tileDrop("7", d, api));
  const tileDrag9 = useDragMove((d, api) => tileDrop("9", d, api));

  function tapFace() {
    if (winRef.current || solved || celebrate || sevenIn) return;
    wrong({ fa: "جای عدد ۷ خالی است؛ قطعه‌اش را پیدا کن!", en: "Number 7's spot is empty; find its piece!" });
  }

  const frozen = solved || celebrate;
  const hlGap = hintPulse === 1 && !frozen;
  const hlTiles = hintPulse === 2 && !frozen;
  const hlSeven = hintPulse >= 3 && !frozen;
  const tileGlow = (id: TileId) => (hlTiles || (id === "7" && hlSeven) ? `l485-hint 1.1s ease-in-out ${hintPulse}` : undefined);

  const TILE_DEFS: { id: TileId; x: number; y: number; rot: number; drag: ReturnType<typeof useDragMove>; ref: React.RefObject<HTMLDivElement | null> }[] = [
    { id: "3", x: 115, y: 390, rot: -7, drag: tileDrag3, ref: t3Ref },
    { id: "7", x: 130, y: 115, rot: 8, drag: tileDrag7, ref: t7Ref },
    { id: "9", x: 790, y: 390, rot: 5, drag: tileDrag9, ref: t9Ref },
  ];

  return (
    <Scene bg="#3A2E26">
      <style>{`
        @keyframes l485-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l485-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 18px #FFD154); } }
        @keyframes l485-faceglow { 0%,100% { filter: drop-shadow(0 0 8px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l485-tick { 0%,100% { transform: rotate(0deg); } 30% { transform: rotate(7deg); } 70% { transform: rotate(-5deg); } }
        @keyframes l485-swing { 0% { transform: rotate(-13deg); } 100% { transform: rotate(13deg); } }
        @keyframes l485-twinkle { 0% { opacity: .2; } 100% { opacity: .7; } }
      `}</style>

      {/* scenery: clockmaker shop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2E26" stroke="#5C4636" strokeWidth="7" />
          {/* floor */}
          <rect x="6" y="392" width="888" height="62" fill="#463629" opacity="0.9" />
          <path d="M 6 396 L 894 396" stroke="#5C4636" strokeWidth="4" opacity="0.8" />
          {/* wall shelf with little clocks */}
          <rect x="600" y="70" width="240" height="10" rx="5" fill="#6B4423" opacity="0.85" />
          <circle cx="646" cy="48" r="19" fill="#FFF3DC" stroke="#8B5A2B" strokeWidth="4" />
          <line x1="646" y1="48" x2="646" y2="37" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
          <circle cx="716" cy="46" r="16" fill="#FFF3DC" stroke="#C25E5E" strokeWidth="4" />
          <line x1="716" y1="46" x2="716" y2="37" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="786" cy="48" r="19" fill="#FFF3DC" stroke="#7CB56B" strokeWidth="4" />
          <line x1="786" y1="48" x2="786" y2="37" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
          {/* hanging cogs */}
          <circle cx="300" cy="60" r="26" fill="none" stroke="#5C4636" strokeWidth="6" strokeDasharray="8 7" opacity="0.7" />
          <circle cx="300" cy="60" r="9" fill="none" stroke="#5C4636" strokeWidth="4" opacity="0.7" />
          {/* dust motes */}
          {(
            [
              [220, 180, 4],
              [640, 250, 3],
              [780, 180, 4],
              [100, 240, 3],
              [540, 90, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`dm${si}`} cx={sx} cy={sy} r={sr} fill="#C9A876" style={{ animation: `l485-twinkle ${1.8 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* shelf clock strip */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(110)}%`, top: `${pctY(330)}%`, width: "22%", minWidth: 150, aspectRatio: "220 / 70", transform: "translate(-50%, -50%)", zIndex: 6, opacity: 0.9 }}>
        <ShelfClocks />
      </div>

      {/* giant clock face (tap → missing-7 mistake) */}
      <div
        role="button"
        aria-label={fa ? "صفحهٔ ساعت بزرگ" : "giant clock face"}
        onClick={tapFace}
        style={{
          position: "absolute",
          left: `${pctX(CLOCK.x)}%`,
          top: `${pctY(CLOCK.y)}%`,
          width: "32%",
          minWidth: 230,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen || sevenIn ? "default" : "pointer",
          animation: sevenIn || celebrate ? "l485-faceglow 1.6s ease-in-out infinite" : undefined,
          filter: sevenIn || celebrate ? undefined : "drop-shadow(0 6px 9px rgba(0,0,0,.4))",
        }}
      >
        <ClockFaceArt sevenIn={sevenIn} faDigits={num} />
      </div>

      {/* swinging pendulum below the face */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(450)}%`, top: `${pctY(398)}%`, width: "6%", minWidth: 44, aspectRatio: "60 / 150", transform: "translate(-50%, -24%)", zIndex: 10 }}>
        <div style={{ width: "100%", height: "100%", transformOrigin: "50% 6%", animation: `l485-swing ${sevenIn || celebrate ? 1.2 : 2.2}s ease-in-out infinite alternate`, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }}>
          <PendulumArt />
        </div>
      </div>

      {/* dashed empty gap where the 7 belongs */}
      {!sevenIn && (
        <div
          ref={(el) => {
            gapRef.current = el;
          }}
          role="img"
          aria-label={fa ? "جای خالی عدد ۷" : "empty gap for number 7"}
          style={{
            position: "absolute",
            left: `${pctX(GAP.x)}%`,
            top: `${pctY(GAP.y)}%`,
            width: "5.5%",
            minWidth: 40,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 16,
            animation: hlGap ? `l485-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <svg viewBox="0 0 52 52" className="block h-full w-full">
            <circle cx="26" cy="26" r="22" fill="rgba(255,209,84,.12)" stroke="#C9A876" strokeWidth="3.5" strokeDasharray="7 6" />
            <text x="26" y="28" textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="900" fill="#C9A876" opacity="0.65">
              ?
            </text>
          </svg>
        </div>
      )}

      {/* the three wooden number tiles */}
      {TILE_DEFS.map(({ id, x, y, rot, drag, ref }) => {
        const placed = id === "7" && sevenIn;
        return (
          <div
            key={`tile${id}`}
            ref={(el) => {
              ref.current = el;
            }}
            role="button"
            aria-label={fa ? `قطعهٔ عدد ${num(+id)}` : `number ${id} tile`}
            {...(frozen || placed ? {} : drag.bind)}
            style={{
              position: "absolute",
              left: `${pctX(placed ? GAP.x : x)}%`,
              top: `${pctY(placed ? GAP.y : y)}%`,
              width: "7%",
              minWidth: 50,
              aspectRatio: "1 / 1",
              transform: placed
                ? "translate(-50%, -50%) scale(.86)"
                : `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px)) rotate(${rot}deg)`,
              zIndex: drag.dragging ? 32 : placed ? 18 : 24,
              cursor: frozen || placed ? "default" : drag.dragging ? "grabbing" : "grab",
              touchAction: "none",
              transition: drag.dragging ? "none" : "left .45s cubic-bezier(.5,1.6,.4,1), top .45s cubic-bezier(.5,1.6,.4,1), transform .45s cubic-bezier(.5,1.6,.4,1)",
              animation: placed ? "pop-in .45s ease both" : id === "7" && hlSeven ? "l485-strong 1.1s ease-in-out infinite" : tileGlow(id),
              filter: drag.dragging ? "drop-shadow(0 8px 10px rgba(0,0,0,.4))" : "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
            }}
          >
            <TileArt label={num(+id)} />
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E3C9A2]" style={{ textShadow: "0 1px 3px rgba(10,5,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قطعهٔ عدد گم‌شده را یافتم و در جای خالی صفحه گذاشتم؛ ساعت کامل شد و تیک‌تاک از سر گرفته شد."
              : "I found the missing number piece and set it into the dial's gap; the clock was whole and ticked again."
            : fa
              ? "یک دقیقه از ساعت حذف شده است."
              : "One minute is missing from the clock."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #8B5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ساعت کامل شد!" : "The clock is whole!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8B5A2B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
