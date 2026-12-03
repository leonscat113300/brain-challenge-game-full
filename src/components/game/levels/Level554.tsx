"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 554 — Keys and Doors («کلیدها و درها»). DOCX (554):            */
/* «چهار کلید و چهار در وجود دارد؛ بدون آزمون تصادفی ارتباطشان را       */
/* پیدا کن.» solution: «نشانه‌های روی کلیدها را با علائم درها تطبیق بده.» */
/* Mechanic: Sign-Match Key-Door Drag (easy).                           */
/* SCENE: 4 cute doors in a row (moon/star/sun/cloud plaques hanging    */
/* above each door) + a tray of 4 keys whose signs are shuffled          */
/* (fixed order: cloud, star, moon, sun).                               */
/* INTERACTION: ONE useDragMove — pointerdown on a key lifts it, the    */
/* key follows the pointer (percent offsets from scene rect), and on    */
/* release we pick the SINGLE NEAREST door by center distance:          */
/* dist <= 95 → sign match ⇒ sfx.pop, door glows gold + green check,    */
/* keyhole fills, key leaves the tray, onProgress(matched/4); all 4 →   */
/* win. Wrong door ⇒ gentle mistake + key snaps back. dist > 95 ⇒ just  */
/* snaps back (no mistake). hintPulse: the first unmatched correct key. */
/* DIFFERS from L550 Triple-Stage Lock Chain (tap chain) and L546       */
/* (manual pointer overlay): per-item drag with nearest-target snap.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

type Sym = "moon" | "star" | "sun" | "cloud";

const SYM_COLOR: Record<Sym, string> = { moon: "#9575CD", star: "#FFD154", sun: "#E57373", cloud: "#B0BEC5" };

const DOORS: Array<{ sym: Sym; fa: string; en: string; x: number; frame: string; fill: string }> = [
  { sym: "moon", fa: "ماه", en: "moon", x: 150, frame: "#9575CD", fill: "#EFE6F9" },
  { sym: "star", fa: "ستاره", en: "star", x: 350, frame: "#E0A62B", fill: "#FFF6D9" },
  { sym: "sun", fa: "خورشید", en: "sun", x: 550, frame: "#E57373", fill: "#FDEBE9" },
  { sym: "cloud", fa: "ابر", en: "cloud", x: 750, frame: "#8D9BAD", fill: "#EDF1F5" },
];

/* fixed deterministic shuffle: cloud, star, moon, sun */
const KEYS: Array<{ sym: Sym; fa: string; en: string; x: number }> = [
  { sym: "cloud", fa: "ابر", en: "cloud", x: 170 },
  { sym: "star", fa: "ستاره", en: "star", x: 360 },
  { sym: "moon", fa: "ماه", en: "moon", x: 550 },
  { sym: "sun", fa: "خورشید", en: "sun", x: 740 },
];

const KEY_Y = 400;
const DOOR_CY = 205;
const SNAP = 95;

