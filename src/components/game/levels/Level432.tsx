"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 432 — The Weight Mismatch («جعبه‌های وزنه»). DOCX:            */
/* «کدام جعبه حاوی مدرک اصلی است؟» / "Which box holds the main         */
/* evidence?" Solution: the second box's weight disagreed with its     */
/* label; the evidence was inside.                                     */
/* Mechanic: Weigh-on-Scale Drag + Tap (hard). Evidence lab (#EFEAE0,  */
/* bench at bottom): LEFT a flat scale — pan ellipse (222,250) with    */
/* drop-zone ref, body with round dial (needle HTML at (185,314),      */
/* 0..8kg → -60..60deg) + dark digital display + verdict badge. RIGHT  */
/* a wall shelf (455,262) with three brown boxes (x520/660/800,        */
/* y≈218) labelled «۱ کیلوگرم»/"1 kg", «۳ کیلوگرم»/"3 kg",             */
/* «۵ کیلوگرم»/"5 kg". TRUE weights: 1, 7 (MISMATCH!), 5.              */
/* DRAG: single useDragMove + activeIdx (refs.current[i]!); on drop,   */
/* overElement(boxRefs.current[i], panRef.current, 25) → box snaps to  */
/* the pan (previous box returns to shelf), needle swings to the       */
/* ACTUAL weight, display shows fa/en digits, verdict badge appears    */
/* (green «مطابقت دارد» / red «نمی‌خواند!»), sfx.tick, tiny sfx.fail    */
/* on mismatch reveal. Miss → box springs home (api.reset). Weighed    */
/* boxes tracked; first weigh → onProgress(0.5).                       */
/* TAP (no drag): tapped box2 after weighing → lid flap rotates open,  */
/* papers + gem pop out, success flow, onProgress(1) → onSolved ~1.4s. */
/* Tapped weighed-but-matching box → mistake «وزنش می‌خواند…». Tapped  */
/* un-weighed box → mistake «اول وزنش را بسنج…». hintPulse: first      */
/* un-weighed box pulses; after mismatch reveal → box2 pulses.         */
/* KEY COORDS: pan (222,250); pan spot for weighed box (222,212);      */
/* shelf boxes (520/660/800, 218); dial (185,314); display (257,313).  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#B39DDB", "#8D6E63", "#7CB56B"];
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const toFa = (n: number) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const LABELS = [
  { fa: "۱ کیلوگرم", en: "1 kg" },
  { fa: "۳ کیلوگرم", en: "3 kg" },
  { fa: "۵ کیلوگرم", en: "5 kg" },
];
const LABEL_KG = [1, 3, 5];
const ACTUAL = [1, 7, 5];
const BOX_X = [520, 660, 800];
const BOX_Y = 218;
const PAN = { x: 222, y: 250 };
const PAN_SPOT = { x: 222, y: 212 };
const ORDINALS_FA = ["اول", "دوم", "سوم"];

function BoxArt({ i, opened, fa }: { i: number; opened: boolean; fa: boolean }) {
  return (
    <div className="relative w-full" style={{ aspectRatio: "110 / 88" }}>
      {opened && (
        <>
          <div className="absolute" style={{ left: "14%", top: "-16%", width: "30%", height: "22%", background: "#FFFDF5", border: "2px solid #C9BBA4", borderRadius: 4, transform: "rotate(-10deg)", animation: "l432-paper .7s ease-out both" }} aria-hidden />
          <div className="absolute" style={{ left: "40%", top: "-22%", width: "30%", height: "22%", background: "#FFFDF5", border: "2px solid #C9BBA4", borderRadius: 4, transform: "rotate(8deg)", animation: "l432-paper .7s .1s ease-out both" }} aria-hidden />
          <svg viewBox="0 0 24 24" className="absolute" style={{ left: "70%", top: "-34%", width: "26%", animation: "l432-gem .9s .15s ease-out both" }} aria-hidden>
            <path d="M 12 2 L 20 9 L 12 22 L 4 9 Z" fill="#B39DDB" stroke="#7E57C2" strokeWidth="2" />
            <path d="M 4 9 L 20 9 M 12 2 L 12 9" stroke="#E1DBF2" strokeWidth="1.5" fill="none" />
          </svg>
          <svg viewBox="0 0 20 20" className="absolute" style={{ left: "2%", top: "-30%", width: "18%", animation: "l432-spark .8s .25s ease-out both" }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        </>
      )}
      {/* lid flap (opens on tap when box2 wins) */}
      <div className="absolute inset-x-0 top-0" style={{ height: "24%", transformOrigin: "0% 100%", animation: opened ? "l432-lid .6s ease both" : undefined }}>
        <svg viewBox="0 0 110 22" className="block h-full w-full" aria-hidden>
          <rect x="6" y="3" width="98" height="17" rx="6" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
          <rect x="48" y="3" width="14" height="17" fill="#D7CCC8" opacity="0.9" />
        </svg>
      </div>
      {/* box body + label sticker */}
      <div className="absolute inset-x-0 bottom-0" style={{ height: "76%" }}>
        <svg viewBox="0 0 110 68" className="block h-full w-full" aria-hidden>
          <rect x="4" y="2" width="102" height="64" rx="8" fill="#A1887F" stroke="#6D4C41" strokeWidth="3.5" />
          <rect x="48" y="2" width="14" height="64" fill="#BCAAA4" opacity="0.75" />
          <rect x="20" y="20" width="70" height="28" rx="5" fill="#FFFDF5" stroke="#C9BBA4" strokeWidth="2" transform="rotate(-2 55 34)" />
          <text x="55" y="38" textAnchor="middle" fill="#5D4037" fontSize="12" fontWeight={800} transform="rotate(-2 55 34)">
            {fa ? LABELS[i].fa : LABELS[i].en}
          </text>
        </svg>
      </div>
    </div>
  );
}

