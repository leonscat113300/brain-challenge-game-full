"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 553 — The Bottomless Hole («گودال»). DOCX (553):               */
/* «استاد می‌گوید: هرچه بیشتر از من برداری، بزرگ‌تر می‌شوم. من چیست؟»    */
/* answer: گودال — a pit grows the more dirt you take away from it.     */
/* Mechanic: Dig-To-Grow Hole Riddle (medium).                          */
/* SCENE: sunny garden (sun, clouds, fence, green ground); a dark pit   */
/* ellipse center-left, a dirt mound to its right, a shovel stuck in    */
/* the ground on the left.                                              */
/* INTERACTION: big round "Dig!" button bottom-left — each tap plays    */
/* whoosh + shovel dig animation, shrinks the mound and grows the pit   */
/* (scoops 0..3, rx 26→40→54→66). Progress 0.3/0.6 after scoops 1/2.    */
/* After 3 scoops the pit pulses gold, the caption explains the trick,  */
/* and a confirm chip («پاسخ: گودال») pops over the pit → win.          */
/* Guard: clicking the pit (or confirm) before 3 scoops = mistake.      */
/* hintPulse: the dig button (l553-hint).                               */
/* DIFFERS from L543 chip-pick: staged demonstration riddle driven by   */
/* a growing/shrinking SVG state machine, not a one-tap choice.         */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

const PIT_CX = 330;
const PIT_CY = 302;
const PIT_RX = [26, 40, 54, 66];
const PIT_RY = [12, 17, 22, 27];
const PIT_FILL = ["#3E2723", "#36211B", "#2B1A15", "#221411"];
const MOUND_RX = [62, 46, 30, 14];
const MOUND_RY = [26, 19, 12, 5];

