"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 427 — The Key and the Locks («کلید و قفل‌ها»). DOCX:           */
/* «کدام قفل با کلید پیدا‌شده باز می‌شود؟» — «طرح دندانه‌های کلید با    */
/* قفل درست جور بود و قفل باز شد.»                                     */
/* Mechanic: Teeth-Pattern Match (medium). Workbench: darker wall      */
/* (#B7A48A) over the cream desk (#E8DFCE), wooden table across the    */
/* bottom (top y≈330). THREE padlocks (280/450/620, y≈300; bodies      */
/* #E57373 / #FFB74D / #AED581) each show a white teeth-profile plate: */
/*   lock1 [short, tall, short] · lock2 [tall, short, tall] (CORRECT)  */
/*   lock3 [tall, tall, short]                                         */
/* The found golden KEY (130,342, tag «کلید پیدا شده») has teeth       */
/* [tall, short, tall]. Tap the key → it lifts with a golden glow and  */
/* a zoom panel appears top-center showing the key's pattern BIG       */
/* («طرح دندانه‌ها»/"teeth pattern") → onProgress(.4). Tap the key      */
/* again → deselect. With the key selected, tapping a padlock flies    */
/* the key to that lock (rect-measured tween), it turns 90° (sfx.tick):*/
/* lock2 → shackle pops open, green glow, success sfx → onSolved ~1.4s */
/* (onProgress 1); wrong lock → shake + red X + rate-limited mistake   */
/* «دندانه‌ها جور نیستند…» and the key flies back. Tapping a lock       */
/* without the key selected → mistake «اول کلید را انتخاب کن…».        */
/* hintPulse: the key pulses until first selected, then the middle     */
/* (correct) lock pulses.                                              */
/* KEY SVG COORDS: locks (280,300)(450,300)(620,300) 12% wide (100x118 */
/* art); key (130,342) 12% wide (120x70 art); zoom panel (450,104) 34% */
/* wide; table top y 330..354.                                         */
/* DIFFERS from L415 (single key→door): a three-way visual pattern     */
/* comparison with select→inspect→try flow and per-lock feedback.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.6)" };

const LOCK_X = [280, 450, 620];
const LOCK_Y = 300;
const LOCK_COLORS = ["#E57373", "#FFB74D", "#AED581"];
const LOCK_DARK = ["#C62828", "#E8960C", "#7CB342"];
/** tooth heights per lock (short=8, tall=16); lock2 = [tall, short, tall] */
const LOCK_PATTERNS: number[][] = [
  [8, 16, 8],
  [16, 8, 16],
  [16, 16, 8],
];
const KEY_POS = { x: 130, y: 342 };
const PANEL_POS = { x: 450, y: 104 };
const WIN_SPARKS = [
  { x: 402, y: 248, d: 0 },
  { x: 500, y: 252, d: 0.12 },
  { x: 418, y: 356, d: 0.24 },
  { x: 486, y: 350, d: 0.36 },
  { x: 452, y: 226, d: 0.48 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function KeyArt() {
  return (
    <svg viewBox="0 0 120 70" className="block w-full" aria-hidden>
      <circle cx="20" cy="26" r="16" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
      <circle cx="20" cy="26" r="6" fill="none" stroke="#C9A227" strokeWidth="3.5" />
      <rect x="34" y="20" width="76" height="12" rx="6" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
      {/* teeth [tall, short, tall] */}
      <rect x="76" y="32" width="9" height="20" rx="2.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <rect x="93" y="32" width="9" height="9" rx="2.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <rect x="110" y="32" width="8" height="20" rx="2.5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <line x1="40" y1="24" x2="72" y2="24" stroke="#FFF3C9" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

function TeethPanelArt() {
  return (
    <svg viewBox="0 0 160 70" className="block w-full" aria-hidden>
      <line x1="16" y1="58" x2="144" y2="58" stroke="#B08968" strokeWidth="4" strokeLinecap="round" />
      <rect x="28" y="16" width="16" height="42" rx="4" fill="#C9A227" stroke="#9A7B1E" strokeWidth="2" />
      <rect x="72" y="36" width="16" height="22" rx="4" fill="#C9A227" stroke="#9A7B1E" strokeWidth="2" />
      <rect x="116" y="16" width="16" height="42" rx="4" fill="#C9A227" stroke="#9A7B1E" strokeWidth="2" />
    </svg>
  );
}

function PadlockArt({ i, open }: { i: number; open: boolean }) {
  return (
    <svg viewBox="0 0 100 118" className="block w-full" aria-hidden>
      <g
        style={{
          transformBox: "fill-box",
          transformOrigin: "right bottom",
          transform: open ? "rotate(-26deg) translate(2px,-6px)" : undefined,
          transition: "transform .5s ease",
        }}
      >
        <path d="M 30 46 L 30 28 Q 30 12 50 12 Q 70 12 70 28 L 70 46" fill="none" stroke="#8FA3AD" strokeWidth="9" strokeLinecap="round" />
      </g>
      <g style={{ filter: open ? "drop-shadow(0 0 12px rgba(124,181,107,.85))" : undefined }}>
        <rect x="10" y="44" width="80" height="68" rx="14" fill={LOCK_COLORS[i]} stroke={LOCK_DARK[i]} strokeWidth="4" />
        <circle cx="17" cy="52" r="2.5" fill={LOCK_DARK[i]} opacity="0.55" />
        <circle cx="83" cy="52" r="2.5" fill={LOCK_DARK[i]} opacity="0.55" />
        {/* white teeth-profile plate */}
        <rect x="24" y="56" width="52" height="34" rx="7" fill="#FFFDF5" stroke="#B0BEC5" strokeWidth="2" />
        <line x1="31" y1="84" x2="69" y2="84" stroke="#90A4AE" strokeWidth="3" strokeLinecap="round" />
        {LOCK_PATTERNS[i].map((h, k) => (
          <rect key={`tb${k}`} x={34 + k * 11} y={84 - h} width="8" height={h} rx="2.5" fill="#455A64" />
        ))}
        <circle cx="50" cy="99" r="4" fill="#5D4037" />
        <rect x="48" y="101" width="4" height="7" rx="2" fill="#5D4037" />
      </g>
    </svg>
  );
}

export default function Level427({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [keySel, setKeySel] = useState(false);
  const [everSel, setEverSel] = useState(false);
  const [fly, setFly] = useState<{ dx: number; dy: number } | null>(null);
  const [turn, setTurn] = useState(false);
  const [openLock, setOpenLock] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const keyRef = useRef<HTMLButtonElement | null>(null);
  const lockRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function tapKey() {
    if (solved || doneRef.current || fly) return;
    sfx.tick();
    if (!everSel) {
      setEverSel(true);
      onProgress(0.4);
    }
    setKeySel((v) => !v);
  }

  function tapLock(i: number) {
    if (solved || doneRef.current || fly) return;
    if (!keySel) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1400) return;
      lastWrongRef.current = now;
      sfx.fail();
      setShakeIdx(i);
      timers.current.push(window.setTimeout(() => setShakeIdx(null), 650));
      onMistake({
        fa: "اول کلید را انتخاب کن؛ بعد قفل را امتحان کن.",
        en: "Select the key first, then try a lock.",
      });
      return;
    }
    /* fly the key to this lock */
    const k = keyRef.current;
    const l = lockRefs.current[i];
    if (k && l) {
      const kr = k.getBoundingClientRect();
      const lr = l.getBoundingClientRect();
      setFly({ dx: lr.left + lr.width / 2 - (kr.left + kr.width / 2), dy: lr.top + lr.height / 2 - (kr.top + kr.height / 2) });
    } else {
      setFly({ dx: 140, dy: -60 });
    }
    timers.current.push(
      window.setTimeout(() => {
        setTurn(true);
        sfx.tick();
      }, 780)
    );
    timers.current.push(
      window.setTimeout(() => {
        if (i === 1) {
          doneRef.current = true;
          setOpenLock(true);
          onProgress(1);
          sfx.sparkle();
          timers.current.push(window.setTimeout(() => sfx.chime(), 350));
          timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
          timers.current.push(
            window.setTimeout(() => {
              setDone(true);
              onSolved();
            }, 1400)
          );
        } else {
          sfx.fail();
          setWrongIdx(i);
          setShakeIdx(i);
          onMistake({
            fa: "دندانه‌ها جور نیستند؛ طرح کلید را با طرح روی قفل مقایسه کن.",
            en: "The teeth don't match; compare the key's pattern with the lock's diagram.",
          });
          timers.current.push(
            window.setTimeout(() => {
              setFly(null);
              setTurn(false);
              setShakeIdx(null);
            }, 700)
          );
          timers.current.push(window.setTimeout(() => setWrongIdx(null), 780));
        }
      }, 1400)
    );
  }

  const hlKey = hintPulse > 0 && !everSel && !done && !solved;
  const hlMid = hintPulse > 0 && everSel && !openLock && !done && !solved && !fly;

  return (
    <Scene bg="#E8DFCE">
      <style>{`
        @keyframes l427-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l427-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l427-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
        @keyframes l427-xpop { 0% { transform: scale(.2) rotate(-30deg); opacity: 0; } 60% { transform: scale(1.2) rotate(6deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
      `}</style>

      {/* workbench scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#B7A48A" stroke="#8A7659" strokeWidth="5" />
          {/* sticky notes on the wall */}
          <rect x="196" y="112" width="46" height="46" rx="5" fill="#FFF3C9" stroke="#E3D3BC" strokeWidth="2.5" transform="rotate(-5 219 135)" />
          <rect x="246" y="130" width="40" height="40" rx="5" fill="#FFE0B2" stroke="#E3D3BC" strokeWidth="2.5" transform="rotate(6 266 150)" />
          {/* baseboard */}
          <rect x="25" y="296" width="850" height="14" fill="#9C8A6E" />
          {/* the big table */}
          <rect x="55" y="354" width="790" height="76" fill="#795548" />
          {[150, 300, 450, 600, 750].map((x) => (
            <line key={x} x1={x} y1="360" x2={x} y2="426" stroke="#6D4C41" strokeWidth="3" opacity="0.8" />
          ))}
          <rect x="55" y="330" width="790" height="26" rx="12" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          {/* pencil decor */}
          <g transform="rotate(-6 757 340)">
            <rect x="733" y="334" width="44" height="9" rx="4" fill="#FFB74D" stroke="#E8960C" strokeWidth="2" />
            <path d="M 777 334 L 786 338.5 L 777 343 Z" fill="#FFE0B2" stroke="#E8960C" strokeWidth="2" />
            <rect x="729" y="334" width="7" height="9" rx="3" fill="#E57373" />
          </g>
        </svg>
      </div>

      {/* zoom panel with the key's teeth pattern */}
      {keySel && !done && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(PANEL_POS.x)}%`, top: `${pctY(PANEL_POS.y)}%`, width: "34%", minWidth: 260, transform: "translate(-50%, -50%)", zIndex: 34, animation: "pop-in .4s ease both" }} aria-hidden>
          <div style={{ background: "#FFFDF5", border: "3px solid #C9A227", borderRadius: 16, padding: "8px 12px", boxShadow: "0 4px 10px rgba(0,0,0,.18)" }}>
            <p className="text-center text-[11px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
              {fa ? "طرح دندانه‌های کلید" : "the key's teeth pattern"}
            </p>
            <TeethPanelArt />
          </div>
        </div>
      )}

      {/* the three padlocks */}
      {LOCK_X.map((x, i) => (
        <div
          key={`lk${i}`}
          className="absolute"
          style={{ left: `${pctX(x)}%`, top: `${pctY(LOCK_Y)}%`, width: "12%", minWidth: 96, aspectRatio: "100 / 118", transform: "translate(-50%, -50%)", zIndex: 20 }}
        >
          <div
            style={{
              animation: shakeIdx === i ? "l427-no .55s ease both" : hlMid && i === 1 ? `l427-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))",
              borderRadius: 14,
            }}
          >
            <button
              ref={(el) => {
                lockRefs.current[i] = el;
              }}
              type="button"
              aria-label={fa ? `قفل ${["اول", "دوم", "سوم"][i]}` : `lock ${i + 1}`}
              onClick={() => tapLock(i)}
              disabled={solved || done || fly !== null}
              className="block w-full border-none bg-transparent p-0"
              style={{ cursor: solved || done || fly !== null ? "default" : "pointer" }}
            >
              <PadlockArt i={i} open={openLock && i === 1} />
            </button>
          </div>
          {/* red X over a wrong lock */}
          {wrongIdx === i && (
            <div className="pointer-events-none absolute" style={{ left: "50%", top: "18%", width: "56%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 5, animation: "l427-xpop .4s ease both" }} aria-hidden>
              <svg viewBox="0 0 44 44" className="block w-full">
                <circle cx="22" cy="22" r="19" fill="#FFFDF5" stroke="#C62828" strokeWidth="3" />
                <path d="M 15 15 L 29 29 M 29 15 L 15 29" stroke="#E53935" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
      ))}

      {/* the found golden key */}
      <div className="absolute" style={{ left: `${pctX(KEY_POS.x)}%`, top: `${pctY(KEY_POS.y)}%`, width: "12%", minWidth: 100, aspectRatio: "120 / 70", transform: "translate(-50%, -50%)", zIndex: fly ? 48 : 26 }}>
        <div
          style={{
            transform: keySel && !fly ? "translateY(-12px)" : undefined,
            transition: "transform .3s ease",
            filter: keySel ? "drop-shadow(0 0 10px rgba(255,209,84,.9))" : "drop-shadow(0 3px 5px rgba(0,0,0,.22))",
          }}
        >
          <button
            ref={keyRef}
            type="button"
            aria-label={fa ? "کلید پیدا شده" : "the found key"}
            onClick={tapKey}
            disabled={solved || done || fly !== null}
            className="block w-full border-none bg-transparent p-0"
            style={{
              transform: fly ? `translate(${fly.dx}px, ${fly.dy}px) rotate(${turn ? 90 : 0}deg)` : undefined,
              transition: "transform .75s cubic-bezier(.5,.05,.4,1)",
              touchAction: "none",
              cursor: solved || done || fly ? "default" : "pointer",
            }}
          >
            <KeyArt />
          </button>
        </div>
        <div className="pointer-events-none absolute" style={{ left: "50%", top: "92%", transform: "translate(-50%, 0)", background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 999, padding: "2px 9px", whiteSpace: "nowrap" }} aria-hidden>
          <span className="text-[10px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "کلید پیدا شده" : "found key"}
          </span>
        </div>
      </div>

      {/* sparkle burst over the opened lock */}
      {openLock &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l427-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "قفل درست باز شد! دندانه‌ها جور بودند. 🔑"
              : "The right lock opened! The teeth matched. 🔑"
            : fly
              ? fa
                ? "کلید دارد امتحان می‌شود…"
                : "Trying the key…"
              : keySel
                ? fa
                  ? "طرح کلید را به خاطر بسپار؛ حالا قفل درست را امتحان کن."
                  : "Remember the key's pattern; now try the right lock."
                : fa
                  ? "روی میز سه قفل و یک کلید است؛ اول روی کلید بزن تا طرح دندانه‌هایش را ببینی."
                  : "Three locks and a key on the table; tap the key first to see its teeth pattern."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قفل درست باز شد! 🔑✨" : "The right lock is open! 🔑✨"}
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
