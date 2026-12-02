"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Warm Bulb («لامپ گرم»). DOCX:                           */
/* «کدام چراغ آخرین بار روشن بوده است؟» — the bulb still warm was the  */
/* one used last. Mechanic: Warm-Bulb Inference (special).             */
/* SCENE: a wooden wall shelf with three cute flat table lamps (base + */
/* stem + bulb, all OFF with dark glass), a small evidence panel on    */
/* top with three slots. A detective hand + temperature tag appear on  */
/* touch.                                                              */
/* INTERACTION (two-phase tap): first tap on a lamp CHECKS it — a      */
/* detective hand touches the bulb and a floating tag pops for ~1.2s:  */
/* lamp 1 «سرد»/snowflake, lamp 2 «گرم!»/heat waves (the answer),      */
/* lamp 3 «سرد»; results are logged into the evidence panel. A SECOND  */
/* tap on an already-checked lamp finalizes the choice: the warm bulb  */
/* → golden ring + glow → onProgress(1) → badge «همین تازه خاموش      */
/* شده!» + confetti → onSolved ~1.4s; a cold bulb → rate-limited       */
/* onMistake + «هنوز سرد است!».                                        */
/* hintPulse: unchecked lamps pulse; once all are checked the warm     */
/* lamp pulses.                                                        */
/* KEY LAYOUT: lamps centers x 250/450/650 y 285, w 17% viewBox        */
/* 150x210; shelf band (120,360)-(780,378); evidence panel center      */
/* (450,54) w 52%.                                                     */
/* DIFFERS from L439 (watch-only): here the player gathers evidence    */
/* non-destructively and must COMMIT with a second tap on the right    */
/* lamp.                                                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

type Temp = "cold" | "warm";
const TEMPS: Temp[] = ["cold", "warm", "cold"];
const LAMPS = [
  { x: 250, base: "#F48FB1", baseDark: "#C04872" },
  { x: 450, base: "#7CB56B", baseDark: "#5E9150" },
  { x: 650, base: "#FFB74D", baseDark: "#DB8E2A" },
];

function SnowflakeArt() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <g stroke="#5290B0" strokeWidth="2" strokeLinecap="round">
        <line x1="10" y1="2" x2="10" y2="18" />
        <line x1="3" y1="6" x2="17" y2="14" />
        <line x1="3" y1="14" x2="17" y2="6" />
      </g>
    </svg>
  );
}

function HeatWavesArt() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <g fill="none" stroke="#E06A1B" strokeWidth="2.2" strokeLinecap="round">
        <path d="M 5 3 Q 3 6.5 5 10 Q 7 13.5 5 17" />
        <path d="M 10 3 Q 8 6.5 10 10 Q 12 13.5 10 17" />
        <path d="M 15 3 Q 13 6.5 15 10 Q 17 13.5 15 17" />
      </g>
    </svg>
  );
}

function LampArt({ i, checked, picked, showHand }: { i: number; checked: boolean; picked: boolean; showHand: boolean }) {
  const L = LAMPS[i];
  return (
    <svg viewBox="0 0 150 210" className="block h-full w-full" aria-hidden>
      {/* golden answer ring */}
      {picked && (
        <circle cx="75" cy="48" r="40" fill="none" stroke="#FFD154" strokeWidth="6" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />
      )}
      {/* dark bulb */}
      <circle cx="75" cy="48" r="30" fill={picked ? "#E8C46A" : "#9AA7B5"} stroke="#5C6B7A" strokeWidth="3.5" />
      <g stroke="#5C6B7A" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M 64 58 L 70 44 L 78 56 L 86 42" />
      </g>
      {/* screw base */}
      <rect x="61" y="78" width="28" height="15" rx="4" fill="#B0BEC5" stroke="#78909C" strokeWidth="2.5" />
      <line x1="64" y1="83" x2="86" y2="83" stroke="#78909C" strokeWidth="2" />
      <line x1="64" y1="88" x2="86" y2="88" stroke="#78909C" strokeWidth="2" />
      {/* stem */}
      <rect x="69" y="93" width="12" height="70" rx="5" fill={L.base} stroke={L.baseDark} strokeWidth="3" />
      {/* base */}
      <rect x="38" y="160" width="74" height="36" rx="13" fill={L.base} stroke={L.baseDark} strokeWidth="3.5" />
      <circle cx="55" cy="178" r="4" fill="#FFFDF5" opacity="0.75" />
      {/* detective hand checking the bulb */}
      {showHand && (
        <g style={{ animation: "pop-in .3s ease both" }}>
          <ellipse cx="118" cy="52" rx="15" ry="17" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
          <ellipse cx="106" cy="38" rx="6" ry="9" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2" transform="rotate(-24 106 38)" />
          <ellipse cx="118" cy="30" rx="5" ry="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2" />
          <ellipse cx="128" cy="33" rx="5" ry="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2" />
        </g>
      )}
      {checked && <circle cx="26" cy="196" r="4" fill="#8D6E63" opacity="0.4" />}
    </svg>
  );
}

