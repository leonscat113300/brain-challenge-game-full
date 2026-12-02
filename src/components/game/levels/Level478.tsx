"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Authentic Version («نسخهٔ اصیل»). DOCX:                   */
/* «سه نسخه از یک شیء در سه زمان وجود دارند؛ نسخهٔ اصلی کدام است؟» —      */
/* a museum shelf shows the same golden trophy three times: the Past    */
/* copy is heavily worn (scratches, chipped rim, faded sparkle), the    */
/* Now copy is suspiciously brand-new and gleaming (trap: too shiny),   */
/* and the Future copy is mildly worn (trap: too worn for the future).  */
/* Only the trophy whose wear MATCHES its age label is authentic: the   */
/* Past one. Mechanic: Wear-Age Inference Pick (medium).                */
/* SCENE: museum-shelf tint; three pedestals (220/450/680, 304) with    */
/* wooden plaques «گذشته / حالا / آینده» beneath; a golden trophy       */
/* stands on each pedestal.                                             */
/* INTERACTION: click the PAST trophy → sparkle burst + stamp chip      */
/* «اصیل!» appears on it, trophy lifts slightly, badge                  */
/* «نسخهٔ اصیل پیدا شد!» → win. Wrong trophy → shake + mistake toast     */
/* «فرسودگی این نسخه با سنش نمی‌خواند!» (rate-limited 600ms).             */
/* hintPulse: 1→glow the three plaques; 2→glow trophy surfaces;         */
/* 3→glow ONLY the past trophy.                                         */
/* KEY LAYOUT: pedestals (x,304) w16%; trophies (x,185) w12.5%;         */
/* plaques (x,380) w12%.                                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const POS_X = [220, 450, 680];

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

type TrophyVariant = "past" | "now" | "future";

/* golden trophy cup with handles; wear differs per variant */
function TrophyArt({ variant }: { variant: TrophyVariant }) {
  const skin =
    variant === "past"
      ? { fill: "#B08D4A", line: "#77582B", rim: "#A67C3B" }
      : variant === "now"
        ? { fill: "#FFC93C", line: "#D9A32A", rim: "#FFE082" }
        : { fill: "#DDB85E", line: "#A8842F", rim: "#E8C36A" };
  return (
    <svg viewBox="0 0 120 140" className="block h-full w-full" aria-hidden>
      {/* handles */}
      <path d="M 30 34 C 8 34 8 64 32 64" fill="none" stroke={skin.line} strokeWidth="7" strokeLinecap="round" />
      <path d="M 90 34 C 112 34 112 64 88 64" fill="none" stroke={skin.line} strokeWidth="7" strokeLinecap="round" />
      {/* bowl */}
      <path d="M 30 20 L 90 20 C 90 56 76 72 60 72 C 44 72 30 56 30 20 Z" fill={skin.fill} stroke={skin.line} strokeWidth="4.5" strokeLinejoin="round" />
      {/* rim */}
      <rect x="26" y="13" width="68" height="11" rx="5.5" fill={skin.rim} stroke={skin.line} strokeWidth="3.5" />
      {variant === "past" && (
        <>
          {/* chipped rim notch */}
          <path d="M 78 13 L 90 13 L 86 24 L 76 20 Z" fill="#8F6F35" stroke={skin.line} strokeWidth="2.5" strokeLinejoin="round" />
          {/* heavy scratches */}
          <path d="M 40 32 L 52 36 M 62 58 L 74 54 M 44 62 L 55 66 M 68 28 L 80 25" stroke={skin.line} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" fill="none" />
          {/* crack */}
          <path d="M 84 24 L 80 31 L 84 38" fill="none" stroke={skin.line} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </>
      )}
      {variant === "future" && <path d="M 42 34 L 54 38 M 64 56 L 75 53" stroke={skin.line} strokeWidth="2.5" strokeLinecap="round" opacity="0.4" fill="none" />}
      {variant === "now" && (
        <>
          {/* gleaming highlight streaks */}
          <path d="M 42 24 L 35 48" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.85" fill="none" />
          <path d="M 50 26 L 46 38" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" fill="none" />
        </>
      )}
      {/* cute face */}
      <circle cx="50" cy="42" r="3.4" fill="#4E342E" />
      <circle cx="70" cy="42" r="3.4" fill="#4E342E" />
      <path d="M 53 52 Q 60 58 67 52" fill="none" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
      <circle cx="43" cy="49" r="3" fill="#E86A8A" opacity="0.5" />
      <circle cx="77" cy="49" r="3" fill="#E86A8A" opacity="0.5" />
      {/* stem + base */}
      <rect x="52" y="72" width="16" height="16" rx="3" fill={skin.rim} stroke={skin.line} strokeWidth="3" />
      <rect x="38" y="88" width="44" height="12" rx="5" fill={skin.fill} stroke={skin.line} strokeWidth="3.5" />
      <rect x="31" y="100" width="58" height="12" rx="5" fill={skin.rim} stroke={skin.line} strokeWidth="3.5" />
      {/* sparkles: bright on the shiny one, faded on the worn one */}
      {variant === "now" && <path d={star(100, 12, 9)} fill="#FFFDF5" opacity="0.95" />}
      {variant === "future" && <path d={star(103, 14, 6)} fill="#FFFDF5" opacity="0.5" />}
      {variant === "past" && <path d={star(102, 15, 6)} fill="#FFFDF5" opacity="0.28" />}
    </svg>
  );
}

