"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 526 — The Matchstick Line («کبریت‌ها»). DOCX:                 */
/* «یک خط اضافه کن تا معادله درست شود: ۵ + ۵ + ۵ = ۵۵۰» — add one      */
/* stroke to the equals sign: 5+5+5 ≠ 550 becomes a true statement.   */
/* Mechanic: Spare-Match Not-Equal Drag (special). Mind Lab.          */
/* SCENE: cork board; the matchstick equation 5+5+5=550 built from     */
/* wooden sticks with red heads (7-segment glyphs, ~34px digits). The */
/* equals sign is two horizontal sticks at (560,240). ONE spare match */
/* rests in a tray at (450,398) — draggable.                          */
/* INTERACTION: drag the spare match onto the equals sign → a red     */
/* diagonal stroke turns = into ≠, the equation glows (it is now      */
/* TRUE) → win. Dropping anywhere else → mistake + match returns.     */
/* hintPulse: the spare match.                                        */
/* KEY LAYOUT: equation y 240, x 250..760; equals (560,240); spare     */
/* match base (450,398).                                              */
/* DIFFERS from L77 (strike a match to light it): here the match is a  */
/* building block for the ≠ sign — new mechanism.                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const EQ_Y = 240;
const U = 17; /* stick segment length */
const GLYPH_X: Record<string, number> = { "1": 250, "+1": 305, "2": 360, "+2": 415, "3": 470, "=": 540, "5": 610, "6": 663, "0": 716 };

/* 7-segment sticks for a digit cell at (gx, gy) */
const SEG: Record<string, [number, number][]> = {
  a: [
    [0, -34],
    [U, -34],
  ],
  b: [
    [17, -34],
    [17, -17],
  ],
  c: [
    [17, 0],
    [17, 17],
  ],
  d: [
    [0, 17],
    [17, 17],
  ],
  e: [
    [0, 0],
    [0, 17],
  ],
  f: [
    [0, -34],
    [0, -17],
  ],
  g: [
    [0, -17],
    [17, -17],
  ],
};
const DIGIT_SEGS: Record<string, string[]> = {
  "5": ["a", "f", "g", "c", "d"],
  "0": ["a", "b", "c", "d", "e", "f"],
};

function Stick({ x1, y1, x2, y2, red }: { x1: number; y1: number; x2: number; y2: number; red?: boolean }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const len = Math.hypot(dx, dy);
  const headAt = ang > 90 || ang < -90 ? [x1, y1] : [x2, y2];
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#C98A3B" strokeWidth="7" strokeLinecap="round" />
      <circle cx={headAt[0]} cy={headAt[1]} r="4.6" fill="#D9534F" />
    </g>
  );
}

function Digit({ x, d }: { x: number; d: string }) {
  return (
    <g>
      {DIGIT_SEGS[d].map((s) => {
        const [p, q] = SEG[s];
        return <Stick key={`${x}-${s}`} x1={x + p[0]} y1={p[1]} x2={x + q[0]} y2={q[1]} />;
      })}
    </g>
  );
}

