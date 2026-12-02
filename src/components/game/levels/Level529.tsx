"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 529 — The Sum Trail («دنبالهٔ جمع»). DOCX:                    */
/* «یک الگوی عددی داریم: ۱، ۱، ۲، ۳، ۵، ۸، ؟» — each number is the    */
/* sum of the two before it; 5 + 8 = 13.                              */
/* Mechanic: Two-Card Sum Machine (medium). Mind Lab.                 */
/* SCENE: pod shelf with number cards ۱ ۱ ۲ ۳ ۵ ۸ at y 200 (x 170..    */
/* 540, spacing 74) + an empty pod (620,200). A brass sum machine at  */
/* (400,330) with two trays (340,318) and (460,318) + result window.  */
/* INTERACTION: drag the ۵ and ۸ cards onto the machine's trays (any  */
/* order) → machine whirs, stamps ۱۳ into the empty pod → tap the     */
/* pod → win. A wrong card on a tray bounces back with a mistake      */
/* (after 2nd attempt a guiding toast).                               */
/* hintPulse: the 5/8 cards until both placed, then the pod.          */
/* KEY LAYOUT: cards y 200 x 170/244/318/392/466/540; pod (620,200);  */
/* machine trays (340/460, 318).                                      */
/* DIFFERS from L513 (digit tiles into pod slots) and L521 (matched   */
/* wheels): here whole NUMBER CARDS feed a two-tray adder — new       */
/* mechanism.                                                         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const SEQ = [1, 1, 2, 3, 5, 8];
const SEQ_X = [170, 244, 318, 392, 466, 540];
const POD_X = 620;
const CARD_Y = 200;
const TRAY_X = [340, 460];
const TRAY_Y = 318;
const ANSWER = 13;

function CardChip({
  value,
  x,
  placed,
  frozen,
  fa,
  hl,
  hintPulse,
  onDropOnTray,
  trayRefs,
}: {
  value: number;
  x: number;
  placed: boolean;
  frozen: boolean;
  fa: boolean;
  hl: boolean;
  hintPulse: number;
  onDropOnTray: (v: number) => void;
  trayRefs: React.RefObject<(HTMLDivElement | null)[]>;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (placed || frozen || !d.everMoved) {
      if (placed || frozen) api.reset();
      return;
    }
    const box = ref.current?.parentElement?.parentElement?.getBoundingClientRect();
    const bx = box ? box.x + ((x / 900) * 0.96 + 0.02) * box.width + d.x : 0;
    const by = box ? box.y + ((CARD_Y / 460) * 0.82 + 0.02) * box.height + d.y : 0;
    let hit = -1;
    let bestD = Infinity;
    for (let i = 0; i < 2; i++) {
      const tr = trayRefs.current[i]?.getBoundingClientRect();
      if (!tr) continue;
      const dist = Math.hypot(bx - (tr.left + tr.width / 2), by - (tr.top + tr.height / 2));
      if (dist < bestD) {
        bestD = dist;
        hit = i;
      }
    }
    api.reset();
    if (hit !== -1 && bestD < 70) onDropOnTray(value);
  });
  return (
    <div
      ref={(el) => {
        ref.current = el;
      }}
      role="button"
      aria-label={fa ? `کارت ${num(value, "fa")}` : `card ${value}`}
      {...(placed || frozen ? {} : drag.bind)}
      className="absolute"
      style={{
        touchAction: "none",
        left: `${pctX(x)}%`,
        top: `${pctY(CARD_Y)}%`,
        width: "7.6%",
        minWidth: 40,
        aspectRatio: "1 / 0.9",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 24,
        cursor: placed || frozen ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .3s ease",
        opacity: placed ? 0.25 : 1,
        animation: hl ? `l529-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        filter: "drop-shadow(0 3px 5px rgba(0,0,0,.16))",
      }}
    >
      <div className="flex h-full w-full items-center justify-center rounded-xl" style={{ background: "#FFFDF5", border: "3px solid #9C6B8E" }}>
        <span className="text-base font-black text-[#5D4037]" dir="ltr">
          {num(value, "fa")}
        </span>
      </div>
    </div>
  );
}

export default function Level529({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [tray, setTray] = useState<(number | null)[]>(() => (solved ? [5, 8] : [null, null]));
  const [stamped, setStamped] = useState(() => solved);
  const [stampCnt, setStampCnt] = useState(() => (solved ? ANSWER : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const wrongCnt = useRef(0);
  const stampTimer = useRef<number | null>(null);
  const progressRef = useRef(solved);
  const lastWrongRef = useRef(0);
  const trayRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (stampTimer.current !== null) clearInterval(stampTimer.current);
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    wrongCnt.current += 1;
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function onCardDrop(v: number) {
    if (stamped || celebrate) return;
    const free = tray.indexOf(null);
    if (v !== 5 && v !== 8) {
      if (wrongCnt.current >= 1) {
        wrong({ fa: "ماشین دو عدد آخر دنباله را می‌خواهد: ۵ و ۸!", en: "The machine wants the LAST two terms: 5 and 8!" });
      } else {
        wrong({ fa: "این کارت را قبول نمی‌کند!", en: "The machine rejects that card!" });
      }
      return;
    }
    if (tray.includes(v)) {
      wrong({ fa: "این کارت قبلاً روی سینی است!", en: "That card is already on a tray!" });
      return;
    }
    setTray((t) => {
      const next = [...t];
      next[free] = v;
      return next;
    });
    sfx.pop();
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.5);
    }
    timers.current.push(
      window.setTimeout(() => {
        setTray((t) => {
          if (t[0] !== null && t[1] !== null) {
            sfx.tick();
            stampTimer.current = window.setInterval(() => {
              setStampCnt((c) => {
                if (c >= ANSWER) {
                  if (stampTimer.current !== null) clearInterval(stampTimer.current);
                  stampTimer.current = null;
                  setStamped(true);
                  sfx.pop();
                  return ANSWER;
                }
                sfx.tick();
                return c + 1;
              });
            }, 90);
          }
          return t;
        });
      }, 350)
    );
  }

  const frozen = solved || celebrate;
  const bothPlaced = tray[0] !== null && tray[1] !== null;
  const hlCards = hintPulse > 0 && !frozen && !bothPlaced;
  const hlPod = hintPulse > 0 && !frozen && stamped;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l529-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l529-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
        @keyframes l529-stamp { 0% { transform: translate(-50%, -50%) scale(1.8); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* shelf */}
          <rect x="90" y="248" width="600" height="14" rx="7" fill="#C9B0C2" stroke="#9C6B8E" strokeWidth="3.5" />
          {/* machine body */}
          <rect x="270" y="290" width="270" height="140" rx="20" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="5" />
          <rect x="284" y="302" width="242" height="116" rx="14" fill="#E8B471" stroke="#B98A55" strokeWidth="3" />
        </svg>
      </div>

      {/* draggable number cards */}
      {SEQ.map((v, i) => (
        <CardChip key={`card${i}`} value={v} x={SEQ_X[i]} placed={tray.includes(v)} frozen={frozen} fa={fa} hl={(v === 5 || v === 8) && hlCards} hintPulse={hintPulse} onDropOnTray={onCardDrop} trayRefs={trayRefs} />
      ))}

      {/* sequence pods */}
      {SEQ.map((v, i) => (
        <div key={`pod${i}`} className="absolute" style={{ left: `${pctX(SEQ_X[i])}%`, top: `${pctY(CARD_Y)}%`, width: "7%", minWidth: 38, aspectRatio: "1 / 0.9", transform: "translate(-50%, -50%)", zIndex: 15 }} aria-hidden>
          <div className="flex h-full w-full items-center justify-center rounded-xl" style={{ background: "#FFFDF5", border: "3px solid #B98A55" }}>
            <span className="text-base font-black text-[#5D4037]" dir="ltr">
              {num(v, "fa")}
            </span>
          </div>
        </div>
      ))}

      {/* empty pod (answer) */}
      <button
        type="button"
        onClick={() => {
          if (frozen || !stamped) return;
          win();
        }}
        disabled={frozen || !stamped}
        aria-label={fa ? "پاد خالی دنباله" : "the empty pod"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(POD_X)}%`,
          top: `${pctY(CARD_Y)}%`,
          width: "8.6%",
          minWidth: 46,
          aspectRatio: "1 / 0.9",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: frozen || !stamped ? "default" : "pointer",
          animation: stamped ? "l529-glow 1.2s ease-in-out infinite" : hlPod ? `l529-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div className="flex h-full w-full items-center justify-center rounded-xl" style={{ background: stamped ? "#FFE9A8" : "#FFF8E1", border: stamped ? "3.5px solid #C9A227" : "3px dashed #B98A55" }}>
          {stamped ? (
            <span style={{ animation: "l529-stamp .45s ease both" }} className="text-lg font-black text-[#B23A48]" dir="ltr">
              {num(ANSWER, "fa")}
            </span>
          ) : (
            <span className="text-lg font-black text-[#C9BBA4]" dir="ltr">
              ؟
            </span>
          )}
        </div>
      </button>

      {/* machine trays */}
      {TRAY_X.map((tx, i) => (
        <div
          key={`tray${i}`}
          ref={(el) => {
            trayRefs.current[i] = el;
          }}
          className="absolute"
          style={{ left: `${pctX(tx)}%`, top: `${pctY(TRAY_Y)}%`, width: "12%", minWidth: 54, aspectRatio: "1 / 0.62", transform: "translate(-50%, -50%)", zIndex: 20 }}
          aria-hidden
        >
          <div className="flex h-full w-full items-center justify-center rounded-lg" style={{ background: tray[i] !== null ? "#FFE08A" : "#FFFDF5", border: "3px solid #8C5A2B" }}>
            {tray[i] !== null && (
              <span className="text-base font-black text-[#5D4037]" dir="ltr">
                {num(tray[i] as number, "fa")}
              </span>
            )}
          </div>
        </div>
      ))}
      {/* plus sign on the machine */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(400)}%`, top: `${pctY(TRAY_Y)}%`, transform: "translate(-50%, -50%)", zIndex: 21 }} aria-hidden>
        <span className="text-xl font-black text-[#8C5A2B]" dir="ltr">
          +
        </span>
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "9%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `دنباله: ${SEQ.map((v) => num(v, "fa")).join(" ، ")} ، ؟` : `Trail: 1, 1, 2, 3, 5, 8, ?`}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "۵ و ۸ را در ماشین جمع گذاشتم؛ ۱۳ در دنباله نشست!"
              : "I fed 5 and 8 into the sum machine; 13 completed the trail!"
            : fa
              ? "کارت‌های ۵ و ۸ را روی سینی‌های ماشین بگذار."
              : "Drag the 5 and 8 cards onto the machine's trays."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `پاسخ: ${num(13, lang)}!` : "The answer: 13!"}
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