/* stone museum pedestal */
function PedestalArt() {
  return (
    <svg viewBox="0 0 150 110" className="block h-full w-full" aria-hidden>
      <path d="M 38 22 L 112 22 L 102 94 L 48 94 Z" fill="#B99F7B" stroke="#A08A66" strokeWidth="4" strokeLinejoin="round" />
      <rect x="16" y="8" width="118" height="15" rx="6" fill="#C9B18F" stroke="#A08A66" strokeWidth="4" />
      <rect x="30" y="94" width="90" height="12" rx="5" fill="#C9B18F" stroke="#A08A66" strokeWidth="4" />
      <path d="M 52 30 L 48 86" stroke="#A08A66" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

const TROPHY_META: { variant: TrophyVariant; labelFa: string; labelEn: string; ariaFa: string; ariaEn: string }[] = [
  { variant: "past", labelFa: "گذشته", labelEn: "Past", ariaFa: "جام نسخهٔ گذشته", ariaEn: "trophy of the past" },
  { variant: "now", labelFa: "حالا", labelEn: "Now", ariaFa: "جام نسخهٔ حالا", ariaEn: "trophy of the now" },
  { variant: "future", labelFa: "آینده", labelEn: "Future", ariaFa: "جام نسخهٔ آینده", ariaEn: "trophy of the future" },
];

const BURST_OFFS: [number, number][] = [
  [-70, -75],
  [75, -70],
  [-90, 5],
  [90, 10],
  [-45, 80],
  [50, 78],
  [0, -95],
  [5, 90],
];

export default function Level478({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [stamp, setStamp] = useState(() => solved);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setStamp(true);
    setCelebrate(true);
    onProgress(1);
    sfx.sparkle();
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function tapTrophy(i: number) {
    if (solved || celebrate || winRef.current) return;
    if (i === 0) {
      winSequence();
      return;
    }
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 520));
    wrong({ fa: "فرسودگی این نسخه با سنش نمی‌خواند!", en: "This version's wear does not match its age!" });
  }

  const frozen = solved || celebrate;
  const hlPlaques = hintPulse === 1 && !frozen;
  const hlAllTrophies = hintPulse === 2 && !frozen;
  const hlPastOnly = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#F7ECDC">
      <style>{`
        @keyframes l478-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l478-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.035); } }
        @keyframes l478-shake { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 20% { transform: translate(calc(-50% - 7px), -50%) rotate(-5deg); } 50% { transform: translate(calc(-50% + 7px), -50%) rotate(5deg); } 80% { transform: translate(calc(-50% - 4px), -50%) rotate(-3deg); } }
        @keyframes l478-burst { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%, -160%) scale(1.15); opacity: 0; } }
        @keyframes l478-twinkle { 0% { opacity: .35; } 100% { opacity: .95; } }
      `}</style>

      {/* scenery: museum wall with molding panels, framed art and spotlight cones */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7ECDC" stroke="#D9BE93" strokeWidth="7" />
          {/* wall molding panels */}
          <rect x="60" y="180" width="200" height="120" rx="14" fill="none" stroke="#E4CFAB" strokeWidth="5" />
          <rect x="640" y="180" width="200" height="120" rx="14" fill="none" stroke="#E4CFAB" strokeWidth="5" />
          {/* small framed pictures */}
          <rect x="100" y="60" width="80" height="64" rx="10" fill="#FFFDF5" stroke="#A08A66" strokeWidth="5" />
          <path d="M 112 106 L 136 78 L 150 94 L 164 72 L 170 106 Z" fill="#7CB56B" opacity="0.75" />
          <circle cx="150" cy="80" r="9" fill="#FFD154" opacity="0.85" />
          <rect x="720" y="60" width="80" height="64" rx="10" fill="#FFFDF5" stroke="#A08A66" strokeWidth="5" />
          <path d="M 732 106 L 756 76 L 770 92 L 786 74 L 790 106 Z" fill="#CE93D8" opacity="0.7" />
          <circle cx="770" cy="82" r="9" fill="#F48FB1" opacity="0.85" />
          {/* museum shelf plank */}
          <rect x="60" y="150" width="780" height="12" rx="6" fill="#C9B18F" stroke="#A08A66" strokeWidth="4" />
          {/* spotlight cones above each pedestal */}
          {[220, 450, 680].map((sx, i) => (
            <path key={`lc${i}`} d={`M ${sx - 14} 8 L ${sx + 14} 8 L ${sx + 62} 196 L ${sx - 62} 196 Z`} fill="#FFD154" opacity="0.09" />
          ))}
          {/* dust sparkles */}
          {(
            [
              [140, 110, 5],
              [330, 66, 4],
              [560, 96, 5],
              [790, 130, 4],
              [80, 300, 4],
              [850, 320, 5],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`ds${si}`} d={star(sx, sy, sr)} fill="#D9BE93" style={{ animation: `l478-twinkle ${1.6 + (si % 3) * 0.4}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* museum floor */}
      <div className="absolute" aria-hidden style={{ left: "2%", right: "2%", top: `${pctY(372)}%`, bottom: "2%", background: "#E9D6B8", borderTop: "4px solid #D9BE93", borderRadius: "0 0 26px 26px", zIndex: 4 }} />

      {/* pedestals + trophies + plaques */}
      {TROPHY_META.map((m, i) => {
        const isPast = i === 0;
        const hlTrophy = (hlAllTrophies || (hlPastOnly && isPast)) && !frozen;
        return (
          <React.Fragment key={m.variant}>
            {/* pedestal */}
            <div className="absolute" aria-hidden style={{ left: `${pctX(POS_X[i])}%`, top: `${pctY(304)}%`, width: "16%", minWidth: 104, aspectRatio: "150 / 110", transform: "translate(-50%, -50%)", zIndex: 10, filter: "drop-shadow(0 4px 5px rgba(0,0,0,.12))" }}>
              <PedestalArt />
            </div>

            {/* wooden plaque with time label */}
            <div
              className="absolute"
              style={{
                left: `${pctX(POS_X[i])}%`,
                top: `${pctY(380)}%`,
                width: "12%",
                minWidth: 78,
                aspectRatio: "120 / 42",
                transform: "translate(-50%, -50%)",
                zIndex: 22,
                background: "#A9744F",
                border: "3px solid #7A5236",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 3px 4px rgba(0,0,0,.18)",
                animation: hlPlaques ? `l478-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <span className="text-xs font-black text-[#FFF3DC]" dir={fa ? "rtl" : "ltr"}>
                {fa ? m.labelFa : m.labelEn}
              </span>
            </div>

            {/* clickable trophy */}
            <div
              className="absolute"
              role="button"
              aria-label={fa ? m.ariaFa : m.ariaEn}
              onClick={() => tapTrophy(i)}
              style={{
                left: `${pctX(POS_X[i])}%`,
                top: `${pctY(185)}%`,
                width: "12.5%",
                minWidth: 84,
                aspectRatio: "120 / 140",
                transform: stamp && isPast ? "translate(-50%, calc(-50% - 14px))" : "translate(-50%, -50%)",
                transition: "transform .5s ease",
                zIndex: 20,
                cursor: frozen ? "default" : "pointer",
                animation: shakeIdx === i ? "l478-shake .5s ease" : hlTrophy ? `l478-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                filter: frozen && isPast ? "drop-shadow(0 0 10px rgba(255,209,84,.85))" : "drop-shadow(0 4px 6px rgba(0,0,0,.16))",
              }}
            >
              <div style={{ width: "100%", height: "100%", animation: hlTrophy ? `l478-pulse 1.1s ease-in-out ${hintPulse}` : undefined }}>
                <TrophyArt variant={m.variant} />
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* «اصیل!» stamp chip on the authentic trophy */}
      {stamp && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(268)}%`, top: `${pctY(142)}%`, transform: "translate(-50%, -50%) rotate(-12deg)", zIndex: 32, background: "#E8654F", color: "#FFFFFF", border: "3px solid #A8422F", borderRadius: 999, padding: "3px 12px", animation: "pop-in .4s ease both", whiteSpace: "nowrap", boxShadow: "0 3px 6px rgba(0,0,0,.2)" }} role="status">
          <span className="text-xs font-black" dir={fa ? "rtl" : "ltr"}>
            {fa ? "اصیل!" : "Authentic!"}
          </span>
        </div>
      )}

      {/* sparkle burst around the authentic trophy (live win only) */}
      {celebrate && !solved &&
        BURST_OFFS.map(([dx, dy], bi) => (
          <svg key={`sb${bi}`} viewBox="0 0 16 16" className="pointer-events-none absolute" style={{ left: `${pctX(220 + dx)}%`, top: `${pctY(185 + dy)}%`, width: "3%", minWidth: 18, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: `l478-burst .8s ease-out ${bi * 0.06}s forwards` }} aria-hidden>
            <path d={star(8, 8, 7)} fill="#FFD154" stroke="#D9A32A" strokeWidth="1" />
          </svg>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "نسخه‌ای را انتخاب کردم که آثار فرسودگی متناسب با سن آن داشت؛ نسخهٔ اصلی پیدا شد."
              : "I picked the version whose wear matched its age; the authentic original was found."
            : fa
              ? "سه نسخه از یک شیء در سه زمان وجود دارند؛ نسخهٔ اصلی کدام است؟"
              : "Three versions of one object exist across three times; which is the original?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "نسخهٔ اصیل پیدا شد!" : "The authentic original found!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
