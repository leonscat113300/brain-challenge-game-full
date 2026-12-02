"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 350 — The Galactic Gate. DOCX: «دروازه کهکشانی را فعال کن!» /  */
/* راه‌حل: «چهار نماد خورشید، ماه، ستاره و سیاره را طبق ترتیب حک‌شده     */
/* روی دروازه قرار بده.» (چندمرحله‌ای) A grand stone gate stands        */
/* center-right; the carved sequence SUN → MOON → STAR → PLANET is      */
/* engraved (chisel-style) into the lintel above it. Four numbered      */
/* empty slots (badges 1–4, language-neutral) sit at gate center,       */
/* visually ordered 1→4 LEFT to RIGHT in BOTH languages (absolute      */
/* percent coordinates make RTL irrelevant). A 2x2 tray below-left      */
/* holds four golden medallions SHUFFLED: star, sun, planet, moon.      */
/* The kid drags each medallion (useDragMove) onto a slot; on drop the  */
/* slot's required symbol is validated INSTANTLY: match → medallion     */
/* locks in (click sfx + green glow), mismatch → it flies back to the   */
/* tray + mistake + the slot shakes. Dropping nowhere → gentle return.  */
/* All four locked → a swirling portal activates inside the arch (rot-  */
/* ating dashed rings + sparkles) → win. Progress = locked/4; hintPulse */
/* targets the engraved lintel. Differs from L333 (pattern-tape         */
/* completion by TAPPING glyphs) and L302 (two-step rescue drags):      */
/* four-token physical slotting with per-slot instant validation.       */
/* ------------------------------------------------------------------ */

type Sym = "sun" | "moon" | "star" | "planet";

/* required symbol per slot, in engraved order (slots 1→4) */
const ORDER: Sym[] = ["sun", "moon", "star", "planet"];
const SLOTS_X = [585, 635, 685, 735];
const SLOT_Y = 300;
const SLOT = 48;

/* tray medallions, shuffled on purpose */
const MEDS: Array<{ id: Sym; x: number; y: number; name: { fa: string; en: string } }> = [
  { id: "star", x: 150, y: 300, name: { fa: "مدال ستاره", en: "star medallion" } },
  { id: "sun", x: 255, y: 300, name: { fa: "مدال خورشید", en: "sun medallion" } },
  { id: "planet", x: 150, y: 402, name: { fa: "مدال سیاره", en: "planet medallion" } },
  { id: "moon", x: 255, y: 402, name: { fa: "مدال ماه", en: "moon medallion" } },
];

const PORTAL_RINGS: Array<{ r: number; c: string; dur: number }> = [
  { r: 46, c: "#4DD0E1", dur: 3.2 },
  { r: 32, c: "#FFD154", dur: 4.1 },
  { r: 18, c: "#F48FB1", dur: 2.6 },
];

const PORTAL_STARS: Array<[number, number]> = [
  [578, 214],
  [640, 196],
  [702, 214],
  [588, 392],
  [694, 392],
];

