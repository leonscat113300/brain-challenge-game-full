"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 579 — The Mirrored Word («کلمهٔ آینه‌ای»). DOCX (579):          */
/* «یک کلمه روی آینه نوشته شده و برعکس دیده می‌شود. آن را بخوان.»       */
/* solution: «آینه را افقی برگردان تا کلمه به حالت عادی دیده شود.» —    */
/* the word «معما» is painted on a vanity mirror mirrored; the kid      */
/* swipes/drags sideways to flip the framed panel about its vertical    */
/* axis (rotateY 180°) so the word becomes readable.                    */
/* Mechanic: Mirror-Flip Word Read (easy).                              */
/* SCENE: candle-lit vanity room (#221A12 outer, #2E2417 inner frame    */
/* with #B87333 stroke): two wall candle sconces with flickering        */
/* flames + soft glows, a tiny wall clock (Persian digits) and a heart  */
/* picture on the wall, a dresser silhouette along the bottom (the      */
/* mirror stands on it), drifting dust motes.                           */
/* MIRROR PANEL (HTML, 320×230 box centered at 450,225 → left pctX(290),*/
/* top pctY(110), ~36%×~52% — NO translate centering): wrapper with     */
/* perspective 900px; inner flipper (preserve-3d) renders               */
/* rotateY(flipped ? 180 : dragAngle) with a .7s cubic-bezier ease —    */
/* transition OFF while dragging for a live feel, restored on release.  */
/* FRONT face: wooden frame (#8C5A2B, 10px, r18), glass #CFE0DC with    */
/* 2 diagonal sheen stripes, «معما» 44px #2A5C5A rendered scaleX(-1)    */
/* (mirrored) + small etched «آینه» label. BACK face (rotateY 180):     */
/* same frame/glass, «معما» normal #1F4A46 + gold underline sparkle.    */
/* GESTURE: pointerdown captures the pointer (sfx.tick); pointermove    */
/* sets dragAngle = clamp(|dx|·1.15, 0..180) live (either direction,    */
/* absolute); release ≥ 90° snaps the flip to 180° → onProgress(.6)     */
/* once → after 780ms a 6-star sparkle burst around the panel           */
/* (l579-spark) + win(). Release < 90° → dragAngle eases back to 0 +    */
/* a gentle nudge toast (sfx.tick only — NO onMistake, NO fail sound;   */
/* guidance must not punish).                                           */
/* hintPulse: the mirror panel (l579-hint gold pulse).                  */
/* DIFFERS from L428 (rotated a mirror OBJECT to an angle to unflip     */
/* text) and L475 (mirror-touch reveal): a true 3D card-flip of a       */
/* framed two-face panel driven by a horizontal swipe with a live drag  */
/* angle and a 90° commit threshold.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#2A5C5A", "#8C5A2B", "#FFD154", "#CFE0DC"];

const NUDGE_MSG = { fa: "محکم‌تر بکش تا آینه برگردد!", en: "Swipe harder to turn the mirror!" };

/* sparkle burst stars, positioned in % of the mirror panel box */
const BURST_STARS = [
  { x: -7, y: 18 },
  { x: 106, y: 12 },
  { x: -6, y: 74 },
  { x: 107, y: 82 },
  { x: 22, y: -9 },
  { x: 74, y: 106 },
];
const BURST_COLORS = ["#FFD154", "#FFFFFF", "#FFE792", "#FFFFFF", "#FFD154", "#FFE792"];

/* drifting dust motes: [x, y, r] */
const MOTES: number[][] = [
  [150, 120, 2],
  [255, 300, 1.6],
  [340, 88, 2.2],
  [430, 62, 1.5],
  [520, 330, 1.8],
  [610, 108, 2],
  [700, 268, 1.6],
  [762, 180, 2.2],
];