function SpareMatch({ used, frozen, hl, hintPulse, onDrop, onWrong }: { used: boolean; frozen: boolean; hl: boolean; hintPulse: number; onDrop: (ok: boolean) => void; onWrong: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (used || frozen || !d.everMoved) {
      if (used || frozen) api.reset();
      return;
    }
    const box = ref.current?.parentElement?.getBoundingClientRect();
    const bx = box ? box.x + ((450 / 900) * 0.96 + 0.02) * box.width + d.x : 0;
    const by = box ? box.y + ((398 / 460) * 0.82 + 0.02) * box.height + d.y : 0;
    const eq = ref.current?.parentElement?.querySelector("[data-equals]")?.getBoundingClientRect();
    const ok = !!eq && bx >= eq.left - 30 && bx <= eq.right + 30 && by >= eq.top - 26 && by <= eq.bottom + 26;
    if (!ok) {
      api.reset();
      onWrong();
      return;
    }
    api.reset();
    onDrop(true);
  });
  return (
    <div
      ref={(el) => {
        ref.current = el;
      }}
      role="img"
      aria-label="کبریت یدکی"
      {...(used || frozen ? {} : drag.bind)}
      className="absolute"
      style={{
        touchAction: "none",
        left: `${pctX(450)}%`,
        top: `${pctY(398)}%`,
        width: "12%",
        minWidth: 58,
        aspectRatio: "1 / 0.34",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 26,
        cursor: used || frozen ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .35s ease",
        opacity: used ? 0 : 1,
        animation: hl ? `l526-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        filter: "drop-shadow(0 3px 5px rgba(0,0,0,.2))",
      }}
    >
      <svg viewBox="0 0 90 30" className="block h-full w-full" aria-hidden>
        <line x1="4" y1="15" x2="78" y2="15" stroke="#C98A3B" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="80" cy="15" rx="9" ry="7" fill="#D9534F" stroke="#A93B38" strokeWidth="2" />
      </svg>
    </div>
  );
}

export default function Level526({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [used, setUsed] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    setUsed(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function handleDrop() {
    if (used || celebrate) return;
    if (!triedRef.current) {
      triedRef.current = true;
      onProgress(0.5);
    }
    win();
  }

  function dropElsewhere() {
    wrong({ fa: "خط باید روی علامت مساوی برود!", en: "The stroke must land on the equals sign!" });
  }

  const frozen = solved || celebrate;
  const hlMatch = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l526-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l526-ink { 0% { transform: scale(0); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l526-glow { 0%,100% { filter: drop-shadow(0 0 4px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
      `}</style>

      {/* board backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          {/* cork board */}
          <rect x="70" y="90" width="760" height="240" rx="18" fill="#E3CDA4" stroke="#8C5A2B" strokeWidth="6" />
          <rect x="86" y="104" width="728" height="212" rx="12" fill="#F0E2C4" stroke="#C9B187" strokeWidth="3" />
          {/* tray */}
          <rect x="370" y="374" width="160" height="52" rx="14" fill="#C9B0C2" stroke="#9C6B8E" strokeWidth="4" />
        </svg>
      </div>

      {/* the equation */}
      <div className="absolute" style={{ left: `${pctX(480)}%`, top: `${pctY(240)}%`, width: "78%", minWidth: 230, aspectRatio: "560 / 90", transform: "translate(-50%, -50%)", zIndex: 16, animation: celebrate ? "l526-glow 1.3s ease-in-out infinite" : undefined }} aria-label={fa ? "معادلهٔ کبریت" : "matchstick equation"}>
        <svg viewBox="0 0 560 90" className="block h-full w-full" preserveAspectRatio="xMidYMid meet">
          {/* digits 5 + 5 + 5 = 550 */}
          <g transform="translate(30 45)">
            <Digit x={0} d="5" />
            {/* plus 1 */}
            <Stick x1={72} y1={-8} x2={104} y2={-8} />
            <Stick x1={88} y1={-24} x2={88} y2={8} />
            <g transform="translate(128 0)">
              <Digit x={0} d="5" />
            </g>
            {/* plus 2 */}
            <Stick x1={200} y1={-8} x2={232} y2={-8} />
            <Stick x1={216} y1={-24} x2={216} y2={8} />
            <g transform="translate(256 0)">
              <Digit x={0} d="5" />
            </g>
            {/* equals (two sticks) — drop target */}
            <g data-equals="1">
              <Stick x1={318} y1={-14} x2={352} y2={-14} />
              <Stick x1={318} y1={2} x2={352} y2={2} />
              {celebrate && (
                <g style={{ animation: "l526-ink .45s ease both", transformOrigin: "335px -6px" }}>
                  <line x1="322" y1="10" x2="348" y2="-22" stroke="#B23A48" strokeWidth="7" strokeLinecap="round" />
                </g>
              )}
            </g>
            <g transform="translate(382 0)">
              <Digit x={0} d="5" />
              <g transform="translate(38 0)">
                <Digit x={0} d="5" />
              </g>
              <g transform="translate(76 0)">
                <Digit x={0} d="0" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* an invisible drop helper zone over the equals (extra click safety) */}
      <div data-equals="1" className="absolute" style={{ left: `${pctX(540)}%`, top: `${pctY(EQ_Y - 6)}%`, width: "9%", minWidth: 56, height: "16%", transform: "translate(-50%, -50%)", zIndex: 18 }} aria-hidden />

      {/* spare match */}
      <SpareMatch used={used || frozen} frozen={frozen} hl={hlMatch} hintPulse={hintPulse} onDrop={handleDrop} onWrong={dropElsewhere} />

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "9%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "یک خط اضافه کن تا معادله درست شود!" : "Add one stroke to make the equation true!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "66%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "با یک خط، مساوی شد نابرابر؛ حالا جمله درست است!"
              : "One stroke turned equals into not-equals; the statement is true now!"
            : fa
              ? "کبریت یدکی را روی علامت مساوی بگذار."
              : "Drop the spare match on the equals sign."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "۵+۵+۵ ≠ ۵۵۰ درست است!" : "5+5+5 ≠ 550 is true!"}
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
