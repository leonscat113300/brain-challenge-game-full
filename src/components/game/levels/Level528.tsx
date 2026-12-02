"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 528 — Fill First («ظرف زودپرکن»). DOCX:                       */
/* «کدام ظرف زودتر پر می‌شود؟» — follow the water path; some valves    */
/* are closed.                                                        */
/* Mechanic: Valve-Trace Flow Pick (special). Mind Lab.               */
/* SCENE: water tank top-left (120,110) with a tap; pipe network:     */
/*   main: (120,150)→(400,150) → junction J1 (400,150)                 */
/*   branch DOWN from J1: (400,150)→(400,240) → junction J2 (400,240)  */
/*     valve V2 (CLOSED) on it → dead end                              */
/*   main continues: (400,150)→(620,150) → junction J3 (620,150)       */
/*     valve V1 (CLOSED) on the main AFTER J1                          */
/*   branch DOWN from J3: (620,150)→(620,250) valve V3 (OPEN) →        */
/*     (620,250)→(720,250)→ down → container C (720,320)               */
/*   container A sits under the main end (740,150); container B under  */
/*   J2 dead end (400,300).                                            */
/* The straight-looking main leads to A but valve V1 blocks it; the    */
/* only OPEN route reaches C.                                          */
/* INTERACTION: tap the container believed to fill first. Correct (C)  */
/* → tap opens, water animates along the open path, C fills → win.     */
/* Wrong (A/B) → water animates and STOPS at the closed valve +        */
/* mistake.                                                            */
/* hintPulse: the valves region until correct answer.                  */
/* DIFFERS from L522 (walker counts grid cells): live water-flow       */
/* reveal with closed valves — new mechanism.                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const ANSWER = "C";
/* container tap targets */
const CONTAINERS: Record<string, { x: number; y: number; label: string }> = {
  A: { x: 740, y: 165, label: "A" },
  B: { x: 400, y: 330, label: "B" },
  C: { x: 740, y: 330, label: "C" },
};
/* water route when the answer is chosen (only the open branch) */
const FLOW: [number, number][] = [
  [130, 150],
  [400, 150],
  [400, 240],
  [400, 300],
];

