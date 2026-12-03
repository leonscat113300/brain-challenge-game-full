"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 549 — Build One Hundred («بدون عدد یک»). DOCX (549):           */
/* «بدون استفاده از عدد ۱، عدد ۱۰۰ را بساز» — enter ۱۰ × ۱۰.            */
/* Adapted: the stamp forbids the LONE number 1; digits may still sit   */
/* inside bigger numbers (that is the aha!). Four digit tiles (1,0,0,1) */
/* must fill two 2-digit operands, one operator tile fills the op slot. */
/* Only 10 × 10 yields 100.                                            */
/* Mechanic: Expression-Builder Digit Rule (medium). Final Trial.       */
/* INTERACTION: drag tiles into sockets; press «=» to evaluate —       */
/* a lone 1 operand is rejected with the stamp's rule, wrong results    */
/* bounce with the current value shown.                                 */
/* WIN: result window flashes ۱۰۰, banner + confetti. hintPulse: the    */
/* empty sockets.                                                       */
/* DIFFERS from keypad-entry levels: free drag-and-drop expression      */
/* building with a digit-composition rule.                              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];
const SNAP_R = 48;

type Tile = { id: number; kind: "d" | "o"; v: string; x: number; y: number; ox: number; oy: number; socket: string | null };
type Socket = { id: string; kind: "d" | "o"; x: number; y: number; tile: number | null };

const SOCKETS: Socket[] = [
  { id: "a1", kind: "d", x: 195, y: 170, tile: null },
  { id: "a2", kind: "d", x: 255, y: 170, tile: null },
  { id: "op", kind: "o", x: 330, y: 170, tile: null },
  { id: "b1", kind: "d", x: 415, y: 170, tile: null },
  { id: "b2", kind: "d", x: 475, y: 170, tile: null },
];
const TILES: Array<{ kind: "d" | "o"; v: string; x: number; y: number }> = [
  { kind: "d", v: "1", x: 180, y: 350 },
  { kind: "d", v: "0", x: 244, y: 350 },
  { kind: "d", v: "0", x: 308, y: 350 },
  { kind: "d", v: "1", x: 372, y: 350 },
  { kind: "o", v: "×", x: 470, y: 350 },
  { kind: "o", v: "+", x: 534, y: 350 },
  { kind: "o", v: "−", x: 598, y: 350 },
];

export default function Level549({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [tiles, setTiles] = useState<Tile[]>(() => {
    const solvedMap: Record<number, string> = { 0: "a1", 1: "a2", 2: "b1", 3: "b2", 4: "op" };
    return TILES.map((t, i) => {
      const socketId = solved ? solvedMap[i] ?? null : null;
      const sock = socketId ? SOCKETS.find((s) => s.id === socketId) : undefined;
      return { id: i, kind: t.kind, v: t.v, x: sock ? sock.x : t.x, y: sock ? sock.y : t.y, ox: t.x, oy: t.y, socket: socketId };
    });
  });
  const [sockets, setSockets] = useState<Socket[]>(() => {
    const next = SOCKETS.map((s) => ({ ...s, tile: null as number | null }));
    if (solved) {
      const assign: Record<string, number> = { a1: 0, a2: 1, b1: 2, b2: 3, op: 4 };
      next.forEach((s) => (s.tile = assign[s.id]));
    }
    return next;
  });
  const [resultShown, setResultShown] = useState<number | null>(() => (solved ? 100 : null));
  const [winVal, setWinVal] = useState(() => solved);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const activeRef = useRef<number | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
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

  function tileDown(i: number, e: React.PointerEvent) {
    if (solved || celebrate || tiles[i].socket) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = toSvg(e.clientX, e.clientY);
    activeRef.current = i;
    setDragIdx(i);
    setTiles((ts) => ts.map((t, j) => (j === i ? { ...t, x: p.x, y: p.y } : t)));
    sfx.tick();
  }

  function tileMove(e: React.PointerEvent) {
    if (activeRef.current === null) return;
    const p = toSvg(e.clientX, e.clientY);
    setTiles((ts) => ts.map((t, j) => (j === activeRef.current ? { ...t, x: Math.max(30, Math.min(870, p.x)), y: Math.max(40, Math.min(436, p.y)) } : t)));
  }

  function tileUp() {
    const i = activeRef.current;
    if (i === null) return;
    activeRef.current = null;
    setDragIdx(null);
    const t = tiles[i];
    let best: Socket | null = null;
    let bd = SNAP_R;
    sockets.forEach((s) => {
      if (s.tile !== null || s.kind !== t.kind) return;
      const d = Math.hypot(s.x - t.x, s.y - t.y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    });
    if (!best) {
      setTiles((ts) => ts.map((tt, j) => (j === i ? { ...tt, x: tt.ox, y: tt.oy } : tt)));
      return;
    }
    const sock = best as Socket;
    setSockets((ss) => ss.map((s) => (s.id === sock.id ? { ...s, tile: i } : s)));
    setTiles((ts) => ts.map((tt, j) => (j === i ? { ...tt, x: sock.x, y: sock.y, socket: sock.id } : tt)));
    sfx.pop();
  }

  function evaluate() {
    if (solved || celebrate) return;
    const byId: Record<string, number | null> = {};
    sockets.forEach((s) => (byId[s.id] = s.tile));
    if (byId.a1 === null || byId.a2 === null || byId.b1 === null || byId.b2 === null || byId.op === null) {
      wrong({ fa: "همهٔ خانه‌ها را پر کن، بعد دکمهٔ = را بزن!", en: "Fill every socket first, then press = !" });
      return;
    }
    const dA = [tiles[byId.a1].v, tiles[byId.a2].v];
    const dB = [tiles[byId.b1].v, tiles[byId.b2].v];
    const a = Number(dA.join(""));
    const b = Number(dB.join(""));
    const op = tiles[byId.op].v;
    if (a === 1 || b === 1) {
      setResultShown(a === 1 ? a : b);
      wrong({ fa: "عددِ تنهاِ ۱ ممنوع است! ۱ را داخل یک عدد بزرگ پنهان کن.", en: "The lone number 1 is forbidden! Hide the 1 inside a bigger number." });
      return;
    }
    const res = op === "×" ? a * b : op === "+" ? a + b : a - b;
    setResultShown(res);
    if (res === 100) {
      setWinVal(true);
      sfx.pop();
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => win(), 850));
    } else {
      wrong({
        fa: `${fa ? `${num(a, "fa")} ${op} ${num(b, "fa")}` : `${a} ${op} ${b}`} نشد ۱۰۰! چیدمان را عوض کن.`,
        en: `${a} ${op} ${b} is not 100! Rearrange the tiles.`,
      });
    }
  }

  function resetAll() {
    if (solved || celebrate) return;
    setSockets(SOCKETS.map((s) => ({ ...s, tile: null })));
    setTiles((ts) => ts.map((t) => ({ ...t, x: t.ox, y: t.oy, socket: null })));
    setResultShown(null);
    sfx.tick();
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const allFilled = sockets.every((s) => s.tile !== null);
  const opVal = sockets.find((s) => s.id === "op")?.tile;

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l549-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 16px #FFD154; } }
        @keyframes l549-flash { 0%,100% { background: #FFD154; } 50% { background: #FFE792; } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF8EA" stroke="#827717" strokeWidth="7" />
          {/* display board */}
          <rect x="120" y="112" width="560" height="110" rx="20" fill="#4E4632" stroke="#827717" strokeWidth="5" />
          {/* equals */}
          <line x1="524" y1="164" x2="552" y2="164" stroke="#F1EEDD" strokeWidth="7" strokeLinecap="round" />
          <line x1="524" y1="176" x2="552" y2="176" stroke="#F1EEDD" strokeWidth="7" strokeLinecap="round" />
          {/* tray plate */}
          <rect x="130" y="306" width="530" height="88" rx="18" fill="#E7E2C8" stroke="#827717" strokeWidth="4" />
          {/* stamp */}
          <g transform="rotate(-12 790 120)">
            <circle cx="790" cy="120" r="52" fill="#FFF8F0" stroke="#D8544A" strokeWidth="5" strokeDasharray="12 7" />
            <text x="790" y="106" fontSize="13" fontWeight="900" fill="#D8544A" textAnchor="middle">
              {fa ? "عدد ۱ تنها" : "LONE «1»"}
            </text>
            <text x="790" y="132" fontSize="22" fontWeight="900" fill="#D8544A" textAnchor="middle">۱</text>
            <text x="790" y="152" fontSize="12" fontWeight="900" fill="#D8544A" textAnchor="middle">
              {fa ? "ممنوع!" : "FORBIDDEN!"}
            </text>
            <line x1="752" y1="150" x2="828" y2="92" stroke="#D8544A" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>

        {/* sockets */}
        {sockets.map((s) => {
          const filled = s.tile !== null;
          return (
            <div
              key={s.id}
              className="pointer-events-none absolute rounded-xl"
              style={{
                left: `${pctX(s.x)}%`,
                top: `${pctY(s.y)}%`,
                width: s.kind === "o" ? 30 : 26,
                height: 30,
                transform: "translate(-50%, -50%)",
                background: filled ? "transparent" : s.kind === "o" ? "#6B6249" : "#5C543D",
                border: `2.5px ${filled ? "solid transparent" : "dashed #FFD154"}`,
                zIndex: 14,
                animation: hl && !filled ? "l549-hint 1.1s ease-in-out infinite" : undefined,
              }}
              aria-hidden
            />
          );
        })}

        {/* result window */}
        <div
          className="pointer-events-none absolute flex items-center justify-center rounded-2xl"
          style={{
            left: `${pctX(640)}%`,
            top: `${pctY(167)}%`,
            width: 54,
            height: 30,
            transform: "translate(-50%, -50%)",
            background: winVal ? "#FFD154" : "#6B6249",
            border: `2.5px solid ${winVal ? "#C9A227" : "#827717"}`,
            zIndex: 16,
            animation: winVal ? "l549-flash 1s ease-in-out infinite" : undefined,
          }}
          role="status"
          aria-label={fa ? "پنجرهٔ نتیجه" : "result window"}
        >
          <span className="text-[13px] font-black" style={{ color: winVal ? "#5d4700" : "#FFD154" }} dir="ltr">
            {resultShown !== null ? num(resultShown, lang) : "؟"}
          </span>
        </div>

        {/* draggable tiles */}
        {tiles.map((t, i) => (
          <button
            key={`t${i}`}
            type="button"
            onPointerDown={(e) => tileDown(i, e)}
            onPointerMove={tileMove}
            onPointerUp={tileUp}
            onPointerCancel={tileUp}
            disabled={frozen || !!t.socket}
            aria-label={t.kind === "d" ? (fa ? `کاشی رقم ${t.v}` : `digit tile ${t.v}`) : fa ? `کاشی علامت ${t.v}` : `operator tile ${t.v}`}
            className="absolute block rounded-xl border-0 p-0 transition-transform active:scale-105"
            style={{
              left: `${pctX(t.x)}%`,
              top: `${pctY(t.y)}%`,
              width: t.kind === "d" ? 24 : 28,
              height: 26,
              transform: "translate(-50%, -50%)",
              background: t.kind === "d" ? "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)" : "#E7E2C8",
              border: "2.5px solid #827717",
              boxShadow: "0 2px 0 #a97f1c",
              zIndex: dragIdx === i ? 30 : 22,
              cursor: t.socket || frozen ? "default" : "grab",
              touchAction: "none",
            }}
          >
            <span className="block text-center text-[11px] font-black leading-[19px]" style={{ color: "#5d4700" }} dir="ltr">
              {t.kind === "d" ? num(Number(t.v), lang) : t.v}
            </span>
          </button>
        ))}
      </div>

      {/* instruction chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(62)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "۱۰۰ بساز — اما عددِ تنهاِ ۱ ممنوع؛ ۱ را داخل عدد بزرگ پنهان کن!" : "Build 100 — no lone 1; hide it inside a bigger number!"}
        </span>
      </div>

      {/* evaluate + reset buttons */}
      <button
        type="button"
        onClick={evaluate}
        disabled={frozen}
        aria-label={fa ? "بررسی معادله" : "evaluate"}
        className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-95"
        style={{
          left: `${pctX(690)}%`,
          top: `${pctY(350)}%`,
          width: 52,
          height: 32,
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
          border: "2.5px solid #C9A227",
          boxShadow: "0 2px 0 #a97f1c",
          zIndex: 22,
          cursor: frozen ? "default" : "pointer",
          animation: allFilled && !frozen ? "l549-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <span className="block text-center text-[15px] font-black leading-[24px]" style={{ color: "#5d4700" }} dir="ltr">=</span>
      </button>
      <button
        type="button"
        onClick={resetAll}
        disabled={frozen}
        aria-label={fa ? "پاک کردن" : "reset"}
        className="absolute block rounded-2xl border-0 p-0 transition-transform active:scale-95"
        style={{
          left: `${pctX(790)}%`,
          top: `${pctY(350)}%`,
          width: 44,
          height: 26,
          transform: "translate(-50%, -50%)",
          background: "#EFD9D4",
          border: "2.5px solid #C07A6A",
          boxShadow: "0 2px 0 #c9c39b",
          zIndex: 22,
          cursor: frozen ? "default" : "pointer",
        }}
      >
        <span className="block text-center text-[9px] font-black leading-[18px]" style={{ color: "#8C4A3C" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "پاک" : "Reset"}
        </span>
      </button>

      {/* tray label */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(190)}%`, top: `${pctY(392)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2.5 py-0.5 text-[9px] font-black" style={{ background: "#827717", color: "#FFF7DE" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کاشی‌ها را بکش" : "drag the tiles"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "86%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "94.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "۱۰ × ۱۰ = ۱۰۰؛ عدد ۱ پنهان شد و ممنوعه نقض نشد!"
              : "10 × 10 = 100; the 1s are hidden inside bigger numbers!"
            : fa
              ? "چهار رقم و یک علامت را سر جای‌شان بگذار."
              : "Place four digits and one operator."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "۱۰ × ۱۰ = ۱۰۰!" : "10 × 10 = 100!"}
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
