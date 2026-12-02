"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 473 — Wandering Meteors («شهاب‌سنگ‌های سرگردان») — World 50.   */
/* DOCX question: «سفینه باید از میان شهاب‌سنگ‌ها عبور کند.» /           */
/* "The spaceship must pass through the meteor field."                  */
/* DOCX solution: «شهاب‌سنگ‌ها را با کشیدن به مسیرهای خالی هدایت کن.»    */
/* / "Guide the meteors by dragging them into the empty lanes."         */
/* Mechanic: Meteor-Lane Redirect Drag (medium).                        */
/* SCENE: soft space tint #EFEAF6; cute rocket at LEFT (130,230) with   */
/* a happy face + exhaust puffs; dashed shipping lane band across       */
/* y≈230 (x 240..760); three sleepy meteors (9%/8%/8.5%) block the      */
/* lane at (330,230)/(480,230)/(630,230); six dashed empty slots at     */
/* y≈130 and y≈330 (same x's).                                          */
/* INTERACTION: each meteor is draggable (useDragMove per item); on     */
/* release over an empty slot (overElement pad 30) → snaps into the     */
/* slot center, slot occupies + hides its dashed outline, sfx.pop,      */
/* onProgress(moved/3). Dropped on an occupied slot → gentle bounce     */
/* back (NO mistake); dropped elsewhere → animated snap-back. At 3/3    */
/* the path arrow glows, the ship flies across the lane (~1.4s), badge  */
/* «راه باز شد!» / "Path cleared!" → win sequence.                      */
/* MISTAKE: tapping the ship before cleared → throttled toast           */
/* «راه هنوز بسته است؛ شهاب‌سنگ‌ها را جابه‌جا کن!».                       */
/* hintPulse: 1→glow the 3 meteors · 2→glow the 6 empty slots ·         */
/* 3→glow meteors + slots together.                                     */
/* KEY LAYOUT: ship (130,230) · meteors (330/480/630,230) · slots       */
/* (330/480/630, 130 & 330).                                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const SLOTS: [number, number][] = [
  [330, 130],
  [480, 130],
  [630, 130],
  [330, 330],
  [480, 330],
  [630, 330],
];
const HOME: [number, number][] = [
  [330, 230],
  [480, 230],
  [630, 230],
];
const MET_W = ["9%", "8%", "8.5%"];
const MET_HUES: [string, string][] = [
  ["#E09A6E", "#B56A44"],
  ["#D9A06B", "#A9703F"],
  ["#CE8B5E", "#9E5C36"],
];

/* sleepy rocky meteor with a cute face + floating zZ */
function MeteorArt({ hue, dark }: { hue: string; dark: string }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="52" r="40" fill={hue} stroke={dark} strokeWidth="5" />
      <circle cx="34" cy="34" r="7" fill={dark} opacity="0.32" />
      <circle cx="68" cy="62" r="9" fill={dark} opacity="0.28" />
      <circle cx="58" cy="32" r="4.5" fill={dark} opacity="0.3" />
      <path d="M 24 30 Q 32 20 46 17" stroke="#FFFFFF" strokeWidth="4.5" fill="none" strokeLinecap="round" opacity="0.5" />
      <path d="M 36 50 Q 41 56 46 50" stroke="#4A2C22" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M 56 50 Q 61 56 66 50" stroke="#4A2C22" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <ellipse cx="51" cy="64" rx="4" ry="5" fill="#7A4230" opacity="0.85" />
      <circle cx="30" cy="58" r="3.5" fill="#F48FB1" opacity="0.5" />
      <circle cx="72" cy="58" r="3.5" fill="#F48FB1" opacity="0.5" />
      <path d="M 74 20 L 82 20 L 74 28 L 82 28" stroke="#8A5A38" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <path d="M 86 34 L 91 34 L 86 39 L 91 39" stroke="#8A5A38" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
    </svg>
  );
}

/* dashed lane slot; hides its dashed outline once occupied */
function SlotArt({ occupied }: { occupied: boolean }) {
  return (
    <svg viewBox="0 0 110 84" className="block h-full w-full" aria-hidden>
      <rect x="8" y="10" width="94" height="64" rx="18" fill="#FFD154" opacity={occupied ? 0.3 : 0.08} style={{ transition: "opacity .35s ease" }} />
      {occupied ? (
        <rect x="8" y="10" width="94" height="64" rx="18" fill="none" stroke="#E8A832" strokeWidth="3" opacity="0.35" />
      ) : (
        <>
          <rect x="8" y="10" width="94" height="64" rx="18" fill="none" stroke="#E8A832" strokeWidth="3.5" strokeDasharray="9 7" opacity="0.85" />
          <path d="M 18 42 L 30 42 M 26 38 L 30 42 L 26 46" fill="none" stroke="#E8A832" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
          <path d="M 92 42 L 80 42 M 84 38 L 80 42 L 84 46" fill="none" stroke="#E8A832" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        </>
      )}
    </svg>
  );
}

