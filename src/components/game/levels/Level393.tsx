"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 393 — Creatures' Homes. DOCX: «سه موجود جادویی باید به خانه    */
/* برگردند.» / "Three magical creatures must return home."             */
/* Mechanic: Creature Home Multi-Drag Matching (easy). A warm dusk      */
/* meadow panel (#5A3A2A border, cream interior): RIGHT side — three    */
/* magical creatures on floating grass platforms as draggable buttons:  */
/* a FAIRY (pink wings, tiny crown), a DRAGON (mint green, small wings) */
/* and a GOBLIN (purple, pointy ears), each with a kawaii face. LEFT    */
/* side — three homes: a big FLOWER with a hollow glowing center, a     */
/* CAVE arch inside a brown rock mound, and a small COTTAGE. Faint      */
/* dashed paths connect each side. Each home has a colored doormat      */
/* matching its creature. THREE independent useDragMove drags: dropping */
/* a creature over its OWN home zone (overElement pad 20) snaps it in   */
/* (placed[i]=true, draggable hidden, creature rendered at the home,    */
/* sfx.pop + onProgress(n/3)); over a WRONG home or nowhere → falls     */
/* back + sfx.fail + rate-limited onMistake «این خانهٔ او نیست!».        */
/* All 3 home → happy wiggle + hearts, sfx.chime → sparkle → fanfare,   */
/* celebration pill + confetti, onSolved after ~2s. hintPulse dashes    */
/* gold outlines around all three home zones.                           */
/* DIFFERS from Level399 (keys) and Level38 (single key): three         */
/* heterogeneous creatures ↔ three distinct home types, multi-drag.     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const CREATURES = [
  { x: 715, y: 136, fa: "پری کوچولو", en: "little fairy" },
  { x: 715, y: 252, fa: "اژدهای مهربان", en: "gentle dragon" },
  { x: 715, y: 364, fa: "گابلین کوچولو", en: "little goblin" },
];
const HOME_ZONES = [
  { x: 165, y: 152, h: "17%" },
  { x: 165, y: 272, h: "18%" },
  { x: 165, y: 348, h: "16%" },
];
const PLACED_AT = [
  { x: 165, y: 150 },
  { x: 165, y: 284 },
  { x: 165, y: 360 },
];
const PLATFORMS = [172, 288, 400];
const CONFETTI_COLORS = ["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"];

function CreatureArt({ i }: { i: number }) {
  if (i === 0) {
    return (
      <svg viewBox="0 0 100 100" className="block w-full" aria-hidden>
        <ellipse cx="26" cy="46" rx="15" ry="23" fill="#F8BBD0" stroke="#E48FB9" strokeWidth="3" transform="rotate(-18 26 46)" />
        <ellipse cx="74" cy="46" rx="15" ry="23" fill="#F8BBD0" stroke="#E48FB9" strokeWidth="3" transform="rotate(18 74 46)" />
        <path d="M 50 52 Q 34 56 30 84 Q 50 92 70 84 Q 66 56 50 52 Z" fill="#F48FB1" stroke="#D16A97" strokeWidth="3" />
        <circle cx="50" cy="34" r="17" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
        <path d="M 41 16 L 44 21 L 47 15 L 50 20 L 53 15 L 56 21 L 59 16 L 58 24 L 42 24 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
        <circle cx="44" cy="33" r="2.6" fill="#4E342E" />
        <circle cx="56" cy="33" r="2.6" fill="#4E342E" />
        <path d="M 45 40 Q 50 44 55 40" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="39" cy="38" r="2.6" fill="#F8BBD0" opacity="0.8" />
        <circle cx="61" cy="38" r="2.6" fill="#F8BBD0" opacity="0.8" />
        <path d="M 80 22 L 81.6 26 L 85 27 L 81.6 28 L 80 32 L 78.4 28 L 75 27 L 78.4 26 Z" fill="#FFE082" />
      </svg>
    );
  }
  if (i === 1) {
    return (
      <svg viewBox="0 0 100 100" className="block w-full" aria-hidden>
        <path d="M 72 76 Q 90 82 88 64" stroke="#4E9455" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M 24 46 Q 10 30 14 52 Q 16 62 30 58 Z" fill="#C8E6C9" stroke="#4E9455" strokeWidth="3" />
        <path d="M 76 46 Q 90 30 86 52 Q 84 62 70 58 Z" fill="#C8E6C9" stroke="#4E9455" strokeWidth="3" />
        <ellipse cx="50" cy="66" rx="26" ry="20" fill="#81C784" stroke="#4E9455" strokeWidth="3.5" />
        <ellipse cx="50" cy="72" rx="14" ry="10" fill="#C8E6C9" />
        <circle cx="50" cy="36" r="18" fill="#81C784" stroke="#4E9455" strokeWidth="3.5" />
        <path d="M 38 20 L 35 10 L 44 16 Z" fill="#FFF8E1" stroke="#C9A227" strokeWidth="2" />
        <path d="M 62 20 L 65 10 L 56 16 Z" fill="#FFF8E1" stroke="#C9A227" strokeWidth="2" />
        <circle cx="43" cy="34" r="2.8" fill="#4E342E" />
        <circle cx="57" cy="34" r="2.8" fill="#4E342E" />
        <circle cx="46" cy="42" r="1.8" fill="#4E342E" />
        <circle cx="54" cy="42" r="1.8" fill="#4E342E" />
        <path d="M 45 47 Q 50 51 55 47" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="38" cy="40" r="2.4" fill="#A5D6A7" opacity="0.9" />
        <circle cx="62" cy="40" r="2.4" fill="#A5D6A7" opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="block w-full" aria-hidden>
      <path d="M 30 34 L 15 25 L 30 45 Z" fill="#BA68C8" stroke="#7B1FA2" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 70 34 L 85 25 L 70 45 Z" fill="#BA68C8" stroke="#7B1FA2" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="50" cy="66" rx="27" ry="21" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3.5" />
      <ellipse cx="50" cy="72" rx="15" ry="10" fill="#E1BEE7" />
      <circle cx="50" cy="36" r="18" fill="#BA68C8" stroke="#7B1FA2" strokeWidth="3.5" />
      <path d="M 44 18 Q 50 10 56 18" stroke="#7B1FA2" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="43" cy="34" r="2.8" fill="#4E342E" />
      <circle cx="57" cy="34" r="2.8" fill="#4E342E" />
      <path d="M 42 42 Q 50 50 58 42" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M 46 44 L 46 48 M 52 45 L 52 49" stroke="#FFF8E1" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="37" cy="39" r="2.4" fill="#E1BEE7" opacity="0.9" />
      <circle cx="63" cy="39" r="2.4" fill="#E1BEE7" opacity="0.9" />
    </svg>
  );
}

export default function Level393({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [done, setDone] = useState(false);
  const creatureRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const homeZoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placed.filter(Boolean).length;
  const allPlaced = placedCount === 3;
  const hlHomes = hintPulse > 0 && !allPlaced && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  function place(i: number) {
    setPlaced((prev) => {
      const nx = [...prev];
      nx[i] = true;
      return nx;
    });
    sfx.pop();
    const n = placedCount + 1;
    onProgress(n / 3);
    if (n >= 3) winSeq();
  }

  function dropCreature(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current || placed[i]) {
      api.reset();
      return;
    }
    let hit = -1;
    let bestD = Infinity;
    /* nearest-center match: zones sit close together, so a first-match
       loop can steal a drop that lands inside a neighbour's padded rect */
    for (let j = 0; j < 3; j++) {
      const creEl = creatureRefs.current[i];
      const zoneEl = homeZoneRefs.current[j];
      if (!creEl || !zoneEl || !overElement(creEl, zoneEl, 20)) continue;
      const a = creEl.getBoundingClientRect();
      const b = zoneEl.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        hit = j;
      }
    }
    api.reset();
    if (hit === i) {
      place(i);
      return;
    }
    /* wrong home or nowhere: the creature falls back */
    sfx.whoosh();
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: "این خانهٔ او نیست!", en: "That is not its home!" });
  }

  const drag0 = useDragMove((_d, api) => dropCreature(0, api));
  const drag1 = useDragMove((_d, api) => dropCreature(1, api));
  const drag2 = useDragMove((_d, api) => dropCreature(2, api));
  const drags = [drag0, drag1, drag2];

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l393-wiggle { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(7deg); } }
        @keyframes l393-heart { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 25% { transform: scale(1.25) translateY(0); opacity: 1; } 60% { transform: scale(1) translateY(-10px); opacity: 1; } 100% { transform: scale(1) translateY(-20px); opacity: .85; } }
      `}</style>

      {/* dusk meadow scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* warm cream panel with dark brown border */}
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FFF4DF" stroke="#5A3A2A" strokeWidth="6" />
          <rect x="40" y="40" width="820" height="380" rx="20" fill="none" stroke="#E8D5B5" strokeWidth="3" opacity="0.7" />
          {/* dusk sky wash + low sun + clouds */}
          <rect x="40" y="40" width="820" height="170" rx="20" fill="#FFE3BD" opacity="0.55" />
          <circle cx="88" cy="88" r="40" fill="#FFC66E" opacity="0.25" />
          <circle cx="88" cy="88" r="29" fill="#FFC66E" opacity="0.9" />
          <ellipse cx="330" cy="76" rx="46" ry="14" fill="#FFF8EC" opacity="0.85" />
          <ellipse cx="366" cy="66" rx="30" ry="11" fill="#FFF8EC" opacity="0.85" />
          <ellipse cx="590" cy="62" rx="40" ry="12" fill="#FFF8EC" opacity="0.7" />
          {/* back hill + front grass */}
          <path d="M 40 296 Q 250 236 450 288 Q 650 336 860 270 L 860 420 L 40 420 Z" fill="#9DBA7E" />
          <rect x="40" y="322" width="820" height="98" fill="#A9C88C" />
          <rect x="40" y="322" width="820" height="8" fill="#98B877" />
          {/* faint dashed path between the two sides */}
          <g stroke="#C9A87F" strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="8 9" opacity="0.55">
            <path d="M 648 246 C 520 236 380 256 252 246" />
            <path d="M 252 246 Q 205 220 172 172" />
            <path d="M 252 246 Q 205 280 172 302" />
            <path d="M 252 246 Q 210 340 172 374" />
            <path d="M 648 246 Q 688 200 712 158" />
            <path d="M 648 246 L 714 254" />
            <path d="M 648 246 Q 690 330 712 380" />
          </g>
          {/* HOME 1: big flower with hollow glowing center */}
          <line x1="165" y1="180" x2="165" y2="252" stroke="#6B9B5E" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="149" cy="212" rx="12" ry="6" fill="#7FB069" transform="rotate(-28 149 212)" />
          <ellipse cx="182" cy="226" rx="12" ry="6" fill="#7FB069" transform="rotate(24 182 226)" />
          <ellipse cx="165" cy="260" rx="26" ry="11" fill="#8FAE6D" stroke="#6B8E52" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k * 60 * Math.PI) / 180;
            return <circle key={`pt${k}`} cx={165 + 33 * Math.cos(a)} cy={150 + 33 * Math.sin(a)} r="17" fill="#F48FB1" stroke="#D16A97" strokeWidth="3" />;
          })}
          <circle cx="165" cy="150" r="24" fill="#FFF6DC" stroke="#E8C87A" strokeWidth="4" />
          <circle cx="165" cy="150" r="14" fill="#FFFDEB" />
          <circle cx="165" cy="150" r="7" fill="#FFFFFF" opacity="0.9" />
          {/* HOME 2: cave arch in a rock mound */}
          <path d="M 100 320 Q 165 206 230 320 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 132 320 Q 165 250 198 320 Z" fill="#3E2A20" />
          <circle cx="108" cy="318" r="7" fill="#6D4C41" />
          <circle cx="224" cy="316" r="6" fill="#6D4C41" />
          {/* HOME 3: small cottage */}
          <rect x="132" y="334" width="66" height="44" rx="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3.5" />
          <path d="M 122 336 L 165 302 L 208 336 Z" fill="#D76A4A" stroke="#B05A3C" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="152" y="354" width="26" height="24" rx="4" fill="#6D4C41" stroke="#5D4037" strokeWidth="2.5" />
          <circle cx="172" cy="366" r="2.4" fill="#FFD54F" />
          <circle cx="186" cy="346" r="6" fill="#FFE082" stroke="#B07B4F" strokeWidth="2.5" />
          {/* colored doormats matching each creature */}
          <ellipse cx="165" cy="196" rx="24" ry="8" fill="#F48FB1" stroke="#D16A97" strokeWidth="2.5" />
          <ellipse cx="165" cy="330" rx="26" ry="8" fill="#7FCB8F" stroke="#4E9455" strokeWidth="2.5" />
          <ellipse cx="165" cy="388" rx="26" ry="8" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="2.5" />
          {/* floating grass platforms for the creatures */}
          {PLATFORMS.map((py, k) => (
            <g key={`pf${k}`}>
              <rect x="651" y={py - 14} width="128" height="26" rx="13" fill="#8FAE6D" stroke="#6B8E52" strokeWidth="3.5" />
              <path d={`M 668 ${py - 14} q 3 -9 7 0 M 700 ${py - 13} q 3 -8 6 0 M 740 ${py - 14} q 3 -9 7 0 M 768 ${py - 13} q 3 -8 6 0`} stroke="#6B8E52" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      </div>

      {/* invisible home drop zones (dashed gold outlines on hint) */}
      {HOME_ZONES.map((z, j) => (
        <div
          key={`hz${j}`}
          ref={(el) => {
            homeZoneRefs.current[j] = el;
          }}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(z.x)}%`,
            top: `${pctY(z.y)}%`,
            width: "13%",
            minWidth: 108,
            height: z.h,
            transform: "translate(-50%, -50%)",
            zIndex: 6,
            border: hlHomes && !placed[j] ? "4px dashed #FFD154" : undefined,
            borderRadius: 20,
            background: hlHomes && !placed[j] ? "rgba(255,209,84,.12)" : undefined,
            filter: hlHomes && !placed[j] ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
          }}
          aria-hidden
        />
      ))}

      {/* creatures locked into their homes */}
      {PLACED_AT.map((p, i) =>
        placed[i] ? (
          <div
            key={`pc${i}`}
            className="pointer-events-none absolute"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8.5%", minWidth: 62, transform: "translate(-50%, -50%)", zIndex: 14 }}
            aria-hidden
          >
            <div style={{ animation: allPlaced ? `l393-wiggle .55s ${i * 0.12}s ease-in-out 2` : undefined }}>
              <div style={{ animation: "pop-in .4s ease both" }}>
                <div style={{ width: "100%", filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))" }}>
                  <CreatureArt i={i} />
                </div>
              </div>
            </div>
          </div>
        ) : null
      )}

      {/* celebration hearts */}
      {done &&
        [
          { x: 165, y: 96, d: 0 },
          { x: 165, y: 212, d: 0.15 },
          { x: 165, y: 310, d: 0.3 },
          { x: 440, y: 140, d: 0.45 },
        ].map((h, k) => (
          <svg
            key={`hh${k}`}
            viewBox="0 0 24 22"
            className="pointer-events-none absolute z-30 w-[2.6%]"
            style={{ left: `${pctX(h.x)}%`, top: `${pctY(h.y)}%`, animation: `l393-heart 1.3s ${h.d}s ease both` }}
            aria-hidden
          >
            <path d="M 12 21 C 5 15 1 10.5 1 6.5 C 1 3 3.6 1 6.4 1 C 8.6 1 10.8 2.4 12 4.6 C 13.2 2.4 15.4 1 17.6 1 C 20.4 1 23 3 23 6.5 C 23 10.5 19 15 12 21 Z" fill="#F06292" stroke="#C2185B" strokeWidth="1.6" />
          </svg>
        ))}

      {/* draggable creatures on their platforms */}
      {CREATURES.map((c, i) =>
        placed[i] ? null : (
          <div
            key={`cr${i}`}
            className="absolute"
            style={{ left: `${pctX(c.x)}%`, top: `${pctY(c.y)}%`, width: "11%", minWidth: 84, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: drags[i].dragging ? 50 : 12 }}
          >
            <button
              type="button"
              ref={(el) => {
                creatureRefs.current[i] = el;
              }}
              {...(solved || done ? {} : drags[i].bind)}
              aria-label={fa ? CREATURES[i].fa : CREATURES[i].en}
              disabled={solved || done}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${drags[i].x}px, ${drags[i].y}px)`,
                transition: drags[i].dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: drags[i].dragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))",
              }}
            >
              <CreatureArt i={i} />
            </button>
          </div>
        )
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5A3A2A]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done || allPlaced
            ? fa
              ? "همه به خانه رسیدند!"
              : "Everyone is home!"
            : placedCount > 0
              ? fa
                ? "آفرین! بقیه را هم به خانه برسان."
                : "Great! Bring the rest home too."
              : fa
                ? "سه موجود جادویی باید به خانه برگردند؛ هر را به خانهٔ خودش ببر!"
                : "Three magical creatures must go home; drag each to its own home!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2E1F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همه به خانه رسیدند!" : "Everyone is home!"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
