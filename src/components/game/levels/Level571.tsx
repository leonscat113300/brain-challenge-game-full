"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 571 — The Box With a Hatch («جعبهٔ دریچه‌دار»). DOCX (571):      */
/* «توپ درون جعبه است؛ جعبه را بدون باز کردن در آن خالی کن» → با اهرم   */
/* دریچهٔ زیر جعبه را باز کن، بعد جعبه را برگردان تا توپ بیفتد بیرون.   */
/* Mechanic: Lever-Hatch Box Flip (medium).                             */
/* SCENE: warm room (wall, window, shelf, plank floor, small rug); a    */
/* wooden crate (220×170 at x 320..540, y 220..390) with a padlocked    */
/* front door, a grated hatch on its bottom and a red-knobbed lever     */
/* sticking out of its right side; a subtle dashed ghost ball bounces   */
/* inside the crate.                                                    */
/* INTERACTION (two gated steps): (1) tap the lever → it rotates down,  */
/* the grate slides open (sfx.whoosh, onProgress(0.5), caption).        */
/* (2) tap the crate → if the hatch is open the crate flips 180° and    */
/* the ball drops out, bounces twice (sfx.pop each) and rolls → win.    */
/* If closed: crate shakes + rattles → wrong. Tapping the padlock door  */
/* → wrong (door is locked).                                            */
/* hintPulse: the lever before opening, the crate afterwards.           */
/* DIFFERS from L536 one-step drag-rotate box flip: a two-stage gated   */
/* interaction (lever hatch THEN tap-flip) with explicit padlocked-door */
/* wrong feedback.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const BOX_L = 320;
const BOX_T = 220;
const BOX_W = 220;
const BOX_H = 170;
const FLOOR_Y = 412;
const HATCH_SHUT = { fa: "دریچهٔ زیر جعبه هنوز بسته است!", en: "The hatch under the box is still closed!" };
const DOOR_LOCKED = { fa: "در قفل است؛ راه دیگری پیدا کن!", en: "The door is locked — find another way!" };

export default function Level571({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [hatchOpen, setHatchOpen] = useState(() => solved);
  const [flipped, setFlipped] = useState(() => solved);
  const [ballOut, setBallOut] = useState(() => solved);
  const [hatchMsg, setHatchMsg] = useState(false);
  const [rattleTick, setRattleTick] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [wasSolved] = useState(() => solved);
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

  function pullLever() {
    if (solved || celebrate || hatchOpen) return;
    sfx.whoosh();
    setHatchOpen(true);
    if (!solved) onProgress(0.5);
    setHatchMsg(true);
    timers.current.push(window.setTimeout(() => setHatchMsg(false), 1400));
  }

  function flipBox() {
    if (solved || celebrate) return;
    if (!hatchOpen) {
      setRattleTick((t) => t + 1);
      sfx.tick();
      timers.current.push(window.setTimeout(() => sfx.tick(), 180));
      wrong(HATCH_SHUT);
      return;
    }
    if (flipped) return;
    sfx.whoosh();
    setFlipped(true);
    setBallOut(true);
    timers.current.push(window.setTimeout(() => sfx.pop(), 430));
    timers.current.push(window.setTimeout(() => sfx.pop(), 900));
    timers.current.push(window.setTimeout(() => win(), 1650));
  }

  function tapPadlock() {
    if (solved || celebrate || hatchOpen) return;
    wrong(DOOR_LOCKED);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#E9DCC5">
      <style>{`
        @keyframes l571-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l571-shake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-7px); } 40%,80% { transform: translateX(7px); } }
        @keyframes l571-flip { 0% { transform: rotate(0deg); } 100% { transform: rotate(180deg); } }
        @keyframes l571-ghost { 0%,100% { transform: translateY(0); } 50% { transform: translateY(6px); } }
        @keyframes l571-drop {
          0% { transform: translate(-50%, -50%) translateY(-162px) rotate(0deg); }
          28% { transform: translate(-50%, -50%) translateY(0px) rotate(0deg); }
          44% { transform: translate(-50%, -50%) translateY(-34px) rotate(50deg); }
          60% { transform: translate(-50%, -50%) translateY(0px) rotate(80deg); }
          74% { transform: translate(-50%, -50%) translateY(-12px) rotate(100deg); }
          86% { transform: translate(-50%, -50%) translateY(0px) rotate(112deg); }
          100% { transform: translate(-50%, -50%) translateY(-2px) translateX(30px) rotate(126deg); }
        }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EEDD" stroke="#B87333" strokeWidth="7" />
          {/* window */}
          <rect x="110" y="84" width="80" height="92" rx="14" fill="#BEE3F2" stroke="#B87333" strokeWidth="5" />
          <line x1="150" y1="88" x2="150" y2="172" stroke="#B87333" strokeWidth="4" />
          <line x1="114" y1="130" x2="186" y2="130" stroke="#B87333" strokeWidth="4" />
          <circle cx="130" cy="108" r="10" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <rect x="104" y="176" width="92" height="10" rx="4" fill="#D8A96C" stroke="#B98A4E" strokeWidth="3" />
          {/* shelf with jars */}
          <rect x="640" y="150" width="150" height="12" rx="6" fill="#B9793C" stroke="#8C5A2B" strokeWidth="3" />
          <path d="M652,162 L652,176 L668,162 Z" fill="#8C5A2B" />
          <path d="M770,162 L770,176 L754,162 Z" fill="#8C5A2B" />
          <rect x="660" y="118" width="26" height="30" rx="6" fill="#C9DFEA" stroke="#7FA8BC" strokeWidth="3" />
          <rect x="658" y="112" width="30" height="8" rx="3" fill="#7FA8BC" />
          <rect x="700" y="122" width="30" height="26" rx="4" fill="#B87333" stroke="#8C5A2B" strokeWidth="3" />
          <line x1="715" y1="122" x2="715" y2="148" stroke="#F7F0E0" strokeWidth="3" />
          <rect x="742" y="128" width="20" height="20" rx="4" fill="#E57373" stroke="#C62828" strokeWidth="3" />
          {/* wooden plank floor */}
          <rect x="12" y="380" width="876" height="74" rx="18" fill="#E3C79A" />
          <line x1="12" y1="380" x2="888" y2="380" stroke="#B98A4E" strokeWidth="4" />
          <line x1="12" y1="404" x2="888" y2="404" stroke="#C9A96E" strokeWidth="3" />
          <line x1="12" y1="428" x2="888" y2="428" stroke="#C9A96E" strokeWidth="3" />
          {[130, 340, 560, 770].map((x) => (
            <line key={`pl${x}`} x1={x} y1="380" x2={x} y2="404" stroke="#C9A96E" strokeWidth="3" />
          ))}
          {[220, 460, 690].map((x) => (
            <line key={`pl2${x}`} x1={x} y1="404" x2={x} y2="428" stroke="#C9A96E" strokeWidth="3" />
          ))}
          {/* small rug */}
          <ellipse cx="262" cy="414" rx="64" ry="13" fill="#B87333" stroke="#8C5A2B" strokeWidth="3" />
          <ellipse cx="262" cy="414" rx="40" ry="8" fill="#D89A5B" />
        </svg>
      </div>

      {/* the crate (flip = rotate 180° about its center) */}
      <button
        type="button"
        key={`box${flipped ? "f" : `r${rattleTick}`}`}
        onClick={flipBox}
        disabled={frozen}
        aria-label={fa ? "جعبه چوبی" : "Wooden box"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(BOX_L)}%`,
          top: `${pctY(BOX_T)}%`,
          width: BOX_W,
          height: BOX_H,
          zIndex: 22,
          borderRadius: 14,
          cursor: frozen ? "default" : "pointer",
          transform: flipped && wasSolved ? "rotate(180deg)" : undefined,
          animation: flipped
            ? wasSolved
              ? undefined
              : "l571-flip .8s ease-in-out forwards"
            : hl && hatchOpen
              ? "l571-hint 1.1s ease-in-out infinite"
              : rattleTick > 0
                ? "l571-shake .45s ease"
                : undefined,
        }}
      >
        <svg viewBox="0 0 220 170" width={BOX_W} height={BOX_H} aria-hidden>
          <rect x="4" y="4" width="212" height="162" rx="14" fill="#C98B4B" stroke="#8C5A2B" strokeWidth="5" />
          <line x1="62" y1="20" x2="62" y2="150" stroke="#A9743B" strokeWidth="3" />
          <line x1="158" y1="20" x2="158" y2="150" stroke="#A9743B" strokeWidth="3" />
          <rect x="10" y="10" width="18" height="18" rx="4" fill="#A9743B" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="192" y="10" width="18" height="18" rx="4" fill="#A9743B" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="10" y="142" width="18" height="18" rx="4" fill="#A9743B" stroke="#8C5A2B" strokeWidth="3" />
          <rect x="192" y="142" width="18" height="18" rx="4" fill="#A9743B" stroke="#8C5A2B" strokeWidth="3" />
          {/* bottom hatch */}
          <rect x="24" y="146" width="172" height="18" rx="6" fill={hatchOpen ? "#1F140B" : "#A9743B"} stroke="#8C5A2B" strokeWidth="3" />
          <clipPath id="l571-hatchclip">
            <rect x="24" y="146" width="172" height="18" rx="6" />
          </clipPath>
          <g clipPath="url(#l571-hatchclip)" style={{ transform: hatchOpen ? "translateX(180px)" : "translateX(0)", transition: "transform .5s ease" }}>
            {[44, 74, 104, 134, 164].map((x) => (
              <line key={`gr${x}`} x1={x} y1="147" x2={x} y2="163" stroke="#6B4A2B" strokeWidth="5" strokeLinecap="round" />
            ))}
          </g>
          {/* front door */}
          <rect x="60" y="34" width="100" height="92" rx="10" fill="#B9793C" stroke="#8C5A2B" strokeWidth="4" />
          <line x1="94" y1="36" x2="94" y2="124" stroke="#A9743B" strokeWidth="3" />
          <line x1="126" y1="36" x2="126" y2="124" stroke="#A9743B" strokeWidth="3" />
          {/* padlock */}
          <path d="M100,88 v-8 a10,10 0 0 1 20,0 v8" fill="none" stroke="#5E6E7E" strokeWidth="6" strokeLinecap="round" />
          <rect x="94" y="86" width="32" height="26" rx="6" fill="#90A0AE" stroke="#5E6E7E" strokeWidth="4" />
          <circle cx="110" cy="96" r="3.5" fill="#46545F" />
          <rect x="108" y="98" width="4" height="8" rx="2" fill="#46545F" />
          {/* ghost ball hint */}
          {!flipped && (
            <circle cx="110" cy="78" r="17" fill="none" stroke="#B87333" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.45" style={{ animation: "l571-ghost 1.8s ease-in-out infinite" }} />
          )}
        </svg>
      </button>

      {/* padlock hit area (above the crate button while the hatch is shut) */}
      {!hatchOpen && (
        <button
          type="button"
          onClick={tapPadlock}
          disabled={frozen}
          aria-label={fa ? "قفل درِ جعبه" : "Box door padlock"}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(430)}%`, top: `${pctY(302)}%`, transform: "translate(-50%, -50%)", width: 112, height: 104, zIndex: 26, cursor: frozen ? "default" : "pointer" }}
        />
      )}

      {/* hatch lever */}
      <button
        type="button"
        onClick={pullLever}
        disabled={frozen || hatchOpen}
        aria-label={fa ? "اهرم دریچه" : "Hatch lever"}
        className="absolute block border-0 bg-transparent p-0 transition-transform active:scale-105"
        style={{
          left: `${pctX(556)}%`,
          top: `${pctY(352)}%`,
          width: 36,
          height: 72,
          transform: `translate(-50%, -100%) rotate(${hatchOpen ? 135 : 30}deg)`,
          transformOrigin: "50% 100%",
          transition: "transform .45s ease",
          zIndex: 24,
          cursor: frozen || hatchOpen ? "default" : "pointer",
          borderRadius: 12,
          animation: hl && !hatchOpen ? "l571-hint 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <svg viewBox="0 0 36 72" width="36" height="72" aria-hidden>
          <rect x="6" y="60" width="24" height="9" rx="4" fill="#5E6E7E" stroke="#46545F" strokeWidth="2.5" />
          <line x1="18" y1="62" x2="18" y2="14" stroke="#8C5A2B" strokeWidth="6" strokeLinecap="round" />
          <circle cx="18" cy="12" r="9" fill="#E57373" stroke="#C62828" strokeWidth="3" />
        </svg>
      </button>

      {/* hatch-open caption */}
      {hatchMsg && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(196)}%`, margin: "0 auto", width: "fit-content", zIndex: 30, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #B87333", color: "#6B4A2B" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "دریچه باز شد!" : "The hatch is open!"}
          </span>
        </div>
      )}

      {/* the ball */}
      {ballOut && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(430)}%`,
            top: `${pctY(FLOOR_Y)}%`,
            width: 36,
            height: 36,
            borderRadius: 999,
            background: "radial-gradient(circle at 35% 30%, #FF9E80, #E57373 70%)",
            border: "3px solid #C62828",
            zIndex: 28,
            transform: wasSolved ? "translate(-50%, -50%) translateX(30px)" : undefined,
            animation: wasSolved ? undefined : "l571-drop 1.5s linear both",
          }}
        />
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "56%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A2B]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "اهرم را کشیدی و جعبه را برگرداندی؛ توپ آزاد شد!"
              : "You pulled the lever and flipped the box — the ball is free!"
            : fa
              ? "اول اهرم دریچه را بکش، بعد جعبه را برگردان."
              : "First pull the hatch lever, then flip the box."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "توپ آزاد شد!" : "The ball is free!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
