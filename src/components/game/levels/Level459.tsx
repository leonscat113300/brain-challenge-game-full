"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — Tangled Shadows («سایه‌های گره‌خورده»). DOCX:                */
/* «دو سایه با هم برخورد کرده‌اند؛ آن‌ها را جدا کن.» — drag the floor    */
/* torch sideways so the two characters' shadows splay apart.          */
/* Mechanic: Torch-Drag Shadow Split (easy).                           */
/* SCENE: two cute characters close together (400,250)/(500,250)       */
/* w 12%. A draggable torch on a small cart (default 450, y 390,       */
/* w 11%), constrained to x 130..770 with y fixed. Two long floor      */
/* shadows drawn in the full-field SVG point outward from under the    */
/* characters; torchX drives their tips: centered → merged blob, at    */
/* either edge → splayed apart. Gap indicator at (830,250): slim       */
/* track whose fill grows with gap; green when gap ≥ 260.              */
/* INTERACTION: drag torch (useDragMove, x only). Crossing threshold → */
/* sfx.unlock once, indicator green, tag «جدا شدند!»; auto-win after   */
/* 600ms: shadows pulse, badge + confetti → win.                       */
/* MISTAKE PATHS: tapping a character (rate-limited).                  */
/* hintPulse: highlight the torch until it has been dragged.           */
/* KEY LAYOUT: characters (400,250)/(500,250) w 12%; torch (450,390)   */
/* w 11%; shadows SVG; indicator (830,250).                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const TORCH_MIN = 130;
const TORCH_MAX = 770;
const GAP_GOAL = 260;

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute flat character (circle head + rounded body) with recolorable outfit */
function CharArt({ shirt, hair }: { shirt: string; hair: string }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="44" r="28" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 28 38 Q 34 12 58 16 Q 78 20 80 36 Q 66 26 52 28 Q 38 30 28 38 Z" fill={hair} />
      <circle cx="46" cy="46" r="3" fill="#4E342E" />
      <circle cx="64" cy="46" r="3" fill="#4E342E" />
      <path d="M 47 58 Q 55 51 63 58" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      <rect x="34" y="74" width="42" height="52" rx="14" fill={shirt} stroke="#00000022" strokeWidth="2" />
      <circle cx="26" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="84" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <rect x="40" y="126" width="12" height="16" rx="5" fill="#5D4037" />
      <rect x="58" y="126" width="12" height="16" rx="5" fill="#5D4037" />
    </svg>
  );
}

/* cute flat torch on a small cart */
function TorchArt() {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* glow */}
      <circle cx="50" cy="26" r="22" fill="#FFD154" opacity="0.25" />
      {/* flame */}
      <g style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l459-flame .55s ease-in-out infinite alternate" }}>
        <path d="M 50 6 Q 62 20 58 32 Q 56 40 50 40 Q 44 40 42 32 Q 38 20 50 6 Z" fill="#FFD154" stroke="#E6A93C" strokeWidth="2.5" />
        <path d="M 50 20 Q 56 27 54 33 Q 52 37 50 37 Q 48 37 46 33 Q 44 27 50 20 Z" fill="#FF9800" />
      </g>
      {/* torch cup + stick */}
      <path d="M 38 40 L 62 40 L 56 52 L 44 52 Z" fill="#B0713C" stroke="#8D5A2B" strokeWidth="3" />
      <rect x="45" y="52" width="10" height="28" rx="4" fill="#8D6E63" stroke="#6D4C41" strokeWidth="2.5" />
      {/* cart */}
      <rect x="14" y="80" width="72" height="20" rx="8" fill="#C62828" stroke="#8E1B1B" strokeWidth="3" />
      <rect x="8" y="72" width="12" height="8" rx="4" fill="#C62828" stroke="#8E1B1B" strokeWidth="2.5" />
      <circle cx="32" cy="104" r="10" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
      <circle cx="68" cy="104" r="10" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
      <circle cx="32" cy="104" r="3.5" fill="#FFCC80" />
      <circle cx="68" cy="104" r="3.5" fill="#FFCC80" />
    </svg>
  );
}

