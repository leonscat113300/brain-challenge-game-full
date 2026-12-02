"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 366 — The Floating Stone Bridge. DOCX: «اژدها از آب می‌ترسد؛  */
/* چگونه از رودخانه عبور کند؟» راه‌حل: «سنگ‌های شناور را روی رودخانه    */
/* مرتب کن تا پل ساخته شود.» (Drag) A cute teal dragon with folded     */
/* wings, a worried face and a fear-sweat drop stands on the LEFT      */
/* bank; a small castle gate with a lantern waits on the RIGHT bank.   */
/* Between them a horizontal blue river band with animated bobbing     */
/* wave lines holds THREE dashed outline slots, each a different       */
/* shape+color: ROUND (gray), HEXAGON (brown), OVAL (teal). Three      */
/* loose stones bob on the grass below at SHUFFLED spots (oval near    */
/* left, round middle-right, hexagon right) so shape-matching is       */
/* required, not positioning. Drag each stone to its shape-matching    */
/* slot (overElement pad 14, one ref per stone): correct = settles     */
/* with splash droplets + sfx.pop, slot fills solid, onProgress(n/3);  */
/* wrong slot = springs back + sfx.fail + rate-limited onMistake       */
/* («شکل سنگ و جای خالی باید یکسان باشد!»); no slot = silent reset +  */
/* sfx.click. When all 3 are placed the stones merge with a golden     */
/* plank glow, the dragon turns happy and hops slot-to-slot (staged    */
/* timers) to the gate, then cheers → win. hintPulse highlights the    */
/* next unfilled slot AND its matching stone. Differs from L357        */
/* (nearest-first stepping stones, ordered taps): free drag with       */
/* shape+color slot matching and shuffled loose stones.                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

type StoneShape = "round" | "hex" | "oval";
const SLOT_ORDER: StoneShape[] = ["round", "hex", "oval"];
const SLOT_X: Record<StoneShape, number> = { round: 390, hex: 490, oval: 590 };
const HOP_DX = [0, 215, 315, 415, 605];

export default function Level366({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<Record<StoneShape, boolean>>({ round: false, hex: false, oval: false });
  const [splash, setSplash] = useState<{ shape: StoneShape; tick: number } | null>(null);
  const [glow, setGlow] = useState(false);
  const [dragonHappy, setDragonHappy] = useState(false);
  const [hop, setHop] = useState(0);
  const [cheer, setCheer] = useState(false);
  const [done, setDone] = useState(false);
  const roundStoneRef = useRef<HTMLDivElement | null>(null);
  const hexStoneRef = useRef<HTMLDivElement | null>(null);
  const ovalStoneRef = useRef<HTMLDivElement | null>(null);
  const roundSlotRef = useRef<HTMLDivElement | null>(null);
  const hexSlotRef = useRef<HTMLDivElement | null>(null);
  const ovalSlotRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = SLOT_ORDER.filter((s) => filled[s]).length;
  const nextShape: StoneShape | null = SLOT_ORDER.find((s) => !filled[s]) ?? null;
  const hlSlot = (s: StoneShape) => hintPulse > 0 && nextShape === s && !done && !solved;
  const hlStone = (s: StoneShape) => hintPulse > 0 && nextShape === s && !done && !solved;

  function bridgeSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.push(
      setTimeout(() => {
        setGlow(true);
        sfx.unlock();
      }, 250)
    );
    timers.current.push(
      setTimeout(() => {
        setDragonHappy(true);
        sfx.pop();
      }, 650)
    );
    timers.current.push(
      setTimeout(() => {
        setHop(1);
        sfx.click();
      }, 1000)
    );
    timers.current.push(
      setTimeout(() => {
        setHop(2);
        sfx.click();
      }, 1550)
    );
    timers.current.push(
      setTimeout(() => {
        setHop(3);
        sfx.click();
      }, 2100)
    );
    timers.current.push(
      setTimeout(() => {
        setHop(4);
        sfx.pop();
      }, 2650)
    );
    timers.current.push(
      setTimeout(() => {
        setCheer(true);
        sfx.cheer();
      }, 3000)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 3400));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 3700)
    );
  }

  function dropStone(shape: StoneShape, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const zones: Array<[StoneShape, React.RefObject<HTMLDivElement | null>]> = [
      ["round", roundSlotRef],
      ["hex", hexSlotRef],
      ["oval", ovalSlotRef],
    ];
    let hit: StoneShape | null = null;
    for (const [s, r] of zones) {
      if (overElement(ref, r, 14)) {
        hit = s;
        break;
      }
    }
    api.reset(); // spring back first
    if (!hit) {
      sfx.click(); // dropped on nothing — silent reset
      return;
    }
    if (hit !== shape) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "شکل سنگ و جای خالی باید یکسان باشد!",
        en: "The stone's shape must match the slot!",
      });
      return;
    }
    if (filled[shape]) return;
    const n = placedCount + 1;
    setFilled((prev) => ({ ...prev, [shape]: true }));
    setSplash({ shape, tick: Date.now() });
    sfx.pop();
    onProgress(n / 3);
    if (n >= 3) bridgeSeq();
  }

  const dragRound = useDragMove((_d, api) => dropStone("round", roundStoneRef, api));
  const dragHex = useDragMove((_d, api) => dropStone("hex", hexStoneRef, api));
  const dragOval = useDragMove((_d, api) => dropStone("oval", ovalStoneRef, api));

  return (
    <Scene bg="linear-gradient(180deg,#DDF0DC 0%,#C2E3C4 55%,#A9D8B0 100%)">
      {/* riverside scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* soft hills */}
          <ellipse cx="180" cy="120" rx="190" ry="52" fill="#B7DFC0" />
          <ellipse cx="700" cy="110" rx="220" ry="58" fill="#AFD9BA" />
          <ellipse cx="450" cy="90" rx="150" ry="40" fill="#C4E6CB" />
          {/* little trees */}
          {[
            { x: 70, y: 128 },
            { x: 120, y: 112 },
            { x: 838, y: 118 },
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x} ${t.y})`}>
              <rect x="-4" y="6" width="8" height="18" rx="3" fill="#8D6E63" />
              <circle cy="-8" r="17" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3.4" />
            </g>
          ))}
          {/* grass */}
          <rect x="0" y="336" width="900" height="124" fill="#A5D6A7" />
          <rect x="0" y="336" width="900" height="8" fill="#8BC34A" />
          {[420, 520, 250, 620].map((x, i) => (
            <path key={i} d={`M ${x} ${378 + i * 10} q 4 -12 8 0 M ${x + 11} ${381 + i * 10} q 4 -10 8 0`} stroke="#7CB65E" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          ))}

          {/* the river band */}
          <rect x="280" y="248" width="410" height="84" rx="42" fill="#58B7E8" stroke="#2E86C1" strokeWidth="5" />
          <path d="M 300 268 q 15 -8 30 0 q 15 8 30 0 q 15 -8 30 0" fill="none" stroke="#BBDEFB" strokeWidth="4" strokeLinecap="round" opacity="0.85" style={{ animation: "bob 1.8s ease-in-out infinite alternate" }} />
          <path d="M 360 292 q 15 -8 30 0 q 15 8 30 0 q 15 -8 30 0" fill="none" stroke="#BBDEFB" strokeWidth="4" strokeLinecap="round" opacity="0.7" style={{ animation: "bob 2.2s .3s ease-in-out infinite alternate" }} />
          <path d="M 470 272 q 15 -8 30 0 q 15 8 30 0 q 15 -8 30 0" fill="none" stroke="#BBDEFB" strokeWidth="4" strokeLinecap="round" opacity="0.8" style={{ animation: "bob 2.5s .5s ease-in-out infinite alternate" }} />

          {/* three dashed shape slots */}
          <g style={{ filter: hlSlot("round") ? "drop-shadow(0 0 10px #FFD154)" : undefined, transition: "filter .4s ease" }}>
            <circle cx="390" cy="292" r="31" fill="rgba(255,255,255,.16)" stroke="#9E9E9E" strokeWidth="5" strokeDasharray="10 8" />
          </g>
          <g style={{ filter: hlSlot("hex") ? "drop-shadow(0 0 10px #FFD154)" : undefined, transition: "filter .4s ease" }}>
            <polygon points="525,292 507.5,322.3 472.5,322.3 455,292 472.5,261.7 507.5,261.7" fill="rgba(255,255,255,.16)" stroke="#8D6E63" strokeWidth="5" strokeDasharray="10 8" strokeLinejoin="round" />
          </g>
          <g style={{ filter: hlSlot("oval") ? "drop-shadow(0 0 10px #FFD154)" : undefined, transition: "filter .4s ease" }}>
            <ellipse cx="590" cy="292" rx="41" ry="28" fill="rgba(255,255,255,.16)" stroke="#26A69A" strokeWidth="5" strokeDasharray="10 8" />
          </g>

          {/* filled stones pop into their slots */}
          {filled.round && (
            <g transform="translate(390 292)">
              <g style={{ animation: "pop-in .4s ease both" }}>
                <circle r="31" fill="#B0BEC5" stroke="#78909C" strokeWidth="5" />
                <circle cx="-9" cy="-7" r="3.2" fill="#37474F" />
                <circle cx="9" cy="-7" r="3.2" fill="#37474F" />
                <path d="M -8 7 q 8 7 16 0" fill="none" stroke="#37474F" strokeWidth="2.8" strokeLinecap="round" />
                <circle cx="-15" cy="3" r="4" fill="#CFD8DC" opacity="0.9" />
              </g>
            </g>
          )}
          {filled.hex && (
            <g transform="translate(490 292)">
              <g style={{ animation: "pop-in .4s ease both" }}>
                <polygon points="35,0 17.5,30.3 -17.5,30.3 -35,0 -17.5,-30.3 17.5,-30.3" fill="#A1887F" stroke="#6D4C41" strokeWidth="5" strokeLinejoin="round" />
                <circle cx="-9" cy="-7" r="3.2" fill="#4E342E" />
                <circle cx="9" cy="-7" r="3.2" fill="#4E342E" />
                <path d="M -8 7 q 8 7 16 0" fill="none" stroke="#4E342E" strokeWidth="2.8" strokeLinecap="round" />
              </g>
            </g>
          )}
          {filled.oval && (
            <g transform="translate(590 292)">
              <g style={{ animation: "pop-in .4s ease both" }}>
                <ellipse rx="41" ry="28" fill="#4DB6AC" stroke="#00796B" strokeWidth="5" />
                <circle cx="-10" cy="-7" r="3.2" fill="#004D40" />
                <circle cx="10" cy="-7" r="3.2" fill="#004D40" />
                <path d="M -9 7 q 9 7 18 0" fill="none" stroke="#004D40" strokeWidth="2.8" strokeLinecap="round" />
                <ellipse cx="-22" cy="-6" rx="6" ry="4" fill="#B2DFDB" opacity="0.9" />
              </g>
            </g>
          )}

          {/* splash droplets on the latest placement */}
          {splash && (
            <g key={splash.tick} transform={`translate(${SLOT_X[splash.shape]} 288)`}>
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={-12 + i * 12} cy={-6 - (i % 2) * 6} r={4.5 - (i % 2)} fill="#81D4FA" stroke="#2E86C1" strokeWidth="2" style={{ animation: `float-up .7s ${i * 0.07}s ease-out both` }} />
              ))}
            </g>
          )}

          {/* golden plank glow once the bridge is complete */}
          {glow && <rect x="352" y="260" width="278" height="64" rx="30" fill="#FFD154" opacity="0.28" style={{ animation: "breathe 1.2s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" }} />}

          {/* castle gate with lantern on the right bank */}
          <g>
            <rect x="748" y="158" width="92" height="132" fill="#A1887F" stroke="#6D4C41" strokeWidth="5" />
            {[754, 786, 818].map((x, i) => (
              <rect key={i} x={x} y="144" width="18" height="16" rx="3" fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
            ))}
            <path d="M 776 290 L 776 250 Q 794 232 812 250 L 812 290 Z" fill="#3E2E23" stroke="#6D4C41" strokeWidth="4" />
            <line x1="748" y1="176" x2="712" y2="176" stroke="#6D4C41" strokeWidth="4" strokeLinecap="round" />
            <line x1="712" y1="176" x2="712" y2="190" stroke="#6D4C41" strokeWidth="3" />
            <circle cx="712" cy="212" r="16" fill="#FFD154" opacity="0.16" />
            <rect x="702" y="190" width="20" height="26" rx="6" fill="#FFE082" stroke="#C9A227" strokeWidth="3.5" />
            <circle cx="712" cy="203" r="4.5" fill="#FFB74D" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          </g>

          {/* banks (drawn over the river tips) */}
          <g>
            <rect x="40" y="288" width="262" height="50" rx="18" fill="#7FCB8F" stroke="#569B66" strokeWidth="4" />
            <rect x="40" y="288" width="262" height="12" rx="6" fill="#8FD49B" opacity="0.8" />
            <rect x="668" y="288" width="202" height="50" rx="18" fill="#7FCB8F" stroke="#569B66" strokeWidth="4" />
            <rect x="668" y="288" width="202" height="12" rx="6" fill="#8FD49B" opacity="0.8" />
          </g>

          {/* ===== the little dragon (hops across the finished bridge) ===== */}
          <g transform="translate(175 292)">
            <g style={{ transform: `translate(${HOP_DX[hop]}px, 0px)`, transition: "transform .55s cubic-bezier(.3,1.2,.4,1)" }}>
              <g style={{ animation: cheer ? "breathe .5s ease-in-out 3" : undefined }}>
                {/* tail */}
                <path d="M -30 -16 Q -46 -10 -42 4 Q -34 -2 -26 0 Z" fill="#26A69A" stroke="#00897B" strokeWidth="4" strokeLinejoin="round" />
                {/* folded tiny wings */}
                <path d="M -12 -38 Q -2 -48 8 -38" fill="#4DB6AC" stroke="#00897B" strokeWidth="3.4" strokeLinejoin="round" />
                {/* body */}
                <ellipse cx="0" cy="-20" rx="34" ry="24" fill="#26A69A" stroke="#00897B" strokeWidth="4.5" />
                <ellipse cx="-2" cy="-14" rx="19" ry="12" fill="#B2DFDB" />
                {/* head */}
                <circle cx="26" cy="-36" r="16" fill="#26A69A" stroke="#00897B" strokeWidth="4.5" />
                {/* little horns */}
                <path d="M 18 -50 l -3 -8 7 3 Z M 32 -51 l 3 -8 -8 2.6 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
                {/* face: worried → happy */}
                <circle cx="20" cy="-39" r="2.7" fill="#004D40" />
                <circle cx="32" cy="-39" r="2.7" fill="#004D40" />
                {dragonHappy ? (
                  <>
                    <path d="M 21 -31 q 5 5 10 0" fill="none" stroke="#004D40" strokeWidth="2.6" strokeLinecap="round" />
                    <circle cx="15" cy="-33" r="3" fill="#B2DFDB" opacity="0.9" />
                  </>
                ) : (
                  <>
                    <path d="M 15 -45 l 7 2.4 M 37 -45 l -7 2.4" stroke="#004D40" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M 21 -30 q 4 -3.4 8 0" fill="none" stroke="#004D40" strokeWidth="2.6" strokeLinecap="round" />
                    {/* fear-sweat drop */}
                    <path d="M 42 -52 C 46 -46 48 -42 46 -38 C 44 -34 40 -34 38 -38 C 36 -42 38 -46 42 -52 Z" fill="#4FC3F7" stroke="#2E86C1" strokeWidth="2" />
                  </>
                )}
                {/* legs */}
                <path d="M -12 -2 l 0 6 M 12 -2 l 0 6" stroke="#00897B" strokeWidth="6" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* invisible slot drop zones */}
      <div ref={roundSlotRef} className="pointer-events-none absolute" style={{ left: `${pctX(390)}%`, top: `${pctY(292)}%`, width: "9.5%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }} aria-hidden />
      <div ref={hexSlotRef} className="pointer-events-none absolute" style={{ left: `${pctX(490)}%`, top: `${pctY(292)}%`, width: "11%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }} aria-hidden />
      <div ref={ovalSlotRef} className="pointer-events-none absolute" style={{ left: `${pctX(590)}%`, top: `${pctY(292)}%`, width: "12.5%", aspectRatio: "1 / 0.75", transform: "translate(-50%, -50%)" }} aria-hidden />

      {/* loose floating stones at shuffled spots */}
      {([
        {
          id: "oval" as StoneShape,
          left: "17%",
          top: "62%",
          width: "13.5%",
          drag: dragOval,
          refEl: ovalStoneRef,
          label: { fa: "سنگ بیضی", en: "oval stone" },
          art: (
            <svg viewBox="0 0 110 92" className="block w-full" aria-hidden>
              <ellipse cx="55" cy="46" rx="44" ry="31" fill="#4DB6AC" stroke="#00796B" strokeWidth="5" />
              <ellipse cx="36" cy="34" rx="9" ry="6" fill="#B2DFDB" opacity="0.9" />
              <circle cx="45" cy="40" r="3.4" fill="#004D40" />
              <circle cx="65" cy="40" r="3.4" fill="#004D40" />
              <path d="M 46 54 q 9 8 18 0" fill="none" stroke="#004D40" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ),
        },
        {
          id: "round" as StoneShape,
          left: "44%",
          top: "66%",
          width: "12%",
          drag: dragRound,
          refEl: roundStoneRef,
          label: { fa: "سنگ گرد", en: "round stone" },
          art: (
            <svg viewBox="0 0 110 92" className="block w-full" aria-hidden>
              <circle cx="55" cy="46" r="37" fill="#B0BEC5" stroke="#78909C" strokeWidth="5" />
              <circle cx="38" cy="32" r="7" fill="#CFD8DC" opacity="0.9" />
              <circle cx="45" cy="40" r="3.4" fill="#37474F" />
              <circle cx="65" cy="40" r="3.4" fill="#37474F" />
              <path d="M 46 54 q 9 8 18 0" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ),
        },
        {
          id: "hex" as StoneShape,
          left: "61%",
          top: "62%",
          width: "12.5%",
          drag: dragHex,
          refEl: hexStoneRef,
          label: { fa: "سنگ شش‌گوش", en: "hexagon stone" },
          art: (
            <svg viewBox="0 0 110 92" className="block w-full" aria-hidden>
              <polygon points="93,46 74,79 36,79 17,46 36,13 74,13" fill="#A1887F" stroke="#6D4C41" strokeWidth="5" strokeLinejoin="round" />
              <polygon points="34,30 44,26 52,32" fill="#BCAAA4" opacity="0.9" />
              <circle cx="45" cy="40" r="3.4" fill="#4E342E" />
              <circle cx="65" cy="40" r="3.4" fill="#4E342E" />
              <path d="M 46 54 q 9 8 18 0" fill="none" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ),
        },
      ]).map(({ id, left, top, width, drag, refEl, label, art }) => {
        if (filled[id]) return null;
        return (
          <div
            key={id}
            ref={refEl}
            {...(solved || done ? {} : drag.bind)}
            className="absolute"
            style={{
              left,
              top,
              width,
              minWidth: 64,
              zIndex: drag.dragging ? 35 : 20,
              transform: `translate(${drag.x}px, ${drag.y}px)`,
              transition: drag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
            }}
          >
            <button
              type="button"
              aria-label={fa ? label.fa : label.en}
              disabled={solved || done}
              className="block w-full rounded-full border-none bg-transparent p-0"
              style={{ cursor: drag.dragging ? "grabbing" : "grab", filter: hlStone(id) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
            >
              <div style={{ animation: "bob 2.1s ease-in-out infinite alternate" }}>{art}</div>
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#1E4B2C]" style={{ textShadow: "0 1px 3px rgba(255,255,255,.5)" }}>
          {done
            ? fa
              ? "پل ساخته شد و اژدها رد شد! 🐉🌉"
              : "Bridge built — the dragon crossed! 🐉🌉"
            : placedCount === 0
              ? fa
                ? "اژدها از آب می‌ترسد! سنگ‌ها را روی شکل‌هایشان بچین تا پل شود."
                : "The dragon fears the water! Place the stones on their matching shapes to build a bridge."
              : fa
                ? "آفرین! بقیهٔ سنگ‌ها را هم روی شکل‌هایشان بگذار."
                : "Well done! Place the remaining stones on their shapes too."}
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
            <span className="text-sm font-black">{fa ? "پل ساخته شد و اژدها رد شد! 🐉🌉" : "Bridge built — the dragon crossed! 🐉🌉"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
