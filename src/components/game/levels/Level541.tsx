"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 541 — The Three Views («سه نما»). DOCX:                         */
/* «یک مکعب را از روبه‌رو، بالا و کنار می‌بینیم؛ شکل واقعی را پیدا کن.»  */
/* Solution: the L-shaped block (3 unit cubes) matches front L, top     */
/* 1x2 row and side 1x2 column at once.                                 */
/* Mechanic: Orthographic-View Match (special). Trap Hall.              */
/* SCENE: three labeled view frames (front L, top row, side column) on  */
/* the left; four candidate cards on the right, each holding a small    */
/* isometric shape: a lone cube, the L-block, a flat slab, a tower.     */
/* INTERACTION: tap a candidate — its silhouette is stamped against the */
/* three frames: ✓ on matching views, ✗ on failing ones. Only the       */
/* L-block matches all three. Wrong pick = mistake.                     */
/* WIN: all ✓ → banner «شکل L!» + confetti. hintPulse: the frames.      */
/* DIFFERS from L518 exploded cube hunt: orthographic projection logic  */
/* — new mechanism.                                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const FRAME_X = [115, 240, 365];
const FRAME_Y = 195;
const CARD_X = [520, 624, 728, 832];
const CARD_Y = 195;
const VIEW_KEYS = ["front", "top", "side"] as const;
type ViewKey = (typeof VIEW_KEYS)[number];

/* which views fail per candidate (1 = the L-block, correct) */
const FAIL_MAP: Record<number, ViewKey[]> = {
  0: ["front", "top", "side"],
  1: [],
  2: ["front", "side"],
  3: ["front", "top"],
};

function IsoCube({ X, Y }: { X: number; Y: number }) {
  return (
    <g>
      <path d={`M ${X - 16} ${Y - 10} L ${X} ${Y - 18} L ${X + 16} ${Y - 10} L ${X} ${Y - 2} Z`} fill="#9FE0A8" stroke="#1B5E20" strokeWidth="2.6" />
      <path d={`M ${X - 16} ${Y - 10} L ${X} ${Y - 2} L ${X} ${Y + 16} L ${X - 16} ${Y + 8} Z`} fill="#4E9E5C" stroke="#1B5E20" strokeWidth="2.6" />
      <path d={`M ${X + 16} ${Y - 10} L ${X} ${Y - 2} L ${X} ${Y + 16} L ${X + 16} ${Y + 8} Z`} fill="#2E7D32" stroke="#1B5E20" strokeWidth="2.6" />
    </g>
  );
}

/* iso projection: X = 50 + (x - z)*16 ; Y = 62 + (x + z)*8 - y*20 */
function CandidateShape({ idx }: { idx: number }) {
  if (idx === 0) return <IsoCube X={50} Y={62} />;
  if (idx === 1)
    return (
      <g>
        <IsoCube X={50} Y={42} />
        <IsoCube X={50} Y={62} />
        <IsoCube X={66} Y={70} />
      </g>
    );
  if (idx === 2)
    return (
      <g>
        <IsoCube X={50} Y={62} />
        <IsoCube X={66} Y={70} />
      </g>
    );
  return (
    <g>
      <IsoCube X={50} Y={42} />
      <IsoCube X={50} Y={62} />
    </g>
  );
}

