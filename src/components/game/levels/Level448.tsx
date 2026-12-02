"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Shoe Print («نقش کفش»). DOCX:                           */
/* «کدام مظنون با اثر کفش روی خاک مطابقت دارد؟» — the garden soil      */
/* keeps ONE crisp footprint: zigzag tread + round heel. Find which    */
/* suspect's shoe sole matches it. Mechanic: Sole Print Match (easy).  */
/* SCENE: grassy garden band at the bottom with a brown soil patch     */
/* holding the print; three cute suspects at the top (x 200/450/700,   */
/* y 170), each with a number pill, standing beside their shoe sole:   */
/* 1 = dots + oval heel, 2 = ZIGZAG + round heel (the MATCH),          */
/* 3 = wavy lines + square heel.                                       */
/* INTERACTION (single tap): tapping a suspect floats a ghost copy of  */
/* their sole down onto the soil print (~1.1s). Suspect 2 → green      */
/* glow outline + sfx.unlock → golden ring + badge + confetti →        */
/* onSolved. Suspects 1/3 → red outline + rate-limited mistake.        */
/* hintPulse: all suspects pulse until the first wrong compare, then   */
/* only suspect 2 pulses.                                              */
/* KEY LAYOUT: suspects y 170 w 20% (viewBox 150x120); soil print      */
/* center (450,350) w 26% (viewBox 90x150).                            */
/* DIFFERS from L442 (two-phase tap): a single tap runs a visual       */
/* pattern comparison via a ghost overlay drop.                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

type Pat = "dots" | "zigzag" | "wavy";
const SUSPECTS: { x: number; hair: string; shirt: string; shirtDark: string; pat: Pat }[] = [
  { x: 200, hair: "#8D6E63", shirt: "#F48FB1", shirtDark: "#C04872", pat: "dots" },
  { x: 450, hair: "#4E342E", shirt: "#7CB56B", shirtDark: "#5E9150", pat: "zigzag" },
  { x: 700, hair: "#C98A54", shirt: "#FFB74D", shirtDark: "#DB8E2A", pat: "wavy" },
];

function SolePattern({ pat, ink }: { pat: Pat; ink: string }) {
  if (pat === "dots") {
    return (
      <g fill={ink}>
        {(
          [
            [30, 26],
            [48, 22],
            [66, 26],
            [28, 44],
            [47, 40],
            [66, 44],
            [32, 62],
            [50, 58],
            [66, 62],
          ] as [number, number][]
        ).map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="4.2" />
        ))}
      </g>
    );
  }
  if (pat === "zigzag") {
    return (
      <g fill="none" stroke={ink} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 20 28 L 33 40 L 46 28 L 59 40 L 70 28" />
        <path d="M 20 48 L 33 60 L 46 48 L 59 60 L 70 48" />
        <path d="M 22 68 L 34 80 L 47 68 L 60 80 L 70 70" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={ink} strokeWidth="4.2" strokeLinecap="round">
      <path d="M 26 24 Q 36 34 26 44 Q 16 54 26 64" />
      <path d="M 45 24 Q 55 34 45 44 Q 35 54 45 64" />
      <path d="M 64 24 Q 74 34 64 44 Q 54 54 64 64" />
    </g>
  );
}

/** Full shoe sole: rounded-rect tread pad + heel (oval / round / square). */
function SoleFull({ pat, ink, fill, glow }: { pat: Pat; ink: string; fill: string; glow?: string }) {
  return (
    <g>
      {glow && (
        <rect x="3" y="2" width="84" height="146" rx="30" fill="none" stroke={glow} strokeWidth="5" style={{ filter: `drop-shadow(0 0 9px ${glow})` }} />
      )}
      <rect x="12" y="8" width="66" height="98" rx="26" fill={fill} stroke={ink} strokeWidth="3.5" />
      <SolePattern pat={pat} ink={ink} />
      {pat === "wavy" ? (
        <rect x="32" y="112" width="26" height="24" rx="6" fill={fill} stroke={ink} strokeWidth="3" />
      ) : pat === "zigzag" ? (
        <circle cx="45" cy="124" r="14" fill={fill} stroke={ink} strokeWidth="3" />
      ) : (
        <ellipse cx="45" cy="124" rx="15" ry="11" fill={fill} stroke={ink} strokeWidth="3" />
      )}
    </g>
  );
}