/* cute rocket facing right (nose → lane) with boosting flame */
function RocketArt({ flying }: { flying: boolean }) {
  return (
    <svg viewBox="0 0 130 110" className="block h-full w-full" aria-hidden>
      <path
        d="M 30 55 Q 14 46 2 55 Q 14 64 30 55 Z"
        fill="#FFD154"
        stroke="#E8A832"
        strokeWidth="3"
        style={{ animation: flying ? "l473-flame .3s ease-in-out infinite alternate" : "l473-flame 1.4s ease-in-out infinite alternate" }}
      />
      <path d="M 46 32 L 30 10 L 56 26 Z" fill="#F48FB1" stroke="#C25E7E" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 46 78 L 30 100 L 56 84 Z" fill="#F48FB1" stroke="#C25E7E" strokeWidth="4" strokeLinejoin="round" />
      <rect x="30" y="30" width="64" height="50" rx="25" fill="#FFFDF5" stroke="#B7A6D6" strokeWidth="5" />
      <path d="M 90 32 Q 126 55 90 78 Z" fill="#E8654F" stroke="#B54A38" strokeWidth="4.5" strokeLinejoin="round" />
      <line x1="62" y1="30" x2="62" y2="20" stroke="#B7A6D6" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="62" cy="17" r="3.5" fill="#E8654F" />
      <circle cx="60" cy="55" r="14" fill="#CDEEEA" stroke="#4DB6AC" strokeWidth="3.5" />
      <circle cx="55" cy="52" r="2.8" fill="#1F5E58" />
      <circle cx="65" cy="52" r="2.8" fill="#1F5E58" />
      <path d="M 55 59 Q 60 63 65 59" fill="none" stroke="#1F5E58" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="42" cy="74" r="2" fill="#B7A6D6" />
      <circle cx="82" cy="42" r="2" fill="#B7A6D6" />
    </svg>
  );
}