export default function Level553({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [scoops, setScoops] = useState(() => (solved ? 3 : 0));
  const [digTick, setDigTick] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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

  function dig() {
    if (solved || celebrate || scoops >= 3) return;
    sfx.whoosh();
    setDigTick((t) => t + 1);
    const n = scoops + 1;
    setScoops(n);
    if (n === 1) onProgress(0.3);
    if (n === 2) onProgress(0.6);
  }

  function confirmAnswer() {
    if (solved || celebrate) return;
    if (scoops < 3) {
      wrong({ fa: "اول با بیل کمی از گودال بردار!", en: "Dig a little first — take something from the hole!" });
      return;
    }
    sfx.pop();
    win();
  }

  function pitClick() {
    if (solved || celebrate || scoops >= 3) return;
    wrong({ fa: "اول با بیل کمی از گودال بردار!", en: "Dig a little first — take something from the hole!" });
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const done = scoops >= 3;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l553-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l553-dig { 0% { transform: rotate(0deg) translateY(0); } 35% { transform: rotate(-38deg) translateY(3px); } 70% { transform: rotate(16deg) translateY(-2px); } 100% { transform: rotate(0deg) translateY(0); } }
        @keyframes l553-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
      `}</style>

      {/* garden scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* sky */}
          <rect x="12" y="12" width="876" height="240" rx="24" fill="#E7F0F8" />
          {/* sun */}
          <circle cx="795" cy="84" r="28" fill="#FFD154" stroke="#C9A227" strokeWidth="5" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line key={`sr${i}`} x1={795 + Math.cos(a) * 38} y1={84 + Math.sin(a) * 38} x2={795 + Math.cos(a) * 48} y2={84 + Math.sin(a) * 48} stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
            );
          })}
          {/* clouds */}
          <g fill="#FFFFFF" stroke="#B9C8D8" strokeWidth="3">
            <ellipse cx="600" cy="92" rx="46" ry="18" />
            <ellipse cx="636" cy="80" rx="30" ry="14" />
            <ellipse cx="150" cy="118" rx="40" ry="15" />
            <ellipse cx="182" cy="108" rx="26" ry="12" />
          </g>
          {/* fence */}
          <rect x="50" y="212" width="806" height="9" rx="4" fill="#C7AC77" />
          <rect x="50" y="236" width="806" height="9" rx="4" fill="#C7AC77" />
          {Array.from({ length: 14 }, (_, i) => 56 + i * 60).map((x) => (
            <rect key={`pk${x}`} x={x - 7} y="204" width="14" height="50" rx="5" fill="#D9C49A" stroke="#A98F5F" strokeWidth="3" />
          ))}
          {/* ground */}
          <rect x="12" y="252" width="876" height="196" rx="24" fill="#DCE8C6" />
          <path d="M 60 300 q 6 -10 12 0 M 260 330 q 6 -10 12 0 M 560 316 q 6 -10 12 0 M 780 342 q 6 -10 12 0 M 150 396 q 6 -10 12 0 M 700 398 q 6 -10 12 0" stroke="#9DBB7A" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* shovel stuck in the ground */}
          <g>
            <line x1="205" y1="198" x2="205" y2="286" stroke="#8D6E63" strokeWidth="8" strokeLinecap="round" />
            <line x1="190" y1="198" x2="220" y2="198" stroke="#6D4C41" strokeWidth="8" strokeLinecap="round" />
            <path d="M 189 286 L 221 286 L 216 322 Q 205 334 194 322 Z" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" strokeLinejoin="round" />
          </g>
          {/* dirt speckles around the pit */}
          <g fill="#8D6E63">
            <circle cx="286" cy="326" r="4" />
            <circle cx="378" cy="318" r="3.4" />
            <circle cx="316" cy="340" r="3" />
            <circle cx="500" cy="322" r="3.4" />
          </g>
          {/* the pit — grows with every scoop */}
          <ellipse cx={PIT_CX} cy={PIT_CY} rx={PIT_RX[scoops] + 9} ry={PIT_RY[scoops] + 6} fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
          <ellipse
            cx={PIT_CX}
            cy={PIT_CY}
            rx={PIT_RX[scoops]}
            ry={PIT_RY[scoops]}
            fill={PIT_FILL[scoops]}
            style={done ? { animation: "l553-glow 1.2s ease-in-out infinite" } : undefined}
          />
          <ellipse cx={PIT_CX} cy={PIT_CY + 2} rx={PIT_RX[scoops] * 0.5} ry={PIT_RY[scoops] * 0.42} fill="#180D0B" />
          {/* dirt mound — shrinks with every scoop */}
          <ellipse cx={464} cy={292} rx={MOUND_RX[scoops]} ry={MOUND_RY[scoops]} fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
          <ellipse cx={464} cy={292 - MOUND_RY[scoops] * 0.55} rx={MOUND_RX[scoops] * 0.55} ry={MOUND_RY[scoops] * 0.5} fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
          {/* small flowers */}
          <g>
            {[100, 620, 812].map((x) => (
              <g key={`fl${x}`}>
                <line x1={x} y1="392" x2={x} y2="374" stroke="#7CB342" strokeWidth="4" strokeLinecap="round" />
                <circle cx={x} cy="368" r="8" fill="#B39DDB" stroke="#7E57C2" strokeWidth="3" />
                <circle cx={x} cy="368" r="3" fill="#FFD154" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(48)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "«هرچه بیشتر از من برداری، بزرگ‌تر می‌شوم» — من چیست؟" : "“The more you take from me, the bigger I get” — what am I?"}
        </span>
      </div>

      {/* scoops counter */}
      <div className="pointer-events-none absolute" style={{ right: "3.5%", top: "3.2%", zIndex: 16 }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#F7F2FC", border: "2.5px solid #4A2C6D", color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `برداشت‌ها: ${num(scoops, "fa")} از ${num(3, "fa")}` : `Scoops: ${scoops} of 3`}
        </span>
      </div>

      {/* pit guard (before 3 scoops) */}
      {!done && !frozen && (
        <button
          type="button"
          onClick={pitClick}
          aria-label={fa ? "گودال" : "the hole"}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(PIT_CX)}%`, top: `${pctY(PIT_CY)}%`, width: 150, height: 92, transform: "translate(-50%, -50%)", zIndex: 18, cursor: "pointer" }}
        />
      )}

      {/* dig button */}
      <button
        type="button"
        onClick={dig}
        disabled={frozen || done}
        aria-label={fa ? "بیل بزن!" : "Dig!"}
        className="absolute block rounded-full border-0 p-0 transition-transform active:scale-105"
        style={{
          left: `${pctX(112)}%`,
          top: `${pctY(390)}%`,
          width: 64,
          height: 64,
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
          border: "4px solid #4A2C6D",
          boxShadow: "0 3px 0 #8a6d1f",
          zIndex: 24,
          cursor: frozen || done ? "default" : "pointer",
          animation: hl ? "l553-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <span key={digTick} className="block h-full w-full" style={{ animation: digTick > 0 ? "l553-dig .45s ease" : undefined }}>
          <svg viewBox="0 0 40 40" width="30" height="30" style={{ margin: "0 auto", display: "block", transform: "translateY(3px)" }} aria-hidden>
            <line x1="20" y1="4" x2="20" y2="24" stroke="#4A2C6D" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="13" y1="5" x2="27" y2="5" stroke="#4A2C6D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 13 24 L 27 24 L 25 34 Q 20 38 15 34 Z" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3.5" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(112)}%`, top: `${pctY(432)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2 py-0.5 text-[9px] font-black" style={{ background: "#4A2C6D", color: "#F7F2FC" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "بیل بزن!" : "Dig!"}
        </span>
      </div>

      {/* confirm chip after 3 scoops — centered over the pit via auto margins */}
      {done && (
        <div className="absolute" style={{ left: 0, right: "25.6%", top: `${pctY(296)}%`, margin: "0 auto", width: "fit-content", zIndex: 26, animation: "pop-in .4s ease both" }}>
          <button
            type="button"
            onClick={confirmAnswer}
            disabled={frozen}
            aria-label={fa ? "پاسخ: گودال" : "Answer: the hole"}
            className="block rounded-full px-4 py-1.5 transition-transform active:scale-105"
            style={{
              background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
              border: "3px solid #4A2C6D",
              boxShadow: "0 3px 0 #8a6d1f",
              cursor: frozen ? "default" : "pointer",
            }}
          >
            <span className="text-[13px] font-black" style={{ color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "پاسخ: گودال" : "Answer: The Hole"}
            </span>
          </button>
        </div>
      )}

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
              ? "گودال هرچه بیشتر ازش برداری، بزرگ‌تر می‌شود!"
              : "A hole only grows the more you take from it!"
            : done
              ? fa
                ? "دیدی؟ هرچه از گودال برداری، بزرگ‌تر می‌شود!"
                : "See? The more you take from the hole, the bigger it gets!"
              : fa
                ? "سه بار بیل بزن و به گودال نگاه کن."
                : "Dig three times and watch the hole."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #4A2C6D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جواب: گودال!" : "Answer: the hole!"}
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
