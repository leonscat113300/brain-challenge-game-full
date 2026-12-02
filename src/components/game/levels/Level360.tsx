"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 360 — Free the Dragon. DOCX: «اژدها نمی‌تواند از غار بیرون     */
/* بیاید.» / راه‌حل: «سنگ جلوی دهانه را به سمت بیرون بکش.» (Drag)       */
/* Mountain cave at dusk: a dark cave mouth at center-right with a     */
/* cute dragon peeking sadly from inside (eyes + snout behind the      */
/* rock); a HUGE gray boulder (cracks + face) plugs the opening. The   */
/* kid grabs the boulder (useDragMove) and pulls it OUT toward the     */
/* faint dashed target zone on the ground LEFT of the cave             */
/* (overElement vs zoneRef, pad 20). While dragging, the dragon's eyes */
/* follow toward the exit. Drop in the zone → the boulder rolls to     */
/* rest (thud), cave mouth clears → the dragon hops out (2 hops),      */
/* spreads tiny wings and breathes happy smoke hearts → win. Dropping  */
/* anywhere else = gentle return to the mouth (no mistake). Tapping    */
/* the dragon before clearing = mistake («سنگ سنگین است؛ اول آن را بکش */
/* بیرون!») rate-limited. Progress 0.5 when the boulder is fully clear */
/* (checked at drop), 1 at win. hintPulse targets the boulder.         */
/* Differs from L335 (toolbox placed UNDER to add elevation): a single */
/* heavy PULL-OUT with a directional rest zone + character exit.       */
/* ------------------------------------------------------------------ */