export default function Level528({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [picked, setPicked] = useState<string | null>(null);
  const [flowTo, setFlowTo] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [fillC, setFillC] = useState(() => solved);
  const triedRef = useRef(solved);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2300));
    onMistake(msg);
  }

  function win() {
    setFillC(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 2200));
  }

  function pick(k: string) {
    if (solved || celebrate || picked) return;
    if (!triedRef.current) {
      triedRef.current = true;
      onProgress(0.5);
    }
    setPicked(k);
    /* animate water along the trunk at least */
    setFlowTo(k);
    sfx.whoosh();
    if (k === ANSWER) {
      timers.current.push(window.setTimeout(() => win(), 1600));
    } else {
      timers.current.push(
        window.setTimeout(() => {
          setPicked(null);
          setFlowTo(null);
          wrong({
            fa: k === "A" ? "شیر مسیر اصلی بسته است؛ آب نمی‌رسد!" : "مسیر این ظرف بسته است!",
            en: k === "A" ? "The main valve is closed; water never gets there!" : "That container's path is blocked!",
          });
        }, 1700)
      );
    }
  }

  const frozen = solved || celebrate;
  const hlValves = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l528-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l528-flow { from { stroke-dashoffset: 260; } to { stroke-dashoffset: 0; } }
        @keyframes l528-fill { from { transform: scaleY(0); } to { transform: scaleY(1); } }
      `}</style>

      {/* pipes + tank backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* tank */}
          <path d="M 60 70 L 190 70 L 190 190 L 60 190 Z" fill="#DCE9F2" stroke="#6E8898" strokeWidth="5" />
          <path d="M 66 120 L 184 120 L 184 184 L 66 184 Z" fill="#8FC7E8" />
          <rect x="108" y="40" width="34" height="34" rx="6" fill="#6E8898" />
          {/* main pipes (copper) */}
          <line x1="130" y1="150" x2="400" y2="150" stroke="#C77B3B" strokeWidth="10" strokeLinecap="round" />
          <line x1="400" y1="150" x2="400" y2="300" stroke="#C77B3B" strokeWidth="10" strokeLinecap="round" />
          <line x1="400" y1="150" x2="740" y2="150" stroke="#C77B3B" strokeWidth="10" strokeLinecap="round" />
          <line x1="620" y1="150" x2="620" y2="300" stroke="#C77B3B" strokeWidth="10" strokeLinecap="round" />
          <line x1="620" y1="300" x2="740" y2="300" stroke="#C77B3B" strokeWidth="10" strokeLinecap="round" />
          {/* animated water on the open route (J1 down to B-end? no — to C via J3) */}
          {flowTo && (
            <>
              <line x1="130" y1="150" x2="400" y2="150" stroke="#8FC7E8" strokeWidth="6" strokeLinecap="round" strokeDasharray="18 14" style={{ animation: "l528-flow 1s linear both" }} />
              {flowTo === ANSWER ? (
                <>
                  <line x1="400" y1="150" x2="620" y2="150" stroke="#8FC7E8" strokeWidth="6" strokeDasharray="18 14" style={{ animation: "l528-flow 1s linear .5s both" }} />
                  <line x1="620" y1="150" x2="620" y2="300" stroke="#8FC7E8" strokeWidth="6" strokeDasharray="18 14" style={{ animation: "l528-flow 1s linear 1s both" }} />
                  <line x1="620" y1="300" x2="740" y2="300" stroke="#8FC7E8" strokeWidth="6" strokeDasharray="18 14" style={{ animation: "l528-flow .8s linear 1.6s both" }} />
                </>
              ) : (
                /* water stops at the closed valve: short stub then nothing */
                <line x1={flowTo === "A" ? "560" : "400"} y1={flowTo === "A" ? "150" : "220"} x2={flowTo === "A" ? "596" : "400"} y2={flowTo === "A" ? "150" : "240"} stroke="#8FC7E8" strokeWidth="6" strokeDasharray="14 10" style={{ animation: "l528-flow .7s linear both" }} />
              )}
            </>
          )}
          {/* valves: red = closed, green = open */}
          <g style={hlValves ? { animation: "l528-hint 1.1s ease-in-out infinite" } : undefined}>
            <circle cx="400" cy="210" r="16" fill="#E57373" stroke="#B23A48" strokeWidth="4" />
            <line x1="390" y1="210" x2="410" y2="210" stroke="#FFFDF5" strokeWidth="4" />
            <circle cx="560" cy="150" r="16" fill="#E57373" stroke="#B23A48" strokeWidth="4" />
            <line x1="550" y1="150" x2="570" y2="150" stroke="#FFFDF5" strokeWidth="4" />
            <circle cx="620" cy="210" r="16" fill="#7CB56B" stroke="#2E7D32" strokeWidth="4" />
            <line x1="612" y1="210" x2="628" y2="210" stroke="#FFFDF5" strokeWidth="4" />
          </g>
        </svg>
      </div>

      {/* containers */}
      {Object.entries(CONTAINERS).map(([k, c]) => {
        const filling = flowTo === k;
        const filled = k === ANSWER && fillC;
        return (
          <button
            key={k}
            type="button"
            onClick={() => pick(k)}
            disabled={frozen || !!picked}
            aria-label={fa ? `ظرف ${k}` : `container ${k}`}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(c.x)}%`,
              top: `${pctY(c.y + 22)}%`,
              width: "12%",
              minWidth: 56,
              aspectRatio: "1 / 1.05",
              transform: "translate(-50%, -50%)",
              zIndex: 18,
              cursor: frozen || !!picked ? "default" : "pointer",
            }}
          >
            <svg viewBox="0 0 80 84" className="block h-full w-full" aria-hidden>
              <rect x="6" y="8" width="68" height="70" rx="10" fill="#FFFDF5" stroke={filled ? "#7CB56B" : "#8C9BB0"} strokeWidth={filled ? 5 : 4} />
              {filling && (
                <rect x="10" y={filled ? 12 : 60} width="60" height={filled ? 62 : 14} rx="6" fill="#8FC7E8" style={{ transformBox: "fill-box", transformOrigin: "bottom", animation: filled ? "l528-fill 1s ease 1.9s both" : undefined }} />
              )}
              <text x="40" y="76" textAnchor="middle" fontSize="18" fontWeight={900} fill="#5D4037">
                {c.label}
              </text>
            </svg>
          </button>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "8.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام ظرف زودتر پر می‌شود؟ روی آن بزن!" : "Which container fills first? Tap it!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "فقط شیر سبز باز بود؛ ظرف C زودتر پر شد!"
              : "Only the green valve was open; container C filled first!"
            : fa
              ? "مسیر آب و شیرها را دنبال کن؛ بعضی شیرها بسته‌اند."
              : "Trace the pipes and valves; some valves are closed."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `ظرف ${"C"} برنده شد!` : "Container C wins!"}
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