/** Wall candle sconce (flame flickers); art is drawn around local x=0. */
function Sconce({ x, dur, gd }: { x: number; dur: number; gd: number }) {
  return (
    <g transform={`translate(${x},0)`}>
      <circle cx="0" cy="158" r="26" fill="#FFD154" style={{ animation: `l579-glow ${gd}s ease-in-out infinite` }} />
      <rect x="-7" y="172" width="14" height="30" rx="5" fill="#F5E6C8" stroke="#D9C79A" strokeWidth="2" />
      <rect x="-7" y="190" width="14" height="4" rx="2" fill="#E8D9B8" opacity="0.8" />
      <line x1="0" y1="172" x2="0" y2="167" stroke="#5C3A10" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M0,146 C7,154 8.5,161 0,167 C-8.5,161 -7,154 0,146 Z"
        fill="#FFB74D"
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: `l579-flame ${dur}s ease-in-out infinite` }}
      />
      <path d="M0,155 C3.5,159 4,162.5 0,165.5 C-4,162.5 -3.5,159 0,155 Z" fill="#FFE082" />
      <path d="M-15,208 L15,208 L9,194 L-9,194 Z" fill="#B87333" stroke="#8C5A2B" strokeWidth="2" strokeLinejoin="round" />
      <rect x="-4" y="208" width="8" height="14" fill="#8C5A2B" />
      <rect x="-9" y="220" width="18" height="12" rx="4" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="2" />
    </g>
  );
}