function SuspectArt({ i, picked }: { i: number; picked: boolean }) {
  const S = SUSPECTS[i];
  return (
    <svg viewBox="0 0 150 120" className="block h-full w-full" aria-hidden>
      {picked && (
        <ellipse cx="75" cy="60" rx="70" ry="54" fill="none" stroke="#FFD154" strokeWidth="6" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />
      )}
      {/* cute suspect */}
      <circle cx="42" cy="42" r="24" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 20 34 Q 30 12 52 18 Q 64 22 64 34 Q 52 26 40 28 Q 28 30 20 34 Z" fill={S.hair} />
      <circle cx="35" cy="44" r="2.8" fill="#4E342E" />
      <circle cx="50" cy="44" r="2.8" fill="#4E342E" />
      <path d="M 36 53 Q 42 58 48 53" fill="none" stroke="#B0713C" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="26" y="66" width="32" height="40" rx="12" fill={S.shirt} stroke={S.shirtDark} strokeWidth="3" />
      <circle cx="20" cy="86" r="6" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      {/* their shoe sole, shown beside them */}
      <g transform="translate(86 22) scale(0.62)">
        <SoleFull pat={S.pat} ink={S.shirtDark} fill="#FFFDF5" />
      </g>
    </svg>
  );
}

export default function Level448({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [overlay, setOverlay] = useState<{ i: number; stage: "fly" | "match" | "no" } | null>(null);
  const [picked, setPicked] = useState<boolean>(() => solved);
  const [triedWrong, setTriedWrong] = useState(() => false);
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

  function tapSuspect(i: number) {
    if (solved || celebrate || overlay) return;
    setOverlay({ i, stage: "fly" });
    sfx.whoosh();
    timers.current.push(
      window.setTimeout(() => {
        if (i === 1) {
          /* match: green glow → golden ring + badge → solve */
          setOverlay({ i, stage: "match" });
          sfx.unlock();
          timers.current.push(
            window.setTimeout(() => {
              setPicked(true);
              setCelebrate(true);
              onProgress(1);
              sfx.sparkle();
            }, 400)
          );
          timers.current.push(window.setTimeout(() => sfx.chime(), 750));
          timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
          timers.current.push(window.setTimeout(() => onSolved(), 1400));
        } else {
          /* mismatch: red outline + rate-limited mistake */
          setOverlay({ i, stage: "no" });
          setTriedWrong(true);
          wrong({ fa: "این کفش جور نیست!", en: "This shoe doesn't match!" });
          timers.current.push(window.setTimeout(() => setOverlay(null), 900));
        }
      }, 1100)
    );
  }

  const frozen = solved || celebrate;
  const hlSuspect = (i: number) => hintPulse > 0 && !frozen && (triedWrong ? i === 1 : true);

  return (
    <Scene bg="#F1E9DB">
      <style>{`
        @keyframes l448-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l448-fly { 0% { transform: translate(-50%, -230%); opacity: .25; } 100% { transform: translate(-50%, -50%); opacity: .95; } }
      `}</style>

      {/* garden scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F0E3" stroke="#C9B896" strokeWidth="7" />
          {/* grass band */}
          <rect x="14" y="316" width="872" height="130" rx="18" fill="#D7E4C0" />
          <rect x="14" y="316" width="872" height="10" fill="#C4D6A8" />
          {/* little flowers */}
          <circle cx="110" cy="360" r="7" fill="#F48FB1" />
          <circle cx="110" cy="360" r="2.6" fill="#FFFDF5" />
          <circle cx="790" cy="372" r="7" fill="#FFB74D" />
          <circle cx="790" cy="372" r="2.6" fill="#FFFDF5" />
          <circle cx="215" cy="412" r="6" fill="#F48FB1" />
          <circle cx="215" cy="412" r="2.2" fill="#FFFDF5" />
          {/* soil patch with texture dots */}
          <ellipse cx="450" cy="368" rx="175" ry="74" fill="#A1887F" stroke="#8D6E63" strokeWidth="5" />
          <g fill="#8D6E63" opacity="0.55">
            <circle cx="340" cy="345" r="4" />
            <circle cx="560" cy="338" r="4" />
            <circle cx="600" cy="395" r="4" />
            <circle cx="320" cy="400" r="4" />
            <circle cx="450" cy="430" r="4" />
            <circle cx="540" cy="420" r="3.4" />
            <circle cx="365" cy="425" r="3.4" />
          </g>
        </svg>
      </div>

      {/* the crisp soil print (target) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(350)}%`, width: "26%", minWidth: 150, aspectRatio: "90 / 150", transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
        <svg viewBox="0 0 90 150" className="block h-full w-full">
          <SoleFull pat="zigzag" ink="#4E342E" fill="#7A5540" />
        </svg>
      </div>

      {/* ghost overlay: tapped suspect's sole floating onto the print */}
      {overlay && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(450)}%`,
            top: `${pctY(350)}%`,
            width: "26%",
            minWidth: 150,
            aspectRatio: "90 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 30,
            animation: overlay.stage === "fly" ? "l448-fly 1.1s ease-in-out both" : undefined,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 90 150" className="block h-full w-full">
            <SoleFull
              pat={SUSPECTS[overlay.i].pat}
              ink={overlay.stage === "no" ? "#C62828" : "#3E2723"}
              fill="#FFFDF5"
              glow={overlay.stage === "match" ? "#7CB56B" : overlay.stage === "no" ? "#E57373" : undefined}
            />
          </svg>
        </div>
      )}

      {/* the three suspects */}
      {SUSPECTS.map((S, i) => (
        <div key={`s${i}`} className="absolute" style={{ left: `${pctX(S.x)}%`, top: `${pctY(170)}%`, width: "20%", minWidth: 132, aspectRatio: "150 / 120", transform: "translate(-50%, -50%)", zIndex: 12 }}>
          <button
            type="button"
            aria-label={fa ? `کفش مظنون ${num(i + 1, lang)}` : `suspect ${num(i + 1, lang)}'s shoe`}
            aria-pressed={picked && i === 1}
            onClick={() => tapSuspect(i)}
            disabled={frozen || overlay !== null}
            className="block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen || overlay ? "default" : "pointer", animation: hlSuspect(i) ? `l448-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
          >
            <SuspectArt i={i} picked={picked && i === 1} />
          </button>
          {/* number pill */}
          <div className="pointer-events-none absolute flex items-center justify-center" style={{ left: "50%", top: "-10%", transform: "translateX(-50%)", width: "20%", aspectRatio: "1 / 1", background: "#FFFDF5", border: "2.5px solid #C9A227", borderRadius: 999, zIndex: 14 }} aria-hidden>
            <span className="text-[11px] font-black text-[#8D6E63]">{num(i + 1, lang)}</span>
          </div>
        </div>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "10%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "الگوی زیگزاگ و پاشنهٔ دایره‌ای فقط با کفش مظنون دوم یکی بود."
              : "The zigzag pattern and round heel matched only the second suspect's shoe."
            : fa
              ? "کدام مظنون با اثر کفش روی خاک مطابقت دارد؟"
              : "Which suspect matches the shoe print in the soil?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "13%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رد پای مظنون دوم است! 👟✨" : "It's the second suspect's print! 👟✨"}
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
