"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 520 — The Letter Count («شمارش حروف»). DOCX:                  */
/* «کدام کلمه از نظر تعداد حروف متفاوت است؟» — count letters, cut the  */
/* odd word's rope.                                                   */
/* Mechanic: Letter-Bead Count Rope Cut (special).                    */
/* SCENE: workshop wall with a ceiling bar; four wooden word-tags hang */
/* on ropes from hooks at x=180,360,540,720 (tag top y≈120). Words:   */
/* fa «کتاب»(4) «مداد»(4) «گچ»(2) «کاغذ»(4) — odd = «گچ» (position 3); */
/* en BOOK(4) DESK(4) PAPER(5) DOOR(4) — odd = PAPER (position 3).    */
/* INTERACTION: tapping a tag drops its letters one by one as beads   */
/* down a rod under the tag with a counter badge (free — no mistake). */
/* A big draggable scissors (450,395) cuts a ROPE when dropped on it: */
/* odd rope → rope snips, the tag falls, the rest glow → win; wrong   */
/* rope → scissors bounce back, the tag wobbles + mistake.            */
/* hintPulse: tags until all four counted, then the scissors.         */
/* KEY LAYOUT: hooks/rope x 180-720 y 56-124; scissors (450,395).     */
/* DIFFERS from L502 odd-box drop and L470 pair-compare: bead counting*/
/* + rope cutting — new mechanism.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const WORDS_FA = ["کتاب", "مداد", "گچ", "کاغذ"];
const WORDS_EN = ["BOOK", "DESK", "PAPER", "DOOR"];
const TAG_X = [180, 360, 540, 720];
const ODD_IDX = 2;

function ScissorsArt() {
  return (
    <svg viewBox="0 0 90 90" className="block h-full w-full" aria-hidden>
      <g transform="rotate(-14 45 45)">
        <line x1="24" y1="18" x2="62" y2="66" stroke="#78909C" strokeWidth="9" strokeLinecap="round" />
        <line x1="66" y1="18" x2="28" y2="66" stroke="#90A4AE" strokeWidth="9" strokeLinecap="round" />
        <circle cx="45" cy="44" r="6" fill="#546E7A" />
        <circle cx="20" cy="72" r="11" fill="none" stroke="#C77B3B" strokeWidth="7" />
        <circle cx="70" cy="72" r="11" fill="none" stroke="#C77B3B" strokeWidth="7" />
      </g>
    </svg>
  );
}

export default function Level520({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const words = fa ? WORDS_FA : WORDS_EN;
  const [beadCount, setBeadCount] = useState<number[]>(() => [0, 0, 0, 0]);
  const [counted, setCounted] = useState<boolean[]>(() => [solved, solved, solved, solved]);
  const [cut, setCut] = useState(() => solved);
  const [wobble, setWobble] = useState<{ idx: number; n: number }>({ idx: -1, n: 0 });
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const ropeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scissorsRef = useRef<HTMLDivElement | null>(null);
  const beadTimer = useRef<number | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (beadTimer.current !== null) clearInterval(beadTimer.current);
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
    setCut(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* tap a tag: letters drop as beads, one every 120ms */
  function tapTag(i: number) {
    if (solved || celebrate || cut) return;
    const len = [...words[i]].length;
    if (beadTimer.current !== null) clearInterval(beadTimer.current);
    sfx.tick();
    let step = 0;
    setBeadCount((bc) => bc.map((v, k) => (k === i ? 0 : v)));
    beadTimer.current = window.setInterval(() => {
      step += 1;
      setBeadCount((bc) => bc.map((v, k) => (k === i ? step : v)));
      if (step >= len) {
        if (beadTimer.current !== null) clearInterval(beadTimer.current);
        beadTimer.current = null;
        sfx.pop();
        setCounted((c) => {
          const next = [...c];
          next[i] = true;
          return next;
        });
      }
    }, 120);
  }

  const allCounted = counted.every(Boolean);
  useEffect(() => {
    if (allCounted && !solved && !celebrate) onProgress(0.5);
  }, [allCounted]);

  /* scissors drop: cut the odd rope */
  const drag = useDragMove((d, api) => {
    if (solved || celebrate || cut) {
      api.reset();
      return;
    }
    if (!d.everMoved) return;
    /* live drop point from deltas — the DOM transform is one frame behind */
    const box = scissorsRef.current?.parentElement?.getBoundingClientRect();
    const mx = box ? box.x + 0.5 * box.width + d.x : 0;
    const my = box ? box.y + 0.724 * box.height + d.y : 0;
    let hit = -1;
    let bestD = Infinity;
    for (let i = 0; i < 4; i++) {
      const rr = ropeRefs.current[i]?.getBoundingClientRect();
      if (!rr) continue;
      const dist = Math.hypot(mx - (rr.left + rr.width / 2), my - (rr.top + rr.height / 2));
      if (dist < bestD) {
        bestD = dist;
        hit = i;
      }
    }
    if (hit === -1 || bestD > 70) {
      hit = -1;
    }
    if (hit === -1) {
      api.reset();
      return;
    }
    if (hit === ODD_IDX) {
      api.reset();
      win();
      return;
    }
    api.reset();
    setWobble({ idx: hit, n: Date.now() });
    wrong({ fa: "نه! حرف‌هایش را بشمار.", en: "No! Count its letters." });
  });

  const frozen = solved || celebrate;
  const hlTags = hintPulse > 0 && !frozen && !allCounted;
  const hlScissors = hintPulse > 0 && !frozen && allCounted && !drag.dragging;
  const wobbleAnim = (i: number) =>
    wobble.idx === i ? `l520-wobble .5s ease-in-out 2` : undefined;

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l520-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l520-wobble { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 30% { transform: translate(-50%, -50%) rotate(4deg); } 70% { transform: translate(-50%, -50%) rotate(-4deg); } }
        @keyframes l520-swing { 0%,100% { transform: rotate(-24deg); } 50% { transform: rotate(-6deg); } }
        @keyframes l520-bead-drop { 0% { transform: translate(-50%, -14px); opacity: 0; } 100% { transform: translate(-50%, 0); opacity: 1; } }
      `}</style>

      {/* backdrop + ceiling bar + hooks + static ropes */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#C9B187" strokeWidth="7" />
          {/* ceiling bar */}
          <rect x="60" y="50" width="780" height="14" rx="7" fill="#8C5A2B" stroke="#6D431C" strokeWidth="3" />
          {TAG_X.map((x, i) => (
            <g key={`hook${i}`}>
              <circle cx={x} cy={62} r="6" fill="#C9A227" stroke="#8C5A2B" strokeWidth="2.5" />
              {!(cut && i === ODD_IDX) && (
                <line x1={x} y1={62} x2={x} y2={118} stroke="#8C5A2B" strokeWidth="4.5" />
              )}
              {cut && i === ODD_IDX && (
                <g style={{ transformOrigin: `${x}px 62px`, animation: "l520-swing 1.2s ease-in-out infinite" }}>
                  <line x1={x} y1={62} x2={x} y2={88} stroke="#8C5A2B" strokeWidth="4.5" strokeLinecap="round" />
                </g>
              )}
            </g>
          ))}
          {/* floor */}
          <rect x="40" y="430" width="820" height="10" rx="5" fill="#E3CDA4" />
        </svg>
      </div>

      {/* rope hit areas (invisible, above tags) */}
      {TAG_X.map((x, i) => (
        <div
          key={`rope${i}`}
          ref={(el) => {
            ropeRefs.current[i] = el;
          }}
          className="absolute"
          style={{ left: `${pctX(x)}%`, top: `${pctY(90)}%`, width: "7.5%", minWidth: 62, height: "13%", transform: "translate(-50%, -50%)", zIndex: 22 }}
          aria-hidden
        />
      ))}

      {/* word tags */}
      {TAG_X.map((x, i) => {
        const letters = [...words[i]];
        const fallen = cut && i === ODD_IDX;
        const glow = cut && i !== ODD_IDX;
        return (
          <button
            key={`tag${i}`}
            type="button"
            onClick={() => tapTag(i)}
            disabled={frozen || fallen}
            aria-label={fa ? `واژه ${words[i]}` : `word ${words[i]}`}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(150)}%`,
              width: "14%",
              minWidth: 118,
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              cursor: frozen || fallen ? "default" : "pointer",
              animation: wobbleAnim(i),
              transition: "opacity .9s ease .5s",
              opacity: fallen ? 0.15 : 1,
            }}
          >
            <div style={fallen ? { transform: "translateY(300px) rotate(10deg)", transition: "transform 1.1s ease-in" } : undefined}>
              {/* board */}
              <div className="relative" style={{ animation: glow ? `l520-hint 1.1s ease-in-out ${hintPulse}` : hlTags && !counted[i] ? `l520-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
                <div className="rounded-xl" style={{ background: "#B98A55", border: "3px solid #8C5A2B", padding: "8px 6px", boxShadow: "0 4px 8px rgba(0,0,0,.14)" }}>
                  <span className="block text-center text-lg font-black" style={{ color: "#FFF8E1" }} dir={fa ? "rtl" : "ltr"}>
                    {words[i]}
                  </span>
                </div>
                {counted[i] && (
                  <span className="absolute" style={{ left: "50%", top: "-30%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #C9A227", borderRadius: 999, padding: "0 8px", whiteSpace: "nowrap" }} aria-hidden>
                    <span className="text-[11px] font-black text-[#5D4037]" dir="ltr">
                      {num(letters.length, lang)}
                    </span>
                  </span>
                )}
              </div>
              {/* bead rod */}
              <div className="relative mx-auto" style={{ width: 26, marginTop: 6 }}>
                <div className="absolute" style={{ left: "50%", top: 0, width: 3, height: letters.length * 30 + 12, transform: "translateX(-50%)", background: "#8C5A2B", borderRadius: 2 }} aria-hidden />
                {letters.map((ch, li) => (
                  <div
                    key={`bd${li}`}
                    className="absolute flex items-center justify-center rounded-full"
                    style={{
                      left: "50%",
                      top: li * 30,
                      width: 26,
                      height: 26,
                      transform: "translateX(-50%)",
                      background: "#FFD154",
                      border: "2.5px solid #C9A227",
                      color: "#5D4037",
                      fontSize: 13,
                      fontWeight: 900,
                      display: li < beadCount[i] ? "flex" : "none",
                      animation: "l520-bead-drop .22s ease both",
                    }}
                    aria-hidden
                  >
                    <span dir="ltr">{ch}</span>
                  </div>
                ))}
                {beadCount[i] >= letters.length && (
                  <span className="absolute" style={{ left: "50%", top: letters.length * 30 + 14, transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #8D6E63", borderRadius: 999, padding: "0 7px", whiteSpace: "nowrap" }} aria-hidden>
                    <span className="text-[11px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
                      {fa ? `${num(letters.length, lang)} حرف` : `${letters.length} letters`}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}

      {/* draggable scissors */}
      <div
        ref={(el) => {
          scissorsRef.current = el;
        }}
        role="img"
        aria-label={fa ? "قیچی" : "scissors"}
        {...(frozen || cut ? {} : drag.bind)}
        className="absolute"
        style={{
          touchAction: "none",
          left: `${pctX(450)}%`,
          top: `${pctY(395)}%`,
          width: "11%",
          minWidth: 76,
          aspectRatio: "1 / 1",
          transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
          zIndex: 30,
          cursor: frozen || cut ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "transform .35s ease",
          animation: hlScissors ? `l520-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 4px 7px rgba(0,0,0,.2))",
        }}
      >
        <ScissorsArt />
      </div>

      {/* question banner */}
      <div className="pointer-events-none absolute" style={{ left: "50%", top: "9%", transform: "translateX(-50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام واژه از نظر تعداد حروف متفاوت است؟" : "Which word differs in letter count?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "95%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "حرف‌های هر واژه را شمردم؛ طناب واژهٔ متفاوت را بریدم."
              : "I counted every word's letters; I cut the odd word's rope."
            : fa
              ? "واژه‌ها را بشمار و طنابِ واژهٔ متفاوت را با قیچی ببر."
              : "Count the words, then cut the odd word's rope with the scissors."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa
                ? `سه واژه ${num(4, lang)} حرفی بودند و «گچ» فقط ${num(2, lang)} حرف!`
                : "Three words have 4 letters; PAPER has 5!"}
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
