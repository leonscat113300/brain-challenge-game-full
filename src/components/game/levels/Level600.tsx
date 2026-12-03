"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 600 — Title-Rub Word Gift Finale. DOCX (600):                 */
/* «آخرین معما: آیا تو واقعاً استاد معماها هستی؟ استاد می‌گوید: برای    */
/* پیروزی باید چیزی را به من بدهی که از ابتدا همراهت بوده، اما در      */
/* هیچ‌کدام از صندوق‌ها نیست.» solution: «تمام اشیای داخل صفحه را کنار */
/* بزن؛ سپس انگشتت را روی خود عنوان مرحله بکش تا کلمه «هوش» آشکار شود  */
/* و آن را به استاد بده.» + DOCX ending scene: gates light, the master */
/* appears, a golden trophy and the title «استاد بزرگ معماها».         */
/* SCENE: a treasury with the master on the right, four draggable      */
/* chests (each opens to a wrong trinket) and the level's own TITLE    */
/* plaque up top. Rubbing the plaque (>=620px of finger travel) fades  */
/* the gold frost and reveals the glowing word «هوش»/"WITS"; dragging  */
/* that word into the master's raised hands triggers the DOCX ending   */
/* card: trophy, «استاد بزرگ معماها», «تبریک! تو تمام ۶۰۰ مرحله را پشت */
/* سر گذاشتی!» and «۶۰۰ / ۶۰۰». No fail states — gentle feedback only. */
/* DIFFERS from L59 gray-layer scratch and every earlier reveal: the   */
/* scratch surface is the level title itself and the reveal is a gift  */
/* handed to the master — meta finale with the 600-level ending card.  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#E0A62B", "#9A2C69", "#C9A0DC"];
const RUB_TARGET = 620;

const CHESTS = [
  { x: 120, accent: "#E0507C", item: "coin" },
  { x: 280, accent: "#7FD8CF", item: "gem" },
  { x: 430, accent: "#C9A0DC", item: "star" },
  { x: 580, accent: "#E0A62B", item: "key" },
] as const;

type ChestItemKind = (typeof CHESTS)[number]["item"];

function TrinketIcon({ kind, size = 26 }: { kind: ChestItemKind; size?: number }) {
  if (kind === "coin") {
    return (
      <svg viewBox="0 0 26 26" width={size} height={size} aria-hidden>
        <circle cx="13" cy="13" r="10" fill="#E0A62B" stroke="#C9A227" strokeWidth="2" />
        <circle cx="13" cy="13" r="5.5" fill="none" stroke="#C9A227" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === "gem") {
    return (
      <svg viewBox="0 0 26 26" width={size} height={size} aria-hidden>
        <path d="M6,10 L13,4 L20,10 L13,22 Z" fill="#7FD8CF" stroke="#3AA8A0" strokeWidth="2" strokeLinejoin="round" />
        <path d="M6,10 L20,10" stroke="#3AA8A0" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 26 26" width={size} height={size} aria-hidden>
        <path d="M13,2 L15.4,9 L23,9.4 L17,13.8 L19.2,21 L13,16.8 L6.8,21 L9,13.8 L3,9.4 L10.6,9 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 26 26" width={size} height={size} aria-hidden>
      <circle cx="9" cy="9" r="5" fill="none" stroke="#E0A62B" strokeWidth="3" />
      <path d="M12.5,12.5 L21,21 M17,17 L21,13 M19,19 L22,16" stroke="#E0A62B" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* One draggable treasure chest; opens its lid on the first real drag. */