const BOULDER_HOME = { x: 625, y: 320 };
const ZONE = { x: 295, y: 396 };
const DRAGON_REST = { x: 470, y: 350 };

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level360({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [dragonOut, setDragonOut] = useState(false);
  const [shakeCave, setShakeCave] = useState(false);
  const [done, setDone] = useState(false);
  const boulderRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBoulder = hintPulse > 0 && !placed && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  }

  function tapDragon() {
    if (solved || doneRef.current || placed) return;
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "سنگ سنگین است؛ اول آن را بکش بیرون!",
      en: "The rock is heavy; drag it out first!",
    });
    setShakeCave(true);
    timers.current.push(setTimeout(() => setShakeCave(false), 500));
  }

  const boulderDrag = useDragMove((_d, { reset }) => {
    if (solved || doneRef.current || placed) {
      reset();
      return;
    }
    if (overElement(boulderRef, zoneRef, 20)) {
      /* boulder pulled out and rolled to rest */
      reset();
      setPlaced(true);
      sfx.click(); // thud
      onProgress(0.5);
      timers.current.push(
        setTimeout(() => {
          setDragonOut(true);
          sfx.pop();
        }, 400)
      );
      timers.current.push(setTimeout(() => winSeq(), 950));
    } else {
      /* dropped anywhere else → gentle return to the mouth, no mistake */
      reset();
      sfx.click();
    }
  });

  /* while dragging, the dragon's eyes look toward the exit (left) */
  const pupilDx = boulderDrag.dragging ? -5 : 0;

  return (
    <Scene bg="linear-gradient(180deg,#4A3080 0%,#7E57C2 55%,#9C7BD8 100%)">
      {/* dusk stars */}
      {[
        { x: 90, y: 60 },
        { x: 200, y: 110 },
        { x: 330, y: 50 },
        { x: 470, y: 90 },
        { x: 830, y: 60 },
        { x: 880, y: 140 },
        { x: 620, y: 46 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.65, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* distant peaks */}
          <path d="M 0 334 L 110 252 L 230 334 Z" fill="#4A3080" opacity="0.85" />
          <path d="M 160 334 L 300 232 L 440 334 Z" fill="#523689" opacity="0.85" />
          <path d="M 780 334 L 860 270 L 900 316 L 900 334 Z" fill="#4A3080" opacity="0.85" />

          {/* ground */}
          <rect x="0" y="330" width="900" height="130" fill="#6C55A0" />
          <rect x="0" y="330" width="900" height="8" fill="#5A4390" />
          {[
            { x: 120, y: 372 },
            { x: 210, y: 414 },
            { x: 390, y: 388 },
            { x: 760, y: 380 },
            { x: 850, y: 416 },
          ].map((t, i) => (
            <path key={i} d={`M ${t.x} ${t.y} q 4 -12 8 0 M ${t.x + 8} ${t.y} q 4 -9 8 0`} fill="none" stroke="#5A4390" strokeWidth="4" strokeLinecap="round" />
          ))}

          {/* faint dashed target zone for the boulder */}
          <ellipse cx={ZONE.x} cy={ZONE.y} rx="80" ry="24" fill="rgba(255,209,84,0.08)" stroke="#FFD154" strokeWidth="4" strokeDasharray="12 10" opacity="0.6" />

          {/* cave mountain */}
          <g style={{ animation: shakeCave ? "shake-hard .45s ease-in-out" : undefined }}>
            <path d="M 425 334 Q 625 108 825 334 Z" fill="#5E4B8B" stroke="#4A3368" strokeWidth="6" strokeLinejoin="round" />
            <circle cx="512" cy="240" r="10" fill="#523689" />
            <circle cx="740" cy="236" r="12" fill="#523689" />
            {/* dark cave mouth */}
            <path d="M 548 334 Q 625 130 702 334 Z" fill="#241A3E" />
            {/* warm glow inside once the mouth is clear */}
            {placed && <ellipse cx="625" cy="296" rx="40" ry="50" fill="#FFD154" opacity="0.22" />}
            {/* dragon peeking sadly from inside (behind the boulder) */}
            {!dragonOut && (
              <g>
                <circle cx="655" cy="262" r="24" fill="#7FCB8F" stroke="#4E9A6A" strokeWidth="5" />
                <ellipse cx="672" cy="274" rx="13" ry="9" fill="#A5D6A7" stroke="#4E9A6A" strokeWidth="4" />
                <circle cx="668" cy="270" r="2.2" fill="#37474F" />
                <circle cx="677" cy="272" r="2.2" fill="#37474F" />
                <circle cx="646" cy="256" r="7.5" fill="#FFFFFF" stroke="#4E9A6A" strokeWidth="3" />
                <circle cx="663" cy="252" r="7.5" fill="#FFFFFF" stroke="#4E9A6A" strokeWidth="3" />
                <circle cx={646 + pupilDx} cy="258" r="3.4" fill="#26343B" />
                <circle cx={663 + pupilDx} cy="254" r="3.4" fill="#26343B" />
                {!placed && <path d="M 637 244 l 10 3 M 671 240 l -9 3" stroke="#4E9A6A" strokeWidth="3.4" strokeLinecap="round" />}
                <path d="M 646 240 l 4 -8 M 664 236 l 3 -8" stroke="#4E9A6A" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* the boulder at rest in the zone after the pull-out */}
          {placed && (
            <g transform={`translate(${ZONE.x} ${ZONE.y - 6}) rotate(10)`}>
              <g style={{ animation: "pop-in .3s ease both" }}>
                <circle r="52" fill="#90A4AE" stroke="#5D6D7E" strokeWidth="6" />
                <path d="M -30 -26 q 14 10 6 26 M 18 -34 q -8 16 6 24" fill="none" stroke="#5D6D7E" strokeWidth="4" strokeLinecap="round" />
                <circle cx="-16" cy="-8" r="5.5" fill="#37474F" />
                <circle cx="16" cy="-8" r="5.5" fill="#37474F" />
                <circle cx="-14" cy="-10" r="2" fill="#fff" />
                <circle cx="18" cy="-10" r="2" fill="#fff" />
                <path d="M -8 10 q 8 8 16 0" fill="none" stroke="#37474F" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="-30" cy="22" rx="14" ry="7" fill="#7FCB8F" opacity="0.5" />
              </g>
            </g>
          )}

          {/* the freed dragon: 2 hops + spread wings + smoke hearts */}
          {dragonOut && (
            <g transform={`translate(${DRAGON_REST.x} ${DRAGON_REST.y})`}>
              <g style={{ animation: "bob .55s ease-in-out 2" }}>
              {/* smoke hearts */}
              <path d="M -4 -74 C -11 -85 -24 -77 -4 -64 C 16 -77 3 -85 -4 -74 Z" fill="#F48FB1" opacity="0.85" style={{ animation: "float-up 1.6s .2s ease-in infinite" }} />
              <path d="M 22 -92 C 15 -103 2 -95 22 -82 C 42 -95 29 -103 22 -92 Z" fill="#F8BBD0" opacity="0.85" style={{ animation: "float-up 1.7s .8s ease-in infinite" }} />
              {/* wings spread */}
              <g style={{ animation: "star-pop .4s .15s ease both", transformBox: "fill-box", transformOrigin: "center" }}>
                <path d="M -34 -26 Q -66 -52 -60 -14 Q -52 4 -32 -6 Z" fill="#A5D6A7" stroke="#4E9A6A" strokeWidth="4.5" />
                <path d="M 34 -26 Q 66 -52 60 -14 Q 52 4 32 -6 Z" fill="#A5D6A7" stroke="#4E9A6A" strokeWidth="4.5" />
              </g>
              {/* tail */}
              <path d="M 34 16 Q 62 14 66 -8" fill="none" stroke="#4E9A6A" strokeWidth="8" strokeLinecap="round" />
              <path d="M 66 -8 l -8 -6 M 66 -8 l 2 10" stroke="#4E9A6A" strokeWidth="4" strokeLinecap="round" />
              {/* body */}
              <ellipse cx="0" cy="0" rx="46" ry="34" fill="#7FCB8F" stroke="#4E9A6A" strokeWidth="5" />
              <ellipse cx="0" cy="12" rx="26" ry="16" fill="#D7EFD9" opacity="0.9" />
              {/* feet */}
              <ellipse cx="-18" cy="33" rx="12" ry="7" fill="#4E9A6A" />
              <ellipse cx="18" cy="33" rx="12" ry="7" fill="#4E9A6A" />
              {/* head */}
              <circle cx="-4" cy="-36" r="26" fill="#7FCB8F" stroke="#4E9A6A" strokeWidth="5" />
              <ellipse cx="18" cy="-28" rx="14" ry="10" fill="#A5D6A7" stroke="#4E9A6A" strokeWidth="4" />
              <circle cx="14" cy="-30" r="2.4" fill="#37474F" />
              <circle cx="24" cy="-28" r="2.4" fill="#37474F" />
              <circle cx="-14" cy="-42" r="8" fill="#FFFFFF" stroke="#4E9A6A" strokeWidth="3" />
              <circle cx="4" cy="-44" r="8" fill="#FFFFFF" stroke="#4E9A6A" strokeWidth="3" />
              <circle cx="-13" cy="-40" r="3.6" fill="#26343B" />
              <circle cx="5" cy="-42" r="3.6" fill="#26343B" />
              <circle cx="-11.5" cy="-42.5" r="1.3" fill="#fff" />
              <circle cx="6.5" cy="-44.5" r="1.3" fill="#fff" />
              <path d="M -6 -30 q 8 8 16 1" fill="none" stroke="#37474F" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="-22" cy="-32" r="5" fill="#F8BBD0" opacity="0.9" />
              <path d="M -22 -54 l 5 -10 M -2 -56 l 3 -10" stroke="#4E9A6A" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* invisible target zone rect for hit-testing */}
      <div ref={zoneRef} className="pointer-events-none absolute" style={{ left: `${pctX(ZONE.x)}%`, top: `${pctY(ZONE.y - 6)}%`, width: "19%", aspectRatio: "10 / 3", transform: "translate(-50%, -50%)" }} aria-hidden />

      {/* dragon tap target (mistake before the boulder is cleared) */}
      {!dragonOut && (
        <button
          onClick={tapDragon}
          disabled={placed || solved || done}
          className="absolute rounded-full"
          style={{
            left: `${pctX(625)}%`,
            top: `${pctY(292)}%`,
            width: "15%",
            minWidth: 44,
            aspectRatio: "1 / 1.1",
            transform: "translate(-50%, -50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? "اژدها" : "dragon"}
        />
      )}

      {/* the boulder (draggable until placed) */}
      {!placed && (
        <div
          ref={boulderRef}
          {...(solved || done ? {} : boulderDrag.bind)}
          className="absolute"
          style={{
            left: `${pctX(BOULDER_HOME.x)}%`,
            top: `${pctY(BOULDER_HOME.y)}%`,
            width: "13%",
            minWidth: 60,
            aspectRatio: "1 / 1",
            transform: `translate(${boulderDrag.x}px, ${boulderDrag.y}px) translate(-50%, -50%)`,
            transition: boulderDrag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            zIndex: boulderDrag.dragging ? 35 : 20,
          }}
        >
          <button type="button" aria-label={fa ? "سنگ بزرگ" : "big boulder"} disabled={solved || done} className="block h-full w-full rounded-full border-none bg-transparent p-0" style={{ cursor: boulderDrag.dragging ? "grabbing" : "grab", filter: hlBoulder ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <svg viewBox="0 0 120 120" className="block w-full" aria-hidden>
              <circle cx="60" cy="60" r="54" fill="#90A4AE" stroke="#5D6D7E" strokeWidth="6" />
              <path d="M 28 32 q 16 12 7 30 M 78 24 q -9 19 7 28" fill="none" stroke="#5D6D7E" strokeWidth="4" strokeLinecap="round" />
              <circle cx="46" cy="54" r="6.5" fill="#37474F" />
              <circle cx="76" cy="54" r="6.5" fill="#37474F" />
              <circle cx="48" cy="52" r="2.2" fill="#fff" />
              <circle cx="78" cy="52" r="2.2" fill="#fff" />
              <path d="M 52 74 q 9 9 18 0" fill="none" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
              <ellipse cx="30" cy="86" rx="16" ry="8" fill="#7FCB8F" opacity="0.5" />
            </svg>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "اژدها از غار بیرون آمد و خوشحال است!" : "The dragon came out and is so happy!"
            : placed
              ? fa ? "سنگ کنار رفت! اژدها دارد می‌آید بیرون..." : "The rock is aside! The dragon is coming out..."
              : fa ? "اژدها نمی‌تواند از غار بیرون بیاید؛ سنگ بزرگ را به سمت بیرون بکش." : "The dragon can't leave the cave; drag the big rock outside."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "اژدها آزاد شد! 🐉" : "Dragon freed! 🐉"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7FCB8F", "#FFD154", "#F48FB1", "#4DD0E1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
