"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 567 — The Piece-by-Piece Bridge («پل قطعه‌قطعه»). DOCX (567):  */
/* «یک پل از قطعات نامنظم ساخته شده است؛ آن را بدون حذف قطعات کامل کن»  */
/* — rotate the pieces and use the empty space between the cliff edges  */
/* to connect the bridge (negative-space plug).                         */
/* Mechanic: Negative-Space Plug Rotation (hard).                       */
/* SCENE: canyon — sky band with clouds, two grass-topped cliffs        */
/* (left x 40..340, right x 560..860) with an irregular hexagon gap G   */
/* (340,150)(560,150)(560,205)(500,230)(400,230)(340,205) drawn as a    */
/* DASHED copper outline with a faint dark fill; river below with 2     */
/* cute fish; wooden tray (y 340..432) holding 3 candidate pieces:      */
/* A = plug silhouette (CORRECT, starts rotated 180°), B = U-shape,     */
/* C = triangle.                                                        */
/* INTERACTION (two-part): tap a piece → rotate +90° (sfx.tick, CSS     */
/* transition); drag a piece with useDragMove → on drop over the gap:   */
/* piece A at rotation 0 → plug snaps into G (fade-in), plank rails,    */
/* sfx.chime + pop, a gray rabbit hops across (1.2s), then win().       */
/* Wrong piece/rotation over the gap → snaps back to tray + mistake.    */
/* Dropped outside (canyon fall-away zone) → silently returns.          */
/* hintPulse: the dashed gap outline (SVG drop-shadow l567-hint).       */
/* DIFFERS from L530 (mirror-vs-rotate sample) and L546 domino tiling:  */
/* the CORRECT rotation state is required at drop time into a           */
/* negative-space silhouette.                                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const GAP_PTS = "340,150 560,150 560,205 500,230 400,230 340,205";
const PIECE_PTS = [
  "-110,-45 110,-45 110,10 50,35 -50,35 -110,10", // A — same silhouette as G
  "-90,-70 0,-70 0,0 90,0 90,70 -90,70", // B — U-shape
  "-80,50 80,50 0,-60", // C — triangle
];
const SLOTS = [
  { x: 170, y: 385 },
  { x: 450, y: 385 },
  { x: 700, y: 385 },
];
const PIECE_FA = ["قطعهٔ پل", "قطعهٔ U شکل", "قطعهٔ مثلثی"];
const PIECE_EN = ["bridge piece", "U-shaped piece", "triangle piece"];

export default function Level567({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [rotDeg, setRotDeg] = useState<number[]>(() => (solved ? [0, 0, 0] : [180, 0, 0]));
  const [placed, setPlaced] = useState(() => solved);
  const [rabbit, setRabbit] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [rectSize, setRectSize] = useState<{ w: number; h: number } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const pieceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gapRef = useRef<HTMLDivElement | null>(null);
  const halfRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* keep the scene rect cached so drag offsets can be converted to % */
  useEffect(() => {
    const measure = () => {
      const r = sceneRef.current?.getBoundingClientRect();
      if (r) setRectSize({ w: r.width, h: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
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
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function rotate(i: number) {
    if (solved || celebrate || placed) return;
    sfx.tick();
    const nv = rotDeg[i] + 90;
    setRotDeg((r) => r.map((v, j) => (j === i ? nv : v)));
    if (i === 0 && ((nv % 360) + 360) % 360 === 0 && !halfRef.current) {
      halfRef.current = true;
      onProgress(0.5);
    }
  }

  /* drop resolution: over the gap + correct piece + upright rotation wins */
  function handleDrop(i: number, d: { everMoved: boolean }) {
    if (solved || celebrate || placed) return;
    if (!d.everMoved) {
      rotate(i);
      return;
    }
    if (!overElement(pieceRefs.current[i], gapRef, 14)) return; /* fall-away / outside → silent return */
    const upright = ((rotDeg[0] % 360) + 360) % 360 === 0;
    if (i === 0 && upright) {
      sfx.pop();
      sfx.chime();
      setPlaced(true);
      setRabbit(true);
      timers.current.push(window.setTimeout(() => win(), 1500));
    } else {
      wrong({ fa: "این قطعه با این چرخش در شکاف جا نمی‌شود!", en: "That piece does not fit the gap at this rotation!" });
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

  function pressPiece(i: number, e: React.PointerEvent) {
    if (solved || celebrate || placed) return;
    drags[i].bind.onPointerDown(e);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#BFD8E8">
      <style>{`
        @keyframes l567-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l567-fadein { 0% { opacity: 0; } 100% { opacity: 1; } }
        @keyframes l567-run { 0% { left: 36.3%; } 100% { left: 63.7%; } }
        @keyframes l567-hop { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
      `}</style>

      {/* canyon scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#EAF4FA" stroke="#B87333" strokeWidth="7" />
          {/* clouds */}
          <g fill="#FFFFFF" stroke="#C5DAE8" strokeWidth="3">
            <ellipse cx="180" cy="60" rx="44" ry="16" />
            <ellipse cx="214" cy="50" rx="28" ry="12" />
            <ellipse cx="700" cy="52" rx="40" ry="15" />
            <ellipse cx="732" cy="42" rx="24" ry="11" />
          </g>
          {/* cliffs */}
          <polygon points="40,150 340,150 340,205 400,230 400,388 40,388" fill="#D9A066" stroke="#A8703F" strokeWidth="5" strokeLinejoin="round" />
          <polygon points="860,150 560,150 560,205 500,230 500,388 860,388" fill="#D9A066" stroke="#A8703F" strokeWidth="5" strokeLinejoin="round" />
          <path d="M 70 200 L 110 200 M 90 240 L 140 240 M 130 300 L 180 300 M 700 200 L 750 200 M 720 260 L 770 260 M 690 320 L 740 320" stroke="#B98A5C" strokeWidth="3.5" strokeLinecap="round" />
          {/* grass tops */}
          <rect x="36" y="138" width="304" height="16" rx="7" fill="#7CB56B" stroke="#5B8F4C" strokeWidth="3.5" />
          <rect x="560" y="138" width="308" height="16" rx="7" fill="#7CB56B" stroke="#5B8F4C" strokeWidth="3.5" />
          {/* the negative-space gap G (dashed copper silhouette) */}
          <polygon
            points={GAP_PTS}
            fill="rgba(0,0,0,0.08)"
            stroke="#B87333"
            strokeWidth="4"
            strokeDasharray="10 8"
            strokeLinejoin="round"
            style={hl && !placed ? { animation: "l567-hint 1.1s ease-in-out infinite" } : undefined}
          />
          {/* the snapped-in plug (bridge deck) */}
          {placed && (
            <g style={{ animation: "l567-fadein .35s ease both" }}>
              <polygon points={GAP_PTS} fill="#D9A066" stroke="#A8703F" strokeWidth="5" strokeLinejoin="round" />
              <path d="M 338 150 L 562 150 L 562 160 L 338 160 Z" fill="#7CB56B" stroke="#5B8F4C" strokeWidth="3" />
              <line x1="390" y1="162" x2="390" y2="224" stroke="#B98A5C" strokeWidth="3" />
              <line x1="450" y1="162" x2="450" y2="228" stroke="#B98A5C" strokeWidth="3" />
              <line x1="510" y1="162" x2="510" y2="224" stroke="#B98A5C" strokeWidth="3" />
              <line x1="342" y1="168" x2="558" y2="168" stroke="#A8703F" strokeWidth="3" opacity="0.55" />
            </g>
          )}
          {/* river */}
          <rect x="12" y="388" width="876" height="58" fill="#8FC7EA" />
          <path d="M 20 400 Q 40 394 60 400 T 100 400 M 830 402 Q 850 396 870 402" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          {/* wooden tray */}
          <rect x="70" y="340" width="760" height="92" rx="16" fill="#B98A5C" stroke="#7A4A21" strokeWidth="6" />
          <line x1="70" y1="366" x2="830" y2="366" stroke="#A5713F" strokeWidth="3" opacity="0.6" />
          <line x1="70" y1="392" x2="830" y2="392" stroke="#A5713F" strokeWidth="3" opacity="0.6" />
          <line x1="70" y1="416" x2="830" y2="416" stroke="#A5713F" strokeWidth="3" opacity="0.6" />
          <circle cx="96" cy="386" r="8" fill="none" stroke="#7A4A21" strokeWidth="4" />
          <circle cx="804" cy="386" r="8" fill="none" stroke="#7A4A21" strokeWidth="4" />
          {[140, 390, 620].map((x) => (
            <rect key={`sm${x}`} x={x} y="352" width="120" height="66" rx="12" fill="rgba(255,253,245,.25)" stroke="#7A4A21" strokeWidth="3" strokeDasharray="8 6" />
          ))}
          {/* cute fish */}
          <g transform="translate(44 415)">
            <path d="M -12 0 L -23 -8 L -23 8 Z" fill="#F48FB1" stroke="#C25E8A" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="14" ry="8" fill="#F48FB1" stroke="#C25E8A" strokeWidth="3" />
            <path d="M -2 -8 Q 4 -14 8 -7" fill="none" stroke="#C25E8A" strokeWidth="2.5" />
            <circle cx="6" cy="-2" r="2" fill="#4A3421" />
          </g>
          <g transform="translate(856 418)">
            <path d="M 12 0 L 23 -8 L 23 8 Z" fill="#90CAF9" stroke="#5C86B8" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="14" ry="8" fill="#90CAF9" stroke="#5C86B8" strokeWidth="3" />
            <path d="M 2 -8 Q -4 -14 -8 -7" fill="none" stroke="#5C86B8" strokeWidth="2.5" />
            <circle cx="-6" cy="-2" r="2" fill="#4A3421" />
          </g>
        </svg>
      </div>

      {/* invisible drop zone over the gap (used by overElement) */}
      <div ref={gapRef} className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(190)}%`, width: "25.6%", height: "21.7%", transform: "translate(-50%, -50%)", zIndex: 8 }} />

      {/* the rabbit that hops across once the bridge is complete */}
      {rabbit && (
        <div className="pointer-events-none absolute" style={{ left: "36.3%", top: "19.5%", width: 64, height: 54, zIndex: 24, animation: "l567-run 1.2s linear forwards" }}>
          <div className="h-full w-full" style={{ animation: "l567-hop .3s ease-in-out 4" }}>
            <svg viewBox="0 0 64 54" className="block h-full w-full" aria-hidden>
              <ellipse cx="26" cy="40" rx="18" ry="13" fill="#B0BEC5" stroke="#78909C" strokeWidth="3.5" />
              <circle cx="8" cy="38" r="5" fill="#ECEFF1" stroke="#78909C" strokeWidth="2.5" />
              <circle cx="46" cy="26" r="11" fill="#B0BEC5" stroke="#78909C" strokeWidth="3.5" />
              <ellipse cx="42" cy="11" rx="4" ry="9" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" transform="rotate(-10 42 11)" />
              <ellipse cx="52" cy="12" rx="4" ry="9" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" transform="rotate(8 52 12)" />
              <ellipse cx="42" cy="12" rx="1.8" ry="5" fill="#F8BBD0" />
              <ellipse cx="52" cy="13" rx="1.8" ry="5" fill="#F8BBD0" />
              <circle cx="50" cy="24" r="1.8" fill="#4A3421" />
              <circle cx="56" cy="27" r="2.2" fill="#F48FB1" stroke="#C25E8A" strokeWidth="1.5" />
              <ellipse cx="20" cy="50" rx="6" ry="3.5" fill="#90A4AE" stroke="#78909C" strokeWidth="2.5" />
              <ellipse cx="34" cy="50" rx="6" ry="3.5" fill="#90A4AE" stroke="#78909C" strokeWidth="2.5" />
            </svg>
          </div>
        </div>
      )}

      {/* the three candidate pieces */}
      {SLOTS.map((s, i) => {
        if (i === 0 && placed) return null;
        const dg = drags[i];
        const isDrag = dg.dragging && !frozen && !placed;
        const dl = rectSize ? (dg.x / rectSize.w) * 96 : 0;
        const dt = rectSize ? (dg.y / rectSize.h) * 82 : 0;
        return (
          <button
            key={`pc${i}`}
            type="button"
            ref={(el) => {
              pieceRefs.current[i] = el;
            }}
            {...dg.bind}
            onPointerDown={(e) => pressPiece(i, e)}
            disabled={frozen || placed}
            aria-label={fa ? PIECE_FA[i] : PIECE_EN[i]}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(s.x) + (isDrag ? dl : 0)}%`,
              top: `${pctY(s.y) + (isDrag ? dt : 0)}%`,
              width: "25.6%",
              height: "26.7%",
              transform: "translate(-50%, -50%)",
              zIndex: isDrag ? 32 : 20,
              cursor: isDrag ? "grabbing" : frozen || placed ? "default" : "grab",
              touchAction: "none",
              transition: isDrag ? "none" : "left .4s ease, top .4s ease",
            }}
          >
            <span
              className="block h-full w-full"
              style={{ transform: `rotate(${rotDeg[i]}deg)`, transition: "transform .35s cubic-bezier(.34,1.4,.64,1)" }}
            >
              <svg viewBox="-120 -75 240 150" preserveAspectRatio="none" className="block h-full w-full" style={{ overflow: "visible" }} aria-hidden>
                <polygon points={PIECE_PTS[i]} fill="#D9A066" stroke="#A8703F" strokeWidth="6" strokeLinejoin="round" />
                <circle cx="-70" cy="-20" r="4" fill="#C68B54" />
                <circle cx="30" cy="0" r="3.4" fill="#C68B54" />
                <circle cx="70" cy="-28" r="3" fill="#C68B54" />
                <circle cx="-20" cy="18" r="3.4" fill="#C68B54" />
              </svg>
            </span>
            <span
              className="pointer-events-none absolute flex items-center justify-center rounded-full"
              style={{ right: 2, bottom: 0, width: 24, height: 24, background: "#FFF6DF", border: "2.5px solid #8C5A2B" }}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
                <path d="M 17 7 A 7.5 7.5 0 1 0 19.5 13.5" fill="none" stroke="#8C5A2B" strokeWidth="3" strokeLinecap="round" />
                <path d="M 13 2 L 19.5 7.5 L 12 10.5 Z" fill="#8C5A2B" />
              </svg>
            </span>
          </button>
        );
      })}

      {/* task chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(44)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "روی قطعه بزن تا بچرخد؛ بعد بکش و در شکاف رها کن." : "Tap a piece to rotate it; drag and drop it into the gap."}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#8C5A2B]" style={{ textShadow: "0 1px 2px rgba(255,255,255,.65)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قطعهٔ درست با چرخشِ درست، پل را کامل کرد؛ خرگوش هم رد شد!"
              : "The right piece, at the right rotation, completed the bridge — the rabbit crossed!"
            : fa
              ? "قطعهٔ هم‌شکلِ شکاف را پیدا کن و با چرخش درست جا بده."
              : "Find the piece shaped like the gap and fit it with the right rotation."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#6d4a10", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پل وصل شد! خرگوش رد شد." : "Bridge complete! The rabbit crossed."}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