export default function Level350({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [locked, setLocked] = useState<Array<Sym | null>>([null, null, null, null]);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);
  const [portalOn, setPortalOn] = useState(false);
  const [done, setDone] = useState(false);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const medRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const lockedCount = locked.filter(Boolean).length;
  const hlLintel = hintPulse > 0 && lockedCount < 4 && !done && !solved;

  function dropMed(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const m = MEDS[i];
    if (locked.includes(m.id)) {
      api.reset();
      return;
    }
    let target = -1;
    for (let si = 0; si < 4; si++) {
      if (overElement(medRefs.current[i], slotRefs.current[si], 10)) {
        target = si;
        break;
      }
    }
    if (target < 0) {
      /* dropped nowhere near a slot → gentle return, no mistake */
      sfx.whoosh();
      api.reset();
      return;
    }
    if (ORDER[target] === m.id) {
      sfx.click();
      const next: Array<Sym | null> = [...locked];
      next[target] = m.id;
      setLocked(next);
      const n = next.filter(Boolean).length;
      if (n === 4) {
        doneRef.current = true;
        onProgress(1);
        setPortalOn(true);
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.sparkle(), 350));
        timers.current.push(setTimeout(() => sfx.fanfare(), 950));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1300)
        );
      } else {
        onProgress(n / 4);
      }
    } else {
      sfx.fail();
      onMistake({
        fa: "جای این مدال این‌جا نیست؛ ترتیب حک‌شده را بخوان!",
        en: "This medallion doesn't belong here; read the engraved order!",
      });
      setShakeSlot(target);
      timers.current.push(setTimeout(() => setShakeSlot(null), 500));
      api.reset();
    }
  }

  const medDrags = [
    useDragMove((_, api) => dropMed(0, api)),
    useDragMove((_, api) => dropMed(1, api)),
    useDragMove((_, api) => dropMed(2, api)),
    useDragMove((_, api) => dropMed(3, api)),
  ];

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      {/* twinkling stars */}
      {[
        { l: "4%", t: "10%" },
        { l: "20%", t: "6%" },
        { l: "38%", t: "14%" },
        { l: "55%", t: "7%" },
        { l: "90%", t: "10%" },
        { l: "94%", t: "30%" },
        { l: "6%", t: "34%" },
        { l: "48%", t: "40%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="portalGrad" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#B39DDB" />
              <stop offset="55%" stopColor="#7E57C2" />
              <stop offset="100%" stopColor="#311B92" />
            </radialGradient>
          </defs>

          {/* dark opening behind the slots */}
          <path d="M 555 422 L 555 240 Q 555 170 640 170 Q 725 170 725 240 L 725 422 Z" fill="#0E1430" stroke="#2C3552" strokeWidth="5" />

          {/* portal swirl once all four medallions are locked */}
          {portalOn && (
            <g>
              <path d="M 555 422 L 555 240 Q 555 170 640 170 Q 725 170 725 240 L 725 422 Z" fill="url(#portalGrad)" opacity="0.95" style={{ animation: "pop-in .5s ease both" }} />
              {PORTAL_RINGS.map((p, i) => (
                <circle key={i} cx="640" cy="300" r={p.r} fill="none" stroke={p.c} strokeWidth="5" strokeDasharray="14 10" opacity="0.9">
                  <animateTransform attributeName="transform" attributeType="XML" type="rotate" from="0 640 300" to="360 640 300" dur={`${p.dur}s`} repeatCount="indefinite" />
                </circle>
              ))}
              {PORTAL_STARS.map(([x, y], i) => (
                <path key={`ps-${i}`} d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="#FFE082" transform={`translate(${x} ${y})`} style={{ animation: `star-pop .5s ${i * 0.12}s ease both` }} />
              ))}
            </g>
          )}

          {/* gate pillars */}
          <rect x="500" y="150" width="55" height="272" rx="10" fill="#46537A" stroke="#2C3552" strokeWidth="5" />
          <rect x="725" y="150" width="55" height="272" rx="10" fill="#46537A" stroke="#2C3552" strokeWidth="5" />
          <path d="M 508 220 h 39 M 508 280 h 39 M 508 340 h 39" stroke="#2C3552" strokeWidth="3.5" opacity="0.6" />
          <path d="M 733 220 h 39 M 733 280 h 39 M 733 340 h 39" stroke="#2C3552" strokeWidth="3.5" opacity="0.6" />

          {/* arch band */}
          <path d="M 500 175 Q 500 95 640 95 Q 780 95 780 175 L 780 208 Q 780 130 640 130 Q 500 130 500 208 Z" fill="#46537A" stroke="#2C3552" strokeWidth="5" />

          {/* keystone with a cute stone face */}
          <g transform="translate(640 112)">
            <circle r="15" fill="#52618D" stroke="#2C3552" strokeWidth="4" />
            <circle cx="-4.5" cy="-2" r="2.2" fill="#1B2440" />
            <circle cx="4.5" cy="-2" r="2.2" fill="#1B2440" />
            <path d="M -4 4 q 4 4 8 0" fill="none" stroke="#1B2440" strokeWidth="2.6" strokeLinecap="round" />
          </g>

          {/* lintel with the engraved sequence: sun, moon, star, planet */}
          <g style={{ filter: hlLintel ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <rect x="488" y="36" width="304" height="60" rx="12" fill="#52618D" stroke="#2C3552" strokeWidth="5" />
            {ORDER.map((k, i) => (
              <Engrave key={k} kind={k} x={565 + i * 50} y={66} />
            ))}
          </g>

          {/* medallion tray */}
          <g>
            <rect x="88" y="240" width="240" height="210" rx="24" fill="#111C38" opacity="0.85" stroke="#3E4F7E" strokeWidth="4" strokeDasharray="12 9" />
            <text x="208" y="268" textAnchor="middle" fontSize="19" fontWeight="900" fill="#8FA6D9">
              {fa ? "مدال‌ها" : "MEDALLIONS"}
            </text>
          </g>
        </svg>
      </div>

      {/* four numbered slots — visually ordered 1→4 left-to-right in both languages */}
      {[0, 1, 2, 3].map((si) => {
        const sym = locked[si];
        return (
          <div
            key={si}
            ref={(el) => {
              slotRefs.current[si] = el;
            }}
            className="absolute"
            aria-hidden
            style={{
              left: `${(SLOTS_X[si] / 900) * 96 + 2}%`,
              top: `${(SLOT_Y / 460) * 82 + 2}%`,
              width: `${(SLOT / 900) * 96}%`,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
            }}
          >
            <div
              className="relative h-full w-full rounded-xl"
              style={{
                border: sym ? "3px solid #7FCB8F" : "2.5px dashed #8FA6D9",
                background: sym ? "rgba(127,203,143,0.2)" : "rgba(255,255,255,0.08)",
                boxShadow: sym ? "0 0 16px rgba(127,203,143,0.85)" : undefined,
                animation: shakeSlot === si ? "shake-hard .45s ease-in-out" : undefined,
              }}
            >
              {!sym && (
                <span className="absolute flex items-center justify-center rounded-full font-black" style={{ left: "50%", top: -11, transform: "translateX(-50%)", width: 22, height: 22, background: "#26343B", border: "2px solid #C9A227", color: "#FFD154", fontSize: 11 }}>
                  {si + 1}
                </span>
              )}
              {sym && (
                <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full" aria-hidden>
                  <g style={{ animation: "pop-in .3s ease both" }}>
                    <TokenArt kind={sym} />
                  </g>
                </svg>
              )}
            </div>
          </div>
        );
      })}

      {/* draggable medallions (HTML wrappers over the SVG field) */}
      {MEDS.map((m, i) => {
        const d = medDrags[i];
        if (locked.includes(m.id)) return null;
        return (
          <div
            key={m.id}
            ref={(el) => {
              medRefs.current[i] = el;
            }}
            {...(solved || done ? {} : d.bind)}
            className="absolute"
            style={{
              left: `${(m.x / 900) * 96 + 2}%`,
              top: `${(m.y / 460) * 82 + 2}%`,
              width: "7.6%",
              minWidth: 44,
              aspectRatio: "1 / 1",
              transform: `translate(${d.x}px, ${d.y}px) translate(-50%, -50%)`,
              transition: d.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              zIndex: d.dragging ? 35 : 20,
            }}
          >
            <button type="button" aria-label={fa ? m.name.fa : m.name.en} disabled={solved || done} className="block h-full w-full rounded-full border-none bg-transparent p-0" style={{ cursor: d.dragging ? "grabbing" : "grab" }}>
              <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
                <g style={{ animation: "bob 2.4s ease-in-out infinite alternate" }}>
                  <TokenArt kind={m.id} />
                </g>
              </svg>
            </button>
          </div>
        );
      })}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: lockedCount === 4 ? "#7FCB8F" : "#2A3A55", color: lockedCount === 4 ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `مدال‌های قفل‌شده: ${lockedCount}/4` : `Medallions locked: ${lockedCount}/4`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "دروازهٔ کهکشانی فعال شد!"
              : "The galactic gate is active!"
            : fa
              ? "مدال‌ها را به ترتیب حک‌شدهٔ روی سنگ، در جایگاه‌های شماره‌دار بگذار."
              : "Place the medallions into the numbered slots in the order carved on the stone."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "دروازه باز شد! 🌀" : "The gate is open! 🌀"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B39DDB", "#4DD0E1", "#FFE082"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* engraved (chisel-look) glyph on the lintel: light offset copy under a dark one */
function Engrave({ kind, x, y }: { kind: Sym; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform="translate(0 2.5)">{engraveShape(kind, "#7284B8", "#7284B8")}</g>
      {engraveShape(kind, "#2A3352", "#2A3352")}
    </g>
  );
}

function engraveShape(kind: Sym, fill: string, stroke: string): React.ReactNode {
  switch (kind) {
    case "sun":
      return (
        <g fill={fill}>
          <circle r="9" />
          <path d="M0 -16 L3.5 -8 L-3.5 -8 Z" />
          <path d="M0 16 L3.5 8 L-3.5 8 Z" />
          <path d="M-16 0 L-8 -3.5 L-8 3.5 Z" />
          <path d="M16 0 L8 -3.5 L8 3.5 Z" />
        </g>
      );
    case "moon":
      return <path d="M 4.5 -11 A 11.5 11.5 0 1 0 4.5 11 A 8.5 8.5 0 1 1 4.5 -11 Z" fill={fill} />;
    case "star":
      return <path d="M0 -13 L3.8 -4.4 L13 -3.8 L6 2.6 L8.2 12 L0 7 L-8.2 12 L-6 2.6 L-13 -3.8 L-3.8 -4.4 Z" fill={fill} />;
    case "planet":
      return (
        <g>
          <circle r="8.5" fill={fill} />
          <ellipse rx="14" ry="4.6" fill="none" stroke={stroke} strokeWidth="3" transform="rotate(-20)" />
        </g>
      );
    default:
      return null;
  }
}

/* golden medallion token with its symbol + cute face */
function TokenArt({ kind }: { kind: Sym }) {
  return (
    <g transform="translate(40 40)">
      <circle r="34" fill="#FFE082" stroke="#C9A227" strokeWidth="5" />
      <circle r="26" fill="#FFF3C4" opacity="0.85" />
      {kind === "sun" && (
        <g>
          <circle r="12" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="0" y1="-15" x2="0" y2="-21" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" transform={`rotate(${a})`} />
          ))}
        </g>
      )}
      {kind === "moon" && <path d="M 8 -15 A 15.5 15.5 0 1 0 8 15 A 11.5 11.5 0 1 1 8 -15 Z" fill="#B0BEC5" stroke="#78909C" strokeWidth="3" transform="translate(-3 0)" />}
      {kind === "star" && <path d="M0 -14 L4 -5 L14 -4 L6.6 2.8 L9 12.4 L0 7.4 L-9 12.4 L-6.6 2.8 L-14 -4 L-4 -5 Z" fill="#FFB74D" stroke="#C98820" strokeWidth="3" />}
      {kind === "planet" && (
        <g>
          <circle r="11" fill="#4DB6AC" stroke="#00796B" strokeWidth="3" />
          <ellipse rx="19" ry="6" fill="none" stroke="#26A69A" strokeWidth="4" transform="rotate(-18)" />
        </g>
      )}
      {/* cute face */}
      <circle cx="-8" cy="18" r="2.8" fill="#5D4037" />
      <circle cx="8" cy="18" r="2.8" fill="#5D4037" />
      <path d="M -5 23 q 5 5 10 0" fill="none" stroke="#5D4037" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}
