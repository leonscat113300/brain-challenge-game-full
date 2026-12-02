"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 502 — The Odd Shape («شکلِ متفاوت»). World 52: a warm paper   */
/* desk shows four identical dark-green shapes in a row — three        */
/* pentagons (regular rot -8°, squashed, tall-narrow) and one regular  */
/* hexagon. Same color everywhere: the oddity is the side count only.  */
/* Tapping a shape runs a counting assist: its vertex dots pulse one   */
/* by one (0.13s apart) while a lighter stroke draws around the sides  */
/* (1.1s), then a count chip appears («۵ ضلع» / "5 sides"). Drag the   */
/* odd hexagon into the dashed odd-one-out box: it snaps to the box    */
/* center (scale .72), the box turns green, the three pentagons hop    */
/* happily, sfx.cheer → winSequence 700ms later. Dropping a pentagon   */
/* in the box shakes the box + mistake.                                */
/* Mechanic: Side-Count Odd Drag-Out (easy).                           */
/* SCENE: bg #EFE7D6 (light scene, dark text); shapes (170/340/510/680,*/
/* 225) w14%; box (450,392) w20%; shelf line, pencil cup (840,340),    */
/* eraser and ruler decorations.                                       */
/* hintPulse: 1→glow all 4 shapes; 2→glow shapes + box; 3→strong glow  */
/* box + gentle glow hexagon.                                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const SHAPES: { x: number; y: number }[] = [
  { x: 170, y: 225 },
  { x: 340, y: 225 },
  { x: 510, y: 225 },
  { x: 680, y: 225 },
];
const SIDES = [5, 5, 5, 6];
const BOX = { x: 450, y: 392 };
const BOXED_POS = { x: 450, y: 377 };

/* polygon vertex lists inside a 130x130 viewBox */
const SHAPE_POINTS = [
  "65,20 107.8,51.1 91.5,101.4 38.5,101.4 22.2,51.1", /* regular pentagon (wrapper rotates -8°) */
  "20,75 52,38 88,42 112,68 60,100", /* squashed irregular pentagon */
  "65,12 94,58 80,118 50,118 36,58", /* tall narrow pentagon */
  "65,20 104,42.5 104,87.5 65,110 26,87.5 26,42.5", /* regular hexagon — the odd one */
];