export default function Level432({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [weighed, setWeighed] = useState<number[]>([]);
  const [onScale, setOnScale] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [needle, setNeedle] = useState(0);
  const [displayW, setDisplayW] = useState<number | null>(null);
  const [matches, setMatches] = useState<boolean | null>(null);
  const [revealedMismatch, setRevealedMismatch] = useState(false);
  const [revealK, setRevealK] = useState(0);
  const [opened, setOpened] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const justDraggedRef = useRef(0);
  const activeIdxRef = useRef<number | null>(null);
  const boxRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null]);
  const panRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function weighBox(i: number) {
    const w = ACTUAL[i];
    const match = w === LABEL_KG[i];
    setOnScale(i);
    setDisplayW(w);
    setMatches(match);
    setNeedle(-60 + (w / 8) * 120);
    sfx.tick();
    setWeighed((prev) => (prev.includes(i) ? prev : [...prev, i]));
    if (!progRef.current) {
      progRef.current = true;
      onProgress(0.5);
    }
    if (!match) {
      setRevealedMismatch(true);
      setRevealK((v) => v + 1);
      timers.current.push(window.setTimeout(() => sfx.fail(), 300));
    }
  }

  const drag = useDragMove((d, api) => {
    if (d.everMoved) justDraggedRef.current = Date.now();
    const i = activeIdxRef.current;
    activeIdxRef.current = null;
    setActiveIdx(null);
    api.reset();
    if (solved || doneRef.current || i === null) return;
    if (overElement(boxRefs.current[i], panRef.current, 25)) weighBox(i);
  });

  function grabBox(i: number, e: React.PointerEvent) {
    if (solved || doneRef.current) return;
    drag.reset();
    setActiveIdx(i);
    activeIdxRef.current = i;
    if (onScale === i) setOnScale(null);
    drag.bind.onPointerDown(e);
  }

  function wrong(i: number, msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake(msg);
  }

  function tapBox(i: number) {
    if (solved || doneRef.current) return;
    if (Date.now() - justDraggedRef.current < 400) return;
    if (!weighed.includes(i)) {
      wrong(i, { fa: "اول وزنش را با ترازو بسنج.", en: "Weigh it on the scale first." });
      return;
    }
    if (i === 1) {
      doneRef.current = true;
      setOpened(true);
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
      return;
    }
    wrong(i, { fa: "وزنش با برچسبش می‌خواند؛ این جعبه درست است.", en: "Its weight matches the label; this one is fine." });
  }

  const firstUn = [0, 1, 2].find((i) => !weighed.includes(i));
  const hlIdx = revealedMismatch ? 1 : firstUn ?? 1;
  const hlBox = hintPulse > 0 && !opened && !done && !solved;

  return (
    <Scene bg="#EFEAE0">
      <style>{`
        @keyframes l432-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l432-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l432-flash { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes l432-lid { 0% { transform: rotate(0); } 100% { transform: rotate(-115deg); } }
        @keyframes l432-paper { 0% { transform: translateY(0) scale(.4); opacity: 0; } 45% { transform: translateY(-20px) scale(1.1); opacity: 1; } 100% { transform: translateY(-26px) scale(1); opacity: 1; } }
        @keyframes l432-gem { 0% { transform: translateY(6px) scale(.3); opacity: 0; } 50% { transform: translateY(-16px) scale(1.25); opacity: 1; } 100% { transform: translateY(-12px) scale(1); opacity: 1; } }
        @keyframes l432-spark { 0% { transform: scale(.2); opacity: 0; } 50% { transform: scale(1.2); opacity: 1; } 100% { transform: scale(1); opacity: .95; } }
      `}</style>

      {/* lab scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F4EFE6" stroke="#D8CBB6" strokeWidth="5" />
          {/* bench */}
          <rect x="40" y="332" width="820" height="100" rx="18" fill="#E3D7C2" stroke="#C9B694" strokeWidth="4" />
          <line x1="40" y1="340" x2="860" y2="340" stroke="#C9B694" strokeWidth="3" />
          {/* scale base */}
          <rect x="140" y="282" width="165" height="54" rx="12" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" />
          {/* dial */}
          <circle cx="185" cy="314" r="24" fill="#FFFDF5" stroke="#78909C" strokeWidth="3.5" />
          <circle cx="185" cy="314" r="3.5" fill="#546E7A" />
          <line x1="185" y1="294" x2="185" y2="299" stroke="#78909C" strokeWidth="3" strokeLinecap="round" />
          <line x1="203" y1="326" x2="199" y2="323" stroke="#78909C" strokeWidth="3" strokeLinecap="round" />
          <line x1="167" y1="326" x2="171" y2="323" stroke="#78909C" strokeWidth="3" strokeLinecap="round" />
          {/* column + platform + pan */}
          <rect x="205" y="262" width="34" height="22" fill="#B0BEC5" stroke="#78909C" strokeWidth="3.5" />
          <rect x="160" y="256" width="124" height="10" rx="5" fill="#607D8B" />
          <ellipse cx="222" cy="250" rx="62" ry="11" fill="#90A4AE" stroke="#607D8B" strokeWidth="3" />
          {/* wall shelf */}
          <rect x="455" y="262" width="400" height="13" rx="6" fill="#C9B48A" stroke="#A98E5F" strokeWidth="3" />
          <path d="M 490 275 L 502 275 L 490 292 Z" fill="#A98E5F" />
          <path d="M 818 275 L 830 275 L 830 292 Z" fill="#A98E5F" />
          <text x="655" y="152" textAnchor="middle" fill="#8D8064" fontSize="13" fontWeight={800}>
            {fa ? "قفسهٔ مدارک" : "evidence shelf"}
          </text>
          {/* corner plant decor */}
          <circle cx="76" cy="306" r="17" fill="#7CB56B" opacity="0.9" />
          <rect x="62" y="312" width="28" height="20" rx="4" fill="#C98A54" stroke="#A96F3E" strokeWidth="2.5" />
        </svg>
      </div>

      {/* invisible pan drop zone */}
      <div
        ref={(el) => {
          panRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(PAN.x)}%`, top: `${pctY(PAN.y)}%`, width: "20%", height: "16%", transform: "translate(-50%, -50%)", zIndex: 8 }}
        aria-hidden
      />

      {/* dial needle (HTML so rotation stays circular) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(185)}%`, top: `${pctY(314)}%`, width: "6%", minWidth: 44, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 4, height: "46%", borderRadius: 3, background: "#E57373", transform: `translateX(-50%) rotate(${needle}deg)`, transformOrigin: "50% 100%", transition: "transform .6s cubic-bezier(.3,1.3,.5,1)" }} />
      </div>

      {/* digital display */}
      <div className="absolute" style={{ left: `${pctX(257)}%`, top: `${pctY(313)}%`, width: "9%", minWidth: 70, height: "9%", transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <div
          className="flex h-full w-full flex-col items-center justify-center rounded-lg"
          style={{ background: "#263238", border: "3px solid #11181F", animation: revealK > 0 && matches === false ? `l432-flash .45s ease-in-out ${revealK}` : undefined }}
        >
          <span style={{ fontFamily: "monospace", fontWeight: 900, fontSize: 15, color: "#FFD154", lineHeight: 1 }} dir="ltr">
            {displayW === null ? "--" : fa ? toFa(displayW) : displayW}
          </span>
          <span style={{ fontSize: 7, fontWeight: 700, color: "#90A4AE" }}>{fa ? "کیلوگرم" : "kg"}</span>
        </div>
      </div>

      {/* verdict badge under the display */}
      {matches !== null && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(257)}%`, top: `${pctY(356)}%`, transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
          <span
            className="block rounded-full px-2.5 py-1 text-[10px] font-black"
            style={{
              background: matches ? "#C8E6C9" : "#FFCDD2",
              color: matches ? "#2E7D32" : "#C62828",
              border: `2.5px solid ${matches ? "#7CB56B" : "#E57373"}`,
              whiteSpace: "nowrap",
            }}
            dir={fa ? "rtl" : "ltr"}
          >
            {matches ? (fa ? "مطابقت دارد" : "matches label") : fa ? "نمی‌خواند!" : "mismatch!"}
          </span>
        </div>
      )}

      {/* the three draggable boxes */}
      {BOX_X.map((bx, i) => {
        const pos = onScale === i ? PAN_SPOT : { x: bx, y: BOX_Y };
        const dragging = activeIdx === i;
        return (
          <div
            key={`box${i}`}
            className="absolute"
            style={{
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "13%",
              minWidth: 96,
              transform: `translate(calc(-50% + ${dragging ? drag.x : 0}px), calc(-50% + ${dragging ? drag.y : 0}px))`,
              zIndex: dragging ? 40 : 20,
              transition: dragging ? "none" : "left .45s cubic-bezier(.3,1.3,.5,1), top .45s cubic-bezier(.3,1.3,.5,1)",
            }}
          >
            <button
              type="button"
              ref={(el) => {
                boxRefs.current[i] = el;
              }}
              aria-label={fa ? `جعبهٔ ${ORDINALS_FA[i]}` : `box ${i + 1}`}
              {...(solved || done ? {} : drag.bind)}
              onPointerDown={(e) => grabBox(i, e)}
              onClick={() => tapBox(i)}
              disabled={solved || done}
              className="block w-full border-none bg-transparent p-0"
              style={{ cursor: drag.dragging ? "grabbing" : solved || done ? "default" : "grab", touchAction: "none" }}
            >
              <div style={{ animation: shakeIdx === i ? "l432-no .55s ease both" : hlBox && hlIdx === i ? `l432-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))" }}>
                <BoxArt i={i} opened={opened && i === 1} fa={fa} />
              </div>
            </button>
          </div>
        );
      })}

      {/* green check over the evidence box on success */}
      {opened && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(PAN.x)}%`, top: `${pctY(156)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 44, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "وزن جعبهٔ دوم با برچسبش نمی‌خواند؛ مدرک همان‌جا بود! 📦💎"
              : "Box 2's weight disagreed with its label; the evidence was inside! 📦💎"
            : opened
              ? fa
                ? "آفرین! جعبهٔ مشکوک همان جعبهٔ وسطی بود."
                : "Great! The suspicious box was the middle one."
              : fa
                ? "جعبه‌ها را روی ترازو بکش و وزن هر کدام را با برچسبش مقایسه کن."
                : "Drag the boxes onto the scale and compare each weight with its label."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5D4037", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جعبهٔ مدرک پیدا شد! 📦✨" : "The evidence box is found! 📦✨"}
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