export default function Level579({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flipped, setFlipped] = useState(() => solved);
  const [dragging, setDragging] = useState(false);
  const [dragAngle, setDragAngle] = useState(0);
  const [sparkled, setSparkled] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string; soft?: boolean } | null>(null);
  const flippedRef = useRef(solved);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const maxAngleRef = useRef(0);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const lastNudgeRef = useRef(0);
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

  /** Gentle guidance (sub-threshold swipe): toast + tick, NO mistake counting. */
  function nudge(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastNudgeRef.current < 600) return;
    lastNudgeRef.current = now;
    sfx.tick();
    setToast({ ...msg, soft: true });
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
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

  function onPanelDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (frozen || flippedRef.current || draggingRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    startXRef.current = e.clientX;
    maxAngleRef.current = 0;
    setDragging(true);
    setDragAngle(0);
    sfx.tick();
  }

  function onPanelMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    const a = Math.min(180, Math.abs(e.clientX - startXRef.current) * 1.15);
    if (a > maxAngleRef.current) maxAngleRef.current = a;
    setDragAngle(a);
  }

  function onPanelUp() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    if (maxAngleRef.current >= 90) {
      setDragAngle(0);
      setFlipped(true);
      flippedRef.current = true;
      if (!progressRef.current) {
        progressRef.current = true;
        onProgress(0.6);
      }
      timers.current.push(
        window.setTimeout(() => {
          setSparkled(true);
          win();
        }, 780)
      );
    } else {
      setDragAngle(0); // eases back with the restored transition
      nudge(NUDGE_MSG);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const flipTransition = dragging ? "none" : "transform .7s cubic-bezier(.4,0,.2,1)";

  return (
    <Scene bg="#221A12">
      <style>{`
        @keyframes l579-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l579-flame { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.2); } }
        @keyframes l579-glow { 0%,100% { opacity: .14; } 50% { opacity: .32; } }
        @keyframes l579-mote { 0% { transform: translate(0,0); opacity: 0; } 25% { opacity: .55; } 55% { opacity: .28; } 100% { transform: translate(7px,-30px); opacity: 0; } }
        @keyframes l579-spark { 0% { transform: scale(.2); opacity: 1; } 100% { transform: scale(1.9); opacity: 0; } }
        @keyframes l579-shine { 0%,100% { opacity: .55; transform: scaleX(1); } 50% { opacity: 1; transform: scaleX(1.18); } }
      `}</style>

      {/* vanity room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2417" stroke="#B87333" strokeWidth="7" />
          {/* subtle wall panelling */}
          <line x1="40" y1="120" x2="860" y2="120" stroke="#3A2C1A" strokeWidth="2" opacity="0.5" />
          <line x1="40" y1="356" x2="860" y2="356" stroke="#3A2C1A" strokeWidth="2" opacity="0.5" />
          {/* wall clock (Persian digits) */}
          <g>
            <circle cx="200" cy="95" r="22" fill="#F5E6C8" stroke="#8C5A2B" strokeWidth="4" />
            <circle cx="200" cy="95" r="16" fill="#FFFDF5" stroke="#D9C79A" strokeWidth="1.5" />
            <text x="200" y="88" fontSize="8" fontWeight="700" fill="#8C5A2B" textAnchor="middle">{num(12, lang)}</text>
            <text x="212" y="98.5" fontSize="8" fontWeight="700" fill="#8C5A2B" textAnchor="middle">{num(3, lang)}</text>
            <text x="200" y="109" fontSize="8" fontWeight="700" fill="#8C5A2B" textAnchor="middle">{num(6, lang)}</text>
            <text x="188" y="98.5" fontSize="8" fontWeight="700" fill="#8C5A2B" textAnchor="middle">{num(9, lang)}</text>
            <line x1="200" y1="95" x2="194" y2="89" stroke="#5C3A10" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="200" y1="95" x2="208" y2="90" stroke="#5C3A10" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="200" cy="95" r="2.2" fill="#5C3A10" />
          </g>
          {/* heart picture */}
          <g>
            <rect x="682" y="76" width="40" height="38" rx="5" fill="#8C5A2B" stroke="#B87333" strokeWidth="3" />
            <rect x="688" y="82" width="28" height="26" rx="3" fill="#CFE0DC" />
            <path d="M702,101 C695,95 692,90 696,87.5 C699,85.5 702,88 702,90.5 C702,88 705,85.5 708,87.5 C712,90 709,95 702,101 Z" fill="#E57373" />
          </g>
          {/* candle sconces */}
          <Sconce x={120} dur={1.1} gd={2.2} />
          <Sconce x={780} dur={1.35} gd={2.7} />
          {/* dresser silhouette (the mirror stands on it) */}
          <g>
            <ellipse cx="450" cy="452" rx="330" ry="4" fill="rgba(0,0,0,0.35)" />
            <rect x="130" y="404" width="640" height="46" rx="9" fill="#191009" />
            <rect x="138" y="406" width="624" height="6" rx="3" fill="#2E1D0F" />
            <line x1="290" y1="414" x2="290" y2="444" stroke="#0D0805" strokeWidth="3" />
            <line x1="450" y1="414" x2="450" y2="444" stroke="#0D0805" strokeWidth="3" />
            <line x1="610" y1="414" x2="610" y2="444" stroke="#0D0805" strokeWidth="3" />
            {[210, 370, 530, 690].map((kx) => (
              <circle key={`knob${kx}`} cx={kx} cy="429" r="4.5" fill="#3A2A18" />
            ))}
          </g>
          {/* dust motes */}
          {MOTES.map(([mx, my, mr], i) => (
            <circle
              key={`mote${i}`}
              cx={mx}
              cy={my}
              r={mr}
              fill="#E3D3AC"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l579-mote ${3 + (i % 3)}s ${i * 0.45}s ease-in-out infinite` }}
            />
          ))}
        </svg>
      </div>

      {/* riddle chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #B87333", color: "#5c3a10" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "آینه را افقی برگردان تا کلمه خوانا شود" : "Flip the mirror horizontally to read the word"}
          </span>
        </div>
      )}

      {/* the framed mirror panel (HTML, flips about its vertical axis) */}
      <button
        type="button"
        disabled={frozen}
        aria-label={fa ? "آینهٔ معما؛ انگشتت را به چپ یا راست بکش تا برگردد" : "Puzzle mirror; drag left or right to flip it"}
        className="absolute block border-0 bg-transparent p-0"
        onPointerDown={onPanelDown}
        onPointerMove={onPanelMove}
        onPointerUp={onPanelUp}
        onPointerCancel={onPanelUp}
        style={{
          left: `${pctX(290)}%`,
          top: `${pctY(110)}%`,
          width: "36%",
          height: "52%",
          perspective: "900px",
          zIndex: 22,
          borderRadius: 18,
          cursor: frozen ? "default" : "grab",
          touchAction: "none",
          animation: hl ? "l579-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        {/* flipper */}
        <div
          className="relative block h-full w-full"
          style={{
            transformStyle: "preserve-3d",
            transition: flipTransition,
            transform: `rotateY(${flipped ? 180 : dragAngle}deg)`,
            willChange: "transform",
          }}
        >
          {/* FRONT face — mirrored word */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              borderRadius: 18,
              border: "10px solid #8C5A2B",
              background: "#CFE0DC",
              boxShadow: "inset 0 0 20px rgba(42,92,90,.4), 0 8px 18px rgba(0,0,0,.5)",
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: "scaleX(-1)" }}>
              <span className="font-black" style={{ fontSize: 44, color: "#2A5C5A", textShadow: "0 1px 0 rgba(255,255,255,.55)", whiteSpace: "nowrap" }} dir="rtl">
                معما
              </span>
            </div>
            {/* sheen stripes */}
            <div className="pointer-events-none absolute" style={{ top: "-20%", bottom: "-20%", width: "16%", left: "26%", transform: "rotate(16deg)", background: "rgba(255,255,255,.25)" }} />
            <div className="pointer-events-none absolute" style={{ top: "-20%", bottom: "-20%", width: "8%", left: "58%", transform: "rotate(16deg)", background: "rgba(255,255,255,.18)" }} />
            {/* etched label */}
            <span className="absolute font-bold" style={{ bottom: 8, left: 0, right: 0, margin: "0 auto", width: "fit-content", fontSize: 10, color: "#7A94A0" }} dir="rtl">
              آینه
            </span>
          </div>
          {/* BACK face — readable word */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              borderRadius: 18,
              border: "10px solid #8C5A2B",
              background: "#CFE0DC",
              boxShadow: "inset 0 0 20px rgba(42,92,90,.4), 0 8px 18px rgba(0,0,0,.5)",
            }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-black" style={{ fontSize: 44, color: "#1F4A46", textShadow: "0 1px 0 rgba(255,255,255,.55)", whiteSpace: "nowrap" }} dir="rtl">
                معما
              </span>
              <span className="block" style={{ marginTop: 6, width: 72, height: 5, borderRadius: 999, background: "linear-gradient(90deg,#FFD154,#FFE792,#FFD154)", animation: "l579-shine 1.6s ease-in-out infinite" }} />
            </div>
            {/* sheen stripes */}
            <div className="pointer-events-none absolute" style={{ top: "-20%", bottom: "-20%", width: "16%", left: "26%", transform: "rotate(16deg)", background: "rgba(255,255,255,.25)" }} />
            <div className="pointer-events-none absolute" style={{ top: "-20%", bottom: "-20%", width: "8%", left: "58%", transform: "rotate(16deg)", background: "rgba(255,255,255,.18)" }} />
          </div>
        </div>
        {/* sparkle burst around the panel after the flip */}
        {sparkled &&
          BURST_STARS.map((s, i) => (
            <svg
              key={`sp${i}`}
              viewBox="0 0 16 16"
              className="pointer-events-none absolute"
              width={16}
              height={16}
              style={{ left: `calc(${s.x}% - 8px)`, top: `calc(${s.y}% - 8px)`, animation: `l579-spark .8s ${i * 70}ms ease-out both` }}
              aria-hidden
            >
              <path d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z" fill={BURST_COLORS[i % BURST_COLORS.length]} stroke="#C9A227" strokeWidth="1.2" />
            </svg>
          ))}
      </button>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "76%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: `3px solid ${toast.soft ? "#B87333" : "#E57373"}`, borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black" style={{ color: toast.soft ? "#8C5A2B" : "#BF360C" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E3D3AC]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "هر کلمه در آینه، با یک چرخش رازش باز می‌شود."
              : "Every word in the mirror reveals its secret with one flip."
            : fa
              ? "انگشتت را روی آینه به چپ یا راست بکش."
              : "Swipe your finger left or right across the mirror."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "معما! کلمه خوانا شد" : "معما! The word is readable"}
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