export default function Level442({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [checked, setChecked] = useState<boolean[]>(() => [solved, solved, solved]);
  const [evidence, setEvidence] = useState<(Temp | "?")[]>(() => (solved ? [...TEMPS] : ["?", "?", "?"]));
  const [floatTag, setFloatTag] = useState<{ i: number; kind: Temp } | null>(null);
  const [picked, setPicked] = useState<boolean>(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function tapLamp(i: number) {
    if (solved || celebrate) return;
    if (!checked[i]) {
      /* first tap: check the temperature (non-destructive) */
      const kind = TEMPS[i];
      const next = [...checked];
      next[i] = true;
      setChecked(next);
      const ev = [...evidence];
      ev[i] = kind;
      setEvidence(ev);
      setFloatTag({ i, kind });
      timers.current.push(window.setTimeout(() => setFloatTag(null), 1200));
      if (kind === "warm") {
        sfx.pop();
        onProgress(0.5);
      } else {
        sfx.tick();
      }
      return;
    }
    /* second tap on a checked lamp: finalize the answer */
    if (TEMPS[i] === "warm") {
      setPicked(true);
      setCelebrate(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
    } else {
      wrong({
        fa: "این یکی هنوز سرد است! لامپ گرم را پیدا کن.",
        en: "This one is still cold! Find the warm bulb.",
      });
    }
  }

  const frozen = solved || celebrate;
  const allChecked = checked.every(Boolean);
  const hlLamp = (i: number) =>
    hintPulse > 0 && !frozen && (allChecked ? i === 1 : !checked[i]);
  const tagLabel = (k: Temp) => (k === "warm" ? (fa ? "گرم!" : "Warm!") : fa ? "سرد" : "Cold");

  return (
    <Scene bg="#F1E9DB">
      <style>{`
        @keyframes l442-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l442-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-4deg); } 60% { transform: rotate(4deg); } }
      `}</style>

      {/* shelf scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F0E3" stroke="#C9B896" strokeWidth="7" />
          {/* shelf board + brackets */}
          <rect x="120" y="360" width="660" height="18" rx="9" fill="#B08968" stroke="#8D6E63" strokeWidth="4" />
          <path d="M 175 378 L 175 402 L 199 378 Z" fill="#8D6E63" />
          <path d="M 725 378 L 725 402 L 701 378 Z" fill="#8D6E63" />
          <rect x="14" y="404" width="872" height="42" rx="12" fill="#EADCC2" stroke="#D3C09B" strokeWidth="4" />
        </svg>
      </div>

      {/* evidence panel (top) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(54)}%`, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <div className="flex items-center" style={{ gap: 8, background: "#FFFDF5", border: "3px solid #C9A227", borderRadius: 999, padding: "5px 14px", boxShadow: "0 2px 5px rgba(0,0,0,.1)" }}>
          <span className="text-[10px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"} aria-hidden>
            {fa ? "مدارک:" : "Evidence:"}
          </span>
          {evidence.map((e, i) => (
            <span
              key={`ev${i}`}
              className="flex items-center"
              style={{
                gap: 4,
                background: e === "warm" ? "#FFE0B2" : e === "cold" ? "#E1F5FA" : "#EFEAE0",
                border: "2px solid",
                borderColor: e === "warm" ? "#EF6C00" : e === "cold" ? "#7EA8B8" : "#C9B896",
                borderRadius: 999,
                padding: "1px 9px",
              }}
              aria-label={e === "?" ? (fa ? "لامپ بررسی‌نشده" : "lamp unchecked") : e === "warm" ? (fa ? "گرم" : "warm") : fa ? "سرد" : "cold"}
            >
              {e === "cold" && <SnowflakeArt />}
              {e === "warm" && <HeatWavesArt />}
              <span className="text-[10px] font-black" style={{ color: e === "warm" ? "#BF360C" : e === "cold" ? "#37647A" : "#A1887F" }} dir={fa ? "rtl" : "ltr"}>
                {e === "?" ? "?" : tagLabel(e).replace("!", "")}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* the three lamps */}
      {LAMPS.map((L, i) => (
        <div key={`lamp${i}`} className="absolute" style={{ left: `${pctX(L.x)}%`, top: `${pctY(285)}%`, width: "17%", minWidth: 110, aspectRatio: "150 / 210", transform: "translate(-50%, -50%)", zIndex: 12, animation: floatTag?.i === i && TEMPS[i] === "cold" && checked[i] ? "l442-no .5s ease both" : undefined }}>
          <button
            type="button"
            aria-label={fa ? `لامپ ${["اول", "دوم", "سوم"][i]}` : `lamp ${i + 1}`}
            aria-pressed={picked && i === 1}
            onClick={() => tapLamp(i)}
            disabled={frozen}
            className="block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer", animation: hlLamp(i) ? `l442-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
          >
            <LampArt i={i} checked={checked[i]} picked={picked && i === 1} showHand={floatTag?.i === i} />
          </button>

          {/* floating temperature tag */}
          {floatTag?.i === i && (
            <div
              className="pointer-events-none absolute flex items-center"
              style={{
                left: "50%",
                top: "-4%",
                transform: "translateX(-50%)",
                gap: 5,
                background: floatTag.kind === "warm" ? "#FFE0B2" : "#E1F5FA",
                border: "3px solid",
                borderColor: floatTag.kind === "warm" ? "#EF6C00" : "#7EA8B8",
                borderRadius: 999,
                padding: "3px 12px",
                animation: "pop-in .3s ease both",
                whiteSpace: "nowrap",
              }}
              role="status"
            >
              {floatTag.kind === "warm" ? <HeatWavesArt /> : <SnowflakeArt />}
              <span className="text-[11px] font-black" style={{ color: floatTag.kind === "warm" ? "#BF360C" : "#37647A" }} dir={fa ? "rtl" : "ltr"}>
                {tagLabel(floatTag.kind)}
              </span>
            </div>
          )}
        </div>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "26%", top: "92%", width: "48%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "لامپ گرم، راز را لو داد! 💡"
              : "The warm bulb gave the secret away! 💡"
            : fa
              ? "لامپ‌ها را لمس کن؛ هرچه گرم باشد، تازه خاموش شده است."
              : "Touch the lamps; the warm one was switched off last."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "13%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همین تازه خاموش شده! 💡✨" : "This one was on last! 💡✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