function SymGlyph({ s, x, y, size }: { s: Sym; x: number; y: number; size: number }) {
  const c = SYM_COLOR[s];
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 40})`}>
      {s === "moon" && <path d="M 27 4 A 16 16 0 1 0 27 36 A 12.5 12.5 0 1 1 27 4 Z" fill={c} stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />}
      {s === "star" && <path d="M 20 2.5 L 24.8 14.2 L 37.5 15.2 L 27.7 23.6 L 30.8 36 L 20 28.8 L 9.2 36 L 12.3 23.6 L 2.5 15.2 L 15.2 14.2 Z" fill={c} stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />}
      {s === "sun" && (
        <g stroke="#4A2C6D" strokeWidth="3" strokeLinecap="round">
          <circle cx="20" cy="20" r="9.5" fill={c} />
          <line x1="20" y1="3" x2="20" y2="8.5" />
          <line x1="20" y1="31.5" x2="20" y2="37" />
          <line x1="3" y1="20" x2="8.5" y2="20" />
          <line x1="31.5" y1="20" x2="37" y2="20" />
          <line x1="8.1" y1="8.1" x2="11.9" y2="11.9" />
          <line x1="28.1" y1="28.1" x2="31.9" y2="31.9" />
          <line x1="8.1" y1="31.9" x2="11.9" y2="28.1" />
          <line x1="28.1" y1="11.9" x2="31.9" y2="8.1" />
        </g>
      )}
      {s === "cloud" && <path d="M 9 31 A 7.5 7.5 0 0 1 9.6 16 A 10 10 0 0 1 29.4 12 A 8.2 8.2 0 0 1 30.6 31 Z" fill={c} stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />}
    </g>
  );
}

function SymIcon({ s, size = 22 }: { s: Sym; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <SymGlyph s={s} x={20} y={20} size={36} />
    </svg>
  );
}

export default function Level554({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [matched, setMatched] = useState<Sym[]>(() => (solved ? DOORS.map((d) => d.sym) : []));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [rectSize, setRectSize] = useState<{ w: number; h: number } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const activeKeyRef = useRef<number | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* keep the scene rect cached so drag offsets can be converted to % */
  useEffect(() => {
    const measure = () => {
      const r = sceneRef.current?.getBoundingClientRect();
      if (r) setRectSize({ w: r.width, h: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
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

  const drag = useDragMove((d, api) => {
    const i = activeKeyRef.current;
    activeKeyRef.current = null;
    setActiveKey(null);
    if (i == null || solved || celebrate) {
      api.reset();
      return;
    }
    const key = KEYS[i];
    const r = sceneRef.current?.getBoundingClientRect();
    const dx = r ? (d.x / r.width) * 900 : 0;
    const dy = r ? (d.y / r.height) * 460 : 0;
    const cx = key.x + dx;
    const cy = KEY_Y + dy;
    /* pick the SINGLE nearest door by center distance — never first-hit */
    let best = -1;
    let bd = SNAP + 1;
    DOORS.forEach((dr, di) => {
      const dist = Math.hypot(dr.x - cx, DOOR_CY - cy);
      if (dist < bd) {
        bd = dist;
        best = di;
      }
    });
    if (best < 0 || bd > SNAP) {
      api.reset();
      return;
    }
    if (DOORS[best].sym !== key.sym) {
      wrong({ fa: "نشانهٔ کلید با علامت در سازگار نیست!", en: "The key's sign doesn't match the door's sign!" });
      api.reset();
      return;
    }
    const nm = [...matched, key.sym];
    setMatched(nm);
    sfx.pop();
    onProgress(nm.length / 4);
    api.reset();
    if (nm.length === DOORS.length) win();
  });

  function pressKey(i: number, e: React.PointerEvent) {
    if (solved || celebrate) return;
    if (matched.includes(KEYS[i].sym)) return;
    sfx.tick();
    activeKeyRef.current = i;
    setActiveKey(i);
    drag.bind.onPointerDown(e);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  /* hint: the first unmatched door (in door order) → its key index */
  let hintKey = -1;
  if (!frozen) {
    const need = DOORS.find((d) => !matched.includes(d.sym));
    if (need) hintKey = KEYS.findIndex((k) => k.sym === need.sym);
  }

  const draggingIdx = drag.dragging ? activeKey : null;
  const dl = rectSize && draggingIdx != null ? (drag.x / rectSize.w) * 96 : 0;
  const dt = rectSize && draggingIdx != null ? (drag.y / rectSize.h) * 82 : 0;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l554-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
      `}</style>

      {/* wall + doors */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          <rect x="12" y="12" width="876" height="266" rx="24" fill="#EFE7F8" />
          <rect x="12" y="278" width="876" height="170" rx="24" fill="#E4D9F3" />
          {/* sign rail */}
          <line x1="58" y1="66" x2="842" y2="66" stroke="#4A2C6D" strokeWidth="5" strokeLinecap="round" />
          {/* doors */}
          {DOORS.map((d, di) => {
            const open = matched.includes(d.sym);
            return (
              <g key={`door${di}`}>
                <ellipse cx={d.x} cy="268" rx="44" ry="8" fill="#D8C7EE" />
                <rect
                  x={d.x - 42}
                  y="150"
                  width="84"
                  height="110"
                  rx="12"
                  fill={open ? "#2E2145" : d.fill}
                  stroke={open ? "#FFD154" : d.frame}
                  strokeWidth="6"
                  style={open ? { filter: "drop-shadow(0 0 9px rgba(255,209,84,.95))" } : undefined}
                />
                {open ? (
                  <>
                    <path d={`M ${d.x - 40} 256 L ${d.x - 40} 156 L ${d.x - 66} 174 L ${d.x - 66} 256 Z`} fill={d.fill} stroke={d.frame} strokeWidth="5" strokeLinejoin="round" />
                    <circle cx={d.x} cy="196" r="5" fill="#FFD154" />
                    <circle cx={d.x} cy="224" r="5" fill="#FFD154" />
                  </>
                ) : (
                  <>
                    <rect x={d.x - 30} y="162" width="60" height="86" rx="8" fill="#FFFDF5" opacity="0.55" stroke={d.frame} strokeWidth="3.5" />
                    <line x1={d.x} y1="162" x2={d.x} y2="248" stroke={d.frame} strokeWidth="3" />
                    <circle cx={d.x + 21} cy="222" r="5" fill="#4A2C6D" />
                  </>
                )}
                {/* keyhole (fills gold when opened) */}
                <circle cx={d.x} cy="206" r="6.5" fill={open ? "#FFD154" : "#3A2B55"} stroke="#4A2C6D" strokeWidth="2.5" />
                <path d={`M ${d.x - 4} 212 L ${d.x + 4} 212 L ${d.x + 6} 226 L ${d.x - 6} 226 Z`} fill={open ? "#FFD154" : "#3A2B55"} stroke="#4A2C6D" strokeWidth="2.5" strokeLinejoin="round" />
                {/* hanging sign */}
                <line x1={d.x - 15} y1="66" x2={d.x - 13} y2="86" stroke="#4A2C6D" strokeWidth="3" />
                <line x1={d.x + 15} y1="66" x2={d.x + 13} y2="86" stroke="#4A2C6D" strokeWidth="3" />
                <rect x={d.x - 26} y="84" width="52" height="44" rx="10" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="4" />
                <SymGlyph s={d.sym} x={d.x} y={106} size={34} />
                {open && (
                  <g>
                    <circle cx={d.x + 37} cy="86" r="11" fill="#4CAF50" stroke="#FFFDF5" strokeWidth="3" />
                    <path d={`M ${d.x + 32} 86 L ${d.x + 36} 90 L ${d.x + 43} 80`} fill="none" stroke="#FFFDF5" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                <text x={d.x} y="292" fontSize="12" fontWeight="900" fill="#6B5A93" textAnchor="middle">
                  {fa ? d.fa : d.en}
                </text>
              </g>
            );
          })}
          {/* key tray strip */}
          <rect x="58" y="358" width="784" height="88" rx="18" fill="#EFE7F8" stroke="#B39DDB" strokeWidth="4" />
          <text x="450" y="378" fontSize="11" fontWeight="900" fill="#6B5A93" textAnchor="middle">
            {fa ? "کلیدها را بکش!" : "drag the keys!"}
          </text>
        </svg>
      </div>

      {/* matched counter */}
      <div className="pointer-events-none absolute" style={{ left: "3.5%", top: "3.2%", zIndex: 16 }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#F7F2FC", border: "2.5px solid #4A2C6D", color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `باز شده: ${num(matched.length, "fa")} از ${num(4, "fa")}` : `Opened: ${matched.length} of 4`}
        </span>
      </div>

      {/* task chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(40)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "نشانهٔ هر کلید را با علامت درِ خودش تطبیق بده." : "Match each key's sign to the door with the same sign."}
        </span>
      </div>

      {/* key tray buttons (drag sources) */}
      {KEYS.map((k, i) => {
        if (matched.includes(k.sym)) return null;
        const isDragging = draggingIdx === i;
        return (
          <button
            key={`key${k.sym}`}
            type="button"
            {...drag.bind}
            onPointerDown={(e) => pressKey(i, e)}
            disabled={frozen}
            aria-label={fa ? `کلید ${k.fa}` : `${k.en} key`}
            className="absolute block rounded-full border-0 p-0"
            style={{
              left: `${pctX(k.x) + (isDragging ? dl : 0)}%`,
              top: `${pctY(KEY_Y) + (isDragging ? dt : 0)}%`,
              width: 86,
              height: 44,
              transform: "translate(-50%, -50%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              background: "#FFFDF5",
              border: "3px solid #4A2C6D",
              boxShadow: "0 3px 0 rgba(74,44,109,.4)",
              zIndex: isDragging ? 32 : 22,
              cursor: isDragging ? "grabbing" : frozen ? "default" : "grab",
              touchAction: "none",
              animation: hl && i === hintKey ? "l554-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <svg viewBox="0 0 64 30" width="44" height="22" aria-hidden>
              <circle cx="11" cy="15" r="9" fill="#FFD154" stroke="#4A2C6D" strokeWidth="3" />
              <circle cx="11" cy="15" r="3" fill="#FFFDF5" />
              <rect x="20" y="12" width="32" height="6" rx="3" fill="#FFD154" stroke="#4A2C6D" strokeWidth="3" />
              <rect x="44" y="18" width="5" height="7" rx="2" fill="#FFD154" stroke="#4A2C6D" strokeWidth="2.5" />
              <rect x="36" y="18" width="5" height="6" rx="2" fill="#FFD154" stroke="#4A2C6D" strokeWidth="2.5" />
            </svg>
            <SymIcon s={k.sym} />
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "هر کلید با نشانه‌اش درِ خودش را باز کرد!"
              : "Every key opened the door with its matching sign!"
            : fa
              ? "کلید را بکش و نزدیک درِ هم‌نشانه رها کن."
              : "Drag a key near the door with the matching sign."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #4A2C6D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همهٔ درها باز شدند!" : "All doors opened!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
