"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 389 — The Magic River. DOCX: «رودخانهٔ جادویی جریان ندارد.»   */
/* راه‌حل: «سنگ مسدودکنندهٔ مسیر آب را کنار بزن تا رودخانه جاری شود.»  */
/* Mechanic: Boulder Swipe Unblock Water Flow (easy). A kawaii spring  */
/* lake with an old stone fountain head feeds a DRY sandy riverbed     */
/* that winds down to a small pond with a sad wilted flower and a      */
/* thirsty bunny. A big round gray BOULDER plugs the channel at its    */
/* start. The player DRAGS the boulder onto the right-side grassy bank */
/* (useDragMove; success when overElement(boulderRef, bankRef, 25)).   */
/* Success: boulder settles on the bank (tilts, dizzy stars), animated */
/* wave dashes flow down the channel (stroke-dashoffset animation),    */
/* the pond fills, the flower pops into bloom, the bunny hops with     */
/* splashes, sparkles + sfx.fanfare → win. onProgress(0.6) mid-drag.   */
/* Dropping the boulder anywhere else → bounce back to the plug spot,  */
/* sfx.whoosh + onMistake. Tapping the boulder without dragging →      */
/* wiggle only. hintPulse shows a dashed outline on the bank zone.     */
/* DIFFERS from L360 (cave boulder dragged out of a doorway): here the */
/* goal is the water-flow animation into the pond, swipe-to-bank.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const CHANNEL = "M 450 120 C 372 178 528 226 452 278 C 402 314 412 346 448 368";
const BANK = { x: 740, y: 282 };
const BOULDER_HOME = { x: 450, y: 152 };

export default function Level389({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [settled, setSettled] = useState(false);
  const [flowing, setFlowing] = useState(false);
  const [done, setDone] = useState(false);
  const [wiggleT, setWiggleT] = useState(0);
  const boulderRef = useRef<HTMLButtonElement | null>(null);
  const bankRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const boulderDrag = useDragMove((d, { reset }) => {
    if (solved || doneRef.current) {
      reset();
      return;
    }
    /* tap without dragging → wiggle only */
    if (!d.everMoved) {
      setWiggleT(Date.now());
      sfx.tick();
      reset();
      return;
    }
    if (overElement(boulderRef, bankRef, 25)) {
      /* boulder pushed onto the bank → water flows */
      doneRef.current = true;
      onProgress(0.85);
      setSettled(true);
      sfx.pop();
      timers.current.push(
        setTimeout(() => {
          sfx.whoosh();
          setFlowing(true);
        }, 300)
      );
      timers.current.push(setTimeout(() => sfx.chime(), 1200));
      timers.current.push(
        setTimeout(() => {
          sfx.cheer();
          sfx.sparkle();
        }, 1600)
      );
      timers.current.push(setTimeout(() => sfx.fanfare(), 2200));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2900)
      );
      return;
    }
    /* dropped somewhere else → bounce back to the plug position */
    sfx.whoosh();
    reset();
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "سنگ را روی چمنِ کنار رودخانه ببر تا آب جاری شود!",
      en: "Push the boulder onto the grassy bank so the water can flow!",
    });
  });

  /* mid-drag milestone */
  useEffect(() => {
    if (boulderDrag.everMoved && !progRef.current && !settled && !solved) {
      progRef.current = true;
      onProgress(0.6);
    }
  }, [boulderDrag.everMoved, settled, solved, onProgress]);

  const hlBank = hintPulse > 0 && !settled && !done && !solved;

  function winBannerText() {
    return fa ? "رودخانه دوباره جاری شد! 🌸✨" : "The river flows again! 🌸✨";
  }

  return (
    <Scene bg="#F3E8F7">
      <style>{`
        @keyframes l389-flow { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -200; } }
        @keyframes l389-fill { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        @keyframes l389-hop { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-26px); } }
        @keyframes l389-splash { 0% { transform: translateY(0); opacity: .9; } 100% { transform: translateY(-24px); opacity: 0; } }
      `}</style>

      {/* scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* distant hills + meadow */}
          <path d="M 0 260 Q 160 232 330 258 Q 520 284 700 252 Q 810 236 900 254 L 900 300 L 0 300 Z" fill="#DCC7EE" />
          <rect x="0" y="296" width="900" height="164" fill="#B4DBA8" />
          <rect x="0" y="296" width="900" height="8" fill="#9CCB8F" />
          {[80, 210, 300, 620, 790, 870].map((x) => (
            <path key={x} d={`M ${x} 322 q 4 -12 8 0 M ${x + 16} 326 q 4 -9 8 0`} stroke="#7FB972" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}

          {/* spring lake + sand rim */}
          <ellipse cx="450" cy="84" rx="178" ry="48" fill="#E3C79A" />
          <ellipse cx="450" cy="80" rx="165" ry="42" fill="#26A69A" stroke="#1E8C82" strokeWidth="4" />
          <path d="M 330 74 q 20 -8 40 0 q 20 8 40 0 M 470 92 q 20 -8 40 0 q 16 6 32 0" stroke="#4DB6AC" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />
          {/* old stone fountain head with a kawaii face */}
          <circle cx="450" cy="54" r="23" fill="#9E9E9E" stroke="#616161" strokeWidth="4" />
          <path d="M 438 46 Q 445 42 452 46" stroke="#616161" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="441" cy="55" r="2.6" fill="#37474F" />
          <circle cx="459" cy="55" r="2.6" fill="#37474F" />
          <path d="M 444 63 Q 450 68 456 63" stroke="#37474F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse cx="432" cy="64" rx="4" ry="3" fill="#66BB6A" opacity="0.8" />
          <ellipse cx="466" cy="60" rx="4" ry="3" fill="#66BB6A" opacity="0.8" />
          {/* little trickles from the fountain head */}
          <path d="M 438 70 Q 424 86 430 100" stroke="#4DB6AC" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M 462 70 Q 476 86 470 100" stroke="#4DB6AC" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />

          {/* dry sandy riverbed */}
          <path d={CHANNEL} fill="none" stroke="#E3C79A" strokeWidth="52" strokeLinecap="round" />
          <path d={CHANNEL} fill="none" stroke="#EFD9B4" strokeWidth="34" strokeLinecap="round" />
          <path d="M 420 200 l 12 8 M 470 246 l -12 7 M 438 318 l 11 7" stroke="#C9A06B" strokeWidth="3" strokeLinecap="round" />
          {/* water flowing down the channel once the boulder is pushed away */}
          {flowing && (
            <g>
              <path d={CHANNEL} fill="none" stroke="#26A69A" strokeWidth="42" strokeLinecap="round" strokeDasharray="30 20" style={{ animation: "l389-flow 1.2s linear infinite" }} />
              <path d={CHANNEL} fill="none" stroke="#4DB6AC" strokeWidth="22" strokeLinecap="round" strokeDasharray="18 30" opacity="0.9" style={{ animation: "l389-flow 1.7s linear infinite" }} />
              <path d="M 470 130 Q 480 142 466 152" stroke="#B2DFDB" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.9" />
            </g>
          )}

          {/* pond (dry → fills) */}
          <ellipse cx="450" cy="402" rx="122" ry="42" fill="#E3C79A" />
          <ellipse cx="450" cy="400" rx="112" ry="36" fill="#D9B980" stroke="#C9A06B" strokeWidth="3" />
          <path d="M 396 396 l 14 6 M 470 408 l 14 -5 M 432 416 l 12 -4" stroke="#C9A06B" strokeWidth="3" strokeLinecap="round" />
          {flowing && (
            <g>
              <ellipse cx="450" cy="400" rx="112" ry="36" fill="#26A69A" stroke="#1E8C82" strokeWidth="3.5" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l389-fill .9s ease both" }} />
              <path d="M 392 398 q 18 -8 36 0 q 18 8 36 0 M 470 408 q 16 -7 32 0" stroke="#4DB6AC" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.85" />
              {[0, 1, 2].map((k) => (
                <circle key={k} cx={382 + k * 66} cy="376" r="4.5" fill="#B2DFDB" style={{ animation: `l389-splash ${1 + k * 0.2}s ${k * 0.3}s ease-out infinite` }} />
              ))}
            </g>
          )}

          {/* the flower: wilted → blooming */}
          {flowing ? (
            <g transform="translate(348 0)" style={{ animation: "star-pop .6s .5s ease both", transformBox: "fill-box" }}>
              <path d="M 0 436 Q -6 420 2 408" stroke="#2E7D32" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M -2 424 q -12 -4 -14 -14 q 12 0 14 10" fill="#66BB6A" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx="2" cy="396" rx="7" ry="12" fill="#F48FB1" stroke="#C48B9F" strokeWidth="2" transform={`rotate(${a} 2 404)`} />
              ))}
              <circle cx="2" cy="404" r="8" fill="#FFD54F" stroke="#C9A227" strokeWidth="2.5" />
              <circle cx="-1" cy="402" r="1.6" fill="#4E342E" />
              <circle cx="5" cy="402" r="1.6" fill="#4E342E" />
              <path d="M -1 407 Q 2 410 5 407" stroke="#4E342E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path d="M 348 436 Q 342 420 350 410 Q 356 404 354 396" stroke="#8D6E63" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M 354 396 q 10 -8 4 -14 q -10 2 -8 12" fill="#B98E6E" stroke="#8D6E63" strokeWidth="2" />
              <path d="M 350 410 q -12 -6 -12 -16" stroke="#8D6E63" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* the bunny: sad → hopping with splashes */}
          <g transform="translate(560 0)" style={flowing ? { animation: "l389-hop .7s ease-in-out 2" } : undefined}>
            <ellipse cx="0" cy="430" rx="8" ry="4" fill="#9CCB8F" opacity="0.9" />
            {flowing ? (
              <>
                <path d="M -8 398 Q -12 372 -2 366" stroke="#C9B6DD" strokeWidth="7" fill="none" strokeLinecap="round" />
                <path d="M 8 398 Q 12 372 4 366" stroke="#C9B6DD" strokeWidth="7" fill="none" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M -8 396 Q -18 384 -14 376" stroke="#C9B6DD" strokeWidth="7" fill="none" strokeLinecap="round" />
                <path d="M 8 396 Q 18 384 14 376" stroke="#C9B6DD" strokeWidth="7" fill="none" strokeLinecap="round" />
              </>
            )}
            <ellipse cx="0" cy="424" rx="24" ry="16" fill="#EFEAF2" stroke="#B7A6C9" strokeWidth="3.5" />
            <circle cx="0" cy="402" r="14" fill="#EFEAF2" stroke="#B7A6C9" strokeWidth="3.5" />
            <circle cx="-5" cy="400" r="2.2" fill="#4E342E" />
            <circle cx="5" cy="400" r="2.2" fill="#4E342E" />
            {flowing ? (
              <path d="M -4 408 Q 0 412 4 408" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            ) : (
              <path d="M -4 410 Q 0 406 4 410" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            )}
            <circle cx="-9" cy="405" r="2.6" fill="#F8BBD0" opacity="0.7" />
            <circle cx="9" cy="405" r="2.6" fill="#F8BBD0" opacity="0.7" />
            <circle cx="-18" cy="428" r="3.5" fill="#C9B6DD" />
            <circle cx="18" cy="428" r="3.5" fill="#C9B6DD" />
          </g>

          {/* the grassy bank target zone */}
          <ellipse cx={BANK.x} cy={BANK.y + 48} rx="120" ry="14" fill="#9CCB8F" opacity="0.85" />
          <rect x="648" y="230" width="186" height="104" rx="26" fill="#7FCB8F" stroke="#4E9455" strokeWidth="4" />
          {[672, 716, 760, 804].map((x) => (
            <path key={x} d={`M ${x} 322 q 4 -12 8 0 M ${x + 12} 318 q 4 -9 8 0`} stroke="#4E9455" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}
          <circle cx="700" cy="252" r="4" fill="#F48FB1" />
          <circle cx="786" cy="262" r="4" fill="#FFD54F" />
          {/* settled boulder resting on the bank */}
          {settled && (
            <g transform={`translate(${BANK.x} ${BANK.y}) rotate(10)`}>
              <circle cx="0" cy="0" r="46" fill="#9E9E9E" stroke="#616161" strokeWidth="5" />
              <path d="M -20 -18 L -8 -6 M 12 14 L 24 24" stroke="#757575" strokeWidth="3" strokeLinecap="round" />
              <path d="M -14 2 Q -8 8 -2 2" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M 6 2 Q 12 8 18 2" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="2" cy="16" r="3" fill="#4E342E" />
              {[0, 1, 2].map((k) => (
                <path
                  key={k}
                  d="M 0 -8 L 2.4 -2.4 L 8 0 L 2.4 2.4 L 0 8 L -2.4 2.4 L -8 0 L -2.4 -2.4 Z"
                  transform={`translate(${-40 + k * 40} ${-52 - (k % 2) * 12})`}
                  fill="#FFE082"
                  stroke="#C9A227"
                  strokeWidth="2"
                  style={{ animation: `star-pop .5s ${0.2 + k * 0.2}s ease both` }}
                />
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* invisible bank drop zone (dashed outline appears on hint) */}
      <div
        ref={(el) => {
          bankRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(BANK.x)}%`,
          top: `${pctY(BANK.y)}%`,
          width: "21.5%",
          height: "25%",
          transform: "translate(-50%, -50%)",
          zIndex: 4,
          border: hlBank ? "4px dashed #FFD154" : undefined,
          borderRadius: 26,
          filter: hlBank ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
        aria-hidden
      />

      {/* inert spring button */}
      <button
        type="button"
        aria-label={fa ? "چشمه و سنگ فواره" : "spring and fountain stone"}
        onClick={() => sfx.click()}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(70)}%`, width: "38%", aspectRatio: "360 / 120", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* inert bunny button (before the water arrives) */}
      {!flowing && (
        <button
          type="button"
          aria-label={fa ? "خرگوش تشنه" : "thirsty bunny"}
          onClick={() => sfx.click()}
          disabled={solved || done}
          className="absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(560)}%`, top: `${pctY(412)}%`, width: "8%", minWidth: 60, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
        />
      )}

      {/* draggable boulder (hidden once settled on the bank) */}
      {!settled && (
        <div className="absolute" style={{ left: `${pctX(BOULDER_HOME.x)}%`, top: `${pctY(BOULDER_HOME.y)}%`, width: "12%", minWidth: 96, transform: "translate(-50%, -50%)", zIndex: boulderDrag.dragging ? 50 : 12 }}>
          <button
            type="button"
            ref={boulderRef}
            {...(solved || done ? {} : boulderDrag.bind)}
            aria-label={fa ? "سنگ بزرگ گرد" : "big round boulder"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              aspectRatio: "1 / 1",
              transform: `translate(${boulderDrag.x}px, ${boulderDrag.y}px)`,
              transition: boulderDrag.dragging ? "none" : "transform .4s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: boulderDrag.dragging ? "grabbing" : "grab",
              animation: wiggleT ? "wobble .55s ease-in-out" : undefined,
            }}
          >
            <svg viewBox="-52 -52 104 104" className="block w-full" style={{ filter: "drop-shadow(0 4px 5px rgba(0,0,0,.25))" }} aria-hidden>
              <circle cx="0" cy="0" r="46" fill="#9E9E9E" stroke="#616161" strokeWidth="5" />
              <path d="M -22 -14 L -10 -4 M 8 12 L 22 22 M -6 26 L 4 34" stroke="#757575" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="-16" cy="26" rx="7" ry="4.5" fill="#66BB6A" opacity="0.85" />
              {/* sleepy kawaii face */}
              <path d="M -18 -4 Q -11 3 -4 -4" stroke="#4E342E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <path d="M 6 -4 Q 13 3 20 -4" stroke="#4E342E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <ellipse cx="1" cy="10" rx="3.4" ry="4.4" fill="#4E342E" />
              <circle cx="-24" cy="6" r="4" fill="#B0BEC5" opacity="0.9" />
              <circle cx="26" cy="6" r="4" fill="#B0BEC5" opacity="0.9" />
            </svg>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "رودخانه دوباره جاری شد!"
              : "The river flows again!"
            : flowing
              ? fa
                ? "آب جاری شد؛ به گل‌ها و خرگوش نگاه کن!"
                : "The water flows; watch the flower and bunny!"
              : fa
                ? "رودخانهٔ جادویی جریان ندارد؛ سنگ را کنار بزن!"
                : "The magic river has stopped flowing; push the boulder aside!"}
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
              {winBannerText()}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={["#F48FB1", "#4DB6AC", "#FFD54F", "#66BB6A"][i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