/* one shape with vertex dots, sequential dot pulse + side draw highlight */
function ShapeArt({ idx, counted, token }: { idx: number; counted: boolean; token: number }) {
  const pts = SHAPE_POINTS[idx];
  const verts = pts.split(" ").map((p) => p.split(",").map(Number));
  return (
    <svg viewBox="0 0 130 130" className="block h-full w-full" aria-hidden>
      <g transform={idx === 0 ? "rotate(-8 65 65)" : undefined}>
        <polygon points={pts} fill="#4E7D64" stroke="#2E4F3E" strokeWidth="5" strokeLinejoin="round" />
        {counted && (
          <polygon
            key={`hl${token}`}
            points={pts}
            fill="none"
            stroke="#A8D5B9"
            strokeWidth="7"
            strokeLinejoin="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100}
            style={{ animation: "l502-draw 1.1s ease forwards" }}
          />
        )}
        <g key={`dots${idx}-${token}`}>
          {verts.map(([vx, vy], vi) => (
            <circle
              key={`dot${vi}`}
              cx={vx}
              cy={vy}
              r="4"
              fill="#2E4F3E"
              style={{
                transformBox: "fill-box",
                transformOrigin: "center",
                animation: counted ? `l502-dot .5s ease ${(vi * 0.13).toFixed(2)}s` : undefined,
              }}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

export default function Level502({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [boxed, setBoxed] = useState(() => solved);
  const [counted, setCounted] = useState<number | null>(() => (solved ? 3 : null));
  const [countToken, setCountToken] = useState(0);
  const [hop, setHop] = useState(false);
  const [boxShake, setBoxShake] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const progressCounted = useRef(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const shapeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;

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
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tap a shape → counting assist (also fires from a drag that never moved) */
  function tapShape(idx: number) {
    if (winRef.current || solved || celebrate || boxed) return;
    setCounted(idx);
    setCountToken((t) => t + 1);
    sfx.click();
    if (!progressCounted.current) {
      progressCounted.current = true;
      onProgress(0.4);
    }
  }

  /* drop resolution shared by all four shape drags */
  function handleDrop(idx: number, d: { everMoved: boolean }) {
    if (winRef.current || solved || celebrate || boxed) return;
    if (!d.everMoved) {
      tapShape(idx);
      return;
    }
    if (!overElement(shapeRefs.current[idx], boxRef, 30)) return;
    if (idx === 3) {
      /* the hexagon belongs in the odd-one-out box */
      setBoxed(true);
      setHop(true);
      sfx.cheer();
      timers.current.push(window.setTimeout(() => winSequence(), 700));
    } else {
      setBoxShake(true);
      timers.current.push(window.setTimeout(() => setBoxShake(false), 520));
      wrong({ fa: "این شکل هم‌خانوادهٔ بقیه است؛ ضلع‌هایش را بشمار!", en: "This shape belongs with the others; count its sides!" });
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
  const drag3 = useDragMove((d, api) => {
    api.reset();
    handleDrop(3, d);
  });
  const drags = [drag0, drag1, drag2, drag3];

  function shapeHintAnim(i: number): string | undefined {
    if (frozen) return undefined;
    if (hintPulse === 1 || hintPulse === 2) return `l502-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3) return i === 3 ? `l502-hint 1.1s ease-in-out ${hintPulse}` : undefined;
    return undefined;
  }

  const hlBox = hintPulse === 2 && !frozen;
  const hlBoxStrong = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#EFE7D6">
      <style>{`
        @keyframes l502-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(53,96,75,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l502-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(53,96,75,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l502-draw { 0% { stroke-dashoffset: 100; } 100% { stroke-dashoffset: 0; } }
        @keyframes l502-dot { 0% { transform: scale(1); fill: #2E4F3E; } 50% { transform: scale(2); fill: #FFD154; } 100% { transform: scale(1); fill: #2E4F3E; } }
        @keyframes l502-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-7px) rotate(-2deg); } 75% { transform: translateX(7px) rotate(2deg); } }
        @keyframes l502-hop { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-14px); } 70% { transform: translateY(0); } }
      `}</style>

      {/* scenery: warm paper desk with shelf, pencil cup, eraser and ruler */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#EFE7D6" stroke="#8A7550" strokeWidth="7" />
          {/* shelf line */}
          <rect x="30" y="428" width="840" height="9" rx="4" fill="#C9B48E" />
          <rect x="120" y="437" width="10" height="14" rx="3" fill="#B49B72" />
          <rect x="770" y="437" width="10" height="14" rx="3" fill="#B49B72" />
          {/* pencil cup */}
          <rect x="818" y="316" width="46" height="52" rx="10" fill="#A98B62" stroke="#8A7550" strokeWidth="4" />
          <path d="M 830 316 L 836 288" stroke="#4E7D64" strokeWidth="6" strokeLinecap="round" />
          <path d="M 846 316 L 850 284" stroke="#E57373" strokeWidth="6" strokeLinecap="round" />
          <path d="M 858 316 L 862 292" stroke="#F4B942" strokeWidth="6" strokeLinecap="round" />
          {/* eraser */}
          <rect x="64" y="404" width="40" height="20" rx="6" fill="#F48FB1" stroke="#C25E8A" strokeWidth="3" transform="rotate(-6 84 414)" />
          {/* ruler */}
          <g transform="rotate(4 665 406)">
            <rect x="600" y="398" width="130" height="16" rx="4" fill="#FFF3D6" stroke="#B49B72" strokeWidth="3" />
            <path d="M 615 402 L 615 410 M 635 401 L 635 409 M 655 400 L 655 408 M 675 400 L 675 408 M 695 401 L 695 409" stroke="#B49B72" strokeWidth="2.5" />
          </g>
        </svg>
      </div>

      {/* the odd-one-out box */}
      <div
        ref={(el) => {
          boxRef.current = el;
        }}
        role="button"
        aria-label={fa ? "صندوق متفاوت‌ها" : "odd-one-out box"}
        onClick={() => {
          if (!frozen && !boxed) wrong({ fa: "شکل متفاوت را به این صندوق بکش!", en: "Drag the odd shape into this box!" });
        }}
        style={{
          position: "absolute",
          left: `${pctX(BOX.x)}%`,
          top: `${pctY(BOX.y)}%`,
          width: "20%",
          minWidth: 180,
          aspectRatio: "260 / 110",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen || boxed ? "default" : "pointer",
          borderRadius: 22,
          border: boxed ? "3px solid #66BB6A" : "3px dashed #8A7550",
          background: boxed ? "rgba(102,187,106,.12)" : "rgba(138,117,80,.08)",
          boxShadow: boxed ? "0 0 14px rgba(102,187,106,.6)" : "none",
          transition: "border-color .4s ease, background .4s ease, box-shadow .4s ease",
          animation: boxShake ? "l502-shake .5s ease" : hlBoxStrong ? "l502-hintstrong 1.1s ease-in-out infinite" : hlBox ? `l502-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div className="absolute inset-0" aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", opacity: boxed ? 0 : 0.15, transition: "opacity .3s ease" }}>
          <svg viewBox="0 0 130 130" className="h-[80%]">
            <polygon points={SHAPE_POINTS[0]} fill="none" stroke="#8A7550" strokeWidth="5" />
          </svg>
        </div>
        <div className="absolute inset-x-0 bottom-1 text-center" aria-hidden>
          <span className="text-[10px] font-black text-[#5C4636]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "صندوق متفاوت‌ها" : "Odd-one-out box"}
          </span>
        </div>
      </div>

      {/* the four shapes: tap to count sides, drag the odd one to the box */}
      {SHAPES.map((s, i) => {
        const dg = drags[i];
        const isDrag = dg.dragging && !frozen && !boxed;
        const inBox = i === 3 && boxed;
        return (
          <div
            key={`sh${i}`}
            ref={(el) => {
              shapeRefs.current[i] = el;
            }}
            role="button"
            aria-label={fa ? `شکل ${num(i + 1)}` : `shape ${i + 1}`}
            {...(frozen || boxed ? {} : dg.bind)}
            style={{
              position: "absolute",
              left: `${pctX(inBox ? BOXED_POS.x : s.x)}%`,
              top: `${pctY(inBox ? BOXED_POS.y : s.y)}%`,
              width: "14%",
              minWidth: 110,
              aspectRatio: "130 / 130",
              transform: inBox
                ? "translate(-50%, -50%) scale(.72)"
                : isDrag
                  ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))`
                  : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : inBox ? 24 : 20,
              cursor: frozen || boxed ? "default" : isDrag ? "grabbing" : "grab",
              transition: isDrag ? "none" : "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1), transform .4s ease",
              filter: counted === i ? "drop-shadow(0 0 10px rgba(255,209,84,.7))" : "drop-shadow(0 4px 6px rgba(0,0,0,.25))",
              animation: shapeHintAnim(i),
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: hop && i < 3 ? `l502-hop .55s ease ${(i * 0.1).toFixed(2)}s 3` : undefined }}>
              <ShapeArt idx={i} counted={counted === i} token={countToken} />
            </div>
          </div>
        );
      })}

      {/* count chip for the last tapped shape */}
      {counted !== null && (
        <div
          className="pointer-events-none absolute"
          role="status"
          style={{
            left: `${pctX(boxed && counted === 3 ? BOXED_POS.x : SHAPES[counted].x)}%`,
            top: `${pctY(boxed && counted === 3 ? 316 : 130)}%`,
            transform: "translateX(-50%)",
            zIndex: 26,
            background: "#FFFDF4",
            border: "2px solid #35604B",
            borderRadius: 999,
            padding: "3px 12px",
            boxShadow: "0 3px 8px rgba(53,96,75,.2)",
            whiteSpace: "nowrap",
            animation: "pop-in .3s ease both",
          }}
        >
          <span className="text-xs font-black text-[#22453A]" dir={fa ? "rtl" : "ltr"}>
            {fa ? `${num(SIDES[counted])} ضلع` : `${SIDES[counted]} sides`}
          </span>
        </div>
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
              ? "ضلع‌ها را شمردم: سه پنج‌ضلعی و یک شش‌ضلعی؛ متفاوت را به صندوق بردم."
              : "I counted sides: three pentagons and one hexagon; the odd one went to the box."
            : fa
              ? "کدام شکل با بقیه متفاوت است؟"
              : "Which shape is the odd one out?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5C4636", border: "3px solid #8A7550", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "شش‌ضلعی متفاوت بود!" : "The hexagon was the odd one!"}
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
