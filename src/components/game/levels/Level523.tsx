"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 523 — The Water Jugs («ظرف‌های آب»). DOCX:                    */
/* «سه ظرف با ظرفیت ۳، ۵ و ۸ لیتر داریم؛ دقیقاً ۴ لیتر آب بساز.»       */
/* Solution: 8→5, 5→3, 3→8, 5→3, 8→5, 5→3 → the 5-jug holds 4.        */
/* Mechanic: Tap-Pour Jug State Machine (special). Mind Lab.           */
/* SCENE: lab bench; three glass jugs on a shelf: 3L (300,290), 5L     */
/* (450,290), 8L (600,290). Water levels drawn per state; capacity and */
/* current liters labeled. Pour counter badge top-left.               */
/* INTERACTION: tap a jug WITH water → selected (glow); tap another    */
/* jug → pours min(source, free) with a stream animation + gurgle.     */
/* WIN: the 5-liter jug reaches exactly 4 → jugs glow, badge «۴ لیتر!» */
/* + confetti → onSolved. No fail path — wrong pours are legal, the    */
/* pour counter and hints guide the way.                               */
/* hintPulse: the 8-jug until first pour, then the 5-jug.              */
/* KEY LAYOUT: jugs x 300/450/600 y 290; stream arcs between jugs.     */
/* DIFFERS from L432 (scale drag) and every liquid level before: a     */
/* discrete tap-tap-pour state machine — new mechanism.                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const CAPS = [3, 5, 8];
const JUG_X = [300, 450, 600];
const JUG_Y = 290;
const WINS = 4; /* target in jug 5 (index 1) */

function JugArt({ cap, fill, selected }: { cap: number; fill: number; selected: boolean }) {
  const W = 84;
  const H = 120;
  const waterH = cap === 0 ? 0 : (fill / cap) * (H - 18);
  return (
    <svg viewBox="0 0 90 126" className="block h-full w-full" aria-hidden>
      {/* glass body */}
      <path d="M 3 6 L 87 6 L 80 118 Q 79 122 74 122 L 16 122 Q 11 122 10 118 Z" fill="#FFFDF5" opacity="0.85" stroke={selected ? "#7CB56B" : "#8C9BB0"} strokeWidth={selected ? 5 : 4} style={selected ? { filter: "drop-shadow(0 0 8px #7CB56B)" } : undefined} />
      {/* water */}
      {fill > 0 && (
        <path
          d={`M ${10} ${122 - waterH} L ${80} ${122 - waterH} L ${76 + (cap === 8 ? -1 : 0)} 118 L ${14} 118 Z`}
          fill={WINS === fill && cap === 5 ? "#7CB56B" : "#8FC7E8"}
          opacity="0.92"
        />
      )}
      {/* graduation ticks */}
      {[1, 2, 3, 4, 5, 6, 7].map((t) =>
        t <= cap ? <line key={t} x1="66" y1={118 - ((t / cap) * (H - 18))} x2="76" y2={118 - ((t / cap) * (H - 18))} stroke="#B7C6D8" strokeWidth="2" /> : null
      )}
      {/* lip */}
      <ellipse cx="45" cy="6" rx="42" ry="4.5" fill="#E8EEF5" stroke="#8C9BB0" strokeWidth="3" />
    </svg>
  );
}

