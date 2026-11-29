"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 288 — Exact Change. DOCX: مغازه‌دار پول خرد ندارد / سکه‌ها را  */
/* طوری کنار هم قرار بده که مبلغ دقیق خرید ساخته شود. (منطق ریاضی)     */
/* The bill reads 18. Eight loose coins (10, 5, 5, 2, 2, 1, 1, 1) wait */
/* in a tray; the running sum shows above the bowl. Drop coins in:     */
/* reaching exactly 18 → win; overshooting 18 → mistake + bounce back. */
/* Differs from L291 (ordered brick stack) and L281 (shape matching):  */
/* free numeric sum-building with denominations and an exact target.   */
/* ------------------------------------------------------------------ */

const TARGET = 18;

type CoinDef = { v: number; fill: string; edge: string; size: number; glyph: string };

const COINS: CoinDef[] = [
  { v: 10, fill: "#FFD154", edge: "#B26A00", size: 12, glyph: "۱۰" },
  { v: 5, fill: "#D9D9D9", edge: "#757575", size: 10.5, glyph: "۵" },
  { v: 5, fill: "#D9D9D9", edge: "#757575", size: 10.5, glyph: "۵" },
  { v: 2, fill: "#E8A377", edge: "#8A4B23", size: 9.5, glyph: "۲" },
  { v: 2, fill: "#E8A377", edge: "#8A4B23", size: 9.5, glyph: "۲" },
  { v: 1, fill: "#FFF3D6", edge: "#9C8A66", size: 8.5, glyph: "۱" },
  { v: 1, fill: "#FFF3D6", edge: "#9C8A66", size: 8.5, glyph: "۱" },
  { v: 1, fill: "#FFF3D6", edge: "#9C8A66", size: 8.5, glyph: "۱" },
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

function CoinPiece({
  idx,
  def,
  inBowl,
  slotIdx,
  frozen,
  fa,
  bowlRef,
  onDrop,
  hl,
}: {
  idx: number;
  def: CoinDef;
  inBowl: boolean;
  slotIdx: number;
  frozen: boolean;
  fa: boolean;
  bowlRef: React.RefObject<HTMLDivElement | null>;
  onDrop: (idx: number, ok: boolean, reset: () => void) => void;
  hl: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const frozenRef = useRef(frozen);
  useEffect(() => {
    frozenRef.current = frozen;
  });

  const drag = useDragMove((d, api) => {
    if (frozenRef.current) return;
    if (overElement(ref, bowlRef, 12)) {
      onDrop(idx, true, api.reset);
    } else {
      api.reset();
    }
  });

  const coinSvg = (
    <svg viewBox="0 0 60 60" className="block w-full">
      <circle cx="30" cy="30" r="26" fill={def.fill} stroke={def.edge} strokeWidth="5" />
      <circle cx="30" cy="30" r="18" fill="none" stroke={def.edge} strokeWidth="2.5" opacity="0.55" />
      <text x="30" y="37" textAnchor="middle" fontSize="21" fontWeight="900" fill={def.edge}>
        {fa ? def.glyph : String(def.v)}
      </text>
    </svg>
  );

  if (inBowl) {
    /* docked inside the bowl, arranged in a 2x4 grid */
    const col = slotIdx % 4;
    const row = Math.floor(slotIdx / 4);
    return (
      <div className="absolute" style={{ left: `${5 + col * 23}%`, top: `${row === 0 ? 6 : 52}%`, width: `${def.size * 0.9}%` }} aria-hidden>
        {coinSvg}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      {...drag.bind}
      className="absolute cursor-grab touch-none"
      style={{
        left: `${3.5 + idx * 11.6}%`,
        top: "70%",
        width: `${def.size}%`,
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        filter: hl ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        zIndex: 8,
      }}
      aria-label={fa ? `سکه ${def.glyph}` : `${def.v} coin`}
    >
      {coinSvg}
    </div>
  );
}

export default function Level288({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [docked, setDocked] = useState<Record<number, number>>({});
  const [sum, setSum] = useState(0);
  const [done, setDone] = useState(false);
  const bowlRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const sumRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const handleDrop = (idx: number, ok: boolean, reset: () => void) => {
    if (!ok || solved || doneRef.current) return;
    const v = COINS[idx].v;
    const next = sumRef.current + v;
    if (next > TARGET) {
      sfx.fail();
      onMistake({
        fa: `از ۱۸ بیشتر شد (${toFa(next)})؛ این سکه را جا بگذار.`,
        en: `That goes over 18 (${next}); leave this coin out.`,
      });
      reset();
      return;
    }
    sumRef.current = next;
    setSum(next);
    setDocked((m) => ({ ...m, [idx]: Object.keys(m).length }));
    sfx.coin();
    onProgress(Math.min(0.95, next / TARGET));
    if (next === TARGET) {
      timers.current.push(setTimeout(() => sfx.cheer(), 300));
      timers.current.push(setTimeout(finish, 1100));
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFE7C4 0%,#FFF5E0 48%,#E8C89A 100%)">
      {/* shelf */}
      <svg viewBox="0 0 400 70" className="absolute inset-x-0" style={{ top: 0, width: "100%" }} aria-hidden>
        <rect x="0" y="0" width="400" height="70" fill="#F3D9A4" />
        <rect x="0" y="58" width="400" height="12" fill="#C9A06B" />
        {[30, 110, 190, 270, 350].map((x) => (
          <rect key={x} x={x} y="16" width="34" height="40" rx="5" fill={["#EC407A", "#66BB6A", "#AB47BC", "#FFB300", "#EF9A9A"][Math.floor(x / 80) % 5]} stroke="#96405D" strokeWidth="3" />
        ))}
      </svg>

      {/* shopkeeper */}
      <div className="absolute" style={{ left: "3%", top: "22%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 120 150" className="block w-full">
          <circle cx="60" cy="52" r="34" fill="#FFE0B2" stroke="#8A4B23" strokeWidth="4" />
          <path d="M28 44 q32 -26 64 0 l0 -10 q-32 -22 -64 0 z" fill="#5D4037" />
          <circle cx="48" cy="50" r="4" fill="#3B2E2A" />
          <circle cx="72" cy="50" r="4" fill="#3B2E2A" />
          <path d="M50 66 q10 8 20 0" fill="none" stroke="#8A4B23" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="40" cy="60" r="5" fill="#EF9A9A" opacity="0.7" />
          <circle cx="80" cy="60" r="5" fill="#EF9A9A" opacity="0.7" />
          <path d="M24 146 q4 -56 36 -56 q32 0 36 56 z" fill="#66BB6A" stroke="#2E7D32" strokeWidth="4" />
          {/* apron */}
          <path d="M46 96 h28 v46 h-28 z" fill="#FFF7E8" stroke="#2E7D32" strokeWidth="3" />
        </svg>
      </div>

      {/* receipt with price */}
      <div className="absolute" style={{ right: "6%", top: "18%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 130 120" className="block w-full">
          <path d="M10 6 h110 v96 l-8 6 -9 -6 -9 6 -9 -6 -9 6 -9 -6 -9 6 -9 -6 -9 6 -8 -6 z" fill="#FFFDF4" stroke="#9C8A66" strokeWidth="4" />
          <text x="65" y="30" textAnchor="middle" fontSize="15" fontWeight="900" fill="#9C8A66">
            {fa ? "فاکتور" : "BILL"}
          </text>
          <text x="65" y="72" textAnchor="middle" fontSize="42" fontWeight="900" fill="#5D4037">
            {fa ? "۱۸" : "18"}
          </text>
          <line x1="30" y1="88" x2="100" y2="88" stroke="#9C8A66" strokeWidth="3" strokeDasharray="6 5" />
        </svg>
      </div>

      {/* bowl + sum badge */}
      <div ref={bowlRef} className="absolute" style={{ left: "36%", top: "52%", width: "30%", height: "34%" }} aria-hidden>
        {/* running sum badge */}
        <div className="absolute" style={{ left: "50%", top: "-22%", transform: "translateX(-50%)" }}>
          <div
            className="whitespace-nowrap rounded-full px-4 py-1 text-sm font-black text-white"
            style={{ background: sum === TARGET ? "#2E7D32" : "#546E7A", border: "3px solid #37474F", animation: sum === TARGET ? "breathe 1s ease-in-out infinite" : undefined }}
            role="status"
          >
            {fa ? `${toFa(sum)} / ۱۸` : `${sum} / 18`}
          </div>
        </div>
        <svg viewBox="0 0 160 110" className="block h-full w-full">
          <ellipse cx="80" cy="58" rx="72" ry="46" fill="#C9A06B" stroke="#8A4B23" strokeWidth="6" />
          <ellipse cx="80" cy="52" rx="60" ry="36" fill="#B98A4E" />
        </svg>
        {/* docked coins render here */}
        {Object.entries(docked).map(([id, slot]) => (
          <CoinPiece key={id} idx={Number(id)} def={COINS[Number(id)]} inBowl slotIdx={slot} frozen fa={fa} bowlRef={bowlRef} onDrop={() => {}} hl={false} />
        ))}
      </div>

      {/* loose coins in the tray row */}
      {COINS.map((c, i) =>
        docked[i] === undefined ? (
          <CoinPiece key={i} idx={i} def={c} inBowl={false} slotIdx={-1} frozen={solved || done} fa={fa} bowlRef={bowlRef} onDrop={handleDrop} hl={hintPulse > 0 && !solved && !done} />
        ) : null
      )}

      {/* counter */}
      <div className="absolute inset-x-0 bottom-0 h-[8%]" style={{ background: "#C9A06B", borderTop: "6px solid #9C7A4E" }} aria-hidden />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "دقیق ۱۸! مغازه‌دار خوشحال شد."
              : "Exactly 18! The shopkeeper is happy."
            : fa
              ? "سکه‌ها را طوری بینداز که دقیقاً ۱۸ شود."
              : "Drop coins so they add up to exactly 18."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E7D32", color: "#fff", border: "3px solid #1B5E20", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "حساب درست شد!" : "Exact change!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD54F", "#2E7D32", "#EC407A", "#FFB300"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
