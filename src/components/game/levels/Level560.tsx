"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 560 — The Three Creatures («سه موجود»). DOCX (560):            */
/* «سه موجود هرکدام یک حقیقت و یک دروغ می‌گویند؛ پاسخ درست را پیدا کن.» */
/* solution: only the BRONZE key is consistent with all six claims      */
/* (gold breaks owl+fox+turtle; silver makes the owl lie twice).        */
/* Mechanic: Truth-Lie Pair Key Drag (medium).                          */
/* SCENE: owl (#9575CD), fox (#E57373), turtle (#4DB6AC) in a row, each */
/* with TWO small speech bubbles; grand violet gate on the right with a */
/* glowing keyhole. Three key chips (gold/silver/bronze) at the bottom. */
/* INTERACTION: drag a key chip (single pointer-drag, ghost rendered in */
/* SVG coords via sceneRef toSvg); drop within 85 SVG px of the gate    */
/* keyhole center (800,270) → evaluate: bronze → key snaps in, door     */
/* leaves swing open (l560-open keyframes), gold beam → win; gold/silver*/
/* → short inconsistency mistake; off-gate drops reset silently.        */
/* onProgress(.5) on first grab; win() sets 1.                          */
/* hintPulse: the bronze key chip.                                      */
/* DIFFERS from L551 statement-consistency picks and L554-style multi   */
/* key-door matching: exactly ONE drop target + speech-bubble logic.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

type KeyId = "gold" | "silver" | "bronze";
const KEY_COLORS: Record<KeyId, string> = { gold: "#E0A62B", silver: "#B0BEC5", bronze: "#A9642F" };
const KEYHOLE = { x: 800, y: 270 };
const SNAP_R = 85;

const BUBBLES: Array<{ cx: number; cy: number; tail: "l" | "r"; fa: string; en: string; d: number }> = [
  { cx: 86, cy: 76, tail: "r", fa: "کلید طلا دروازه را باز می‌کند.", en: "The gold key opens the gate.", d: 0 },
  { cx: 204, cy: 76, tail: "l", fa: "کلید نقره دروازه را باز نمی‌کند.", en: "The silver key does not open it.", d: 0.08 },
  { cx: 322, cy: 76, tail: "r", fa: "کلید طلا دروازه را باز نمی‌کند.", en: "The gold key does not open it.", d: 0.16 },
  { cx: 440, cy: 76, tail: "l", fa: "کلید نقره دروازه را باز می‌کند.", en: "The silver key opens the gate.", d: 0.24 },
  { cx: 558, cy: 76, tail: "r", fa: "کلید نقره دروازه را باز نمی‌کند.", en: "The silver key does not open it.", d: 0.32 },
  { cx: 676, cy: 76, tail: "l", fa: "کلید برنز دروازه را باز نمی‌کند.", en: "The bronze key does not open it.", d: 0.4 },
];

const KEYS: Array<{ id: KeyId; x: number; fa: string; en: string; bg: string; color: string }> = [
  { id: "gold", x: 200, fa: "کلید طلا", en: "Gold key", bg: "linear-gradient(180deg,#FFE792,#E0A62B)", color: "#6d4c00" },
  { id: "silver", x: 450, fa: "کلید نقره", en: "Silver key", bg: "linear-gradient(180deg,#F4F6F8,#B0BEC5)", color: "#37474f" },
  { id: "bronze", x: 700, fa: "کلید برنز", en: "Bronze key", bg: "linear-gradient(180deg,#D8A26E,#A9642F)", color: "#4e2a12" },
];

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

export default function Level560({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placedKey, setPlacedKey] = useState<KeyId | null>(() => (solved ? "bronze" : null));
  const [animateOpen, setAnimateOpen] = useState(false);
  const [dragging, setDragging] = useState<KeyId | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const everDraggedRef = useRef(false);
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

  function startDrag(id: KeyId, e: React.PointerEvent<HTMLButtonElement>) {
    if (frozen || placedKey === id) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sfx.tick();
    setDragging(id);
    if (!everDraggedRef.current) {
      everDraggedRef.current = true;
      onProgress(0.5);
    }
  }

  function onMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    setGhost(toSvg(e.clientX, e.clientY));
  }

  function onUp(e: React.PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    const id = dragging;
    setDragging(null);
    const p = toSvg(e.clientX, e.clientY);
    setGhost(null);
    if (Math.hypot(p.x - KEYHOLE.x, p.y - KEYHOLE.y) >= SNAP_R) return;
    dropKey(id);
  }

  function dropKey(id: KeyId) {
    if (id === "bronze") {
      sfx.pop();
      setPlacedKey("bronze");
      setAnimateOpen(true);
      timers.current.push(window.setTimeout(() => win(), 1100));
    } else if (id === "gold") {
      wrong({
        fa: "با گفته‌های هر سه موجود سازگار نیست!",
        en: "Inconsistent with all three creatures' claims!",
      });
    } else {
      wrong({
        fa: "اگر نقره باز کند، جغد هر دو گفته‌اش را دروغ می‌گوید!",
        en: "If silver opened, the owl would be lying twice!",
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const near = ghost !== null && Math.hypot(ghost.x - KEYHOLE.x, ghost.y - KEYHOLE.y) < SNAP_R;
  const leafStyle = (side: "l" | "r"): React.CSSProperties =>
    animateOpen
      ? {
          transformBox: "fill-box",
          transformOrigin: side === "l" ? "0% 50%" : "100% 50%",
          animation: `${side === "l" ? "l560-openL" : "l560-openR"} .9s ease-in forwards`,
        }
      : placedKey === "bronze"
        ? {
            transformBox: "fill-box",
            transformOrigin: side === "l" ? "0% 50%" : "100% 50%",
            transform: "scaleX(.12)",
          }
        : {};

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l560-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l560-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes l560-locked { 0%,100% { opacity: .15; } 50% { opacity: .6; } }
        @keyframes l560-openL { to { transform: scaleX(.12); } }
        @keyframes l560-openR { to { transform: scaleX(.12); } }
        @keyframes l560-beam { from { opacity: 0; } to { opacity: .65; } }
        @keyframes l560-spark { 0%,100% { opacity: .2; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* creatures + gate */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* creature ground shadows */}
          {[150, 380, 610].map((x) => (
            <ellipse key={`sh${x}`} cx={x} cy="216" rx="44" ry="7" fill="rgba(74,44,109,0.12)" />
          ))}

          {/* owl */}
          <g>
            <path d="M 128 132 L 136 112 L 146 130 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" strokeLinejoin="round" />
            <path d="M 172 132 L 164 112 L 154 130 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="150" cy="172" rx="36" ry="42" fill="#9575CD" stroke="#4A2C6D" strokeWidth="5" />
            <ellipse cx="150" cy="182" rx="22" ry="26" fill="#D1C4E9" />
            <circle cx="137" cy="158" r="12" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
            <circle cx="163" cy="158" r="12" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
            <circle cx="137" cy="158" r="5" fill="#2E1A47" />
            <circle cx="163" cy="158" r="5" fill="#2E1A47" />
            <path d="M 150 166 L 144 176 L 156 176 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 118 168 Q 108 186 122 198" fill="none" stroke="#4A2C6D" strokeWidth="4" strokeLinecap="round" />
            <path d="M 182 168 Q 192 186 178 198" fill="none" stroke="#4A2C6D" strokeWidth="4" strokeLinecap="round" />
            <line x1="142" y1="214" x2="142" y2="220" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
            <line x1="158" y1="214" x2="158" y2="220" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* fox */}
          <g>
            <path d="M 414 186 Q 448 196 442 166 Q 436 148 416 156" fill="#E57373" stroke="#B84A42" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="438" cy="158" r="7" fill="#FFF7DE" />
            <ellipse cx="380" cy="196" rx="26" ry="20" fill="#E57373" stroke="#B84A42" strokeWidth="5" />
            <rect x="368" y="214" width="10" height="10" rx="3" fill="#B84A42" />
            <rect x="388" y="214" width="10" height="10" rx="3" fill="#B84A42" />
            <path d="M 356 128 L 362 100 L 378 122 Z" fill="#E57373" stroke="#B84A42" strokeWidth="4" strokeLinejoin="round" />
            <path d="M 404 128 L 398 100 L 382 122 Z" fill="#E57373" stroke="#B84A42" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="380" cy="150" r="34" fill="#E57373" stroke="#B84A42" strokeWidth="5" />
            <ellipse cx="380" cy="168" rx="18" ry="12" fill="#FFF7DE" />
            <circle cx="380" cy="164" r="4" fill="#3E2723" />
            <circle cx="366" cy="142" r="5.5" fill="#2E1A47" />
            <circle cx="394" cy="142" r="5.5" fill="#2E1A47" />
          </g>

          {/* turtle */}
          <g>
            <path d="M 570 190 L 560 196 L 572 198 Z" fill="#4DB6AC" stroke="#2E7D6B" strokeWidth="3" strokeLinejoin="round" />
            <rect x="584" y="196" width="12" height="10" rx="4" fill="#2E7D6B" />
            <rect x="624" y="196" width="12" height="10" rx="4" fill="#2E7D6B" />
            <path d="M 574 192 A 36 34 0 0 1 646 192 Z" fill="#4DB6AC" stroke="#2E7D6B" strokeWidth="5" strokeLinejoin="round" />
            <path d="M 592 190 Q 610 162 628 190" fill="none" stroke="#2E7D6B" strokeWidth="3" />
            <line x1="601" y1="176" x2="601" y2="190" stroke="#2E7D6B" strokeWidth="3" />
            <line x1="619" y1="176" x2="619" y2="190" stroke="#2E7D6B" strokeWidth="3" />
            <circle cx="658" cy="178" r="13" fill="#A7D8CE" stroke="#2E7D6B" strokeWidth="4" />
            <circle cx="662" cy="174" r="3.5" fill="#2E1A47" />
            <path d="M 662 183 Q 668 186 664 188" fill="none" stroke="#2E7D6B" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* grand gate */}
          <rect x="722" y="383" width="160" height="16" rx="7" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" />
          <path d="M 735 385 L 735 245 A 67 67 0 0 1 869 245 L 869 385 Z" fill="#B39DDB" stroke="#4A2C6D" strokeWidth="6" />
          <path d="M 752 385 L 752 252 A 50 50 0 0 1 852 252 L 852 385 Z" fill="#2E1A47" />
          {!placedKey && (
            <path d="M 752 385 L 752 252 A 50 50 0 0 1 852 252 L 852 385 Z" fill="none" stroke="#FFD154" strokeWidth="3" style={{ animation: "l560-locked 1.8s ease-in-out infinite" }} />
          )}
          {/* gold light beam (visible when the doors open) */}
          <path
            d="M 762 385 L 766 262 A 40 40 0 0 1 838 262 L 842 385 Z"
            fill="#FFD154"
            style={{
              animation: animateOpen ? "l560-beam .9s .25s ease both" : undefined,
              opacity: !animateOpen && placedKey === "bronze" ? 0.65 : 0,
            }}
          />
          {placedKey === "bronze" && <circle cx="802" cy="300" r="40" fill="#FFE792" opacity="0.5" />}
          {/* door leaves */}
          <path d="M 752 385 L 752 252 A 50 50 0 0 1 802 202 L 802 385 Z" fill="#6A4C93" stroke="#4A2C6D" strokeWidth="4" style={leafStyle("l")} />
          <path d="M 802 385 L 802 202 A 50 50 0 0 1 852 252 L 852 385 Z" fill="#7E57B0" stroke="#4A2C6D" strokeWidth="4" style={leafStyle("r")} />
          {/* keyhole (on the closed doors) */}
          {!placedKey && (
            <g>
              <circle cx="802" cy="272" r="11" fill="#2E1A47" stroke="#FFD154" strokeWidth="2.5" />
              <path d="M 797 280 L 807 280 L 811 302 L 793 302 Z" fill="#2E1A47" stroke="#FFD154" strokeWidth="2" strokeLinejoin="round" />
            </g>
          )}
          {/* bronze key snapped into the keyhole */}
          {placedKey === "bronze" && (
            <g>
              <circle cx="772" cy="268" r="11" fill="#A9642F" stroke="#4A2C6D" strokeWidth="3" />
              <circle cx="772" cy="268" r="4" fill="#F7F2FC" />
              <rect x="780" y="264" width="36" height="8" rx="4" fill="#A9642F" stroke="#4A2C6D" strokeWidth="3" />
              <rect x="806" y="270" width="7" height="12" rx="2" fill="#A9642F" stroke="#4A2C6D" strokeWidth="2.5" />
              <rect x="816" y="270" width="7" height="12" rx="2" fill="#A9642F" stroke="#4A2C6D" strokeWidth="2.5" />
              {[
                [830, 240, 7],
                [775, 232, 5],
                [842, 268, 6],
              ].map(([sx, sy, sr], i) => (
                <path
                  key={`gsp${i}`}
                  d={star(sx, sy, sr)}
                  fill="#FFD154"
                  stroke="#C9A227"
                  strokeWidth="2"
                  style={{ animation: `l560-spark 1.2s ${i * 0.2}s ease-in-out infinite`, transformOrigin: `${sx}px ${sy}px` }}
                />
              ))}
            </g>
          )}
          {/* drop-target ring while dragging */}
          {dragging && (
            <circle cx={KEYHOLE.x} cy={KEYHOLE.y} r="60" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" opacity={near ? 0.95 : 0.4} />
          )}
          {/* drag ghost */}
          {dragging && ghost && (
            <g opacity="0.85">
              <circle cx={ghost.x - 12} cy={ghost.y} r="11" fill={KEY_COLORS[dragging]} stroke="#4A2C6D" strokeWidth="3" />
              <circle cx={ghost.x - 12} cy={ghost.y} r="4" fill="#4A2C6D" opacity="0.35" />
              <rect x={ghost.x - 2} y={ghost.y - 3.5} width="30" height="7" rx="3.5" fill={KEY_COLORS[dragging]} stroke="#4A2C6D" strokeWidth="3" />
              <rect x={ghost.x + 12} y={ghost.y + 2} width="6" height="9" rx="2" fill={KEY_COLORS[dragging]} stroke="#4A2C6D" strokeWidth="2.5" />
              <rect x={ghost.x + 21} y={ghost.y + 2} width="6" height="9" rx="2" fill={KEY_COLORS[dragging]} stroke="#4A2C6D" strokeWidth="2.5" />
            </g>
          )}
        </svg>
      </div>

      {/* instruction chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
            {fa
              ? `${num(3, fa ? "fa" : "en")} موجود هر کدام یک راست و یک دروغ می‌گویند؛ کلید درست را به دروازه بکش!`
              : `${num(3, fa ? "fa" : "en")} creatures, each telling one truth and one lie — drag the consistent key to the gate!`}
          </span>
        </div>
      )}

      {/* speech bubbles */}
      {BUBBLES.map((b, i) => (
        <div
          key={`bb${i}`}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(b.cx)}%`,
            top: `${pctY(b.cy)}%`,
            transform: "translate(-50%, -50%)",
            width: 112,
            zIndex: 18,
            animation: `l560-fade .5s ${b.d}s ease both`,
          }}
        >
          <div className="relative rounded-xl px-1.5 py-1 text-center text-[9.5px] font-black leading-[1.3]" style={{ background: "#FFFDF5", border: "2.5px solid #4A2C6D", color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? b.fa : b.en}
            <span
              style={{
                position: "absolute",
                bottom: -6,
                ...(b.tail === "r" ? { right: 16 } : { left: 16 }),
                width: 11,
                height: 11,
                background: "#FFFDF5",
                borderRight: b.tail === "r" ? "2.5px solid #4A2C6D" : "none",
                borderLeft: b.tail === "l" ? "2.5px solid #4A2C6D" : "none",
                borderBottom: "2.5px solid #4A2C6D",
                transform: "rotate(45deg)",
              }}
            />
          </div>
        </div>
      ))}

      {/* creature name pills */}
      {[
        { x: 150, fa: "جغد", en: "Owl" },
        { x: 380, fa: "روباه", en: "Fox" },
        { x: 610, fa: "لاک‌پشت", en: "Turtle" },
      ].map((c) => (
        <div key={`nm${c.x}`} className="pointer-events-none absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(238)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-2 py-0.5 text-[9px] font-black" style={{ background: "#4A2C6D", color: "#F7F2FC" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? c.fa : c.en}
          </span>
        </div>
      ))}

      {/* gate sign */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(802)}%`, top: `${pctY(148)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2 py-0.5 text-[9px] font-black" style={{ background: "#9575CD", color: "#F7F2FC", border: "2px solid #4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "دروازه" : "Gate"}
        </span>
      </div>

      {/* key chips */}
      {KEYS.map((k) => (
        <button
          key={k.id}
          type="button"
          onPointerDown={(e) => startDrag(k.id, e)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          disabled={frozen || (k.id === "bronze" && placedKey === "bronze")}
          aria-label={fa ? k.fa : k.en}
          className="absolute block rounded-2xl border-0 p-0"
          style={{
            left: `${pctX(k.x)}%`,
            top: `${pctY(405)}%`,
            width: 110,
            height: 44,
            transform: "translate(-50%, -50%)",
            background: k.bg,
            border: "3px solid #4A2C6D",
            borderRadius: 14,
            boxShadow: "0 3px 0 rgba(74,44,109,.35)",
            zIndex: 22,
            cursor: frozen ? "default" : "grab",
            touchAction: "none",
            opacity: k.id === "bronze" && placedKey === "bronze" ? 0.25 : 1,
            animation: hl && k.id === "bronze" ? "l560-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <span className="block text-center text-[11px] font-black leading-[36px]" style={{ color: k.color }} dir={fa ? "rtl" : "ltr"}>
            {fa ? k.fa : k.en}
          </span>
        </button>
      ))}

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
              ? "کلید برنز تنها گفته‌ها را بی‌تناقض می‌کند!"
              : "Only the bronze key fits every claim!"
            : fa
              ? "کلید را بکش و روی کلیدِ دروازه رها کن."
              : "Drag a key and drop it on the gate's keyhole."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازه باز شد!" : "The gate swings open!"}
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