export default function Level523({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [state, setState] = useState<[number, number, number]>([0, 0, 8]);
  const [sel, setSel] = useState<number | null>(null);
  const [pour, setPour] = useState<{ from: number; to: number; k: number } | null>(null);
  const [pours, setPours] = useState(() => (solved ? 6 : 0));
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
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

  function tapJug(i: number) {
    if (solved || celebrate || pour) return;
    if (sel === null) {
      if (state[i] === 0) {
        sfx.pop();
        setToast({ fa: "این ظرف خالی است؛ یکی با آب انتخاب کن.", en: "That jug is empty; pick one with water." });
        timers.current.push(window.setTimeout(() => setToast(null), 1800));
        return;
      }
      setSel(i);
      sfx.tick();
      return;
    }
    if (sel === i) {
      setSel(null);
      sfx.pop();
      return;
    }
    const amount = Math.min(state[sel], CAPS[i] - state[i]);
    if (amount === 0) {
      sfx.pop();
      setToast({
        fa: CAPS[i] === state[i] ? "مقصد پُر است!" : "ظرف مبدأ خالی است!",
        en: CAPS[i] === state[i] ? "The destination is full!" : "The source jug is empty!",
      });
      timers.current.push(window.setTimeout(() => setToast(null), 1700));
      setSel(null);
      return;
    }
    const from = sel;
    setPour({ from, to: i, k: Date.now() });
    sfx.whoosh();
    timers.current.push(
      window.setTimeout(() => {
        setState((s) => {
          const next = [...s] as [number, number, number];
          next[from] -= amount;
          next[i] += amount;
          if (next[1] === WINS) {
            timers.current.push(window.setTimeout(() => win(), 550));
          }
          return next;
        });
        setPours((p) => p + 1);
        setPour(null);
        setSel(null);
        sfx.pop();
        if (!solved && pours === 0) onProgress(0.5);
      }, 650)
    );
  }

  const frozen = solved || celebrate;
  const done = state[1] === WINS;
  const hlJug8 = hintPulse > 0 && !frozen && pours === 0;
  const hlJug5 = hintPulse > 0 && !frozen && pours > 0 && !done;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l523-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l523-stream { 0% { opacity: 0; } 30% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes l523-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
      `}</style>

      {/* lab backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* shelf */}
          <rect x="60" y="368" width="780" height="18" rx="9" fill="#C9B0C2" stroke="#9C6B8E" strokeWidth="4" />
          {/* flask doodles */}
          <path d="M 120 60 L 150 60 L 172 100 L 98 100 Z" fill="#E7D5E2" stroke="#9C6B8E" strokeWidth="3" />
          <rect x="712" y="56" width="26" height="44" rx="6" fill="#E7D5E2" stroke="#9C6B8E" strokeWidth="3" />
        </svg>
      </div>

      {/* pour counter */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(120)}%`, top: `${pctY(80)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `ریخته‌ها: ${num(pours, lang)}` : `Pours: ${pours}`}
        </span>
      </div>

      {/* stream while pouring */}
      {pour && (
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 22 }} aria-hidden>
          {(() => {
            const x1 = JUG_X[Math.min(pour.from, pour.to)] + (pour.from < pour.to ? 40 : -40);
            const x2 = JUG_X[Math.max(pour.from, pour.to)] + (pour.from < pour.to ? -40 : 40);
            return <path d={`M ${x1} 200 Q ${(x1 + x2) / 2} 150 ${x2} 210`} fill="none" stroke="#8FC7E8" strokeWidth="7" strokeLinecap="round" style={{ animation: "l523-stream .65s ease both" }} />;
          })()}
        </svg>
      )}

      {/* the three jugs */}
      {CAPS.map((cap, i) => {
        const hl = (i === 2 && hlJug8) || (i === 1 && hlJug5);
        return (
          <button
            key={`jug${i}`}
            type="button"
            onClick={() => tapJug(i)}
            disabled={frozen}
            aria-label={fa ? `ظرف ${num(cap, "fa")} لیتری` : `${cap}-liter jug`}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(JUG_X[i])}%`,
              top: `${pctY(JUG_Y)}%`,
              width: "11%",
              minWidth: 62,
              aspectRatio: "90 / 126",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              cursor: frozen ? "default" : "pointer",
              animation: hl ? `l523-hint 1.1s ease-in-out ${hintPulse}` : done ? "l523-glow 1.3s ease-in-out infinite" : undefined,
            }}
          >
            <JugArt cap={cap} fill={state[i]} selected={sel === i} />
            <span className="absolute" style={{ left: "50%", bottom: "-24%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #9C6B8E", borderRadius: 999, padding: "1px 9px", whiteSpace: "nowrap" }} aria-hidden>
              <span className="text-[11px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
                {fa ? `${num(state[i], lang)} از ${num(cap, lang)}` : `${state[i]}/${cap}`}
              </span>
            </span>
          </button>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "11%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `ظرف ۵ لیتری را دقیقاً ${num(4, lang)} لیتری کن!` : "Make the 5-liter jug hold exactly 4!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "22%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "با شش ریختن، ظرف ۵ لیتری را ۴ لیتری کردم!"
              : "After six pours, the 5-liter jug held exactly 4!"
            : fa
              ? "ظرف پر را انتخاب کن، بعد مقصد را بزن تا آب بریزد."
              : "Select a full jug, then tap a destination to pour."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(4, lang)} لیتر دقیق!` : "Exactly 4 liters!"}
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