function ChestItem({
  lang,
  baseX,
  accent,
  item,
  frozen,
  onFirstMove,
}: {
  lang: "fa" | "en";
  baseX: number;
  accent: string;
  item: ChestItemKind;
  frozen: boolean;
  onFirstMove: () => void;
}) {
  const fa = lang === "fa";
  const lidOpenRef = useRef(false);
  const [lidOpen, setLidOpen] = useState(false);
  const [showLabel, setShowLabel] = useState(false);
  const timers = useRef<number[]>([]);
  const d = useDragMove((st) => {
    if (frozen) return;
    if (st.everMoved && (Math.abs(st.x) > 34 || Math.abs(st.y) > 14) && !lidOpenRef.current) {
      lidOpenRef.current = true;
      setLidOpen(true);
      setShowLabel(true);
      sfx.pop();
      timers.current.push(window.setTimeout(() => setShowLabel(false), 1700));
      onFirstMove();
    }
  });

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function release() {
    if (frozen) return;
    if (d.everMoved && (Math.abs(d.x) > 34 || Math.abs(d.y) > 14)) {
      if (!lidOpen) {
        setLidOpen(true);
        setShowLabel(true);
        sfx.pop();
        timers.current.push(window.setTimeout(() => setShowLabel(false), 1700));
        onFirstMove();
      }
    }
  }

  return (
    <div className="absolute" style={{ left: `${pctX(baseX)}%`, top: `${pctY(395)}%`, zIndex: 24 }}>
      {showLabel && (
        <div className="pointer-events-none absolute px-2 py-1" style={{ left: "50%", top: -40, transform: "translateX(-50%)", background: "#FFF8E1", border: "2.5px solid #C9A227", borderRadius: 999, whiteSpace: "nowrap", animation: "pop-in .3s ease both" }}>
          <span className="text-[10px] font-black" style={{ color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "این هم نیست!" : "Not this either!"}
          </span>
        </div>
      )}
      <div
        {...d.bind}
        style={{ ...d.bind.style, transform: `translate(${d.x}px, ${d.y}px)`, cursor: frozen ? "default" : "grab" }}
        role="button"
        aria-label={fa ? "صندوق گنج" : "treasure chest"}
      >
        <svg viewBox="0 0 110 74" width="104" height="70" aria-hidden>
          {/* body */}
          <rect x="8" y="30" width="94" height="38" rx="8" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="3" />
          {/* lid */}
          <g style={{ transform: lidOpen ? "rotate(-30deg)" : "rotate(0deg)", transformOrigin: "14px 32px", transition: "transform .45s ease" }}>
            <rect x="8" y="16" width="94" height="18" rx="8" fill="#A5703C" stroke="#5E3A1C" strokeWidth="3" />
          </g>
          {/* bands */}
          <rect x="26" y="16" width="8" height="52" rx="3" fill="#E0A62B" stroke="#C9A227" strokeWidth="1.5" />
          <rect x="76" y="16" width="8" height="52" rx="3" fill="#E0A62B" stroke="#C9A227" strokeWidth="1.5" />
          {/* lock */}
          <rect x="49" y="30" width="12" height="14" rx="3" fill={accent} stroke="#5E3A1C" strokeWidth="2" />
          {/* trinket peeking when open */}
          {lidOpen && <g transform="translate(43,-6)"><TrinketIcon kind={item} size={24} /></g>}
        </svg>
      </div>
    </div>
  );
}

/* The revealed word chip; draggable so it can be handed to the master. */
function WordChip({
  lang,
  frozen,
  handsRef,
  onHandOver,
}: {
  lang: "fa" | "en";
  frozen: boolean;
  handsRef: React.RefObject<HTMLDivElement | null>;
  onHandOver: () => void;
}) {
  const fa = lang === "fa";
  const ref = useRef<HTMLDivElement | null>(null);
  const d = useDragMove((_st, api) => {
    if (frozen) return;
    if (overElement(ref, handsRef, 46)) {
      onHandOver();
    } else {
      api.reset();
      sfx.tick();
    }
  });

  return (
    <div
      ref={ref}
      {...d.bind}
      className="absolute flex items-center justify-center"
      style={{
        left: `${pctX(430)}%`,
        top: `${pctY(70)}%`,
        transform: `translate(-50%, -50%) translate(${d.x}px, ${d.y}px)`,
        width: 118,
        height: 52,
        background: "#FFF8E1",
        border: "3.5px solid #C9A227",
        borderRadius: 16,
        boxShadow: "0 0 18px #FFD154, 0 3px 0 rgba(0,0,0,.3)",
        cursor: frozen ? "default" : "grab",
        zIndex: 30,
        animation: "pop-in .45s ease both",
        ...d.bind.style,
      }}
    >
      <span className="text-[22px] font-black" style={{ color: "#B8860B", textShadow: "0 0 10px #FFD154" }} dir={fa ? "rtl" : "ltr"}>
        {fa ? "هوش" : "WITS"}
      </span>
    </div>
  );
}

export default function Level600({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  void onMistake; // the finale has no fail states — gentle feedback only
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [revealed, setRevealed] = useState(() => solved);
  const [given, setGiven] = useState(() => solved);
  const [ending, setEnding] = useState(() => solved);
  const [masterBubble, setMasterBubble] = useState(false);
  const [rubFrac, setRubFrac] = useState(() => (solved ? 1 : 0));
  const [rubbing, setRubbing] = useState(false);
  const [sparkPt, setSparkPt] = useState<{ x: string; y: string } | null>(null);
  const movedCount = useRef(0);
  const progStep = useRef(0);
  const revealedRef = useRef(solved);
  const plaqueRef = useRef<HTMLDivElement | null>(null);
  const handsRef = useRef<HTMLDivElement | null>(null);
  const rubDown = useRef(false);
  const rubTotal = useRef(0);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  function bumpProgress(p: number) {
    if (p > progStep.current) {
      progStep.current = p;
      onProgress(p);
    }
  }

  function win() {
    setCelebrate(true);
    bumpProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => setEnding(true), 1400));
    timers.current.push(window.setTimeout(() => onSolved(), 4800));
  }

  function reveal() {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    sfx.sparkle();
    bumpProgress(0.75);
  }

  /* --- title plaque rub-to-reveal --- */
  function plaquePoint(e: React.PointerEvent) {
    const r = plaqueRef.current?.getBoundingClientRect();
    if (!r) return null;
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }
  function onPlaqueDown(e: React.PointerEvent) {
    if (frozen || revealed) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    rubDown.current = true;
    setRubbing(true);
    lastPt.current = plaquePoint(e);
  }
  function onPlaqueMove(e: React.PointerEvent) {
    if (!rubDown.current || frozen || revealed) return;
    const p = plaquePoint(e);
    const last = lastPt.current;
    if (!p || !last) return;
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    lastPt.current = p;
    if (dist < 2.5) return;
    // accumulate real finger travel across repeated strokes
    rubTotal.current += dist;
    const frac = Math.min(1, rubTotal.current / RUB_TARGET);
    setRubFrac(frac);
    setSparkPt({ x: `${(p.x / p.w) * 100}%`, y: `${(p.y / p.h) * 100}%` });
    if (frac >= 1) reveal();
  }
  function onPlaqueUp() {
    rubDown.current = false;
    setRubbing(false);
    lastPt.current = null;
  }

  function chestFirstMove() {
    movedCount.current += 1;
    bumpProgress(Math.min(0.6, 0.15 * movedCount.current));
  }

  function tapMaster() {
    if (frozen) return;
    sfx.tick();
    setMasterBubble(true);
    timers.current.push(window.setTimeout(() => setMasterBubble(false), 2200));
  }

  function handOver() {
    if (given || frozen) return;
    setGiven(true);
    sfx.coin();
    timers.current.push(window.setTimeout(() => win(), 650));
  }

  const frostOpacity = revealed ? 0 : 1 - rubFrac;

  return (
    <Scene bg="#1C1426">
      <style>{`
        @keyframes l600-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l600-tip { 0%,100% { transform: rotate(0deg); } 40% { transform: rotate(-14deg); } 70% { transform: rotate(8deg); } }
        @keyframes l600-shine { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes l600-spark { 0% { transform: scale(0); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
        @keyframes l600-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes l600-rise { from { transform: translateY(26px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes l600-glowpulse { 0%,100% { opacity: .35; } 50% { opacity: .9; } }
      `}</style>

      {/* treasury backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2A1D33" stroke="#9A2C69" strokeWidth="7" />
          {/* floor */}
          <rect x="20" y="380" width="860" height="64" rx="10" fill="#3E2A2F" />
          <rect x="20" y="380" width="860" height="7" rx="3" fill="#5A3A46" />
          {/* gate arch behind master, lights on finale */}
          <path d="M690,380 L690,210 Q745,150 800,210 L800,380" fill="none" stroke={given ? "#FFD154" : "#4A2C4E"} strokeWidth="9" style={given ? { animation: "l600-glowpulse 1.3s ease-in-out infinite" } : undefined} />
          {given && <ellipse cx="745" cy="380" rx="86" ry="20" fill="#FFD154" opacity="0.4" style={{ animation: "l600-glowpulse 1.2s ease-in-out infinite" }} />}
          {/* gold dust stars */}
          {[
            { x: 90, y: 120, s: 0.9 },
            { x: 210, y: 70, s: 0.7 },
            { x: 620, y: 60, s: 0.8 },
            { x: 820, y: 150, s: 0.7 },
            { x: 330, y: 130, s: 0.6 },
          ].map((st, i) => (
            <path key={`dst${i}`} transform={`translate(${st.x},${st.y}) scale(${st.s})`} d="M0,-9 L2.4,-2.6 L9,-2.6 L3.6,1.8 L5.6,8.6 L0,4.4 L-5.6,8.6 L-3.6,1.8 L-9,-2.6 L-2.4,-2.6 Z" fill="#E0A62B" opacity="0.5" style={{ animation: `l600-shine ${1.6 + i * 0.3}s ease-in-out infinite` }} />
          ))}
        </svg>
      </div>

      {/* the master */}
      <div className="absolute" style={{ left: `${pctX(745)}%`, top: `${pctY(420)}%`, transform: "translate(-50%, -100%)", zIndex: 26 }}>
        <button
          type="button"
          onClick={tapMaster}
          disabled={frozen}
          aria-label={fa ? "استاد معماها" : "the puzzle master"}
          className="relative block border-0 bg-transparent p-0"
          style={{ cursor: frozen ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 120 190" width="118" height="188" aria-hidden>
            {/* robe */}
            <path d="M60,52 C88,52 100,86 102,150 L102,182 L18,182 L18,150 C20,86 32,52 60,52 Z" fill="#9A2C69" stroke="#5E2440" strokeWidth="3.5" />
            <path d="M60,64 L60,182" stroke="#5E2440" strokeWidth="2" opacity="0.5" />
            {/* beard */}
            <ellipse cx="60" cy="70" rx="17" ry="21" fill="#F3EDE2" stroke="#D9CFC0" strokeWidth="2" />
            {/* face */}
            <circle cx="60" cy="48" r="15" fill="#F7CFA8" stroke="#D9A87C" strokeWidth="2" />
            <circle cx="54" cy="46" r="2" fill="#3A2436" />
            <circle cx="66" cy="46" r="2" fill="#3A2436" />
            <circle cx="60" cy="52" r="3.4" fill="none" stroke="#3A2436" strokeWidth="1.6" />
            {/* glasses bridge */}
            <path d="M50,46 L70,46" stroke="#3A2436" strokeWidth="1.4" />
            {/* hat (tips on finale) */}
            <g style={{ transform: given ? "rotate(-14deg)" : "rotate(0deg)", transformOrigin: "60px 40px", transition: "transform .8s ease" }}>
              <path d="M42,32 L60,-8 L78,32 Z" fill="#7A1F55" stroke="#4E1038" strokeWidth="3" />
              <rect x="36" y="28" width="48" height="9" rx="4.5" fill="#5E2440" />
              <path d="M60,4 L61.8,10.4 L68.6,10.6 L63.2,14.6 L65,21 L60,17.2 L55,21 L56.8,14.6 L51.4,10.6 L58.2,10.4 Z" fill="#FFD154" />
            </g>
            {/* raised hands */}
            <circle cx="24" cy="96" r="8" fill="#F7CFA8" stroke="#D9A87C" strokeWidth="2" />
            <circle cx="96" cy="96" r="8" fill="#F7CFA8" stroke="#D9A87C" strokeWidth="2" />
          </svg>
          {/* invisible drop zone over the hands */}
          <div ref={handsRef} className="absolute" style={{ left: -14, right: -14, top: 58, height: 60 }} aria-hidden />
        </button>
        {masterBubble && (
          <div className="pointer-events-none absolute px-3 py-1.5" style={{ right: 108, top: -6, background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 14, maxWidth: 190, animation: "pop-in .3s ease both" }}>
            <span className="text-[10px] font-black" style={{ color: "#5E2440" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "در صندوق‌ها نگرد؛ همراهِ اولیه‌ات را بیاور!" : "Don't search the chests; bring your oldest companion!"}
            </span>
          </div>
        )}
        {/* the word sits in the master's hands after the hand-over */}
        {given && (
          <div className="pointer-events-none absolute flex items-center justify-center" style={{ left: -44, right: -44, top: 34, height: 44, background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 12, boxShadow: "0 0 16px #FFD154", animation: "pop-in .4s ease both" }}>
            <span className="text-base font-black" style={{ color: "#B8860B" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "هوش" : "WITS"}
            </span>
          </div>
        )}
        {/* hint pulse on hands after reveal */}
        {hl && revealed && <div className="pointer-events-none absolute rounded-full" style={{ left: -18, right: -18, top: 52, height: 68, animation: "l600-hint 1.1s ease-in-out infinite" }} aria-hidden />}
      </div>

      {/* title plaque with the hidden word underneath */}
      <div
        ref={plaqueRef}
        onPointerDown={onPlaqueDown}
        onPointerMove={onPlaqueMove}
        onPointerUp={onPlaqueUp}
        onPointerCancel={onPlaqueUp}
        className="absolute flex items-center justify-center"
        style={{
          left: `${pctX(430)}%`,
          top: `${pctY(70)}%`,
          transform: "translate(-50%, -50%)",
          width: "42%",
          minWidth: 250,
          height: 78,
          background: "#FFF8E1",
          border: "4px solid #C9A227",
          borderRadius: 18,
          boxShadow: "0 4px 0 rgba(0,0,0,.32)",
          zIndex: 22,
          touchAction: "none",
          cursor: revealed ? "default" : "grab",
        }}
        role="button"
        aria-label={fa ? "تابلوی عنوان مرحله؛ مالش بده" : "level title plaque; rub it"}
      >
        {/* hidden word layer sits under the frost */}
        <span
          className="text-[26px] font-black"
          style={{
            color: "#B8860B",
            textShadow: "0 0 12px #FFD154",
            opacity: revealed ? 1 : Math.max(0, rubFrac * 0.9),
            transition: "opacity .2s linear",
          }}
          dir={fa ? "rtl" : "ltr"}
        >
          {fa ? "هوش" : "WITS"}
        </span>
        {/* title text visible while frost covers */}
        {!revealed && (
          <span className="absolute text-xl font-black" style={{ color: "#5E2440", opacity: 1 - rubFrac * 0.85 }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "آخرین معما" : "The Final Enigma"}
          </span>
        )}
        {/* gold frost */}
        {!revealed && (
          <div className="pointer-events-none absolute inset-0" style={{ borderRadius: 14, background: "linear-gradient(115deg, rgba(201,162,39,.95), rgba(224,166,43,.9) 45%, rgba(201,162,39,.95))", opacity: frostOpacity, transition: "opacity .15s linear" }} aria-hidden>
            <svg viewBox="0 0 40 40" width="26" height="26" className="absolute" style={{ left: "10%", top: "18%" }} aria-hidden>
              <rect x="8" y="17" width="20" height="15" rx="4" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="2" />
              <path d="M12,17 v-4 a6,6 0 0 1 12,0 v4" fill="none" stroke="#5E3A1C" strokeWidth="2.5" />
            </svg>
          </div>
        )}
        {/* rub sparkles */}
        {sparkPt && !revealed && rubbing && (
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: sparkPt.x, top: sparkPt.y, width: 22, height: 22, animation: "l600-spark .5s ease both" }} aria-hidden>
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFF3D6" />
          </svg>
        )}
        {/* hint pulse on the plaque before reveal */}
        {hl && !revealed && <div className="pointer-events-none absolute" style={{ inset: -8, borderRadius: 22, animation: "l600-hint 1.1s ease-in-out infinite" }} aria-hidden />}
      </div>

      {/* the four chests */}
      {CHESTS.map((c, i) => (
        <ChestItem key={`ch${i}`} lang={lang} baseX={c.x} accent={c.accent} item={c.item} frozen={frozen} onFirstMove={chestFirstMove} />
      ))}

      {/* draggable revealed word */}
      {revealed && !given && <WordChip lang={lang} frozen={frozen} handsRef={handsRef} onHandOver={handOver} />}

      {/* celebration pill */}
      {celebrate && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E2440", border: "3px solid #9A2C69", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
            {fa ? "کلمهٔ «هوش» به استاد رسید!" : "The word “WITS” reached the master!"}
          </span>
        </div>
      )}
      {celebrate &&
        CONFETTI_COLORS.map((col, i) => (
          <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
            <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E2440" strokeWidth="1.4" />
          </svg>
        ))}

      {/* DOCX ending card — the grand finale of all 600 levels */}
      {ending && (
        <div className="pointer-events-none absolute inset-0 z-50" style={{ animation: "l600-fade .6s ease both" }} role="status" aria-live="polite">
          <div className="absolute inset-0" style={{ background: "rgba(20,10,26,.8)" }} aria-hidden />
          <div className="absolute flex flex-col items-center px-6 py-5 text-center" style={{ left: "11%", right: "11%", top: "12%", bottom: "14%", background: "#FFF8E1", border: "5px solid #C9A227", borderRadius: 26, boxShadow: "0 0 34px rgba(255,209,84,.55)", animation: "l600-rise .7s ease both", overflow: "hidden" }}>
            {/* trophy */}
            <svg viewBox="0 0 90 90" width="86" height="86" aria-hidden>
              <path d="M28,14 L62,14 L62,34 C62,46 55,54 45,54 C35,54 28,46 28,34 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
              <path d="M28,20 C18,20 14,26 16,33 C18,40 25,43 31,42" fill="none" stroke="#C9A227" strokeWidth="3.5" />
              <path d="M62,20 C72,20 76,26 74,33 C72,40 65,43 59,42" fill="none" stroke="#C9A227" strokeWidth="3.5" />
              <rect x="39" y="54" width="12" height="10" fill="#E0A62B" />
              <rect x="28" y="64" width="34" height="9" rx="4" fill="#E0A62B" stroke="#C9A227" strokeWidth="2.5" />
              <path d="M45,24 L46.6,29 L52,29.2 L47.8,32.4 L49.2,37.6 L45,34.4 L40.8,37.6 L42.2,32.4 L38,29.2 L43.4,29 Z" fill="#FFF8E1" />
            </svg>
            <h2 className="mt-1 text-[22px] font-black" style={{ color: "#5E2440" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "استاد بزرگ معماها" : "Grand Puzzle Master"}
            </h2>
            <p className="mt-1 text-[13px] font-black" style={{ color: "#3A2436" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "تبریک! تو تمام ۶۰۰ مرحله را پشت سر گذاشتی!" : "Congratulations! You cleared all 600 levels!"}
            </p>
            <p className="text-[11px] font-black" style={{ color: "#B8860B" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(600, "fa")} / ${num(600, "fa")} — پایان بازی · قهرمان دنیای معماها` : `600 / 600 — The End · Champion of the puzzle world`}
            </p>
            {/* returning friends cameo row */}
            <div className="mt-2 flex items-center justify-center gap-2">
              {["#E0503C", "#2FA898", "#43AA8B", "#9C7BD8", "#E0A62B"].map((col, i) => (
                <span key={`cm${i}`} className="flex items-center justify-center rounded-full" style={{ width: 30, height: 30, background: col, border: "2.5px solid rgba(0,0,0,.28)", animation: `bob ${1.3 + i * 0.15}s ease-in-out infinite` }} aria-hidden>
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <circle cx="5.6" cy="6" r="1.4" fill="#FFF8E1" />
                    <circle cx="10.4" cy="6" r="1.4" fill="#FFF8E1" />
                    <path d="M5,10 Q8,13 11,10" stroke="#FFF8E1" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                  </svg>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "«هوش» همراه تو بود؛ استاد بزرگ معماها شدی!"
              : "“WITS” was with you all along — you are the Grand Puzzle Master!"
            : revealed
              ? fa
                ? "کلمهٔ آشکارشده را بکش و به دست‌های استاد بده."
                : "Drag the revealed word and drop it into the master's hands."
              : fa
                ? `صندوق‌ها را کنار بزن؛ بعد تابلوی عنوان را مالش بده تا پاسخ آشکار شود.`
                : "Slide the chests aside; then rub the title plaque until the answer shows."}
        </p>
      </div>
    </Scene>
  );
}
