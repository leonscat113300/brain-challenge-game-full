"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 573 — The Composite Shape («شکل مرکب»). DOCX (573):             */
/* «کدام شکل از ترکیب دو شکل دیگر ساخته شده است؟» solution: «شکل مرکب   */
/* را با قرار دادن دو قطعه روی هم کامل کن» — drag two loose pieces       */
/* (triangle roof + square body) from the craft shelf onto the dashed    */
/* house outline to build ONE composite shape.                           */
/* Mechanic: Two-Piece Shape Overlay Build (medium).                     */
/* SCENE: dark craft-room wall (#16332F outer, #1F4742 inner frame with  */
/* a teal #6FB3A8 border), twinkling gold stars + sparkles, and a wooden */
/* craft shelf at the bottom holding the two pieces (each on a shadow    */
/* ellipse): piece ۱ triangle roof (110 wide, #EF8A6B / #C65F4B) at      */
/* x=250 and piece ۲ square body (100×95, #7CB56B / #5A944E) at x=650.   */
/* Center: dashed house outline (#E2EFED, dash 10 8, round joins) — roof */
/* apex (450,95), eaves (350,170)/(550,170), body corners (350,170)-     */
/* (550,265) — with two faint white silhouette zones inside. Snap zones: */
/* roof (450,140), body (450,218), SNAP_R = 75.                          */
/* INTERACTION: pointer-drag a piece (Level560 ghost pattern: pointer    */
/* capture, ghost drawn in SVG coords via sceneRef/toSvg, tray piece     */
/* dims while dragging). Drop within 75 of the piece's OWN zone → snap   */
/* (sfx.pop, zone glows via l573-glow, piece renders solid full-size);   */
/* drop inside the OTHER zone → wrong("هر قطعه جای خودش را دارد!");      */
/* anywhere else → silent return to the tray.                            */
/* FUSE: once both pieces sit, the dashed outline swaps to a solid gold  */
/* contour, the wall turns cream (#F5E9D4), door + round window pop in   */
/* (l573-pop), a chimney puffs two smoke rings (l573-smoke) → win.       */
/* onProgress(.5) on first grab; win() sets 1. hintPulse: piece ۱ (the   */
/* triangle; falls back to piece ۲ once the triangle is placed).         */
/* DIFFERS from L560's single-keyhole drop and from every tap/rotate     */
/* level: TWO exclusive drop zones — each piece has exactly one home,    */
/* cross-drops are mistakes, and two separate snaps fuse into one new    */
/* composite shape (two simple shapes → one composite shape).            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#2A5C5A", "#7CB56B", "#FFD154", "#EF8A6B"];

type PieceId = "roof" | "body";
const SNAP_R = 75;
const ROOF_ZONE = { x: 450, y: 140 };
const BODY_ZONE = { x: 450, y: 218 };
const EACH_SPOT = { fa: "هر قطعه جای خودش را دارد!", en: "Each piece has its own spot!" };

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

export default function Level573({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placed, setPlaced] = useState<{ roof: boolean; body: boolean }>(() =>
    solved ? { roof: true, body: true } : { roof: false, body: false },
  );
  const placedRef = useRef(placed);
  const [fused, setFused] = useState(() => solved);
  const [dragging, setDragging] = useState<PieceId | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const everDraggedRef = useRef(false);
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
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function toSvg(clientX: number, clientY: number) {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  function startDrag(id: PieceId, e: React.PointerEvent<HTMLButtonElement>) {
    if (frozen || placed[id]) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sfx.tick();
    setDragging(id);
    if (!everDraggedRef.current) {
      everDraggedRef.current = true;
      onProgress(0.5);
    }
  }

  function onMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    setGhost(toSvg(e.clientX, e.clientY));
  }

  function onUp(e: React.PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    const id = dragging;
    setDragging(null);
    const p = toSvg(e.clientX, e.clientY);
    setGhost(null);
    const zone = id === "roof" ? ROOF_ZONE : BODY_ZONE;
    const other = id === "roof" ? BODY_ZONE : ROOF_ZONE;
    if (Math.hypot(p.x - zone.x, p.y - zone.y) <= SNAP_R) {
      snap(id);
      return;
    }
    if (Math.hypot(p.x - other.x, p.y - other.y) <= SNAP_R) wrong(EACH_SPOT);
    // otherwise: silent return to the tray (ghost gone, piece stays put)
  }

  function snap(id: PieceId) {
    sfx.pop();
    const next = id === "roof" ? { ...placedRef.current, roof: true } : { ...placedRef.current, body: true };
    placedRef.current = next;
    setPlaced(next);
    if (next.roof && next.body) {
      setFused(true);
      timers.current.push(window.setTimeout(() => win(), 1400));
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const hintRoof = hl && !placed.roof;
  const hintBody = hl && placed.roof && !placed.body;
  const zone = dragging === "body" ? BODY_ZONE : ROOF_ZONE;
  const near = ghost !== null && dragging !== null && Math.hypot(ghost.x - zone.x, ghost.y - zone.y) < SNAP_R;

  return (
    <Scene bg="#16332F">
      <style>{`
        @keyframes l573-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l573-glow { 0%,100% { opacity: .18; } 50% { opacity: .45; } }
        @keyframes l573-pop { 0% { transform: scale(.55); opacity: 0; } 60% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l573-smoke { 0% { transform: translateY(6px) scale(.7); opacity: 0; } 30% { opacity: .75; } 100% { transform: translateY(-30px) scale(1.25); opacity: 0; } }
        @keyframes l573-tw { 0%,100% { opacity: .9; } 50% { opacity: .3; } }
        @keyframes l573-fade { from { opacity: 0; } to { opacity: 1; } }
      `}</style>

      {/* craft-room scenery + composite house */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1F4742" stroke="#6FB3A8" strokeWidth="7" />

          {/* twinkling decor stars + sparkles */}
          {[
            [108, 132, 6],
            [798, 108, 7],
            [66, 268, 5],
            [836, 262, 6],
            [760, 330, 5],
          ].map(([x, y, r], i) => (
            <path
              key={`st${i}`}
              d={star(x, y, r)}
              fill="#FFD154"
              style={{ animation: `l573-tw ${1.6 + i * 0.3}s ${i * 0.35}s ease-in-out infinite` }}
            />
          ))}
          {[
            [150, 80],
            [820, 200],
            [120, 320],
          ].map(([x, y], i) => (
            <circle
              key={`sp${i}`}
              cx={x}
              cy={y}
              r="3"
              fill="#E2EFED"
              style={{ animation: `l573-tw ${1.9 + i * 0.4}s ${0.5 + i * 0.3}s ease-in-out infinite` }}
            />
          ))}

          {/* craft shelf at the bottom */}
          <rect x="150" y="446" width="16" height="7" rx="2" fill="#6B4A2B" />
          <rect x="734" y="446" width="16" height="7" rx="2" fill="#6B4A2B" />
          <rect x="100" y="436" width="700" height="12" rx="6" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="2.5" />
          {/* tray shadow ellipses under the two pieces */}
          <ellipse cx="250" cy="437" rx="62" ry="5" fill="rgba(0,0,0,.28)" />
          <ellipse cx="650" cy="437" rx="55" ry="5" fill="rgba(0,0,0,.28)" />

          {/* faint silhouette zones inside the dashed outline */}
          <path d="M450,95 L550,170 L350,170 Z" fill="rgba(255,255,255,0.06)" />
          <rect x="350" y="170" width="200" height="95" fill="rgba(255,255,255,0.06)" />

          {/* dashed house outline — each part hides once its piece snaps */}
          {!placed.roof && (
            <path d="M450,95 L550,170 L350,170 Z" fill="none" stroke="#E2EFED" strokeWidth="3.5" strokeDasharray="10 8" strokeLinejoin="round" strokeLinecap="round" />
          )}
          {!placed.body && (
            <path d="M350,170 L550,170 L550,265 L350,265 Z" fill="none" stroke="#E2EFED" strokeWidth="3.5" strokeDasharray="10 8" strokeLinejoin="round" strokeLinecap="round" />
          )}

          {/* drop-target rings while dragging */}
          {dragging === "roof" && (
            <circle cx={ROOF_ZONE.x} cy={ROOF_ZONE.y} r="58" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" opacity={near ? 0.95 : 0.4} />
          )}
          {dragging === "body" && (
            <circle cx={BODY_ZONE.x} cy={BODY_ZONE.y} r="62" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" opacity={near ? 0.95 : 0.4} />
          )}

          {/* zone glows (appear when a piece snaps) */}
          {placed.roof && (
            <path d="M450,86 L566,175 L334,175 Z" fill="#FFD154" style={{ animation: "l573-glow 1.8s ease-in-out infinite" }} />
          )}
          {placed.body && (
            <rect x="340" y="160" width="220" height="113" rx="12" fill="#FFD154" style={{ animation: "l573-glow 1.8s .4s ease-in-out infinite" }} />
          )}

          {/* chimney + smoke puffs (fused house only) */}
          {fused && (
            <g>
              <rect x="502" y="106" width="22" height="40" fill="#C65F4B" />
              <rect x="497" y="99" width="32" height="9" rx="3.5" fill="#8C5A2B" />
              <circle cx="513" cy="93" r="7" fill="#E2EFED" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l573-smoke 2.4s ease-out infinite both" }} />
              <circle cx="513" cy="95" r="5" fill="#E2EFED" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l573-smoke 2.4s 1.2s ease-out infinite both" }} />
            </g>
          )}

          {/* snapped pieces: solid, full-size, no outline */}
          {placed.roof && (
            <path
              d="M450,95 L550,170 L350,170 Z"
              fill="#EF8A6B"
              style={!solved ? { transformBox: "fill-box", transformOrigin: "center", animation: "l573-pop .45s ease both" } : undefined}
            />
          )}
          {placed.body && (
            <rect
              x="350"
              y="170"
              width="200"
              height="95"
              fill={fused ? "#F5E9D4" : "#7CB56B"}
              style={{
                transition: "fill .6s ease",
                ...(!solved ? { transformBox: "fill-box", transformOrigin: "center", animation: "l573-pop .45s ease both" } : {}),
              }}
            />
          )}

          {/* fused solid gold contour */}
          {fused && (
            <g style={{ animation: "l573-fade .4s ease both" }}>
              <path d="M450,95 L550,170 L350,170 Z" fill="none" stroke="#FFD154" strokeWidth="10" opacity="0.22" strokeLinejoin="round" />
              <path d="M450,95 L550,170 L350,170 Z" fill="none" stroke="#FFD154" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
              <path d="M350,170 L550,170 L550,265 L350,265 Z" fill="none" stroke="#FFD154" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          )}

          {/* door + round window (pop in on fuse) */}
          {fused && (
            <g>
              <path
                d="M427,265 L427,227 A23,18 0 0 1 473,227 L473,265 Z"
                fill="#8C5A2B"
                style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l573-pop .5s .15s ease both" }}
              />
              <circle cx="464" cy="246" r="3.2" fill="#FFD154" style={{ animation: "l573-pop .4s .5s ease both" }} />
              <circle
                cx="450"
                cy="190"
                r="15"
                fill="#FFD154"
                stroke="#C9A227"
                strokeWidth="2.5"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l573-pop .5s .3s ease both" }}
              />
              <circle cx="450" cy="190" r="8" fill="#FFF8E1" style={{ animation: "l573-pop .4s .45s ease both" }} />
              <path d="M450,182 L450,198 M442,190 L458,190" stroke="#C9A227" strokeWidth="1.8" style={{ animation: "l573-fade .3s .6s ease both" }} />
            </g>
          )}

          {/* drag ghosts */}
          {dragging === "roof" && ghost && (
            <g opacity="0.85">
              <path
                d={`M${ghost.x},${ghost.y - 20.5} L${ghost.x + 55},${ghost.y + 20.5} L${ghost.x - 55},${ghost.y + 20.5} Z`}
                fill="#EF8A6B"
                stroke="#C65F4B"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>
          )}
          {dragging === "body" && ghost && (
            <g opacity="0.85">
              <rect x={ghost.x - 50} y={ghost.y - 47.5} width="100" height="95" rx="7" fill="#7CB56B" stroke="#5A944E" strokeWidth="3" />
            </g>
          )}
        </svg>
      </div>

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #6FB3A8", color: "#26403a" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "دو قطعه را روی هم بگذار تا شکل مرکب کامل شود" : "Stack the two pieces to complete the composite shape"}
        </span>
      </div>

      {/* tray piece ۱ — triangle roof */}
      {!placed.roof && (
        <button
          type="button"
          onPointerDown={(e) => startDrag("roof", e)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          disabled={frozen}
          aria-label={fa ? "قطعهٔ مثلثی سقف" : "Triangle roof piece"}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(250)}%`,
            top: `${pctY(411)}%`,
            width: 120,
            height: 56,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "grab",
            touchAction: "none",
            opacity: dragging === "roof" ? 0.25 : 1,
            filter: "drop-shadow(0 3px 2px rgba(0,0,0,.3))",
            animation: hintRoof ? "l573-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <svg viewBox="0 0 120 56" width="120" height="56" aria-hidden>
            <path d="M60,12 L115,53 L5,53 Z" fill="#EF8A6B" stroke="#C65F4B" strokeWidth="3" strokeLinejoin="round" />
            <path d="M60,20 L82,42" stroke="rgba(255,255,255,.4)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="88" cy="40" r="10" fill="#FFF3CD" stroke="#C9A227" strokeWidth="2" />
            <text x="88" y="44" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#6d5c00">
              {num(1, fa ? "fa" : "en")}
            </text>
          </svg>
        </button>
      )}

      {/* tray piece ۲ — square body */}
      {!placed.body && (
        <button
          type="button"
          onPointerDown={(e) => startDrag("body", e)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          disabled={frozen}
          aria-label={fa ? "قطعهٔ مربعی بدنه" : "Square body piece"}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(650)}%`,
            top: `${pctY(388)}%`,
            width: 108,
            height: 103,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "grab",
            touchAction: "none",
            opacity: dragging === "body" ? 0.25 : 1,
            filter: "drop-shadow(0 3px 2px rgba(0,0,0,.3))",
            animation: hintBody ? "l573-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <svg viewBox="0 0 108 103" width="108" height="103" aria-hidden>
            <rect x="4" y="4" width="100" height="95" rx="7" fill="#7CB56B" stroke="#5A944E" strokeWidth="3" />
            <path d="M14,16 L14,60" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="86" cy="88" r="10" fill="#FFF3CD" stroke="#C9A227" strokeWidth="2" />
            <text x="86" y="92" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#6d5c00">
              {num(2, fa ? "fa" : "en")}
            </text>
          </svg>
        </button>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9E4E8]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "دو شکل ساده به یک شکل مرکب تبدیل شدند!"
              : "Two simple shapes became one composite shape!"
            : fa
              ? "قطعه‌ها را بکش و در جای درست بگذار."
              : "Drag each piece and drop it in its right spot."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "خانهٔ دو تکه‌ای کامل شد!" : "The two-piece house is complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#16332F" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