export default function Level473({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [bases, setBases] = useState<[number, number][]>(() => (solved ? [SLOTS[0], SLOTS[1], SLOTS[2]] : [...HOME]));
  const [placed, setPlaced] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [occupied, setOccupied] = useState<boolean[]>(() => (solved ? [true, true, true, false, false, false] : [false, false, false, false, false, false]));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [bounce, setBounce] = useState<{ i: number; k: number } | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const metRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastWrongRef = useRef(0);
  const winRef = useRef(false);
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1350));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* drop logic — HARD RULE: array refs accessed via .current[i] */
  function endMeteor(i: number, everMoved: boolean, api: { reset: () => void }) {
    if (solved || winRef.current || placed[i] || !everMoved) {
      api.reset();
      return;
    }
    const el = metRefs.current[i];
    if (!el) {
      api.reset();
      return;
    }
    for (let j = 0; j < SLOTS.length; j++) {
      if (occupied[j]) continue;
      if (overElement(el, slotRefs.current[j], 30)) {
        const slot = SLOTS[j];
        setBases((b) => {
          const nb = [...b];
          nb[i] = [slot[0], slot[1]];
          return nb;
        });
        setOccupied((o) => {
          const no = [...o];
          no[j] = true;
          return no;
        });
        const np = [...placed];
        np[i] = true;
        setPlaced(np);
        sfx.pop();
        const count = np.filter(Boolean).length;
        onProgress(count / 3);
        if (count === 3) winSequence();
        api.reset();
        return;
      }
    }
    /* dropped on an occupied slot → gentle bounce back (no mistake);
       dropped elsewhere → plain animated snap-back */
    let overOccupied = false;
    for (let j = 0; j < SLOTS.length; j++) {
      if (occupied[j] && overElement(el, slotRefs.current[j], 30)) {
        overOccupied = true;
        break;
      }
    }
    api.reset();
    if (overOccupied) {
      setBounce((v) => ({ i, k: (v?.k ?? 0) + 1 }));
      timers.current.push(window.setTimeout(() => setBounce(null), 520));
    }
  }

  const dragA = useDragMove((d, api) => endMeteor(0, d.everMoved, api));
  const dragB = useDragMove((d, api) => endMeteor(1, d.everMoved, api));
  const dragC = useDragMove((d, api) => endMeteor(2, d.everMoved, api));
  const drags = [dragA, dragB, dragC];

  /* tapping the ship while the lane is still blocked = mistake */
  function tapShip() {
    if (solved || winRef.current) return;
    if (placed.filter(Boolean).length < 3) {
      wrong({ fa: "راه هنوز بسته است؛ شهاب‌سنگ‌ها را جابه‌جا کن!", en: "The path is still blocked; move the meteors!" });
    }
  }

  const frozen = solved || celebrate;
  const moved = placed.filter(Boolean).length;
  const flying = celebrate && !solved;
  const hlMet = !frozen && (hintPulse === 1 || hintPulse === 3);
  const hlSlot = !frozen && (hintPulse === 2 || hintPulse === 3);

  return (
    <Scene bg="#EFEAF6">
      <style>{`
        @keyframes l473-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); transform: scale(1); } 50% { filter: drop-shadow(0 0 10px #FFD154); transform: scale(1.05); } }
        @keyframes l473-glow { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.55)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l473-puff { 0% { transform: translate(0,0) scale(.6); opacity: .5; } 100% { transform: translate(-160%,0) scale(1.25); opacity: 0; } }
        @keyframes l473-flame { from { opacity: .45; } to { opacity: 1; } }
        @keyframes l473-fly { 0% { left: ${pctX(130)}%; } 100% { left: ${pctX(845)}%; } }
        @keyframes l473-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes l473-bounce { 0% { transform: scale(1); } 35% { transform: scale(1.14); } 70% { transform: scale(.95); } 100% { transform: scale(1); } }
        @keyframes l473-twinkle { from { opacity: .3; } to { opacity: .9; } }
      `}</style>

      {/* scenery: soft space backdrop + shipping lane */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6F2FB" stroke="#C9B8E8" strokeWidth="7" />
          {(
            [
              [210, 70, 5],
              [400, 55, 4],
              [560, 75, 6],
              [720, 60, 4],
              [820, 130, 5],
              [90, 340, 4],
              [120, 90, 4],
              [845, 300, 4],
              [270, 300, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#B7A6D6" style={{ animation: `l473-twinkle ${1.3 + (si % 3) * 0.4}s ease-in-out ${(si % 4) * 0.3}s infinite alternate` }} />
          ))}
          {/* tiny ringed planet doodle */}
          <g transform="translate(795 210)">
            <circle r="16" fill="#CE93D8" stroke="#A66BC0" strokeWidth="3.5" />
            <ellipse rx="26" ry="7" fill="none" stroke="#A66BC0" strokeWidth="3" transform="rotate(-18)" />
          </g>
          {/* main shipping lane band (dashed) */}
          <rect x="240" y="204" width="520" height="52" rx="26" fill="#E7DEF4" opacity="0.85" />
          <rect x="240" y="204" width="520" height="52" rx="26" fill="none" stroke="#C9B8E8" strokeWidth="3.5" strokeDasharray="12 9" />
          {/* faint guide lanes for the empty slots */}
          <line x1="255" y1="130" x2="705" y2="130" stroke="#C9B8E8" strokeWidth="3" strokeDasharray="8 8" opacity="0.7" />
          <line x1="255" y1="330" x2="705" y2="330" stroke="#C9B8E8" strokeWidth="3" strokeDasharray="8 8" opacity="0.7" />
          {/* connecting dotted guides from blocked lane to slots */}
          {[330, 480, 630].map((x, i) => (
            <g key={`gd${i}`} stroke="#D9CCEF" strokeWidth="2.5" strokeDasharray="3 6" opacity="0.8">
              <line x1={x} y1={205} x2={x} y2={162} />
              <line x1={x} y1={255} x2={x} y2={298} />
            </g>
          ))}
        </svg>
      </div>

      {/* counter chip */}
      <div className="absolute" style={{ left: "73%", top: "7.5%", zIndex: 15 }} aria-hidden>
        <div className="w-fit rounded-full border-[3px] border-[#C9B8E8] bg-[#FFFDF5] px-3 py-1 text-xs font-black text-[#5B4B7A]" dir={fa ? "rtl" : "ltr"} style={CAPTION_STYLE}>
          {fa ? `جابه‌جا شده: ${num(moved, lang)} از ${num(3, lang)}` : `Meteors moved: ${num(moved, lang)} / 3`}
        </div>
      </div>

      {/* six empty lane slots (drop targets) */}
      {SLOTS.map((s, j) => (
        <div
          key={`sl${j}`}
          ref={(el) => {
            slotRefs.current[j] = el; /* HARD RULE: .current[j] */
          }}
          className="absolute"
          aria-hidden
          style={{
            left: `${pctX(s[0])}%`,
            top: `${pctY(s[1])}%`,
            width: "11%",
            minWidth: 84,
            aspectRatio: "110 / 84",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            pointerEvents: "none",
          }}
        >
          <div style={{ width: "100%", height: "100%", animation: hlSlot && !occupied[j] ? `l473-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <SlotArt occupied={occupied[j]} />
          </div>
        </div>
      ))}

      {/* glowing path arrow once the lane is fully cleared */}
      {flying && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(240)}%`, top: `${pctY(230)}%`, width: "55.5%", aspectRatio: "520 / 60", transform: "translate(0, -50%)", zIndex: 18 }}>
          <svg viewBox="0 0 520 60" className="block h-full w-full" aria-hidden style={{ animation: "l473-glow 1.2s ease-in-out infinite" }}>
            <line x1="14" y1="30" x2="470" y2="30" stroke="#7CB56B" strokeWidth="8" strokeDasharray="18 12" strokeLinecap="round" />
            <path d="M 508 30 L 466 12 L 466 48 Z" fill="#7CB56B" />
          </svg>
        </div>
      )}

      {/* cute rocket ship (tap while blocked = mistake; flies on win) */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "سفینه" : "spaceship"}
        onClick={tapShip}
        style={{
          left: `${pctX(130)}%`,
          top: `${pctY(230)}%`,
          width: "13%",
          minWidth: 96,
          aspectRatio: "130 / 110",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: frozen ? "default" : "pointer",
          animation: flying ? "l473-fly 1.4s ease-in-out forwards" : undefined,
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: flying ? undefined : "l473-bob 3s ease-in-out infinite", position: "relative" }}>
          {[0, 1, 2].map((i) => (
            <div
              key={`pf${i}`}
              className="pointer-events-none absolute"
              style={{
                left: "-4%",
                top: `${36 + i * 13}%`,
                width: "15%",
                aspectRatio: "1 / 1",
                borderRadius: "50%",
                background: i % 2 ? "#D9CCEF" : "#C9B8E8",
                opacity: 0.55,
                animation: `l473-puff 1.7s ease-out ${i * 0.55}s infinite`,
              }}
            />
          ))}
          <RocketArt flying={flying} />
        </div>
      </div>

      {/* three draggable sleepy meteors */}
      {HOME.map((h, i) => {
        const d = drags[i];
        const dragging = d.dragging;
        return (
          <div
            key={`mt${i}`}
            className="absolute"
            ref={(el) => {
              metRefs.current[i] = el; /* HARD RULE: .current[i] */
            }}
            role="img"
            aria-label={fa ? `شهاب‌سنگ خواب‌آلود شماره ${num(i + 1, lang)}` : `sleepy meteor number ${i + 1}`}
            {...(frozen || placed[i] ? {} : d.bind)}
            style={{
              touchAction: "none",
              left: `${pctX(bases[i][0])}%`,
              top: `${pctY(bases[i][1])}%`,
              width: MET_W[i],
              minWidth: 66,
              aspectRatio: "1 / 1",
              transform: `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px))`,
              zIndex: dragging ? 30 : 20,
              cursor: frozen || placed[i] ? "default" : dragging ? "grabbing" : "grab",
              transition: dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease",
              filter: dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.16))",
            }}
          >
            <div
              key={bounce && bounce.i === i ? bounce.k : "s"}
              style={{
                width: "100%",
                height: "100%",
                animation:
                  bounce && bounce.i === i
                    ? "l473-bounce .45s ease"
                    : placed[i]
                      ? "l473-glow 1.6s ease-in-out infinite"
                      : hlMet && !dragging
                        ? `l473-hint 1.1s ease-in-out ${hintPulse}`
                        : undefined,
              }}
            >
              <MeteorArt hue={MET_HUES[i][0]} dark={MET_HUES[i][1]} />
            </div>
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
      <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5B4B7A]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "شهاب‌سنگ‌ها را با کشیدن به مسیرهای خالی هدایت کردم و راه برای سفینه باز شد."
              : "I guided the meteors into the empty lanes and the path opened for the ship."
            : fa
              ? "سفینه باید از میان شهاب‌سنگ‌ها عبور کند."
              : "The spaceship must pass through the meteor field."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راه باز شد!" : "Path cleared!"}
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