export default function Level459({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [torchBase, setTorchBase] = useState(() => (solved ? 170 : 450));
  const [dragged, setDragged] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [tagVisible, setTagVisible] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [sceneW, setSceneW] = useState(0);
  const unlockedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  /* px → viewBox-units conversion (viewBox 900 spans 96% of scene width) */
  useEffect(() => {
    const measure = () => setSceneW(sceneRef.current?.getBoundingClientRect().width || 0);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const unitPerPx = sceneW > 0 ? 937.5 / sceneW : 1.04;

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

  /* shadow geometry from torchX (live drag offset folded in; drag.x is 0 when idle) */
  const drag = useDragMove((d, api) => {
    if (d.everMoved) {
      setDragged(true);
      const nx = clamp(torchBase + d.x * unitPerPx, TORCH_MIN, TORCH_MAX);
      setTorchBase(nx);
    }
    api.reset();
  });
  const liveTorchX = clamp(torchBase + drag.x * unitPerPx, TORCH_MIN, TORCH_MAX);

  const spread = clamp(-30 + Math.max(0, Math.abs(liveTorchX - 450) - 20) * 1.7, -34, 340);
  const tipL = 400 - spread;
  const tipR = 500 + spread;
  const gap = tipR - tipL;
  const separated = gap >= GAP_GOAL;
  const fillFrac = clamp(gap / 340, 0, 1);
  const blobOpacity = clamp((10 - spread) / 40, 0, 1) * 0.5;

  /* crossing the threshold: unlock once, tag shows, then auto-win */
  useEffect(() => {
    if (!separated || solved || unlockedRef.current) return;
    unlockedRef.current = true;
    sfx.unlock();
    timers.current.push(window.setTimeout(() => setTagVisible(true), 10));
    timers.current.push(window.setTimeout(() => setCelebrate(true), 600));
    timers.current.push(window.setTimeout(() => {
      onProgress(1);
      sfx.whoosh();
    }, 600));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1200));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(window.setTimeout(() => onSolved(), 2400));
  }, [separated, solved, onProgress, onSolved]);

  const frozen = solved || celebrate;
  const hlTorch = hintPulse > 0 && !frozen && !dragged;

  function tapCharacter() {
    if (solved || celebrate) return;
    wrong({ fa: "", en: "" }); /* method-revealing message removed by request */
  }

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l459-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l459-flame { 0% { transform: scaleY(.9) scaleX(1.05); } 100% { transform: scaleY(1.12) scaleX(.92); } }
        @keyframes l459-pulse { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes l459-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* scenery, floor, shadows + gap indicator (full-field SVG) */}
      <div ref={sceneRef} className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF1F1" stroke="#E8A8A8" strokeWidth="7" />
          {(
            [
              [90, 78, 6],
              [230, 52, 5],
              [430, 66, 4],
              [640, 48, 6],
              [840, 90, 5],
              [862, 190, 4],
              [46, 170, 5],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#F4B3B3" style={{ animation: `l459-twinkle 1.7s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* stage floor */}
          <rect x="30" y="322" width="840" height="110" rx="22" fill="#F6D9D9" />
          <line x1="48" y1="322" x2="852" y2="322" stroke="#E8A8A8" strokeWidth="5" strokeLinecap="round" />

          {/* the two floor shadows (tips driven by torchX) */}
          <g style={celebrate ? { animation: "l459-pulse .8s ease-in-out infinite" } : undefined}>
            <ellipse cx={(400 + tipL) / 2} cy="334" rx={Math.max(12, Math.abs(400 - tipL) / 2 + 8)} ry="13" fill="#9C6B70" opacity="0.55" />
            <ellipse cx={(500 + tipR) / 2} cy="334" rx={Math.max(12, Math.abs(500 - tipR) / 2 + 8)} ry="13" fill="#9C6B70" opacity="0.55" />
            {blobOpacity > 0.02 && <ellipse cx="450" cy="336" rx={54 - spread * 0.3} ry="16" fill="#8D5257" opacity={blobOpacity} />}
          </g>

          {/* gap indicator track at (830,250) */}
          <rect x="816" y="168" width="28" height="164" rx="13" fill="#FFFDF5" stroke="#E08A8A" strokeWidth="4" />
          <rect
            x="822"
            y={174 + 152 * (1 - fillFrac)}
            width="16"
            height={Math.max(0, 152 * fillFrac)}
            rx="7"
            fill={separated ? "#7CB56B" : "#FFD154"}
            style={{ transition: "fill .3s ease" }}
          />
          {/* goal notch */}
          <line x1="810" y1={174 + 152 * (1 - clamp(GAP_GOAL / 340, 0, 1))} x2="850" y2={174 + 152 * (1 - clamp(GAP_GOAL / 340, 0, 1))} stroke="#7CB56B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>

      {/* «جدا شدند!» tag above the indicator */}
      {tagVisible && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(830)}%`, top: `${pctY(140)}%`, transform: "translate(-50%, -50%)", zIndex: 32, animation: "pop-in .3s ease both" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#E2F4EA", border: "3px solid #7CB56B", color: "#2E7D32", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "جدا شدند!" : "Split apart!"}
          </span>
        </div>
      )}

      {/* two close-together characters (tap = gentle mistake) */}
      {(
        [
          { x: 400, shirt: "#4F86C6", hair: "#3E2723", label: fa ? "شخصیت اول" : "first character" },
          { x: 500, shirt: "#7CB56B", hair: "#6D4C41", label: fa ? "شخصیت دوم" : "second character" },
        ] as { x: number; shirt: string; hair: string; label: string }[]
      ).map((c, ci) => (
        <button
          key={ci}
          type="button"
          aria-label={c.label}
          onClick={tapCharacter}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(c.x)}%`, top: `${pctY(250)}%`, width: "12%", minWidth: 86, aspectRatio: "110 / 150", transform: "translate(-50%, -50%)", zIndex: 14, cursor: frozen ? "default" : "pointer" }}
        >
          <CharArt shirt={c.shirt} hair={c.hair} />
        </button>
      ))}

      {/* draggable floor torch */}
      <div
        className="absolute"
        aria-label={fa ? "چراغ روی چرخ‌دستی" : "torch on a cart"}
        role="slider"
        aria-valuemin={TORCH_MIN}
        aria-valuemax={TORCH_MAX}
        aria-valuenow={Math.round(liveTorchX)}
        {...(frozen || separated ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(liveTorchX)}%`,
          top: `${pctY(390)}%`,
          width: "11%",
          minWidth: 84,
          aspectRatio: "100 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen || separated ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "left .3s ease",
          animation: hlTorch ? `l459-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 5px 8px rgba(0,0,0,.18))",
        }}
      >
        <TorchArt />
      </div>

      {/* toast bubble */}
      {toast && toast.fa && (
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
              ? "چراغ را به گوشهٔ صحنه کشیدم؛ سایه‌ها از هم جدا شدند و هر کدام به صاحبش برگشت."
              : "I dragged the lamp to the side; the shadows split apart and each returned to its owner."
            : fa
              ? "دو سایه با هم برخورد کرده‌اند؛ آن‌ها را جدا کن."
              : "Two shadows have collided; pull them apart."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C62828", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سایه‌ها جدا شدند! 🌟" : "The shadows split apart! 🌟"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${14 + i * 19}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C62828" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
