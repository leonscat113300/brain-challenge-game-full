"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 504 — The Cup Swap («لیوان‌های جابه‌جا»). World 53: a cozy      */
/* kitchen shelf with two wooden coasters. A full cup (teal water       */
/* visible inside) rests on the left coaster, an empty cup on the       */
/* right. Both cups are draggable; the water must never spill: while    */
/* the FULL cup is being dragged a requestAnimationFrame poll measures  */
/* its per-frame movement, and two consecutive frames faster than       */
/* 26px make the water jump out — droplets fall (l504-drop), a stain    */
/* flashes on the counter, the full cup eases back to its coaster and   */
/* a mistake is reported. Dropping a cup over the OTHER free coaster    */
/* moves it there; once each cup sits on the opposite coaster from      */
/* where it started both cups hop, sfx.cheer → winSequence 700ms later. */
/* Mechanic: No-Spill Cup Swap Drag (easy).                             */
/* SCENE: bg #F3EDE0; coasters (300,318) & (600,318) w18%; cups w13%;   */
/* hanging mugs, plant (840,120), counter + tiles at the bottom.        */
/* hintPulse: 1→glow both cups; 2→glow both target coasters;            */
/* 3→strong glow the full cup + its target coaster.                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

type Side = "left" | "right";
const COASTERS: { x: number; y: number }[] = [
  { x: 300, y: 318 },
  { x: 600, y: 318 },
];
const START: Side[] = ["left", "right"];
const cupSlot = (side: Side, c: number, slots: Side[]) => {
  let x = side === "left" ? 300 : 600;
  if (slots[0] === slots[1]) x += c === 0 ? -36 : 36; /* both cups share a coaster → sit side by side */
  return { x, y: 252 };
};

