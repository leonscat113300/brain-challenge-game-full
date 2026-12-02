"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Clue Links («پیوند شواهد»). DOCX:                       */
/* «تمام سرنخ‌ها را کنار هم بگذار و مجرم را پیدا کن.» — converge three  */
/* clues onto one suspect, then accuse. Mechanic: Triple-Clue          */
/* Convergence (special).                                              */
/* SCENE: detective desk. Right side: three suspect ID cards (x 590,   */
/* rows y 130/230/330, w 34%) each with a numbered name tag + three    */
/* attribute chips (alibi / fingerprint / route). Top-left: a case     */
/* facts note panel (170,60). Bottom tray (y 405): three clue chips —  */
/* clock, fingerprint, footprints.                                     */
/* INTERACTION (drag + accuse): useDragMove +                          */
/* overElement(chipRefs.current[i], suspectRefs.current[k], 14). A     */
/* chip dropped on a card sticks to its left edge (mini icon, can be   */
/* re-dragged; tapping a placed chip returns it to the tray). When all */
/* three chips rest on ONE suspect an «اتهام»/"Accuse" pill pops under */
/* that suspect. Accusing suspect 2 → sfx.unlock + handcuffs + badge   */
/* + confetti → onSolved. Accusing 1/3 → mistake + chips fly back.     */
/* onProgress: 1/3 per chip on the correct suspect (2), 1 on solve.    */
/* hintPulse: unplaced chips; once all placed → accuse button (or the  */
/* correct suspect when the chips are grouped on the wrong one).       */
/* KEY LAYOUT: cards (590, 130/230/330) w 34%; chips y 405 x           */
/* 180/450/720; note panel (170, 60) w 36%.                            */
/* DIFFERS from L432 (single drop target): three chip × three card     */
/* grouping with a commit (accuse) step.                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const ROWS_Y = [130, 230, 330];
const CHIP_X = [180, 450, 720];
const CHIP_Y = 405;
const CARD_X = 590;
const ORD_FA = ["مظنون اول", "مظنون دوم", "مظنون سوم"];

type Attr = { fa: string; en: string; bad?: boolean };
const ROWS: { alibi: Attr; fp: Attr; route: Attr }[] = [
  {
    alibi: { fa: "ساعت ۹:۱۵ در خانه", en: "home at 9:15" },
    fp: { fa: "اثر: حلقه‌ای", en: "print: loop" },
    route: { fa: "فرار از کوچه", en: "fled via alley" },
  },
  {
    alibi: { fa: "بی‌آل!", en: "no alibi!", bad: true },
    fp: { fa: "اثر: مارپیچ", en: "print: spiral" },
    route: { fa: "فرار از باغ پشتی", en: "fled via back garden" },
  },
  {
    alibi: { fa: "ساعت ۹:۱۵ در بازار", en: "at the market at 9:15" },
    fp: { fa: "اثر: قوس‌دار", en: "print: arch" },
    route: { fa: "فرار از پارک", en: "fled via park" },
  },
];

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <circle cx="10" cy="10" r="7.5" fill="#FFFDF5" stroke="#5290B0" strokeWidth="2" />
      <path d="M 10 6 L 10 10 L 13 12" fill="none" stroke="#5290B0" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PrintIcon({ color = "#8D6E63" }: { color?: string }) {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <g fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
        <path d="M 5 8 Q 5 3.5 10 3.5 Q 15 3.5 15 8" />
        <path d="M 6.5 11 Q 6.5 6.5 10 6.5 Q 13.5 6.5 13.5 11 Q 13.5 14 12 16" />
        <path d="M 10 10 L 10 16.5" />
        <path d="M 7.5 13.5 Q 7.5 16 9 17" />
      </g>
    </svg>
  );
}

function FootIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <g fill="#7CB56B">
        <ellipse cx="7" cy="7" rx="3" ry="4.5" />
        <circle cx="6.6" cy="14" r="2" />
        <ellipse cx="14" cy="11" rx="3" ry="4.5" transform="rotate(18 14 11)" />
        <circle cx="14.8" cy="17.5" r="2" />
      </g>
    </svg>
  );
}

export default function Level449({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placed, setPlaced] = useState<(number | null)[]>(() => (solved ? [1, 1, 1] : [null, null, null]));
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [wrongK, setWrongK] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null]);
  const suspectRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const activeIdxRef = useRef<number | null>(null);
  const justDraggedRef = useRef(0);
  const lastWrongRef = useRef(0);
  const lastProgRef = useRef(solved ? 1 : 0);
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

  /** place chip i on suspect k (null = back to tray); report 1/3 steps */
  function setPlacement(i: number, k: number | null) {
    const next = [...placed];
    next[i] = k;
    setPlaced(next);
    const frac = next.filter((p) => p === 1).length / 3;
    if (lastProgRef.current !== frac) {
      lastProgRef.current = frac;
      onProgress(frac);
    }
  }

  const drag = useDragMove((d, api) => {
    if (d.everMoved) justDraggedRef.current = Date.now();
    const i = activeIdxRef.current;
    activeIdxRef.current = null;
    setActiveIdx(null);
    api.reset();
    if (solved || celebrate || i === null) return;
    /* HARD RULE: ref arrays must be read via .current[i] */
    const k = [0, 1, 2].find((kk) => overElement(chipRefs.current[i], suspectRefs.current[kk], 14));
    if (k === undefined) {
      if (placed[i] !== null) setPlacement(i, null);
      return;
    }
    setPlacement(i, k);
    sfx.pop();
  });

  function grabChip(i: number, e: React.PointerEvent) {
    if (solved || celebrate) return;
    drag.reset();
    setActiveIdx(i);
    activeIdxRef.current = i;
    drag.bind.onPointerDown(e);
  }

  function tapChip(i: number) {
    if (solved || celebrate) return;
    if (Date.now() - justDraggedRef.current < 400) return;
    if (placed[i] !== null) {
      sfx.tick();
      setPlacement(i, null);
    }
  }

  const allPlaced = placed.every((p) => p !== null);
  const accuseK = allPlaced && placed[0] === placed[1] && placed[1] === placed[2] ? placed[0] : null;

  function accuse(k: number) {
    if (solved || celebrate) return;
    if (k === 1) {
      setCelebrate(true);
      onProgress(1);
      sfx.unlock();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
      return;
    }
    setWrongK(k);
    timers.current.push(window.setTimeout(() => setWrongK(null), 700));
    setPlaced([null, null, null]);
    lastProgRef.current = 0;
    onProgress(0);
    wrong({ fa: "شواهد با این مظنون جور نیست!", en: "The evidence doesn't fit this suspect!" });
  }

  const frozen = solved || celebrate;
  const hlChip = (i: number) => hintPulse > 0 && !frozen && placed[i] === null;
  const hlSuspect = (k: number) => hintPulse > 0 && !frozen && allPlaced && accuseK !== 1 && k === 1;
  const hlAccuse = hintPulse > 0 && !frozen && accuseK === 1;

  return (
    <Scene bg="#EFE3CE">
      <style>{`
        @keyframes l449-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l449-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-4deg); } 60% { transform: rotate(4deg); } }
      `}</style>

      {/* desk scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EEDC" stroke="#C9B187" strokeWidth="7" />
          {/* cork panel behind the suspect cards */}
          <rect x="412" y="70" width="356" height="322" rx="20" fill="#EAD9B8" stroke="#C9B187" strokeWidth="5" />
          {/* desk band under the chip tray */}
          <rect x="14" y="380" width="872" height="66" rx="14" fill="#D9BC93" stroke="#C9A876" strokeWidth="4" />
        </svg>
      </div>

      {/* case facts note panel (top-left) */}
      <div className="absolute" style={{ left: `${pctX(170)}%`, top: `${pctY(60)}%`, width: "36%", minWidth: 240, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <div className="rounded-2xl px-3 py-2" style={{ background: "#FFFDF5", border: "3px solid #C9A227", boxShadow: "0 3px 6px rgba(0,0,0,.1)" }} dir={fa ? "rtl" : "ltr"}>
          <p className="text-[11px] font-black text-[#8D6E63]">{fa ? "حقایق پرونده" : "Case facts"}</p>
          {[
            { Icon: PrintIcon, fa: "اثر مارپیچ روی جعبه", en: "Spiral print on the box" },
            { Icon: ClockIcon, fa: "ساعت ۹:۱۵ کسی نبود", en: "No one at 9:15" },
            { Icon: FootIcon, fa: "ردپا به باغ پشتی", en: "Tracks to the back garden" },
          ].map((f, i) => (
            <div key={`f${i}`} className="flex items-center" style={{ gap: 5, marginTop: 3 }}>
              <f.Icon />
              <span className="text-[9.5px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
                {fa ? f.fa : f.en}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* three suspect ID cards */}
      {[0, 1, 2].map((k) => (
        <div
          key={`card${k}`}
          ref={(el) => {
            suspectRefs.current[k] = el;
          }}
          className="absolute"
          style={{ left: `${pctX(CARD_X)}%`, top: `${pctY(ROWS_Y[k])}%`, width: "34%", minWidth: 300, aspectRatio: "306 / 84", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlSuspect(k) ? `l449-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        >
          <div
            className="flex h-full w-full flex-col justify-center gap-1 rounded-2xl px-3 py-1.5"
            style={{
              background: celebrate && k === 1 ? "#FFF6D9" : "#FFFDF5",
              border: `3px solid ${wrongK === k ? "#E57373" : celebrate && k === 1 ? "#C9A227" : "#D8CBB6"}`,
              boxShadow: "0 3px 6px rgba(0,0,0,.08)",
              animation: wrongK === k ? "l449-no .5s ease both" : undefined,
            }}
            dir={fa ? "rtl" : "ltr"}
          >
            <div className="flex items-center" style={{ gap: 8 }}>
              <span className="flex shrink-0 items-center justify-center rounded-full text-[11px] font-black" style={{ width: 22, height: 22, background: "#FFE0A3", border: "2px solid #C9A227", color: "#7A5C18" }} aria-hidden>
                {num(k + 1, lang)}
              </span>
              <span className="text-[12px] font-black text-[#6D4C41]">{fa ? ORD_FA[k] : `Suspect ${num(k + 1, lang)}`}</span>
            </div>
            <div className="flex items-center" style={{ gap: 5 }}>
              {([ROWS[k].alibi, ROWS[k].fp, ROWS[k].route] as Attr[]).map((a, j) => (
                <span key={`a${j}`} className="flex min-w-0 items-center" style={{ gap: 3, background: a.bad ? "#FFEBEE" : "#F1EBDD", border: `2px solid ${a.bad ? "#E57373" : "#D8CBB6"}`, borderRadius: 999, padding: "1px 7px" }}>
                  {j === 0 && <ClockIcon />}
                  {j === 1 && <PrintIcon color={a.bad ? "#C62828" : "#8D6E63"} />}
                  {j === 2 && <FootIcon />}
                  <span className="truncate text-[9px] font-black" style={{ color: a.bad ? "#C62828" : "#6D4C41" }}>
                    {fa ? a.fa : a.en}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}

      {/* accuse button pops under the grouped suspect */}
      {accuseK !== null && !celebrate && (
        <div className="absolute" style={{ left: `${pctX(CARD_X)}%`, top: `${pctY(ROWS_Y[accuseK] + 52)}%`, transform: "translate(-50%, -50%)", zIndex: 42 }}>
          <button
            type="button"
            aria-label={fa ? "اتهام" : "Accuse"}
            onClick={() => accuse(accuseK)}
            disabled={frozen}
            className="block border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer", animation: "pop-in .35s ease both" }}
          >
            <span
              className="flex items-center rounded-full px-5 py-1.5 text-sm font-black text-white"
              style={{ background: "#E57373", border: "3px solid #C62828", boxShadow: "0 3px 6px rgba(0,0,0,.18)", animation: hlAccuse ? `l449-hint 1.1s ease-in-out ${hintPulse}` : undefined, whiteSpace: "nowrap" }}
              dir={fa ? "rtl" : "ltr"}
            >
              {fa ? "اتهام" : "Accuse"}
            </span>
          </button>
        </div>
      )}

      {/* three clue chips (tray ↔ card edges) */}
      {[
        { label: { fa: "زمان", en: "time" }, Icon: ClockIcon },
        { label: { fa: "اثر انگشت", en: "fingerprint" }, Icon: PrintIcon },
        { label: { fa: "ردپا", en: "footprints" }, Icon: FootIcon },
      ].map((C, i) => {
        const placedK = placed[i];
        const stackIdx = placedK === null ? 0 : placed.slice(0, i).filter((p) => p === placedK).length;
        const home = placedK === null ? { x: CHIP_X[i], y: CHIP_Y } : { x: 424, y: ROWS_Y[placedK] - 26 + stackIdx * 26 };
        const dragging = activeIdx === i;
        return (
          <div
            key={`chip${i}`}
            className="absolute"
            style={{
              left: `${pctX(home.x)}%`,
              top: `${pctY(home.y)}%`,
              width: "14%",
              minWidth: 118,
              transform: `translate(calc(-50% + ${dragging ? drag.x : 0}px), calc(-50% + ${dragging ? drag.y : 0}px)) scale(${placedK !== null && !dragging ? 0.62 : 1})`,
              zIndex: dragging ? 40 : 24,
              transition: dragging ? "none" : "left .4s cubic-bezier(.3,1.3,.5,1), top .4s cubic-bezier(.3,1.3,.5,1), transform .25s ease",
            }}
          >
            <button
              type="button"
              ref={(el) => {
                chipRefs.current[i] = el;
              }}
              aria-label={fa ? `سرنخ ${C.label.fa}` : `clue: ${C.label.en}`}
              {...(frozen ? {} : drag.bind)}
              onPointerDown={(e) => grabChip(i, e)}
              onClick={() => tapChip(i)}
              disabled={frozen}
              className="block w-full border-0 bg-transparent p-0"
              style={{ cursor: dragging ? "grabbing" : frozen ? "default" : "grab", touchAction: "none" }}
            >
              <div
                className="flex items-center justify-center"
                style={{ gap: 6, background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 999, padding: "7px 10px", boxShadow: "0 3px 5px rgba(0,0,0,.12)", animation: hlChip(i) ? `l449-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
                dir={fa ? "rtl" : "ltr"}
              >
                <C.Icon />
                <span className="text-[11px] font-black text-[#7A5C18]" style={{ whiteSpace: "nowrap" }}>
                  {fa ? C.label.fa : C.label.en}
                </span>
              </div>
            </button>
          </div>
        );
      })}

      {/* handcuffs clip on the culprit */}
      {celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(CARD_X)}%`, top: `${pctY(ROWS_Y[1])}%`, width: "13%", minWidth: 96, aspectRatio: "1 / 1", transform: "translate(-50%, -50%) rotate(-14deg)", zIndex: 45, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block h-full w-full">
            <circle cx="13" cy="24" r="9" fill="none" stroke="#8D6E63" strokeWidth="3.5" />
            <circle cx="28" cy="22" r="9" fill="none" stroke="#8D6E63" strokeWidth="3.5" />
            <line x1="16" y1="17" x2="24" y2="15" stroke="#8D6E63" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "31%", top: "1.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "فقط مظنون دوم آلابی نداشت، اثر انگشتش روی جعبه بود و از باغ پشتی فرار کرده بود."
              : "Only suspect 2 had no alibi, matched the print and fled through the back garden."
            : fa
              ? "تمام سرنخ‌ها را کنار هم بگذار و مجرم را پیدا کن."
              : "Put all the clues together and find the culprit."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مجرم پیدا شد! هر سه شاهد او را لو دادند. 🔍✨" : "Culprit found! All three clues gave him away. 🔍✨"}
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
