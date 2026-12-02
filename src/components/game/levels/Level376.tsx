"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 376 — The Cloud Ladder. DOCX: «پری می‌خواهد ماه را لمس کند.»   */
/* راه‌حل: «ابرها را روی هم قرار بده تا سکوی پرواز ساخته شود.» Night   */
/* sky (deep indigo-purple): a big crescent moon with a cute sleeping  */
/* face hangs top-right, a tiny fairy hovers mid-height, three fluffy  */
/* clouds are scattered near the bottom (all draggable) and a dashed   */
/* stacking column waits below the fairy. Drag a cloud onto the column */
/* (overElement pad 26) → it snaps into the next slot (bottom, middle, */
/* top — drop order, any cloud works), chime + pop, progress n/3, the  */
/* cloud becomes non-draggable. When all three stack up the fairy hops */
/* cloud-to-cloud to the moon, the moon opens its eyes and smiles with */
/* a sparkle rain → win banner. Misses spring back with a soft click.  */
/* cloudRefs uses an ARRAY of refs and is ALWAYS read as               */
/* cloudRefs.current[i]. hintPulse glows the unstacked clouds first,   */
/* then the stack column.                                              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const FAIRY_BASE = { x: 330, y: 240 };
const SLOTS = [
  { x: 560, y: 398 },
  { x: 560, y: 340 },
  { x: 560, y: 282 },
];
const MOON_TOUCH = { x: 648, y: 166 };

const CLOUDS = [
  { x: 140, y: 390, fa: "ابر اول", en: "first cloud" },
  { x: 320, y: 412, fa: "ابر دوم", en: "second cloud" },
  { x: 232, y: 316, fa: "ابر سوم", en: "third cloud" },
];

const STARS = [
  { x: 90, y: 70 },
  { x: 200, y: 130 },
  { x: 300, y: 60 },
  { x: 450, y: 100 },
  { x: 560, y: 50 },
  { x: 640, y: 210 },
  { x: 800, y: 240 },
  { x: 120, y: 210 },
  { x: 860, y: 90 },
  { x: 400, y: 190 },
];

export default function Level376({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [stacked, setStacked] = useState<boolean[]>([false, false, false]);
  const [slotOf, setSlotOf] = useState<Array<number | null>>([null, null, null]);
  const [fairy, setFairy] = useState(FAIRY_BASE);
  const [hop, setHop] = useState(0);
  const [moonAwake, setMoonAwake] = useState(false);
  const [done, setDone] = useState(false);
  const cloudRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stackZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const stackedCount = stacked.filter(Boolean).length;
  const hlCloud = (i: number) => hintPulse > 0 && !stacked[i] && !done && !solved;
  const hlZone = hintPulse > 1 && stackedCount < 3 && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.sparkle(), 320));
    timers.current.push(setTimeout(() => sfx.cheer(), 820));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1320));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2050)
    );
  }

  function buildTower() {
    const hops: Array<{ x: number; y: number }> = [
      { x: SLOTS[0].x, y: SLOTS[0].y - 30 },
      { x: SLOTS[1].x, y: SLOTS[1].y - 30 },
      { x: SLOTS[2].x, y: SLOTS[2].y - 30 },
      MOON_TOUCH,
    ];
    hops.forEach((p, i) => {
      timers.current.push(
        setTimeout(() => {
          setFairy(p);
          setHop(i + 1);
          sfx.tick();
        }, 400 + i * 550)
      );
    });
    timers.current.push(
      setTimeout(() => {
        setMoonAwake(true);
        sfx.chime();
        sfx.sparkle();
      }, 400 + hops.length * 550)
    );
    timers.current.push(setTimeout(() => winSeq(), 400 + hops.length * 550 + 500));
  }

  function dropCloud(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current || stacked[i]) {
      api.reset();
      return;
    }
    const hit = overElement(cloudRefs.current[i], stackZoneRef, 26);
    api.reset();
    if (!hit) {
      sfx.click();
      return;
    }
    const slot = stacked.filter(Boolean).length;
    const next = [...stacked];
    next[i] = true;
    setStacked(next);
    setSlotOf((prev) => {
      const q = [...prev];
      q[i] = slot;
      return q;
    });
    sfx.chime();
    sfx.pop();
    const n = slot + 1;
    onProgress(n / 3);
    if (n === 3) buildTower();
  }

  const drag0 = useDragMove((_d, api) => dropCloud(0, api));
  const drag1 = useDragMove((_d, api) => dropCloud(1, api));
  const drag2 = useDragMove((_d, api) => dropCloud(2, api));
  const drags = [drag0, drag1, drag2];

  return (
    <Scene bg="linear-gradient(180deg,#191A3E 0%,#2C2656 55%,#43336A 100%)">
      <style>{`@keyframes l376-ripple { 0% { transform: scale(.55); opacity: .85; } 100% { transform: scale(1.7); opacity: 0; } }`}</style>

      {/* twinkling stars */}
      {STARS.map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: i % 3 === 0 ? "1.5%" : "1%", opacity: 0.75, zIndex: 2, animation: `breathe ${1.2 + (i % 4) * 0.3}s ${i * 0.15}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#E8DFFB" />
        </svg>
      ))}

      {/* night sky scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <mask id="l376-mooncut">
              <circle cx="700" cy="118" r="66" fill="white" />
              <circle cx="726" cy="98" r="55" fill="black" />
            </mask>
          </defs>

          {/* faint distant clouds */}
          <ellipse cx="120" cy="330" rx="90" ry="16" fill="#4A3E7E" opacity="0.4" />
          <ellipse cx="790" cy="330" rx="80" ry="14" fill="#4A3E7E" opacity="0.4" />

          {/* moon glow */}
          <circle cx="700" cy="118" r="82" fill="#FFE082" opacity={moonAwake ? 0.22 : 0.1} style={{ animation: "breathe 1.8s ease-in-out infinite", transition: "opacity .6s ease" }} />
          {/* crescent moon */}
          <circle cx="700" cy="118" r="66" fill="#FFF3C4" mask="url(#l376-mooncut)" />
          {/* sleeping / awake face on the thick crescent part */}
          {!moonAwake ? (
            <g>
              <path d="M 650 122 q 5 6 10 0" stroke="#8D6E63" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d="M 668 128 q 5 6 10 0" stroke="#8D6E63" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d="M 656 140 q 7 6 14 0" stroke="#8D6E63" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <circle cx="648" cy="136" r="3" fill="#F8BBD0" opacity="0.7" />
              <circle cx="674" cy="142" r="3" fill="#F8BBD0" opacity="0.7" />
              <text x="728" y="68" fontSize="16" fontWeight="900" fill="#B3A1E8" transform="rotate(14 728 68)">
                z
              </text>
              <text x="741" y="52" fontSize="11" fontWeight="900" fill="#B3A1E8" opacity="0.8" transform="rotate(14 741 52)">
                z
              </text>
            </g>
          ) : (
            <g>
              <circle cx="655" cy="123" r="5.5" fill="#FFFFFF" stroke="#8D6E63" strokeWidth="2" />
              <circle cx="673" cy="129" r="5.5" fill="#FFFFFF" stroke="#8D6E63" strokeWidth="2" />
              <circle cx="656" cy="124" r="2.4" fill="#37474F" />
              <circle cx="674" cy="130" r="2.4" fill="#37474F" />
              <path d="M 652 141 Q 663 151 674 141" stroke="#8D6E63" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="646" cy="136" r="3.4" fill="#F8BBD0" opacity="0.8" />
              <circle cx="680" cy="142" r="3.4" fill="#F8BBD0" opacity="0.8" />
            </g>
          )}
          {/* awake glow rings */}
          {moonAwake &&
            [0, 1].map((k) => (
              <circle
                key={k}
                cx="700"
                cy="118"
                r="72"
                fill="none"
                stroke="#FFE082"
                strokeWidth="3.5"
                opacity="0.7"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l376-ripple 1.2s ${k * 0.4}s ease-out infinite` }}
              />
            ))}

          {/* dashed slot guides (hidden once filled) */}
          {SLOTS.map((s, k) =>
            stackedCount <= k ? (
              <ellipse key={k} cx={s.x} cy={s.y} rx="60" ry="24" fill="none" stroke="#FFD154" strokeWidth="2.5" strokeDasharray="6 8" opacity="0.28" />
            ) : null
          )}
        </svg>
      </div>

      {/* dashed stacking column drop zone */}
      <div
        ref={stackZoneRef}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(560)}%`,
          top: `${pctY(338)}%`,
          width: "14%",
          height: "31.5%",
          transform: "translate(-50%, -50%)",
          border: "3px dashed rgba(255,209,84,.5)",
          borderRadius: 30,
          background: "rgba(255,209,84,.05)",
          filter: hlZone ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
          zIndex: 4,
        }}
        aria-hidden
      />

      {/* the three draggable clouds — stacked ones snap into the column */}
      {CLOUDS.map((c, i) => {
        const slot = slotOf[i];
        const pos = stacked[i] && slot !== null ? SLOTS[slot] : c;
        const d = drags[i];
        return (
          <div
            key={i}
            ref={(el) => {
              cloudRefs.current[i] = el;
            }}
            {...(stacked[i] || solved || done ? {} : d.bind)}
            className="absolute"
            style={{
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "13%",
              zIndex: d.dragging ? 50 : stacked[i] ? 12 : 8,
              transform: `translate(-50%, -50%) translate(${stacked[i] ? 0 : d.x}px, ${stacked[i] ? 0 : d.y}px)`,
              transition: d.dragging ? "none" : "left .4s ease, top .4s ease, transform .4s cubic-bezier(.3,1.4,.5,1)",
              pointerEvents: stacked[i] ? "none" : undefined,
              touchAction: "none",
            }}
          >
            <button
              type="button"
              aria-label={fa ? c.fa : c.en}
              disabled={solved || done || stacked[i]}
              className="block w-full rounded-full border-none bg-transparent p-0"
              style={{ cursor: d.dragging ? "grabbing" : stacked[i] ? "default" : "grab", filter: hlCloud(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
            >
              <CloudArt />
            </button>
          </div>
        );
      })}

      {/* the little fairy (hops cloud-to-cloud once the tower is built) */}
      <div
        className="absolute"
        style={{
          left: `${pctX(fairy.x)}%`,
          top: `${pctY(fairy.y)}%`,
          width: "8.5%",
          zIndex: 16,
          transform: "translate(-50%, -50%)",
          transition: "left .55s cubic-bezier(.4,1.2,.6,1), top .55s cubic-bezier(.4,1.2,.6,1)",
          pointerEvents: "none",
        }}
      >
        <div key={hop} style={{ animation: hop > 0 ? "bob .55s ease-in-out" : undefined }}>
          <FairyArt />
        </div>
      </div>

      {/* sparkle rain once the moon wakes */}
      {moonAwake &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <svg key={i} viewBox="0 0 14 14" className="pointer-events-none absolute z-30" style={{ left: `${28 + i * 9}%`, top: "12%", width: "1.9%", animation: `confetti-fall 1.6s ${i * 0.18}s ease-in forwards` }} aria-hidden>
            <path d="M7 0 L8.6 4.4 L14 7 L8.6 9.6 L7 14 L5.4 9.6 L0 7 L5.4 4.4 Z" fill={["#FFE082", "#B3E5FC", "#F8BBD0", "#7FCB8F", "#FFE082", "#E8DFFB"][i]} />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#DCD2F5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "پری ماه را لمس کرد!"
              : "The fairy touched the moon!"
            : moonAwake
              ? fa
                ? "ماه بیدار شد و لبخند می‌زند!"
                : "The moon woke up and smiles!"
              : stackedCount === 3
                ? fa
                  ? "برج ابر آماده است؛ پری به سوی ماه می‌پرد!"
                  : "The cloud tower is ready; the fairy leaps moonward!"
                : stackedCount === 2
                  ? fa
                    ? "فقط یک ابر مانده! آن را هم روی بقیه بگذار."
                    : "Just one cloud left! Stack it on top."
                  : stackedCount === 1
                    ? fa
                      ? "عالی! یک ابر دیگر روی هم بچین."
                      : "Great! Stack one more cloud."
                    : fa
                      ? "پری می‌خواهد ماه را لمس کند! ابرها را روی هم بچین تا سکوی پرواز ساخته شود."
                      : "The fairy wants to touch the moon! Stack the clouds to build a way up."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پری ماه را لمس کرد! 🌙✨" : "The fairy touched the moon! 🌙✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#FFD154", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* fluffy cloud with a sleepy-cute face */
function CloudArt() {
  return (
    <svg viewBox="0 0 130 74" className="block w-full" style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))" }} aria-hidden>
      <path d="M 20 58 Q 6 58 6 45 Q 6 33 20 32 Q 22 18 40 16 Q 54 8 68 16 Q 86 10 96 24 Q 118 22 121 40 Q 123 58 104 58 Z" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 30 26 Q 40 16 54 18" stroke="#FFFFFF" strokeWidth="3" opacity="0.8" fill="none" strokeLinecap="round" />
      <circle cx="52" cy="36" r="2.6" fill="#546E7A" />
      <circle cx="70" cy="36" r="2.6" fill="#546E7A" />
      <path d="M 55 43 Q 61 48 67 43" stroke="#546E7A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="42" r="3" fill="#F8BBD0" opacity="0.7" />
      <circle cx="76" cy="42" r="3" fill="#F8BBD0" opacity="0.7" />
    </svg>
  );
}

/* tiny fairy with wings and sparkles */
function FairyArt() {
  return (
    <svg viewBox="0 0 90 100" className="block w-full" style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }} aria-hidden>
      <ellipse cx="30" cy="44" rx="15" ry="23" fill="#B3E5FC" opacity="0.85" stroke="#81D4FA" strokeWidth="2.5" transform="rotate(-22 30 44)" />
      <ellipse cx="60" cy="44" rx="15" ry="23" fill="#B3E5FC" opacity="0.85" stroke="#81D4FA" strokeWidth="2.5" transform="rotate(22 60 44)" />
      <line x1="36" y1="54" x2="27" y2="46" stroke="#FFE0B2" strokeWidth="4" strokeLinecap="round" />
      <line x1="54" y1="54" x2="63" y2="46" stroke="#FFE0B2" strokeWidth="4" strokeLinecap="round" />
      <path d="M 34 52 Q 45 34 56 52 L 51 74 Q 45 80 39 74 Z" fill="#F48FB1" stroke="#C2185B" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="45" cy="88" r="3" fill="#FFE0B2" />
      <circle cx="45" cy="24" r="13" fill="#FFE0B2" stroke="#E8B98C" strokeWidth="2.5" />
      <path d="M 32 20 Q 45 6 58 20 Q 45 14 32 20 Z" fill="#6D4C41" />
      <circle cx="45" cy="9" r="6" fill="#6D4C41" />
      <circle cx="40" cy="25" r="2" fill="#37474F" />
      <circle cx="50" cy="25" r="2" fill="#37474F" />
      <path d="M 41 31 Q 45 35 49 31" stroke="#37474F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="36" cy="29" r="2.4" fill="#F8BBD0" opacity="0.8" />
      <circle cx="54" cy="29" r="2.4" fill="#F8BBD0" opacity="0.8" />
      <path d="M 70 16 l 1.6 4 4 0.6 -2.9 2.7 0.8 4 -3.5 -2.1 -3.5 2.1 0.8 -4 -2.9 -2.7 4 -0.6 Z" fill="#FFE082" />
      <path d="M 16 62 l 1.4 3.4 3.4 0.5 -2.5 2.3 0.7 3.4 -3 -1.8 -3 1.8 0.7 -3.4 -2.5 -2.3 3.4 -0.5 Z" fill="#FFE082" opacity="0.85" />
    </svg>
  );
}
