"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 411 — The Coded Message. DOCX: «پیام رمزگذاری‌شده را رمزگشایی */
/* کن.» / «حروف را طبق کلید رمز روی میز جایگزین کن.» / "Decode the     */
/* encrypted message." / "Replace the letters using the cipher key on  */
/* the desk."                                                          */
/* Mechanic: Cipher Key Slot Decode (special, multi-drag). A big       */
/* wooden desk with spy evidence: LEFT a cream KEY CARD at (184,185)   */
/* showing three rows: square→پ، triangle→د، circle→ر. CENTER a        */
/* message paper strip (450,222) with THREE slots left→right: [circle] */
/* (384,228) [triangle] (450,228) [square] (516,228) + a note          */
/* «از راست بخوان» / "Read from the right" (Persian reads RTL, so      */
/* rightmost square = پ). BOTTOM: three draggable letter tiles پ د ر   */
/* at (300,380), (450,380), (600,380). Dropping a tile on its          */
/* matching-shape slot snaps the letter in with gold glow + sfx.pop +  */
/* onProgress(n/3); a WRONG slot → tile springs back + slot shake +    */
/* rate-limited mistake «این شکافِ این حرف نیست؛ به کلید رمز نگاه       */
/* کن». All 3 placed → the paper shows «پدر» big and glowing,          */
/* sfx.chime → sparkle → fanfare → pill + confetti → onSolved ≈2s.     */
/* HARD RULE: tile/slot refs live in useRef arrays accessed ONLY as    */
/* .current[i] (Level393 multi-drag pattern). hintPulse pulses the     */
/* key card.                                                           */
/* KEY COORDS: key card (184,185); slots (384,228)/(450,228)/          */
/* (516,228); tiles (300,380)/(450,380)/(600,380).                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#7EA8D8", "#F48FB1", "#7FCB8F"];
const SLOT_Y = 228;

const SLOTS = [
  { x: 384, kind: "circle" as const },
  { x: 450, kind: "triangle" as const },
  { x: 516, kind: "square" as const },
];
const TILES = [
  { x: 300, ch: "پ", slot: 2, fa: "کاشی پ", en: "tile P" },
  { x: 450, ch: "د", slot: 1, fa: "کاشی د", en: "tile D" },
  { x: 600, ch: "ر", slot: 0, fa: "کاشی ر", en: "tile R" },
];
const KEY_ROWS: Array<{ kind: "circle" | "triangle" | "square"; ch: string }> = [
  { kind: "square", ch: "پ" },
  { kind: "triangle", ch: "د" },
  { kind: "circle", ch: "ر" },
];

function KeyShape({ kind }: { kind: "circle" | "triangle" | "square" }) {
  return (
    <svg viewBox="0 0 28 28" className="block h-full w-full" aria-hidden>
      {kind === "circle" && <circle cx="14" cy="14" r="9.5" fill="none" stroke="#C9A227" strokeWidth="3" />}
      {kind === "triangle" && <path d="M 14 4 L 24 23 L 4 23 Z" fill="none" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />}
      {kind === "square" && <rect x="4.5" y="4.5" width="19" height="19" rx="3" fill="none" stroke="#C9A227" strokeWidth="3" />}
    </svg>
  );
}

export default function Level411({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [done, setDone] = useState(false);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placed.filter(Boolean).length;
  const allPlaced = placedCount === 3;
  const hlKey = hintPulse > 0 && !allPlaced && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  function placeTile(i: number) {
    setPlaced((prev) => {
      const nx = [...prev];
      nx[i] = true;
      return nx;
    });
    sfx.pop();
    const n = placedCount + 1;
    onProgress(n / 3);
    if (n >= 3) winSeq();
  }

  function dropTile(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current || placed[i]) {
      api.reset();
      return;
    }
    /* nearest-center match: the three slots sit side by side, so a
       first-match loop could steal a drop landing in a neighbour's
       padded rect */
    let hit = -1;
    let bestD = Infinity;
    for (let j = 0; j < 3; j++) {
      const tileEl = tileRefs.current[i];
      const slotEl = slotRefs.current[j];
      if (!tileEl || !slotEl || !overElement(tileEl, slotEl, 24)) continue;
      const a = tileEl.getBoundingClientRect();
      const b = slotEl.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        hit = j;
      }
    }
    api.reset();
    if (hit === TILES[i].slot) {
      placeTile(i);
      return;
    }
    if (hit >= 0) {
      /* wrong slot */
      sfx.whoosh();
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      setShakeSlot(hit);
      timers.current.push(setTimeout(() => setShakeSlot(null), 700));
      onMistake({
        fa: "این شکافِ این حرف نیست؛ به کلید رمز نگاه کن",
        en: "That slot is not for this letter; look at the cipher key",
      });
      return;
    }
    sfx.whoosh();
  }

  const drag0 = useDragMove((_d, api) => dropTile(0, api));
  const drag1 = useDragMove((_d, api) => dropTile(1, api));
  const drag2 = useDragMove((_d, api) => dropTile(2, api));
  const drags = [drag0, drag1, drag2];

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l411-hint { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l411-no { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 60% { transform: translateX(4px); } }
        @keyframes l411-word { 0% { transform: scale(.3); opacity: 0; } 55% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l411-word-pulse { 0%,100% { transform: scale(1); text-shadow: 0 0 8px rgba(255,209,84,.9); } 50% { transform: scale(1.1); text-shadow: 0 0 20px #FFD154; } }
      `}</style>

      {/* desk with spy evidence */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="6" />
          {/* bunting on the wall strip */}
          <line x1="40" y1="52" x2="860" y2="52" stroke="#B98E5A" strokeWidth="3" />
          {[
            { x: 90, c: "#FFD154" },
            { x: 220, c: "#F48FB1" },
            { x: 350, c: "#7FCB8F" },
            { x: 480, c: "#7EA8D8" },
            { x: 610, c: "#FFD154" },
            { x: 740, c: "#F48FB1" },
          ].map((f, k) => (
            <path key={`fl${k}`} d={`M ${f.x} 52 L ${f.x + 26} 52 L ${f.x + 13} 76 Z`} fill={f.c} stroke="#C9A227" strokeWidth="2" />
          ))}
          {/* big wooden desk surface */}
          <rect x="40" y="104" width="820" height="326" rx="20" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <rect x="40" y="104" width="820" height="12" rx="6" fill="#A98274" />
          {[150, 210, 270, 330, 390].map((y) => (
            <line key={y} x1="50" y1={y} x2="850" y2={y} stroke="#7A5F55" strokeWidth="2.5" opacity=".45" />
          ))}
          {/* coffee cup décor */}
          <rect x="796" y="138" width="36" height="28" rx="7" fill="#FFFDF5" stroke="#B98E5A" strokeWidth="3" />
          <path d="M 832 144 Q 844 150 832 158" stroke="#B98E5A" strokeWidth="3" fill="none" />
          <path d="M 806 128 Q 803 122 807 116 M 818 128 Q 815 122 819 116" stroke="#C9C4B8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* magnifier décor lying on the desk */}
          <g transform="rotate(28 92 402)">
            <circle cx="92" cy="402" r="20" fill="rgba(214,236,255,.5)" stroke="#C9A227" strokeWidth="5" />
            <line x1="106" y1="416" x2="120" y2="430" stroke="#6D4C41" strokeWidth="9" strokeLinecap="round" />
          </g>
          {/* pencil décor */}
          <g transform="rotate(-12 744 398)">
            <rect x="714" y="394" width="52" height="9" rx="3" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
            <path d="M 766 394 L 778 398.5 L 766 403 Z" fill="#E8A26B" stroke="#C9A227" strokeWidth="2" />
          </g>
          {/* message paper strip */}
          <rect x="300" y="150" width="300" height="150" rx="16" fill="#FFFDF5" stroke="#B98E5A" strokeWidth="4" />
          <path d="M 316 168 L 584 168" stroke="#E8D5B5" strokeWidth="2.5" strokeDasharray="6 6" />
        </svg>
      </div>

      {/* cipher key card */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(184)}%`,
          top: `${pctY(185)}%`,
          width: "21%",
          minWidth: 178,
          transform: "translate(-50%, -50%)",
          zIndex: 11,
          animation: hlKey ? "l411-hint 1s ease-in-out infinite" : undefined,
        }}
        aria-hidden
      >
        <div style={{ background: "#FFFDF5", border: "4px solid #C9A227", borderRadius: 14, padding: "8px 10px", boxShadow: "0 4px 8px rgba(0,0,0,.12)" }} dir={fa ? "rtl" : "ltr"}>
          <p className="text-center text-[.72rem] font-black text-[#8D6E63]" style={{ margin: 0 }}>
            {fa ? "کلید رمز" : "Cipher key"}
          </p>
          {KEY_ROWS.map((r, k) => (
            <div key={k} className="flex items-center justify-between" style={{ padding: "4px 2px", borderTop: k ? "2px dashed #E8D5B5" : undefined }}>
              <span className="text-xl font-black text-[#4A3660]" style={{ lineHeight: 1.1 }}>
                {r.ch}
              </span>
              <span style={{ width: "30%" }}>
                <KeyShape kind={r.kind} />
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* «read from the right» note on the paper */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(174)}%`, transform: "translate(-50%, -50%)", zIndex: 9 }} aria-hidden>
        <p className="text-center text-[.78rem] font-black text-[#8D6E63]" style={{ margin: 0, ...CAPTION_STYLE }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "از راست بخوان" : "Read from the right"}
        </p>
      </div>

      {/* shape slots on the paper */}
      {SLOTS.map((s, j) => (
        <div
          key={`sl${j}`}
          ref={(el) => {
            slotRefs.current[j] = el;
          }}
          className="absolute"
          style={{
            left: `${pctX(s.x)}%`,
            top: `${pctY(SLOT_Y)}%`,
            width: "7.4%",
            minWidth: 56,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 14,
            border: "3px dashed #C9A227",
            borderRadius: 12,
            background: "rgba(255,209,84,.1)",
            animation: shakeSlot === j ? "l411-no .5s ease both" : undefined,
          }}
        >
          <div className="h-full w-full" style={{ padding: "16%", opacity: placed.some((p, i) => p && TILES[i].slot === j) ? 0.3 : 0.75 }}>
            <KeyShape kind={s.kind} />
          </div>
        </div>
      ))}

      {/* letters snapped into their slots */}
      {SLOTS.map((s, j) => {
        const tileIdx = TILES.findIndex((t) => t.slot === j);
        if (tileIdx < 0 || !placed[tileIdx]) return null;
        return (
          <div
            key={`lt${j}`}
            className="pointer-events-none absolute flex items-center justify-center"
            style={{
              left: `${pctX(s.x)}%`,
              top: `${pctY(SLOT_Y)}%`,
              width: "7.4%",
              minWidth: 56,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              animation: allPlaced ? "l411-word-pulse 1s ease-in-out infinite" : undefined,
            }}
            aria-hidden
          >
            <span
              className="font-black text-[#C9A227]"
              style={{ fontSize: "1.9rem", lineHeight: 1, animation: "pop-in .3s ease both", textShadow: "0 0 10px rgba(255,209,84,.95), 0 1px 0 #FFFDF5" }}
              dir="rtl"
            >
              {TILES[tileIdx].ch}
            </span>
          </div>
        );
      })}

      {/* the decoded word پدر glowing on the paper */}
      {allPlaced && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(283)}%`, transform: "translate(-50%, -50%)", zIndex: 17 }} aria-hidden>
          <span
            className="block text-center font-black text-[#C9A227]"
            style={{ fontSize: "2.3rem", lineHeight: 1, animation: "l411-word .5s ease both, l411-word-pulse 1.2s .5s ease-in-out infinite", textShadow: "0 0 14px rgba(255,209,84,.95)" }}
            dir="rtl"
          >
            پدر
          </span>
        </div>
      )}

      {/* draggable letter tiles */}
      {TILES.map((t, i) =>
        placed[i] ? null : (
          <div
            key={`tl${i}`}
            className="absolute"
            style={{ left: `${pctX(t.x)}%`, top: `${pctY(380)}%`, width: "9.5%", minWidth: 74, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: drags[i].dragging ? 50 : 12 }}
          >
            <button
              type="button"
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              {...(solved || done ? {} : drags[i].bind)}
              disabled={solved || done}
              aria-label={fa ? t.fa : t.en}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${drags[i].x}px, ${drags[i].y}px)`,
                transition: drags[i].dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: drags[i].dragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))",
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center"
                style={{ background: "#FFF4DF", border: "4px solid #C9A227", borderRadius: 16, transform: `rotate(${i === 0 ? -3 : i === 1 ? 2 : -2}deg)` }}
              >
                <span className="font-black text-[#4A3660]" style={{ fontSize: "2rem", lineHeight: 1 }} dir="rtl">
                  {t.ch}
                </span>
              </div>
            </button>
          </div>
        )
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done || allPlaced
            ? fa
              ? "پیام رمزگشایی شد؛ پیام «پدر» بود! ✨"
              : "Message decoded: it reads 'father'! ✨"
            : placedCount > 0
              ? fa
                ? "آفرین! بقیهٔ حروف را هم جای درستشان بگذار."
                : "Great! Place the rest of the letters too."
              : fa
                ? "حروف را با کمک کلید رمز در شکاف‌ها بگذار!"
                : "Use the cipher key to place the letters in the slots!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پیام رمزگشایی شد: پدر! ✨" : "Message decoded: it reads 'father'! ✨"}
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
