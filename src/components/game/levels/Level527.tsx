"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 527 — Count the Triangles («شمارش مثلث‌ها»). DOCX:             */
/* «چند مثلث در تصویر وجود دارد؟» — figure: big triangle split by two  */
/* cevians from the apex → exactly 6 triangles (3 small + 2 double +  */
/* 1 whole).                                                          */
/* Mechanic: Count-Then-Load Tokens (medium). Mind Lab.               */
/* SCENE: figure on a drafting pad at left (apex 300,80; base          */
/* 170..430,330; cevians to (270,330),(330,330)). A wooden wagon at   */
/* right (690,330) with 6 slots; a stack of 9 triangle tokens at       */
/* (690,140).                                                         */
/* INTERACTION: drag tokens into the wagon (snap into slots). Pull    */
/* the «حرکت!» lever: exactly 6 loaded → wagon departs + win; wrong   */
/* count → lever rejects + mistake. Tokens can be dragged back out.   */
/* hintPulse: the tokens until ≥1 loaded, then the lever.             */
/* KEY LAYOUT: figure (300,205); wagon (690,330); tokens (690,140).    */
/* DIFFERS from L518 (cube corner hunt): here the ANSWER is the COUNT,*/
/* entered by physically loading that many tokens — new mechanism.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const TRUE_COUNT = 6;
const TOKENS = 9;
const TOKEN_BASE = { x: 690, y: 140 };
const WAGON = { x: 690, y: 322 };

function TokenArt({ c, i }: { c: string; i: number }) {
  return (
    <svg viewBox="0 0 44 40" className="block h-full w-full" aria-hidden>
      <polygon points="22,3 42,36 2,36" fill={c} stroke="#8C5A2B" strokeWidth="3" />
      <circle cx="22" cy="26" r="7" fill="#FFFDF5" opacity="0.85" />
      <text x="22" y="30" textAnchor="middle" fontSize="9" fontWeight={900} fill="#5D4037">
        {i + 1}
      </text>
    </svg>
  );
}

export default function Level527({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  /* token slot: null = still on the stack */
  const [slots, setSlots] = useState<(number | null)[]>(() => Array.from({ length: TOKENS }, () => (solved ? -1 : null)));
  const [loaded, setLoaded] = useState<number[]>(() => (solved ? [0, 1, 2, 3, 4, 5] : []));
  const [reject, setReject] = useState(0);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [departed, setDeparted] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const wagonRef = useRef<HTMLDivElement | null>(null);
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
    setReject((n) => n + 1);
    timers.current.push(window.setTimeout(() => setToast(null), 2100));
    onMistake(msg);
  }

  function win() {
    setDeparted(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2200));
  }

  function pullLever() {
    if (solved || celebrate || departed) return;
    if (loaded.length === TRUE_COUNT) {
      win();
      return;
    }
    wrong({
      fa: `واگن ${num(loaded.length, "fa")} توکن دارد؛ دوباره بشمار و کاملش کن!`,
      en: `The wagon holds ${loaded.length} tokens; count again and fill it!`,
    });
  }

  const frozen = solved || celebrate || departed;
  const hlTokens = hintPulse > 0 && !frozen && loaded.length === 0;
  const hlLever = hintPulse > 0 && !frozen && loaded.length > 0;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l527-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l527-depart { from { transform: translateX(0); } to { transform: translateX(120px); opacity: 0; } }
        @keyframes l527-shake { 0%,100% { transform: translate(-50%, -50%); } 30% { transform: translate(-53%, -50%); } 70% { transform: translate(-47%, -50%); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* drafting pad */}
          <rect x="110" y="40" width="400" height="330" rx="16" fill="#FFFDF5" stroke="#B98A55" strokeWidth="5" />
          {/* rails */}
          <line x1="470" y1="398" x2="880" y2="398" stroke="#8C5A2B" strokeWidth="5" />
          <line x1="470" y1="410" x2="880" y2="410" stroke="#C9B187" strokeWidth="3" />
        </svg>
      </div>

      {/* the triangle figure (3 small + 2 double + 1 whole = 6) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(205)}%`, width: "26%", minWidth: 88, aspectRatio: "1 / 0.9", transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
        <svg viewBox="0 0 260 230" className="block h-full w-full">
          <polygon points="130,10 20,220 240,220" fill="#E7D5E2" stroke="#9C6B8E" strokeWidth="5" />
          <line x1="130" y1="10" x2="95" y2="220" stroke="#B26A00" strokeWidth="4" />
          <line x1="130" y1="10" x2="165" y2="220" stroke="#B26A00" strokeWidth="4" />
        </svg>
      </div>

      {/* token stack */}
      <div className="absolute" style={{ left: `${pctX(TOKEN_BASE.x)}%`, top: `${pctY(TOKEN_BASE.y)}%`, width: "22%", minWidth: 84, aspectRatio: "1 / 0.5", transform: "translate(-50%, -50%)", zIndex: 16 }} aria-hidden>
        <svg viewBox="0 0 180 84" className="block h-full w-full">
          <rect x="6" y="4" width="168" height="76" rx="12" fill="#FFFDF5" stroke="#9C6B8E" strokeWidth="4" />
          <text x="90" y="70" textAnchor="middle" fontSize="13" fontWeight={900} fill="#9C6B8E">
            {fa ? "توکن‌ها" : "tokens"}
          </text>
        </svg>
        {Array.from({ length: TOKENS }).map((_, i) =>
          slots[i] === null && !loaded.includes(i) ? (
            <TokenChip key={`tk${i}`} idx={i} baseX={TOKEN_BASE.x} baseY={TOKEN_BASE.y} frozen={frozen} wagonRef={wagonRef} onIn={(idx) => {
              setLoaded((l) => (l.includes(idx) ? l : [...l, idx]));
              setSlots((s) => s.map((v, k) => (k === idx ? idx : v)));
              sfx.pop();
              if (loaded.length === 0) onProgress(0.5);
            }} onOut={(idx) => {
              setLoaded((l) => l.filter((v) => v !== idx));
            }} hl={hlTokens} hintPulse={hintPulse} />
          ) : null
        )}
      </div>

      {/* wagon with slots */}
      <div
        ref={(el) => {
          wagonRef.current = el;
        }}
        className="absolute"
        style={{
          left: `${pctX(WAGON.x)}%`,
          top: `${pctY(WAGON.y)}%`,
          width: "26%",
          minWidth: 96,
          aspectRatio: "1 / 0.44",
          transform: departed ? "translate(-50%, -50%)" : reject % 2 === 1 ? undefined : "translate(-50%, -50%)",
          animation: departed ? "l527-depart 1.2s ease-in both" : reject % 2 === 1 ? "l527-shake .5s ease" : undefined,
          zIndex: 18,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 240 106" className="block h-full w-full">
          <rect x="6" y="14" width="228" height="66" rx="12" fill="#B98A55" stroke="#8C5A2B" strokeWidth="5" />
          <circle cx="52" cy="92" r="13" fill="#5D4037" stroke="#3E2723" strokeWidth="3" />
          <circle cx="188" cy="92" r="13" fill="#5D4037" stroke="#3E2723" strokeWidth="3" />
          {loaded.map((tk, si) => (
            <polygon key={si} points={(() => { const bx = 26 + si * 34; return `${bx + 12},${26} ${bx + 24},${48} ${bx},${48}`; })()} fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
          ))}
        </svg>
      </div>

      {/* lever */}
      <button
        type="button"
        onClick={pullLever}
        disabled={frozen}
        aria-label={fa ? "حرکت واگن" : "move wagon"}
        className="absolute block rounded-full border-0 p-0"
        style={{
          left: `${pctX(560)}%`,
          top: `${pctY(400)}%`,
          transform: "translate(-50%, -50%)",
          width: "16%",
          minWidth: 110,
          height: 40,
          background: frozen ? "#D9CBB0" : "#FFD154",
          border: "3px solid #C9A227",
          color: "#4E342E",
          fontSize: 14,
          fontWeight: 900,
          cursor: frozen ? "default" : "pointer",
          zIndex: 24,
          animation: hlLever ? `l527-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <span dir={fa ? "rtl" : "ltr"}>{fa ? "حرکت!" : "GO!"}</span>
      </button>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "6.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "چند مثلث در تصویر است؟ تعدادش را در واگن بار کن!" : "How many triangles? Load that many into the wagon!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "55%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "۶ مثلث شمردم؛ واگن با ۶ توکن حرکت کرد!"
              : "I counted 6 triangles; the wagon left with 6 tokens!"
            : fa
              ? "توکن‌ها را در واگن بگذار و اهرم را بکش."
              : "Load tokens into the wagon, then pull the lever."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(6, lang)} مثلث!` : "Six triangles!"}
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

/* one draggable token (own hook instance) */
function TokenChip({
  idx,
  baseX,
  baseY,
  frozen,
  wagonRef,
  onIn,
  onOut,
  hl,
  hintPulse,
}: {
  idx: number;
  baseX: number;
  baseY: number;
  frozen: boolean;
  wagonRef: React.RefObject<HTMLDivElement | null>;
  onIn: (i: number) => void;
  onOut: (i: number) => void;
  hl: boolean;
  hintPulse: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const colors = ["#FFD154", "#F48FB1", "#8BC34A", "#FFB74D", "#B39DDB", "#4DD0E1", "#E57373", "#AED581", "#90CAF9"];
  const drag = useDragMove((d, api) => {
    if (frozen || !d.everMoved) {
      if (frozen) api.reset();
      return;
    }
    const box = ref.current?.parentElement?.parentElement?.getBoundingClientRect();
    const bx = box ? box.x + ((baseX / 900) * 0.96 + 0.02) * box.width + d.x : 0;
    const by = box ? box.y + ((baseY / 460) * 0.82 + 0.02) * box.height + d.y : 0;
    const wg = wagonRef.current?.getBoundingClientRect();
    const ok = !!wg && bx >= wg.left - 14 && bx <= wg.right + 14 && by >= wg.top - 14 && by <= wg.bottom + 14;
    api.reset();
    if (ok) onIn(idx);
    else onOut(idx);
  });
  return (
    <div
      ref={(el) => {
        ref.current = el;
      }}
      role="button"
      aria-label={`توکن ${idx + 1}`}
      {...(frozen ? {} : drag.bind)}
      className="absolute"
      style={{
        touchAction: "none",
        left: `${7 + (idx % 3) * 31}%`,
        top: idx < 3 ? "8%" : idx < 6 ? "38%" : "68%",
        width: "27%",
        aspectRatio: "1 / 0.9",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 26,
        cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .3s ease",
        animation: hl ? `l527-hint 1.1s ease-in-out ${hintPulse}` : undefined,
      }}
    >
      <TokenArt c={colors[idx % colors.length]} i={idx} />
    </div>
  );
}