/* silhouettes inside the three target frames */
function FrameArt({ view }: { view: ViewKey }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {view === "front" && (
        <>
          <path d="M 18 18 L 50 18 L 50 50 L 82 50 L 82 82 L 18 82 Z" fill="#E3F4E4" stroke="#1B5E20" strokeWidth="5" />
          <line x1="50" y1="50" x2="50" y2="82" stroke="#7BAF80" strokeWidth="3" />
          <line x1="50" y1="50" x2="18" y2="50" stroke="#7BAF80" strokeWidth="3" />
        </>
      )}
      {view === "top" && (
        <>
          <rect x="18" y="34" width="64" height="32" fill="#E3F4E4" stroke="#1B5E20" strokeWidth="5" />
          <line x1="50" y1="34" x2="50" y2="66" stroke="#7BAF80" strokeWidth="3" />
        </>
      )}
      {view === "side" && (
        <>
          <rect x="34" y="18" width="32" height="64" fill="#E3F4E4" stroke="#1B5E20" strokeWidth="5" />
          <line x1="34" y1="50" x2="66" y2="50" stroke="#7BAF80" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

export default function Level541({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [sel, setSel] = useState<number | null>(() => (solved ? 1 : null));
  const [stamps, setStamps] = useState<{ front: boolean; top: boolean; side: boolean } | null>(() =>
    solved ? { front: true, top: true, side: true } : null
  );
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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

  function tapCard(i: number) {
    if (solved || celebrate) return;
    setSel(i);
    sfx.tick();
    if (i === 1) {
      setStamps({ front: true, top: true, side: true });
      sfx.pop();
      if (!solved) onProgress(0.6);
      timers.current.push(window.setTimeout(() => win(), 700));
    } else {
      const fails: Record<ViewKey, boolean> = { front: false, top: false, side: false };
      FAIL_MAP[i].forEach((k) => (fails[k] = true));
      setStamps(fails);
      wrong({
        fa: "این شکل هر سه نما را نمی‌سازد؛ استمپ‌های ✗ را ببین.",
        en: "This shape fails some views — check the ✗ stamps.",
      });
      timers.current.push(
        window.setTimeout(() => {
          setSel(null);
          setStamps(null);
        }, 1400)
      );
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const LABELS: Record<ViewKey, { fa: string; en: string }> = {
    front: { fa: "روبه‌رو", en: "Front" },
    top: { fa: "بالا", en: "Top" },
    side: { fa: "کنار", en: "Side" },
  };

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l541-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l541-stamp { 0% { transform: translate(-50%, -50%) scale(1.8); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        @keyframes l541-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* divider */}
          <line x1="470" y1="60" x2="470" y2="400" stroke="#B5CFB8" strokeWidth="4" strokeDasharray="10 8" />
        </svg>
      </div>

      {/* three target frames */}
      {VIEW_KEYS.map((v, i) => (
        <div key={`fr${v}`} className="absolute" style={{ left: `${pctX(FRAME_X[i])}%`, top: `${pctY(FRAME_Y)}%`, transform: "translate(-50%, -50%)", zIndex: 16, animation: hl ? "l541-hint 1.1s ease-in-out infinite" : undefined }}>
          <div className="rounded-2xl" style={{ width: 64, height: 64, background: "#F9FCF7", border: "3px solid #1B5E20" }}>
            <FrameArt view={v} />
          </div>
          <div className="pointer-events-none absolute" style={{ left: "50%", top: "112%", transform: "translate(-50%, -50%)" }} aria-hidden>
            <span className="block whitespace-nowrap rounded-full px-2 py-0.5 text-[8.5px] font-black" style={{ background: "#FFFDF5", border: "2px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? LABELS[v].fa : LABELS[v].en}
            </span>
          </div>
          {/* stamp */}
          {stamps && (
            <div className="pointer-events-none absolute" style={{ left: "86%", top: "-4%", transform: "translate(-50%, -50%)", animation: "l541-stamp .3s ease both", zIndex: 20 }} aria-hidden>
              <div className="grid h-6 w-6 place-items-center rounded-full" style={{ background: stamps[v] ? "#FDECEA" : "#E3F4E4", border: `2.5px solid ${stamps[v] ? "#C0392B" : "#2E7D32"}` }}>
                <span className="text-[12px] font-black" style={{ color: stamps[v] ? "#C0392B" : "#2E7D32" }}>
                  {stamps[v] ? "✗" : "✓"}
                </span>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* candidate cards */}
      {CARD_X.map((cx, i) => {
        const isSel = sel === i;
        const isWin = celebrate && i === 1;
        return (
          <button
            key={`card${i}`}
            type="button"
            onClick={() => tapCard(i)}
            disabled={frozen}
            aria-label={fa ? `شکل ${num(i + 1, "fa")}` : `shape ${i + 1}`}
            className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-95"
            style={{
              left: `${pctX(cx)}%`,
              top: `${pctY(CARD_Y)}%`,
              width: 48,
              height: 48,
              transform: "translate(-50%, -50%)",
              background: isWin ? "#E3F4E4" : isSel ? "#FFF8E1" : "#F9FCF7",
              border: `3px solid ${isWin ? "#2E7D32" : isSel ? "#C9A227" : "#7BAF80"}`,
              zIndex: 16,
              cursor: frozen ? "default" : "pointer",
              animation: isWin ? "l541-glow 1.3s ease-in-out infinite" : undefined,
            }}
          >
            <svg viewBox="0 0 100 100" className="block h-full w-full">
              <CandidateShape idx={i} />
            </svg>
            {celebrate && i === 1 && (
              <div className="absolute" style={{ left: "50%", top: "116%", transform: "translate(-50%, -50%)" }} aria-hidden>
                <span className="block whitespace-nowrap rounded-full px-2 py-0.5 text-[8.5px] font-black" style={{ background: "#FFD154", border: "2px solid #C9A227", color: "#5d4700" }} dir={fa ? "rtl" : "ltr"}>
                  {fa ? "شکل L" : "the L!"}
                </span>
              </div>
            )}
          </button>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "4.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام شکل هر سه نما را می‌سازد؟" : "Which shape builds all three views?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "88%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "شکل L با سه مکعب، هر سه نما را هم‌زمان می‌سازد!"
              : "The L-block of three cubes matches every view!"
            : fa
              ? "روی هر شکل بزن تا نماها استمپ بخورند."
              : "Tap a shape to stamp it against the views."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "شکل L پیدا شد!" : "Found the L-block!"}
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
