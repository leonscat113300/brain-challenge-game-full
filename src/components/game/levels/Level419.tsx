"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 419 — The Dusty Bag («کیف گردوغباری»). DOCX:                   */
/* «چه کسی جواهر را از موزه خارج کرده؟» — «کیف مظنون دوم داخلش غبار     */
/* طلایی ویترین دارد؛ او جواهر را از موزه بیرون برده است.»             */
/* Mechanic: Bag Open Dust Inspection (medium). Night museum hall:     */
/* slate wall #455A64 + cream marble floor. LEFT: museum vitrine       */
/* (glass case x60..190 y112..258 on a wooden plinth) with a big cute  */
/* purple gem on a stand, a pool of golden dust inside + tiny plaque.  */
/* RIGHT: three cute flat suspects in a row (centers 300/490/680,      */
/* y≈325), each with a CLOSED satchel beside them at (240/430/620,     */
/* y≈388) — flap shut, clasp visible.                                  */
/* INTERACTION: tap a bag → flap swings open (rotate -155° around the  */
/* left hinge, 250ms) revealing its interior: bag1 = orange peel +     */
/* lint, bag2 = GOLDEN SPARKLING DUST (twinkling stars) + tiny gem     */
/* shimmer, bag3 = bread crumbs. First open of each bag → sfx.pop +    */
/* little sparkle stars. Opening bag2 → onProgress(.5) once. After     */
/* bag2 is open, tapping suspect2 → correct: handcuffs + green check   */
/* pop over his head, sparkle burst, sfx.sparkle→fanfare → onSolved    */
/* ~1.5s (onProgress 1). Tap suspect1 (bag open) → onMistake «کیفش     */
/* فقط پرتقال‌پوست دارد؛ بی‌ربط است!» + head shake; suspect3 → «کیفش    */
/* خرده‌نان است؛ ربطی به ویترین ندارد!»; tapping any suspect BEFORE    */
/* opening his bag → «اول کیفش را باز کن و داخلش را ببین!» + bag       */
/* wiggle. Tapping the vitrine → sfx.click + gem twinkle (no penalty). */
/* hintPulse → the three BAGS pulse until bag2 is open, then suspect2. */
/* KEY SVG COORDS: vitrine (125,200) pad w17% h42%; suspects           */
/* (300,325)(490,325)(680,325); bags (240,388)(430,388)(620,388).      */
/* DIFFERS from L403 (pick-the-liar): two-step evidence flow — open    */
/* the bags first (physical inspection), then accuse by bag contents.  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const SUSPECTS = [
  { x: 300, y: 325, fa: "مظنون اول", en: "first suspect" },
  { x: 490, y: 325, fa: "مظنون دوم", en: "second suspect" },
  { x: 680, y: 325, fa: "مظنون سوم", en: "third suspect" },
];
const BAGS = [
  { x: 240, y: 388 },
  { x: 430, y: 388 },
  { x: 620, y: 388 },
];
const WIN_SPARKS = [
  { x: 445, y: 250, d: 0 },
  { x: 535, y: 245, d: 0.12 },
  { x: 460, y: 300, d: 0.24 },
  { x: 520, y: 300, d: 0.36 },
  { x: 490, y: 215, d: 0.48 },
];
const GEM_SPARKS = [
  { x: 100, y: 150, d: 0 },
  { x: 152, y: 192, d: 0.15 },
  { x: 125, y: 122, d: 0.3 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function SuspectArt({ i }: { i: number }) {
  const shirt = i === 0 ? { fill: "#E8A26B", stroke: "#C97F4A" } : i === 1 ? { fill: "#7CB56B", stroke: "#5E9150" } : { fill: "#F48FB1", stroke: "#D96C92" };
  return (
    <svg viewBox="0 0 120 160" className="block w-full" aria-hidden>
      <rect x="46" y="118" width="12" height="24" rx="4" fill="#4E342E" />
      <rect x="62" y="118" width="12" height="24" rx="4" fill="#4E342E" />
      <ellipse cx="50" cy="144" rx="10" ry="5" fill="#3E2723" />
      <ellipse cx="70" cy="144" rx="10" ry="5" fill="#3E2723" />
      <path d="M 38 64 Q 30 100 42 122 L 78 122 Q 90 100 82 64 Q 60 57 38 64 Z" fill={shirt.fill} stroke={shirt.stroke} strokeWidth="3" />
      <circle cx="47" cy="84" r="3" fill="#FFFDF5" opacity="0.55" />
      <circle cx="73" cy="84" r="3" fill="#FFFDF5" opacity="0.55" />
      <circle cx="60" cy="42" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      {i === 0 && <path d="M 40 38 Q 44 20 60 21 Q 76 20 80 38 Q 70 31 60 32 Q 50 31 40 38 Z" fill="#5D4037" stroke="#4E342E" strokeWidth="2" />}
      {i === 1 && <path d="M 40 36 Q 40 18 60 18 Q 80 18 80 36 L 80 31 Q 60 25 40 31 Z" fill="#37474F" stroke="#263238" strokeWidth="2" />}
      {i === 2 && (
        <g fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5">
          <circle cx="44" cy="27" r="9" />
          <circle cx="54" cy="20" r="10" />
          <circle cx="66" cy="19" r="10" />
          <circle cx="77" cy="27" r="9" />
          <circle cx="41" cy="42" r="6" />
          <circle cx="79" cy="42" r="6" />
        </g>
      )}
      <circle cx="53" cy="42" r="2.4" fill="#4E342E" />
      <circle cx="67" cy="42" r="2.4" fill="#4E342E" />
      <path d="M 55 49 Q 60 53 65 49" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="47" r="3" fill="#F8BBD0" opacity="0.85" />
      <circle cx="74" cy="47" r="3" fill="#F8BBD0" opacity="0.85" />
    </svg>
  );
}

function BagArt({ i, open }: { i: number; open: boolean }) {
  return (
    <svg viewBox="0 0 90 70" className="block w-full" aria-hidden>
      {/* handle */}
      <path d="M 30 14 Q 45 0 60 14" fill="none" stroke="#6D4C41" strokeWidth="4" strokeLinecap="round" />
      {/* body */}
      <rect x="12" y="22" width="66" height="42" rx="10" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" />
      {/* dark interior opening */}
      <rect x="16" y="24" width="58" height="16" rx="7" fill="#4E342E" />
      {/* contents (revealed when the flap opens) */}
      <g opacity={open ? 1 : 0} style={{ transition: "opacity .2s ease .12s" }}>
        {i === 0 && (
          <g>
            <path d="M 26 30 Q 32 20 40 28 Q 34 34 26 30 Z" fill="#FFB74D" stroke="#E08E2E" strokeWidth="2" />
            <circle cx="54" cy="27" r="4" fill="#B0BEC5" />
            <circle cx="60" cy="31" r="2.6" fill="#CFD8DC" />
          </g>
        )}
        {i === 1 && (
          <g>
            <ellipse cx="45" cy="33" rx="20" ry="5" fill="#FFD154" />
            <polygon points="45,14 48,21 42,21" fill="#B39DDB" stroke="#9575CD" strokeWidth="1.5" />
            <polygon points="33,20 35,25 33,30 31,25" fill="#FFE082" style={{ animation: "l419-tw 1.1s ease-in-out infinite" }} />
            <polygon points="56,19 58,23.5 56,28 54,23.5" fill="#FFE082" style={{ animation: "l419-tw 1.1s ease-in-out .4s infinite" }} />
            <polygon points="46,17 47.6,20.5 46,24 44.4,20.5" fill="#FFF3C9" style={{ animation: "l419-tw 1.1s ease-in-out .7s infinite" }} />
          </g>
        )}
        {i === 2 && (
          <g>
            <circle cx="30" cy="28" r="2.6" fill="#D7A86E" />
            <circle cx="38" cy="25" r="2" fill="#C89B62" />
            <circle cx="47" cy="29" r="2.8" fill="#D7A86E" />
            <circle cx="56" cy="26" r="2.2" fill="#C89B62" />
            <circle cx="63" cy="30" r="1.8" fill="#D7A86E" />
          </g>
        )}
      </g>
      {/* flap — rotates open around the left hinge */}
      <g style={{ transform: open ? "rotate(-155deg)" : "rotate(0deg)", transformOrigin: "14px 15px", transition: "transform .25s ease" }}>
        <rect x="12" y="12" width="66" height="18" rx="9" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
        <circle cx="45" cy="21" r="3.6" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function CuffsArt() {
  return (
    <svg viewBox="0 0 80 40" className="block w-full" aria-hidden>
      <rect x="34" y="17" width="12" height="6" rx="3" fill="#78909C" />
      <circle cx="22" cy="20" r="12" fill="none" stroke="#90A4AE" strokeWidth="5" />
      <circle cx="58" cy="20" r="12" fill="none" stroke="#90A4AE" strokeWidth="5" />
    </svg>
  );
}