/* cute flat tumbler; `full` shows the teal water block */
function CupArt({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 130 160" className="block h-full w-full" aria-hidden>
      <path d="M 30 34 L 36 138 Q 37 148 47 148 L 83 148 Q 93 148 94 138 L 100 34 Z" fill="rgba(255,255,255,.88)" stroke="#8D6E63" strokeWidth="6" strokeLinejoin="round" />
      {full && (
        <>
          <clipPath id="l504-water">
            <path d="M 35 60 L 40 134 Q 41 142 49 142 L 81 142 Q 89 142 90 134 L 95 60 Z" />
          </clipPath>
          <rect x="30" y="62" width="70" height="84" fill="#4DB6AC" clipPath="url(#l504-water)" />
          <path d="M 38 66 Q 52 74 65 66 Q 78 58 92 66" stroke="#2E7D71" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      <path d="M 44 48 L 48 118" stroke="rgba(255,255,255,.85)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="55" cy="96" r="3.4" fill="#3B2E2A" />
      <circle cx="75" cy="96" r="3.4" fill="#3B2E2A" />
      <path d="M 58 104 Q 65 110 72 104" stroke="#3B2E2A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="65" cy="34" rx="35" ry="9" fill="#FFF8EC" stroke="#8D6E63" strokeWidth="5" />
    </svg>
  );
}

export default function Level504({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [slotOf, setSlotOf] = useState<Side[]>(() => (solved ? ["right", "left"] : START));
  const [hop, setHop] = useState(false);
  const [stain, setStain] = useState(false);
  const [spillToken, setSpillToken] = useState(0);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const progressHalf = useRef(false);
  const spilledRef = useRef(false);
  const cupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const coasterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;
  const busy = frozen || hop;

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

  /* spill: droplets + stain + mistake; the full cup eases back home */
  function doSpill() {
    spilledRef.current = true;
    drag0.reset();
    setSpillToken((t) => t + 1);
    setStain(true);
    timers.current.push(window.setTimeout(() => setStain(false), 1700));
    wrong({ fa: "آب ریخت! آرام‌تر لیوان را ببر.", en: "You spilled the water! Move the cup more gently." });
  }

  /* drop resolution shared by both cups */
  function handleDrop(c: number, d: { everMoved: boolean }) {
    if (winRef.current || busy) return;
    if (!d.everMoved) return;
    if (spilledRef.current) {
      spilledRef.current = false;
      return;
    }
    for (let k = 0; k < 2; k++) {
      if (!overElement(cupRefs.current[c], coasterRefs.current[k], 30)) continue;
      const side: Side = k === 0 ? "left" : "right";
      const ns: Side[] = [...slotOf];
      ns[c] = side;
      setSlotOf(ns);
      sfx.pop();
      if (side !== START[c] && !progressHalf.current) {
        progressHalf.current = true;
        onProgress(0.5);
      }
      if (ns[0] === "right" && ns[1] === "left") {
        setHop(true);
        sfx.cheer();
        timers.current.push(window.setTimeout(() => winSequence(), 700));
      }
      return;
    }
    /* dropped elsewhere → ease back, no mistake */
  }

  const drag0 = useDragMove((d, api) => {
    api.reset();
    handleDrop(0, d);
  });
  const drag1 = useDragMove((d, api) => {
    api.reset();
    handleDrop(1, d);
  });
  const drags = [drag0, drag1];

  /* per-frame spill detector, only while the FULL cup is dragged */
  useEffect(() => {
    if (!drag0.dragging || frozen || hop) return;
    let last = { x: -1, y: -1 };
    let fast = 0;
    let alive = true;
    const step = () => {
      if (!alive) return;
      if (spilledRef.current) {
        drag0.reset(); /* keep the guilty cup pinned at home */
      } else {
        const el = cupRefs.current[0];
        if (el) {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          if (last.x >= 0) {
            const dd = Math.hypot(cx - last.x, cy - last.y);
            if (dd > 26) {
              fast += 1;
              if (fast >= 2) {
                doSpill();
                return;
              }
            } else {
              fast = 0;
            }
          }
          last = { x: cx, y: cy };
        }
      }
      timers.current.push(window.requestAnimationFrame(step));
    };
    timers.current.push(window.requestAnimationFrame(step));
    return () => {
      alive = false;
    };
  }, [drag0.dragging, frozen, hop]);

  function cupHintAnim(c: number): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 1) return `l504-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3 && c === 0) return "l504-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  function coasterHintAnim(k: number): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 2) return `l504-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3 && k === 1) return "l504-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  return (
    <Scene bg="#F3EDE0">
      <style>{`
        @keyframes l504-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l504-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l504-hop { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-14px); } 70% { transform: translateY(0); } }
        @keyframes l504-drop { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(60px); opacity: .15; } }
        @keyframes l504-stain { 0% { opacity: 0; } 25% { opacity: .55; } 100% { opacity: 0; } }
      `}</style>

      {/* kitchen scenery: hanging mugs, plant, counter + tiles */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F3EDE0" stroke="#B49B72" strokeWidth="7" />
          {/* hanging mugs */}
          <path d="M 150 18 L 150 42" stroke="#8A7550" strokeWidth="4" strokeLinecap="round" />
          <rect x="128" y="42" width="44" height="40" rx="8" fill="#CE93D8" stroke="#8E5BA6" strokeWidth="4" />
          <path d="M 172 52 Q 188 62 172 74" stroke="#8E5BA6" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M 740 18 L 740 42" stroke="#8A7550" strokeWidth="4" strokeLinecap="round" />
          <rect x="718" y="42" width="44" height="40" rx="8" fill="#90CAF9" stroke="#5C86B8" strokeWidth="4" />
          <path d="M 718 52 Q 702 62 718 74" stroke="#5C86B8" strokeWidth="5" fill="none" strokeLinecap="round" />
          {/* plant */}
          <ellipse cx="828" cy="112" rx="10" ry="20" fill="#7CB56B" stroke="#4E7D64" strokeWidth="3" transform="rotate(-24 828 112)" />
          <ellipse cx="854" cy="112" rx="10" ry="20" fill="#7CB56B" stroke="#4E7D64" strokeWidth="3" transform="rotate(24 854 112)" />
          <ellipse cx="841" cy="104" rx="9" ry="22" fill="#4E7D64" stroke="#3E6653" strokeWidth="3" />
          <path d="M 820 132 L 862 132 L 854 160 L 828 160 Z" fill="#C25E8A" stroke="#8E4468" strokeWidth="4" strokeLinejoin="round" />
          {/* counter */}
          <path d="M 10 340 L 890 340 L 890 424 Q 890 450 864 450 L 36 450 Q 10 450 10 424 Z" fill="#E3D6BD" stroke="#B49B72" strokeWidth="4" />
          <rect x="12" y="340" width="876" height="10" rx="5" fill="#C9B48E" />
          {/* tiles */}
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={`tl${i}`} x={18 + i * 62.4} y="360" width="56" height="42" rx="8" fill={i % 2 ? "#EFE7D6" : "#E6DBC2"} stroke="#D8C9A8" strokeWidth="2" />
          ))}
        </svg>
      </div>

      {/* wooden coasters (drop targets) */}
      {COASTERS.map((p, k) => (
        <div
          key={`co${k}`}
          ref={(el) => {
            coasterRefs.current[k] = el;
          }}
          aria-label={fa ? (k === 0 ? "بشقابِ چپ" : "بشقابِ راست") : k === 0 ? "left coaster" : "right coaster"}
          style={{
            position: "absolute",
            left: `${pctX(p.x)}%`,
            top: `${pctY(p.y)}%`,
            width: "18%",
            minWidth: 130,
            aspectRatio: "200 / 54",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            background: "#A98B62",
            border: "4px solid #8A7550",
            borderRadius: 999,
            animation: coasterHintAnim(k),
          }}
        >
          <div className="absolute" style={{ left: "8%", right: "8%", top: "24%", bottom: "24%", borderRadius: 999, background: "#8F7248" }} />
        </div>
      ))}

      {/* the two cups */}
      {[0, 1].map((c) => {
        const dg = drags[c];
        const isDrag = dg.dragging && !busy;
        const pos = cupSlot(slotOf[c], c, slotOf);
        return (
          <div
            key={`cup${c}`}
            ref={(el) => {
              cupRefs.current[c] = el;
            }}
            role="button"
            aria-label={fa ? `لیوان ${num(c + 1)} — ${c === 0 ? "پُر" : "خالی"}` : `cup ${c + 1} — ${c === 0 ? "full" : "empty"}`}
            {...(busy ? {} : dg.bind)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "13%",
              minWidth: 96,
              aspectRatio: "130 / 160",
              transform: isDrag ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))` : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : 20,
              cursor: busy ? "default" : isDrag ? "grabbing" : "grab",
              transition: isDrag ? "none" : "transform .4s ease",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))",
              animation: cupHintAnim(c),
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: hop ? `l504-hop .55s ease ${(c * 0.1).toFixed(2)}s 3` : undefined }}>
              <CupArt full={c === 0} />
            </div>
          </div>
        );
      })}

      {/* droplets when the full cup spills */}
      {spillToken > 0 && (
        <svg key={`dr${spillToken}`} viewBox="0 0 140 100" className="pointer-events-none absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(338)}%`, width: "14%", minWidth: 96, aspectRatio: "140 / 100", transform: "translate(-50%, -50%)", zIndex: 34 }} aria-hidden>
          {[25, 70, 115].map((dx, i) => (
            <circle
              key={`dp${i}`}
              cx={dx}
              cy="10"
              r="8"
              fill="#4DB6AC"
              stroke="#2E7D71"
              strokeWidth="3"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l504-drop .8s ease ${(i * 0.08).toFixed(2)}s forwards` }}
            />
          ))}
        </svg>
      )}

      {/* fleeting water stain on the counter */}
      {stain && (
        <svg viewBox="0 0 200 60" className="pointer-events-none absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(368)}%`, width: "16%", minWidth: 120, aspectRatio: "200 / 60", transform: "translate(-50%, -50%)", zIndex: 13, animation: "l504-stain 1.7s ease forwards" }} aria-hidden>
          <ellipse cx="100" cy="30" rx="88" ry="16" fill="rgba(77,182,172,.5)" stroke="#2E7D71" strokeWidth="3" />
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
              ? "بدون ریختن حتی یک قطره، جابه‌جا شدند!"
              : "Swapped without spilling a single drop!"
            : fa
              ? "یک لیوان پر و یک لیوان خالی داریم؛ بدون ریختن آب آن‌ها را جابه‌جا کن."
              : "One full cup, one empty cup — swap them without spilling the water."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5C4636", border: "3px solid #8A7550", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عالی! هیچ آبی ریخته نشد!" : "No water spilled at all!"}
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
