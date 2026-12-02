"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Dry Shoes («کفش‌های خشک»). DOCX:                        */
/* «یک نفر از پنجره وارد شده، اما باران هیچ اثری روی کفش او نگذاشته؛   */
/* کدام مظنون؟» Answer: suspect 2 — dry shoes + wet open umbrella: he  */
/* came through the window while it was raining.                       */
/* Mechanic: Wet-Umbrella Deduction (medium).                          */
/* SCENE: cozy hallway; rainy window top-left (animated drizzle),      */
/* wooden floor. Three cute suspects (x 230/450/670, y 270): #1 wet    */
/* shoes (gray puddle) + dry FOLDED umbrella; #2 DRY shoes + wet OPEN  */
/* umbrella with drips (the answer); #3 wet shoes + wet open umbrella. */
/* Evidence panel top-center shows per-suspect «کفش: ؟» «چتر: ؟».      */
/* INTERACTION (two-phase tap): first tap INSPECTS — a magnifier lens  */
/* pops over the shoes + a tag (~1.4s) shows «کفش: خشک/خیس» and        */
/* «چتر: خشک/خیس»; results are logged into the evidence panel          */
/* (sfx.tick, sfx.pop on the notable dry shoes, onProgress(n/3)). A    */
/* SECOND tap on an inspected suspect COMMITS: #2 → golden ring +      */
/* badge «همین یکی! از پنجره آمده است.» + confetti → onSolved ~1.9s;   */
/* #1/#3 → rate-limited mistake «کفش‌هایش خیس است؛ او از باران راه     */
/* آمده!».                                                             */
/* hintPulse: uninspected suspects pulse; once all inspected, suspect  */
/* 2 pulses.                                                           */
/* KEY LAYOUT: suspects (230/450/670, 270) w 20%; window (60,42)-      */
/* (235,158); evidence panel center (450,48).                          */
/* DIFFERS from L442 (lamp warm-check): same two-phase commit, but the */
/* clue is shoes/umbrella wetness + rain context.                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

type Wetness = "dry" | "wet" | "?";
const SHOES: Wetness[] = ["wet", "dry", "wet"];
const UMBRELLA: Wetness[] = ["dry", "wet", "wet"];
const SUSPECTS = [
  { x: 230, body: "#F4A988", bodyDark: "#D07E55", canopy: "#B98868" },
  { x: 450, body: "#8FBF7F", bodyDark: "#639455", canopy: "#7CB56B" },
  { x: 670, body: "#E8A2A2", bodyDark: "#C06E6E", canopy: "#E57373" },
];

function SuspectArt({ i, inspected, picked, showLens }: { i: number; inspected: boolean; picked: boolean; showLens: boolean }) {
  const S = SUSPECTS[i];
  const openUmb = i !== 0; // suspect 1 carries a dry FOLDED umbrella; suspects 2+3 hold open canopies
  return (
    <svg viewBox="0 0 170 220" className="block h-full w-full" aria-hidden>
      {/* golden answer ring */}
      {picked && <circle cx="85" cy="108" r="82" fill="none" stroke="#FFD154" strokeWidth="6" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />}
      {/* puddle under wet shoes */}
      {SHOES[i] === "wet" && <ellipse cx="85" cy="209" rx="54" ry="11" fill="#93A8B4" opacity="0.5" />}
      {/* wet open canopy with drips */}
      {openUmb && (
        <g>
          <path d="M 33 52 A 52 52 0 0 1 137 52 Q 124 44 111 52 Q 98 44 85 52 Q 72 44 59 52 Q 46 44 33 52 Z" fill={S.canopy} stroke="#5C4636" strokeWidth="3.5" />
          <line x1="85" y1="52" x2="85" y2="98" stroke="#5C4636" strokeWidth="4" />
          {UMBRELLA[i] === "wet" && (
            <g fill="#7FA6B8">
              <circle cx="42" cy="62" r="3" style={{ animation: "l444-drip 1.2s ease-in infinite" }} />
              <circle cx="128" cy="62" r="3" style={{ animation: "l444-drip 1.2s .5s ease-in infinite" }} />
              <circle cx="70" cy="40" r="2.5" opacity="0.8" />
              <circle cx="102" cy="36" r="2.5" opacity="0.8" />
            </g>
          )}
        </g>
      )}
      {/* body + head */}
      <rect x="50" y="118" width="70" height="70" rx="26" fill={S.body} stroke={S.bodyDark} strokeWidth="4" />
      <circle cx="85" cy="88" r="34" fill="#FFDCAF" stroke="#C8A27A" strokeWidth="3.5" />
      <path d="M 52 76 A 34 34 0 0 1 118 76" fill={S.bodyDark} opacity="0.85" />
      <circle cx="74" cy="88" r="3.5" fill="#4E342E" />
      <circle cx="96" cy="88" r="3.5" fill="#4E342E" />
      <path d="M 77 100 Q 85 106 93 100" stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* legs + shoes */}
      <rect x="66" y="182" width="10" height="18" rx="5" fill="#8D6E63" />
      <rect x="94" y="182" width="10" height="18" rx="5" fill="#8D6E63" />
      <rect x="58" y="196" width="28" height="13" rx="6" fill={SHOES[i] === "wet" ? "#54718A" : "#6D4C41"} stroke={SHOES[i] === "wet" ? "#3D5468" : "#4E342E"} strokeWidth="2.5" />
      <rect x="88" y="196" width="28" height="13" rx="6" fill={SHOES[i] === "wet" ? "#54718A" : "#6D4C41"} stroke={SHOES[i] === "wet" ? "#3D5468" : "#4E342E"} strokeWidth="2.5" />
      {/* dry folded umbrella (held) */}
      {!openUmb && (
        <g transform="rotate(-32 122 130)">
          <rect x="117" y="98" width="11" height="62" rx="5.5" fill={S.canopy} stroke="#5C4636" strokeWidth="3" />
          <rect x="119" y="94" width="7" height="9" rx="3" fill="#5C4636" />
        </g>
      )}
      {/* arm */}
      <rect x="112" y="128" width="14" height="34" rx="7" fill={S.body} stroke={S.bodyDark} strokeWidth="3" transform="rotate(18 119 145)" />
      {/* magnifier lens over the shoes on inspect */}
      {showLens && inspected && (
        <g style={{ animation: "pop-in .3s ease both" }}>
          <circle cx="44" cy="188" r="27" fill="rgba(255,255,255,.32)" stroke="#6D4C41" strokeWidth="6" />
          <line x1="63" y1="207" x2="84" y2="224" stroke="#6D4C41" strokeWidth="8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export default function Level444({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [inspected, setInspected] = useState<boolean[]>(() => [solved, solved, solved]);
  const [evidence, setEvidence] = useState<[Wetness, Wetness][]>(() =>
    solved
      ? [
          [SHOES[0], UMBRELLA[0]],
          [SHOES[1], UMBRELLA[1]],
          [SHOES[2], UMBRELLA[2]],
        ]
      : [
          ["?", "?"],
          ["?", "?"],
          ["?", "?"],
        ]
  );
  const [floatTag, setFloatTag] = useState<number | null>(null);
  const [picked, setPicked] = useState<boolean>(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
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

  function tapSuspect(i: number) {
    if (frozen) return;
    if (!inspected[i]) {
      /* first tap: inspect shoes + umbrella */
      const next = [...inspected];
      next[i] = true;
      setInspected(next);
      const ev = [...evidence];
      ev[i] = [SHOES[i], UMBRELLA[i]];
      setEvidence(ev);
      setFloatTag(i);
      timers.current.push(window.setTimeout(() => setFloatTag(null), 1400));
      if (SHOES[i] === "dry") sfx.pop();
      else sfx.tick();
      onProgress(next.filter(Boolean).length / 3);
      return;
    }
    /* second tap: commit the answer */
    if (i === 1) {
      setPicked(true);
      setCelebrate(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
    } else {
      wrong({
        fa: "کفش‌هایش خیس است؛ او از باران راه آمده!",
        en: "His shoes are wet — he walked through the rain!",
      });
    }
  }

  const allInspected = inspected.every(Boolean);
  const hlSuspect = (i: number) => hintPulse > 0 && !frozen && (allInspected ? i === 1 : !inspected[i]);
  const valLabel = (v: Wetness) => (v === "wet" ? (fa ? "خیس" : "wet") : v === "dry" ? (fa ? "خشک" : "dry") : "?");
  const valColor = (v: Wetness) => (v === "wet" ? "#54718A" : v === "dry" ? "#BF7A1B" : "#A1887F");

  return (
    <Scene bg="#F6EAD6">
      <style>{`
        @keyframes l444-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l444-rain { 0% { transform: translate(0,0); opacity: .8; } 100% { transform: translate(-14px,30px); opacity: .1; } }
        @keyframes l444-drip { 0% { transform: translateY(0); opacity: .95; } 100% { transform: translateY(26px); opacity: 0; } }
      `}</style>

      {/* hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF2E2" stroke="#D8C6A4" strokeWidth="7" />
          {/* wooden floor */}
          <rect x="14" y="318" width="872" height="128" rx="12" fill="#B08968" stroke="#8D6E63" strokeWidth="4" />
          <line x1="14" y1="352" x2="886" y2="352" stroke="#9C7454" strokeWidth="3" />
          <line x1="14" y1="392" x2="886" y2="392" stroke="#9C7454" strokeWidth="3" />
          <line x1="240" y1="318" x2="240" y2="352" stroke="#9C7454" strokeWidth="3" />
          <line x1="560" y1="352" x2="560" y2="392" stroke="#9C7454" strokeWidth="3" />
          {/* rainy window */}
          <rect x="60" y="42" width="175" height="116" rx="12" fill="#CFE3DD" stroke="#8D6E63" strokeWidth="7" />
          <line x1="147" y1="42" x2="147" y2="158" stroke="#8D6E63" strokeWidth="6" />
          <line x1="60" y1="100" x2="235" y2="100" stroke="#8D6E63" strokeWidth="6" />
          <g stroke="#9FBDB6" strokeWidth="3" strokeLinecap="round" style={{ animation: "l444-rain .8s linear infinite" }}>
            <line x1="80" y1="56" x2="72" y2="74" />
            <line x1="116" y1="66" x2="108" y2="84" />
            <line x1="180" y1="52" x2="172" y2="70" />
            <line x1="206" y1="112" x2="198" y2="130" />
            <line x1="92" y1="120" x2="84" y2="138" />
            <line x1="160" y1="118" x2="152" y2="136" />
          </g>
        </svg>
      </div>

      {/* evidence panel */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(48)}%`, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <div className="flex items-center" style={{ gap: 8, background: "#FFFDF5", border: "3px solid #C9A227", borderRadius: 999, padding: "5px 14px", boxShadow: "0 2px 5px rgba(0,0,0,.1)" }}>
          <span className="text-[10px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"} aria-hidden>
            {fa ? "مدارک:" : "Evidence:"}
          </span>
          {evidence.map((e, i) => (
            <span key={`ev${i}`} className="flex items-center" style={{ gap: 4, background: i === 1 && e[0] === "dry" ? "#FFE9A8" : "#F4EEDF", borderRadius: 999, padding: "1px 8px", border: "2px solid", borderColor: i === 1 && e[0] === "dry" ? "#DBA93B" : "#DCD0B2" }} aria-label={fa ? `مظنون ${num(i + 1, lang)}` : `suspect ${i + 1}`}>
              <span className="text-[10px] font-black text-[#8C5A10]" dir={fa ? "rtl" : "ltr"}>
                {num(i + 1, lang)}
              </span>
              <span className="text-[10px] font-black" style={{ color: valColor(e[0]) }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `کفش: ${valLabel(e[0])}` : `shoes: ${valLabel(e[0])}`}
              </span>
              <span className="text-[10px] font-black" style={{ color: valColor(e[1]) }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `چتر: ${valLabel(e[1])}` : `umbrella: ${valLabel(e[1])}`}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* the three suspects */}
      {SUSPECTS.map((S, i) => (
        <div key={`sus${i}`} className="absolute" style={{ left: `${pctX(S.x)}%`, top: `${pctY(270)}%`, width: "20%", minWidth: 130, aspectRatio: "170 / 220", transform: "translate(-50%, -50%)", zIndex: 12 }}>
          <button
            type="button"
            aria-label={fa ? `مظنون ${num(i + 1, lang)}` : `suspect ${i + 1}`}
            aria-pressed={picked && i === 1}
            onClick={() => tapSuspect(i)}
            disabled={frozen}
            className="block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer", animation: hlSuspect(i) ? `l444-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
          >
            <SuspectArt i={i} inspected={inspected[i]} picked={picked && i === 1} showLens={floatTag === i} />
          </button>
          {/* floating inspection tag */}
          {floatTag === i && (
            <div className="pointer-events-none absolute flex flex-col" style={{ left: "50%", top: "-8%", transform: "translateX(-50%)", gap: 3, background: "#FFFDF5", border: "3px solid #C9A227", borderRadius: 999, padding: "3px 12px", animation: "pop-in .3s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-[11px] font-black" style={{ color: valColor(SHOES[i]) }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `کفش: ${valLabel(SHOES[i])}` : `shoes: ${valLabel(SHOES[i])}`}
              </span>
              <span className="text-[11px] font-black" style={{ color: valColor(UMBRELLA[i]) }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `چتر: ${valLabel(UMBRELLA[i])}` : `umbrella: ${valLabel(UMBRELLA[i])}`}
              </span>
            </div>
          )}
        </div>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "15%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "92%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کفش خشک، چتر خیس — راز فاش شد! 🔍"
              : "Dry shoes, wet umbrella — case closed! 🔍"
            : fa
              ? "یک نفر از پنجره وارد شده، اما باران هیچ اثری روی کفش او نگذاشته؛ کدام مظنون؟"
              : "Someone came in through the window, yet rain left no mark on his shoes; which suspect?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "11%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همین یکی! از پنجره آمده است. ✨" : "This one! He came by the window. ✨"}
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