function MiniStar({ d }: { d: number }) {
  return (
    <svg viewBox="0 0 20 20" className="pointer-events-none absolute w-[38%]" style={{ animation: `float-up .8s ${d}s ease-out both` }} aria-hidden>
      <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
    </svg>
  );
}

export default function Level419({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState<boolean[]>([false, false, false]);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [bagWiggle, setBagWiggle] = useState<number | null>(null);
  const [bagSpark, setBagSpark] = useState<{ i: number; k: number } | null>(null);
  const [vitrineSpark, setVitrineSpark] = useState(0);
  const doneRef = useRef(false);
  const progRef = useRef(false);
  const lastWrongRef = useRef(0);
  const sparkKRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function tapBag(i: number) {
    if (solved || doneRef.current) return;
    if (open[i]) {
      sfx.click();
      return;
    }
    const next = [...open];
    next[i] = true;
    setOpen(next);
    sfx.pop();
    sparkKRef.current += 1;
    setBagSpark({ i, k: sparkKRef.current });
    if (i === 1 && !progRef.current) {
      progRef.current = true;
      onProgress(0.5);
    }
  }

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (!open[i]) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1400) return;
      lastWrongRef.current = now;
      sfx.fail();
      setBagWiggle(i);
      timers.current.push(window.setTimeout(() => setBagWiggle(null), 600));
      onMistake({
        fa: "اول کیفش را باز کن و داخلش را ببین!",
        en: "First open his bag and look inside!",
      });
      return;
    }
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1500)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake(
      i === 0
        ? { fa: "کیفش فقط پرتقال‌پوست دارد؛ بی‌ربط است!", en: "His bag only has an orange peel; unrelated!" }
        : { fa: "کیفش خرده‌نان است؛ ربطی به ویترین ندارد!", en: "His bag has bread crumbs; nothing to do with the case!" }
    );
  }

  function tapVitrine() {
    if (solved || doneRef.current) return;
    sfx.click();
    setVitrineSpark((v) => v + 1);
  }

  const hlBags = hintPulse > 0 && !open[1] && !done && !solved;
  const hlS2 = hintPulse > 0 && open[1] && picked !== 1 && !done && !solved;

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l419-tw { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes l419-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l419-wig { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-9deg) translateY(-2px); } 60% { transform: rotate(9deg) translateY(-2px); } }
        @keyframes l419-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l419-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* museum scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#455A64" stroke="#1C2431" strokeWidth="5" />
          {/* marble floor */}
          <rect x="25" y="300" width="850" height="135" rx="20" fill="#E8D5B5" />
          {[190, 380, 570, 760].map((x) => (
            <line key={x} x1={x} y1="306" x2={x} y2="428" stroke="#D9C6A6" strokeWidth="3" />
          ))}
          <line x1="25" y1="368" x2="875" y2="368" stroke="#D9C6A6" strokeWidth="3" opacity="0.7" />
          {/* suspect shadows */}
          <ellipse cx="300" cy="424" rx="44" ry="8" fill="rgba(38,50,56,.18)" />
          <ellipse cx="490" cy="424" rx="44" ry="8" fill="rgba(38,50,56,.18)" />
          <ellipse cx="680" cy="424" rx="44" ry="8" fill="rgba(38,50,56,.18)" />
          {/* the vitrine: plinth + glass case + gem + golden dust + plaque */}
          <rect x="52" y="256" width="146" height="30" rx="8" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
          <rect x="60" y="112" width="130" height="146" rx="12" fill="#B0BEC5" opacity="0.3" stroke="#90A4AE" strokeWidth="4" />
          <rect x="115" y="214" width="20" height="30" rx="4" fill="#5D4037" />
          <ellipse cx="125" cy="246" rx="28" ry="6" fill="#FFD154" opacity="0.9" />
          <polygon points="125,146 143,168 125,210 107,168" fill="#B39DDB" stroke="#9575CD" strokeWidth="3" />
          <polygon points="125,146 133,168 125,190 117,168" fill="#D1C4E9" opacity="0.85" />
          <circle cx="119" cy="170" r="2.2" fill="#4E342E" />
          <circle cx="131" cy="170" r="2.2" fill="#4E342E" />
          <path d="M 121 176 Q 125 180 129 176" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
          <polygon points="100,150 103,156 97,156" fill="#FFF3C9" style={{ animation: "l419-tw 1.6s ease-in-out infinite" }} />
          <polygon points="150,190 153,196 147,196" fill="#FFF3C9" style={{ animation: "l419-tw 1.6s ease-in-out .6s infinite" }} />
          <rect x="88" y="292" width="74" height="18" rx="5" fill="#FFF8E1" stroke="#D9C6A6" strokeWidth="2.5" />
          <line x1="98" y1="301" x2="152" y2="301" stroke="#C9B38B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* vitrine tap zone (no penalty, gem twinkle) */}
      <button
        type="button"
        aria-label={fa ? "ویترین موزه" : "museum display case"}
        onClick={tapVitrine}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(125)}%`, top: `${pctY(200)}%`, width: "17%", height: "42%", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer" }}
      />

      {/* gem twinkle burst on vitrine tap */}
      {vitrineSpark > 0 && (
        <div key={`vs${vitrineSpark}`} className="pointer-events-none absolute" style={{ left: `${pctX(125)}%`, top: `${pctY(170)}%`, width: "10%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
          {GEM_SPARKS.map((p, k) => (
            <svg key={`gs${k}`} viewBox="0 0 20 20" className="absolute w-[34%]" style={{ left: `${p.x - 60}%`, top: `${p.y - 130}%`, animation: `float-up .8s ${p.d}s ease-out both` }}>
              <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </div>
      )}

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div key={`su${i}`} className="absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "15%", minWidth: 96, transform: "translate(-50%, -50%)", zIndex: 15 }}>
          <button
            type="button"
            aria-label={fa ? s.fa : s.en}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              style={{
                animation: shakeIdx === i ? "l419-no .55s ease both" : hlS2 && i === 1 ? `l419-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                borderRadius: 18,
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
              }}
            >
              <SuspectArt i={i} />
            </div>
          </button>
        </div>
      ))}

      {/* handcuffs + green check over the caught smuggler */}
      {picked === 1 && (
        <>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(490)}%`, top: `${pctY(218)}%`, width: "9%", minWidth: 58, transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s ease both" }} aria-hidden>
            <CuffsArt />
          </div>
          <div className="pointer-events-none absolute" style={{ left: `${pctX(490)}%`, top: `${pctY(176)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s .15s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 40" className="block w-full">
              <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
              <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      )}

      {/* the three bags */}
      {BAGS.map((b, i) => (
        <div key={`bag${i}`} className="absolute" style={{ left: `${pctX(b.x)}%`, top: `${pctY(b.y)}%`, width: "10.5%", minWidth: 70, transform: "translate(-50%, -50%)", zIndex: 16 }}>
          {bagSpark?.i === i && (
            <div key={`bs${bagSpark.k}`} className="pointer-events-none absolute" style={{ left: "-25%", top: "-70%", width: "150%", height: "70%" }} aria-hidden>
              <MiniStar d={0} />
              <MiniStar d={0.14} />
              <MiniStar d={0.28} />
            </div>
          )}
          <button
            type="button"
            aria-label={fa ? `کیف ${SUSPECTS[i].fa}` : `bag of the ${SUSPECTS[i].en}`}
            onClick={() => tapBag(i)}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              cursor: solved || done ? "default" : "pointer",
              animation: bagWiggle === i ? "l419-wig .5s ease both" : hlBags ? `l419-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))",
            }}
          >
            <BagArt i={i} open={open[i]} />
          </button>
        </div>
      ))}

      {/* sparkle burst over the caught suspect */}
      {picked === 1 &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l419-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "غبار طلایی، مظنون دوم را لو داد!"
              : "The golden dust exposed suspect 2!"
            : picked === 1
              ? fa
                ? "آفرین! کیفش از غبار طلایی ویترین پر بود."
                : "Great! His bag was covered in the case's golden dust."
              : fa
                ? "کیف مظنون‌ها را باز کن و داخلشان را ببین؛ غبار طلایی ویترین با کیست؟"
                : "Open the suspects' bags and look inside; whose bag has the case's golden dust?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#37474F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سارق جواهر پیدا شد! 💎✨" : "The gem smuggler is caught! 💎✨"}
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
