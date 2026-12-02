"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Evidence Board («تختهٔ شواهد»). DOCX:                    */
/* «پروندهٔ بزرگ کارآگاه را حل کن! مدارک را روی تختهٔ شواهد بگذار.»      */
/* Mechanic: Evidence-Board Linking (special).                         */
/* SCENE: cork board (tan #E8D5B0, darker frame) across the top 60%    */
/* with three empty slots (red pins + dashed outlines, x 260/450/640,  */
/* y 130, w 18%) and a GHOSTED dashed red string polyline between      */
/* them. Bottom tray (y 360) holds 5 paper chips: the three MAIN docs  */
/* (fingerprint card, torn note, key photo) + two decoys (cinema       */
/* ticket, restaurant menu).                                           */
/* INTERACTION (drag): useDragMove +                                   */
/* overElement(docRefs.current[i], slotRefs.current[k], 14). Slot 1    */
/* accepts only the fingerprint, slot 2 only the torn note, slot 3     */
/* only the key photo. Correct drop → paper pins itself (red pin,      */
/* slight rotate), sfx.pop, onProgress(placed/3). Wrong doc on a slot  */
/* OR a decoy dropped anywhere on the board → mistake «این مدرک       */
/* ربطی ندارد!» + chip returns to tray. All 3 placed → the red string  */
/* draws itself solid (stroke-dashoffset), verdict stamp «مجرم:        */
/* نگهبان شب» slams in with rotate + sfx.fanfare → badge + confetti    */
/* → onSolved ~1.9s.                                                   */
/* hintPulse: pulse the next correct chip (slot order 1→2→3) and the   */
/* matching empty slot.                                                */
/* KEY LAYOUT: slots y 130 w 18%; tray chips y 360 w 16% at x          */
/* 120/310/500/690/830.                                                */
/* DIFFERS from L449: fixed doc→slot pairing (no grouping) + a         */
/* string-drawing finale and decoys.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const SLOT_X = [260, 450, 640];
const SLOT_Y = 130;
const CHIP_X = [120, 310, 500, 690, 830];
const CHIP_Y = 360;
const PIN_ROT = [3, -3, 2];

const DOCS: { id: string; fa: string; en: string; slot: number }[] = [
  { id: "print", fa: "اثرانگشت", en: "fingerprint", slot: 0 },
  { id: "note", fa: "یادداشت پاره", en: "torn note", slot: 1 },
  { id: "key", fa: "عکس کلید", en: "key photo", slot: 2 },
  { id: "ticket", fa: "بلیت سینما", en: "cinema ticket", slot: -1 },
  { id: "menu", fa: "منو", en: "menu", slot: -1 },
];

function DocIcon({ id }: { id: string }) {
  if (id === "print") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <g fill="none" stroke="#8D6E63" strokeWidth="1.8" strokeLinecap="round">
          <path d="M 5 8 Q 5 3.5 10 3.5 Q 15 3.5 15 8" />
          <path d="M 6.5 11 Q 6.5 6.5 10 6.5 Q 13.5 6.5 13.5 11 Q 13.5 14 12 16" />
          <path d="M 10 10 L 10 16.5" />
          <path d="M 7.5 13.5 Q 7.5 16 9 17" />
        </g>
      </svg>
    );
  }
  if (id === "note") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <path d="M 4 3 L 16 3 L 16 12 L 13.5 16.5 L 11 13.5 L 8.5 16.5 L 6 13.5 L 4 16 Z" fill="#FFE0B2" stroke="#C98A54" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="7" y1="7" x2="13" y2="7" stroke="#C98A54" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="7" y1="10" x2="11" y2="10" stroke="#C98A54" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "key") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <circle cx="7" cy="7" r="4" fill="none" stroke="#B08930" strokeWidth="2.4" />
        <path d="M 10 10 L 16.5 16.5 M 13.5 13.5 L 15.5 11.5 M 14.5 14.5 L 16.5 12.5" stroke="#B08930" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (id === "ticket") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <rect x="3" y="6" width="14" height="9" rx="2" fill="#F8BBD0" stroke="#C04872" strokeWidth="1.6" />
        <line x1="8" y1="6" x2="8" y2="15" stroke="#C04872" strokeWidth="1.4" strokeDasharray="2 2" />
        <circle cx="5.5" cy="10.5" r="1.2" fill="#C04872" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
      <rect x="5" y="3" width="10" height="14" rx="2" fill="#FFFDF5" stroke="#7CB56B" strokeWidth="1.8" />
      <line x1="7.5" y1="7" x2="12.5" y2="7" stroke="#7CB56B" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="7.5" y1="10" x2="12.5" y2="10" stroke="#7CB56B" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="7.5" y1="13" x2="10.5" y2="13" stroke="#7CB56B" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Level450({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [slotFill, setSlotFill] = useState<(number | null)[]>(() => (solved ? [0, 1, 2] : [null, null, null]));
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const docRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null, null, null]);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const boardRef = useRef<HTMLDivElement | null>(null);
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

  function placeDoc(i: number, k: number) {
    const next = [...slotFill];
    next[k] = i;
    setSlotFill(next);
    sfx.pop();
    const filled = next.filter((v) => v !== null).length;
    if (lastProgRef.current !== filled / 3) {
      lastProgRef.current = filled / 3;
      onProgress(filled / 3);
    }
    if (filled === 3) {
      setCelebrate(true);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.whoosh(), 250));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 650));
      timers.current.push(window.setTimeout(() => sfx.chime(), 1000));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
    }
  }

  function wrongDoc(i: number) {
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 650));
    wrong({ fa: "این مدرک ربطی ندارد!", en: "This document is irrelevant!" });
  }

  const drag = useDragMove((d, api) => {
    if (d.everMoved) justDraggedRef.current = Date.now();
    const i = activeIdxRef.current;
    activeIdxRef.current = null;
    setActiveIdx(null);
    api.reset();
    if (solved || celebrate || i === null) return;
    /* HARD RULE: ref arrays must be read via .current[i] */
    const k = [0, 1, 2].find((kk) => overElement(docRefs.current[i], slotRefs.current[kk], 14));
    if (k !== undefined) {
      if (DOCS[i].slot === k) placeDoc(i, k);
      else wrongDoc(i);
      return;
    }
    /* decoy dropped anywhere on the board area → irrelevant */
    if (DOCS[i].slot === -1 && overElement(docRefs.current[i], boardRef, 0)) wrongDoc(i);
  });

  function grabDoc(i: number, e: React.PointerEvent) {
    if (solved || celebrate) return;
    drag.reset();
    setActiveIdx(i);
    activeIdxRef.current = i;
    drag.bind.onPointerDown(e);
  }

  const frozen = solved || celebrate;
  const nextSlot = [0, 1, 2].find((k) => slotFill[k] === null);
  const hlChip = (i: number) => hintPulse > 0 && !frozen && nextSlot !== undefined && i === nextSlot;
  const hlSlot = (k: number) => hintPulse > 0 && !frozen && nextSlot !== undefined && k === nextSlot;

  return (
    <Scene bg="#EFE7D8">
      <style>{`
        @keyframes l450-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l450-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l450-string { 0% { stroke-dashoffset: 100; } 100% { stroke-dashoffset: 0; } }
        @keyframes l450-stamp { 0% { transform: translate(-50%, -50%) scale(2.1) rotate(-28deg); opacity: 0; } 60% { transform: translate(-50%, -50%) scale(.92) rotate(-6deg); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(1) rotate(-8deg); } }
      `}</style>

      {/* cork board + tray scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EFE2" stroke="#C9B187" strokeWidth="7" />
          {/* cork board with darker frame */}
          <rect x="40" y="26" width="820" height="254" rx="18" fill="#E8D5B0" stroke="#B08968" strokeWidth="8" />
          <rect x="54" y="40" width="792" height="226" rx="12" fill="none" stroke="#D9C093" strokeWidth="3" />
          {/* cork texture dots */}
          <g fill="#D9C093" opacity="0.7">
            <circle cx="120" cy="230" r="4" />
            <circle cx="740" cy="80" r="4" />
            <circle cx="170" cy="70" r="3.4" />
            <circle cx="810" cy="240" r="3.4" />
            <circle cx="80" cy="130" r="3.4" />
          </g>
          {/* ghosted red string (dashed) */}
          <polyline points="260,132 355,96 450,132 545,96 640,132" fill="none" stroke="#C62828" strokeWidth="3.5" strokeDasharray="8 9" strokeLinecap="round" opacity="0.38" />
          {/* solid red string draws itself when the case cracks */}
          {celebrate && (
            <polyline
              points="260,132 355,96 450,132 545,96 640,132"
              fill="none"
              stroke="#C62828"
              strokeWidth="5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              style={{ animation: "l450-string .9s ease-out both" }}
            />
          )}
          {/* document tray */}
          <rect x="30" y="318" width="840" height="120" rx="16" fill="#F1E8D6" stroke="#D8CBB6" strokeWidth="5" />
        </svg>
      </div>

      {/* invisible board area (for decoy drop detection) */}
      <div
        ref={(el) => {
          boardRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(40)}%`, top: `${pctY(26)}%`, width: `${pctX(860) - pctX(40)}%`, height: `${pctY(280) - pctY(26)}%`, zIndex: 8 }}
        aria-hidden
      />

      {/* three evidence slots */}
      {[0, 1, 2].map((k) => (
        <div
          key={`slot${k}`}
          ref={(el) => {
            slotRefs.current[k] = el;
          }}
          className="absolute"
          style={{ left: `${pctX(SLOT_X[k])}%`, top: `${pctY(SLOT_Y)}%`, width: "18%", minWidth: 148, aspectRatio: "120 / 100", transform: "translate(-50%, -50%)", zIndex: 10, animation: hlSlot(k) ? `l450-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        >
          <div className="absolute inset-1 rounded-2xl" style={{ border: "3px dashed #C62828", background: "rgba(255,253,245,.35)", opacity: 0.75 }} aria-hidden />
          {/* red pin */}
          <div className="pointer-events-none absolute" style={{ left: "50%", top: "-7%", transform: "translateX(-50%)", zIndex: 26 }} aria-hidden>
            <svg viewBox="0 0 20 20" className="w-[18px]">
              <circle cx="10" cy="10" r="7" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
              <circle cx="7.6" cy="7.6" r="2" fill="#FFCDD2" />
            </svg>
          </div>
        </div>
      ))}

      {/* verdict stamp */}
      {celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(208)}%`, zIndex: 44, animation: "l450-stamp .5s ease-out both" }} aria-hidden>
          <div className="rounded-xl px-4 py-1.5" style={{ border: "4px double #C62828", background: "rgba(255,253,245,.85)", color: "#C62828" }} dir={fa ? "rtl" : "ltr"}>
            <span className="text-base font-black" style={{ letterSpacing: 1 }}>
              {fa ? "مجرم: نگهبان شب" : "Culprit: the night guard"}
            </span>
          </div>
        </div>
      )}

      {/* five document chips (3 main + 2 decoys) */}
      {DOCS.map((D, i) => {
        const k = slotFill.indexOf(i);
        const home = k >= 0 ? { x: SLOT_X[k], y: SLOT_Y } : { x: CHIP_X[i], y: CHIP_Y };
        const dragging = activeIdx === i;
        return (
          <div
            key={`doc${i}`}
            className="absolute"
            style={{
              left: `${pctX(home.x)}%`,
              top: `${pctY(home.y)}%`,
              width: "16%",
              minWidth: 128,
              transform: `translate(calc(-50% + ${dragging ? drag.x : 0}px), calc(-50% + ${dragging ? drag.y : 0}px)) rotate(${k >= 0 && !dragging ? PIN_ROT[k] : 0}deg)`,
              zIndex: dragging ? 40 : k >= 0 ? 22 : 20,
              transition: dragging ? "none" : "left .45s cubic-bezier(.3,1.3,.5,1), top .45s cubic-bezier(.3,1.3,.5,1)",
            }}
          >
            <button
              type="button"
              ref={(el) => {
                docRefs.current[i] = el;
              }}
              aria-label={fa ? `مدرک: ${D.fa}` : `document: ${D.en}`}
              {...(frozen ? {} : drag.bind)}
              onPointerDown={(e) => grabDoc(i, e)}
              disabled={frozen}
              className="block w-full border-0 bg-transparent p-0"
              style={{ cursor: dragging ? "grabbing" : frozen ? "default" : "grab", touchAction: "none" }}
            >
              <div
                className="flex flex-col items-center justify-center rounded-xl px-1 py-1.5"
                style={{ background: "#FFFDF5", border: "3px solid #C9BBA4", boxShadow: "0 3px 5px rgba(0,0,0,.12)", animation: shakeIdx === i ? "l450-no .55s ease both" : hlChip(i) ? `l450-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
                dir={fa ? "rtl" : "ltr"}
              >
                <DocIcon id={D.id} />
                <span className="mt-0.5 text-center text-[9px] font-black leading-tight text-[#5D4037]">{fa ? D.fa : D.en}</span>
              </div>
            </button>
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سه مدرک اصلی روی تخته به هم وصل شدند و معلوم شد نگهبان شب کلید را جابه‌جا کرده است."
              : "The three key documents linked up and revealed the night guard had moved the key."
            : fa
              ? "پروندهٔ بزرگ کارآگاه را حل کن! مدارک را روی تختهٔ شواهد بگذار."
              : "Crack the detective's big case! Place the documents on the evidence board."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پرونده حل شد! 📌✨" : "Case cracked! 📌✨"}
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
