"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 363 — The Petrified Tree. DOCX: «جادوگر درخت را به سنگ        */
/* تبدیل کرده؛ آن را نجات بده!» / راه‌حل: «ورد تبدیل را از کتاب پیدا    */
/* کن و روی درخت بکش.» (ترکیب اشیا) Dusk courtyard of the castle: a    */
/* petrified tree (gray stone trunk, cracked texture, sad stone face,  */
/* tiny gray stone leaves) stands at left-center; two warm torches on  */
/* the courtyard wall. On the right, a big open magic book on a stand  */
/* holds THREE parchment rune cards, each with a clear pictogram:      */
/* TREE (the transform word — the only draggable card), STAR and       */
/* CLOUD (static, no drag bindings, cursor default). Drag the tree     */
/* card onto the petrified tree (overElement pad 16): the card sinks   */
/* in with sparkles, the cracks seal with gold, three green leaf       */
/* clusters pop in staggered, the sad face turns happy and a little    */
/* bird lands on a branch → win. Dropping anywhere else = silent       */
/* reset with sfx.click (no mistake possible). hintPulse glows the     */
/* book/card strongly and keeps a soft glow on the tree. Differs from  */
/* L353 (symbol dials) and L362 (picture-recipe cauldron): one         */
/* word-card matched to a target by pictogram identity.                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level363({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [cardGone, setCardGone] = useState(false);
  const [shiver, setShiver] = useState(false);
  const [sealed, setSealed] = useState(false);
  const [leaves, setLeaves] = useState(0);
  const [bird, setBird] = useState(false);
  const [done, setDone] = useState(false);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBook = hintPulse > 0 && !cardGone && !done && !solved;
  const hlTree = hintPulse > 0 && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setCardGone(true);
    sfx.sparkle();
    timers.current.push(
      setTimeout(() => {
        setShiver(true);
        sfx.unlock();
      }, 300)
    );
    timers.current.push(
      setTimeout(() => {
        setSealed(true);
        sfx.pop();
      }, 750)
    );
    timers.current.push(
      setTimeout(() => {
        setLeaves(1);
        sfx.sparkle();
      }, 1000)
    );
    timers.current.push(setTimeout(() => setLeaves(2), 1250));
    timers.current.push(
      setTimeout(() => {
        setLeaves(3);
        sfx.sparkle();
      }, 1500)
    );
    timers.current.push(
      setTimeout(() => {
        setBird(true);
        sfx.pop();
      }, 1850)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1980));
    timers.current.push(setTimeout(() => sfx.fanfare(), 2300));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2650)
    );
  }

  function dropCard(api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = overElement(cardRef, treeRef, 16);
    api.reset(); // spring back first
    if (!hit) {
      sfx.click(); // silent miss — the card itself is always the correct one
      return;
    }
    winSeq();
  }

  const dragCard = useDragMove((_d, api) => dropCard(api));

  return (
    <Scene bg="linear-gradient(180deg,#1C3340 0%,#274C3C 55%,#37654C 100%)">
      {/* drifting fireflies */}
      {[
        { x: 90, y: 90 },
        { x: 330, y: 70 },
        { x: 470, y: 130 },
        { x: 620, y: 60 },
        { x: 830, y: 110 },
        { x: 150, y: 300 },
        { x: 560, y: 230 },
      ].map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="pointer-events-none absolute"
          style={{
            left: `${(s.x / 900) * 96 + 2}%`,
            top: `${(s.y / 460) * 82 + 2}%`,
            width: "1.2%",
            opacity: 0.65,
            animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.2}s ease-in-out infinite`,
          }}
          aria-hidden
        >
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* courtyard scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* castle wall with battlements */}
          {Array.from({ length: 15 }).map((_, i) => (
            <rect key={i} x={i * 62} y="80" width="40" height="18" rx="3" fill="#3E4B40" />
          ))}
          <rect x="0" y="96" width="900" height="152" fill="#5E6E5C" />
          <line x1="0" y1="136" x2="900" y2="136" stroke="#4C5A4C" strokeWidth="4" opacity="0.6" />
          <line x1="0" y1="176" x2="900" y2="176" stroke="#4C5A4C" strokeWidth="4" opacity="0.6" />
          <line x1="0" y1="216" x2="900" y2="216" stroke="#4C5A4C" strokeWidth="4" opacity="0.6" />
          {[70, 210, 350, 490, 630, 770].map((x, i) => (
            <line key={i} x1={x} y1={i % 2 === 0 ? 96 : 136} x2={x} y2={i % 2 === 0 ? 136 : 176} stroke="#4C5A4C" strokeWidth="4" opacity="0.55" />
          ))}
          {/* torches with warm light */}
          {[95, 805].map((x, i) => (
            <g key={i}>
              <circle cx={x} cy="138" r="30" fill="#FFD154" opacity="0.12" />
              <rect x={x - 5} y="146" width="10" height="58" rx="4" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
              <path d={`M ${x - 12} 146 Q ${x} 138 ${x + 12} 146 L ${x + 9} 152 L ${x - 9} 152 Z`} fill="#5D4037" />
              <g transform={`translate(${x} 136)`}>
                <g style={{ animation: `breathe ${1 + i * 0.25}s ease-in-out infinite` }}>
                  <path d="M 0 -17 Q 9 -7 6 3 Q 3 10 0 10 Q -3 10 -6 3 Q -9 -7 0 -17 Z" fill="#FFB74D" stroke="#E65100" strokeWidth="2.5" />
                  <path d="M 0 -8 Q 4 -2 2 4 Q 1 7 0 7 Q -1 7 -2 4 Q -4 -2 0 -8 Z" fill="#FFE082" />
                </g>
              </g>
            </g>
          ))}
          {/* bushes along the wall base */}
          <ellipse cx="120" cy="252" rx="60" ry="26" fill="#3E6B4F" />
          <ellipse cx="420" cy="256" rx="52" ry="22" fill="#3E6B4F" />
          <ellipse cx="560" cy="250" rx="44" ry="20" fill="#35603F" />
          <ellipse cx="730" cy="254" rx="58" ry="24" fill="#3E6B4F" />
          {/* ground */}
          <rect x="0" y="356" width="900" height="104" fill="#2F5240" />
          <rect x="0" y="356" width="900" height="8" fill="#264434" />
          {[130, 320, 500, 660, 840].map((x, i) => (
            <path key={i} d={`M ${x} 400 q 4 -12 8 0 M ${x + 10} 402 q 4 -10 8 0`} stroke="#3E7E50" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          ))}

          {/* ===== the petrified tree (shivers while transforming) ===== */}
          <g style={{ animation: shiver ? "bob .13s ease-in-out 4" : undefined }}>
            <ellipse cx="235" cy="404" rx="72" ry="12" fill="#22392E" opacity="0.7" />
            {/* roots */}
            <path d="M 186 402 Q 196 392 204 378" stroke="#7A7A7A" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M 264 402 Q 254 392 246 378" stroke="#7A7A7A" strokeWidth="10" strokeLinecap="round" fill="none" />
            {/* stone trunk */}
            <path
              d="M 203 402 Q 205 318 214 252 Q 219 222 225 206 Q 231 222 236 252 Q 245 318 247 402 Z"
              fill="#969696"
              stroke="#616161"
              strokeWidth="5"
              strokeLinejoin="round"
              style={{ filter: sealed ? "drop-shadow(0 0 8px rgba(255,209,84,.55))" : undefined, transition: "filter .6s ease" }}
            />
            {/* branches */}
            <path d="M 219 258 Q 196 236 172 218" stroke="#8A8A8A" strokeWidth="13" strokeLinecap="round" fill="none" />
            <path d="M 231 258 Q 256 234 284 216" stroke="#8A8A8A" strokeWidth="13" strokeLinecap="round" fill="none" />
            <path d="M 225 208 Q 224 190 226 176" stroke="#8A8A8A" strokeWidth="10" strokeLinecap="round" fill="none" />
            {/* cracks: gray → sealed gold and faded */}
            <g style={{ transition: "opacity .6s ease" }}>
              <path d="M 216 388 l 7 -16 l -6 -14 l 8 -15" fill="none" strokeLinecap="round" strokeWidth="3.2" style={{ stroke: sealed ? "#C9A227" : "#5F5F5F", opacity: sealed ? 0.4 : 1, transition: "stroke .6s ease, opacity .6s ease" }} />
              <path d="M 236 372 l -6 -18 l 6 -16 l -5 -14" fill="none" strokeLinecap="round" strokeWidth="3.2" style={{ stroke: sealed ? "#C9A227" : "#5F5F5F", opacity: sealed ? 0.4 : 1, transition: "stroke .6s ease, opacity .6s ease" }} />
              <path d="M 196 244 l 10 -8 l 9 -2" fill="none" strokeLinecap="round" strokeWidth="2.8" style={{ stroke: sealed ? "#C9A227" : "#5F5F5F", opacity: sealed ? 0.4 : 1, transition: "stroke .6s ease, opacity .6s ease" }} />
            </g>
            {/* gray stone leaf clusters (fade away as green ones appear) */}
            {[
              { x: 168, y: 210 },
              { x: 225, y: 172 },
              { x: 286, y: 200 },
            ].map((p, i) => (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                <g style={{ opacity: leaves > i ? 0 : 1, transition: "opacity .5s ease" }}>
                  <circle r="15" fill="#ADADAD" stroke="#8A8A8A" strokeWidth="3.5" />
                  <circle cx="-12" cy="7" r="10" fill="#ADADAD" stroke="#8A8A8A" strokeWidth="3.5" />
                  <circle cx="12" cy="7" r="10" fill="#ADADAD" stroke="#8A8A8A" strokeWidth="3.5" />
                </g>
              </g>
            ))}
            {/* green leaf clusters pop in staggered */}
            {[
              { x: 168, y: 206 },
              { x: 225, y: 166 },
              { x: 286, y: 196 },
            ].map(
              (p, i) =>
                leaves > i && (
                  <g key={i} transform={`translate(${p.x} ${p.y})`}>
                    <g style={{ animation: "pop-in .45s ease both" }}>
                      <circle r="17" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3.5" />
                      <circle cx="-13" cy="8" r="11" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
                      <circle cx="13" cy="8" r="11" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" />
                      <circle cx="-5" cy="-6" r="3" fill="#C8E6C9" opacity="0.85" />
                    </g>
                  </g>
                )
            )}
            {/* stone face: sad → happy when sealed */}
            {!sealed ? (
              <g>
                <circle cx="211" cy="296" r="5.5" fill="#565656" />
                <circle cx="239" cy="296" r="5.5" fill="#565656" />
                <circle cx="212.5" cy="297.5" r="2.3" fill="#303030" />
                <circle cx="240.5" cy="297.5" r="2.3" fill="#303030" />
                <path d="M 204 287 L 214 290" stroke="#565656" strokeWidth="3" strokeLinecap="round" />
                <path d="M 246 287 L 236 290" stroke="#565656" strokeWidth="3" strokeLinecap="round" />
                <path d="M 212 318 Q 225 308 238 318" fill="none" stroke="#565656" strokeWidth="4" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <circle cx="211" cy="296" r="5.5" fill="#565656" />
                <circle cx="239" cy="296" r="5.5" fill="#565656" />
                <circle cx="212.5" cy="295" r="2.3" fill="#303030" />
                <circle cx="240.5" cy="295" r="2.3" fill="#303030" />
                <path d="M 212 313 Q 225 323 238 313" fill="none" stroke="#565656" strokeWidth="4" strokeLinecap="round" />
                <circle cx="201" cy="306" r="4.5" fill="#F8BBD0" opacity="0.65" />
                <circle cx="249" cy="306" r="4.5" fill="#F8BBD0" opacity="0.65" />
              </g>
            )}
            {/* golden rune seal + sparkle burst where the card sank in */}
            {cardGone && (
              <g transform="translate(225 266)">
                <g style={{ animation: "pop-in .4s ease both, breathe 1.7s .5s ease-in-out infinite" }}>
                  <circle r="14" fill="none" stroke="#FFD154" strokeWidth="3" opacity="0.9" />
                  <path d="M -6 0 H 6 M 0 -6 V 6 M -4.2 -4.2 L 4.2 4.2 M 4.2 -4.2 L -4.2 4.2" stroke="#FFD154" strokeWidth="2.6" strokeLinecap="round" />
                </g>
              </g>
            )}
            {cardGone &&
              [0, 1, 2, 3, 4].map((i) => (
                <g key={i} transform={`translate(${200 + i * 13} ${244 - (i % 2) * 14})`}>
                  <circle r={4 + (i % 2)} fill="#FFE082" style={{ animation: `float-up .9s ${i * 0.08}s ease-out both` }} />
                </g>
              ))}
            {/* little bird lands on the right branch */}
            {bird && (
              <g transform="translate(284 208)">
                <g style={{ animation: "pop-in .4s ease both" }}>
                  <g style={{ animation: "bob 1.6s ease-in-out infinite" }}>
                    <path d="M -12 -1 L -24 -6 L -20 3 Z" fill="#E65100" />
                    <ellipse cx="0" cy="0" rx="13" ry="10" fill="#FFB74D" stroke="#E65100" strokeWidth="3" />
                    <circle cx="9" cy="-9" r="7.5" fill="#FFB74D" stroke="#E65100" strokeWidth="3" />
                    <path d="M 15.5 -10 l 8 2.8 -8 3.2 Z" fill="#FF8F00" />
                    <circle cx="11" cy="-11" r="1.8" fill="#3E2723" />
                    <path d="M -7 -2 Q 1 -10 7 -2 Q 0 4 -7 -2 Z" fill="#FF8F00" opacity="0.85" />
                    <path d="M -2 10 l 0 6 M 4 10 l 0 6" stroke="#E65100" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                </g>
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* soft hint glow behind the tree (always subtle when hint used) */}
      {hlTree && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(225)}%`,
            top: `${pctY(285)}%`,
            width: "26%",
            aspectRatio: "1 / 1.1",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "rgba(255,209,84,0.13)",
            animation: "breathe 1.4s ease-in-out infinite",
            zIndex: 3,
          }}
          aria-hidden
        />
      )}

      {/* invisible tree drop zone */}
      <div
        ref={treeRef}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(225)}%`, top: `${pctY(292)}%`, width: "21%", aspectRatio: "1 / 1.15", transform: "translate(-50%, -50%)" }}
        aria-hidden
      />

      {/* the magic book on its stand */}
      <div className="absolute" style={{ left: "62%", top: "15%", width: "26%", minWidth: 150, zIndex: 15, filter: hlBook ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
        <svg viewBox="0 0 240 210" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
          {/* stand */}
          <line x1="120" y1="176" x2="72" y2="204" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
          <line x1="120" y1="176" x2="168" y2="204" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
          <line x1="92" y1="192" x2="148" y2="192" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" />
          {/* cover + pages */}
          <path d="M 20 46 Q 120 26 220 46 L 220 172 Q 120 192 20 172 Z" fill="#256B45" stroke="#1B4D31" strokeWidth="6" />
          <path d="M 30 56 Q 75 46 118 56 L 118 168 Q 75 178 30 168 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
          <path d="M 122 56 Q 165 46 210 56 L 210 168 Q 165 178 122 168 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
          <line x1="120" y1="52" x2="120" y2="172" stroke="#D9C08A" strokeWidth="3" />
          {/* decorative rune squiggles on the pages */}
          <path d="M 38 74 h 22 M 68 74 h 12 M 152 84 h 20 M 180 84 h 14" stroke="#C9B48A" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="3 4" fill="none" />
          <path d="M 138 158 h 26 M 172 158 h 18 M 38 156 h 24" stroke="#C9B48A" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="3 4" fill="none" />
          <path d="M 120 34 L 123.2 42.6 L 132.4 43.4 L 125.4 49.2 L 127.9 58.2 L 120 53.2 L 112.1 58.2 L 114.6 49.2 L 107.6 43.4 L 116.8 42.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.4" />
        </svg>

        {/* draggable TREE rune card (the transform word) */}
        {!cardGone && (
          <div
            ref={cardRef}
            {...(solved || done ? {} : dragCard.bind)}
            className="absolute"
            style={{
              left: "12%",
              top: "30%",
              width: "36%",
              aspectRatio: "100 / 66",
              zIndex: dragCard.dragging ? 50 : 6,
              transform: `translate(${dragCard.x}px, ${dragCard.y}px)`,
              transition: dragCard.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
            }}
          >
            <button
              type="button"
              aria-label={fa ? "کارت درخت" : "tree card"}
              disabled={solved || done}
              className="block w-full rounded-xl border-none bg-transparent p-0"
              style={{ cursor: dragCard.dragging ? "grabbing" : "grab" }}
            >
              <RuneCardArt>
                <g>
                  <rect x="-4" y="3" width="8" height="15" rx="3" fill="#8D6E63" stroke="#6D4C41" strokeWidth="2.4" />
                  <circle cx="0" cy="-6" r="11.5" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3" />
                  <circle cx="-7.5" cy="1" r="6.5" fill="#66BB6A" stroke="#2E7D32" strokeWidth="2.4" />
                  <circle cx="7.5" cy="1" r="6.5" fill="#66BB6A" stroke="#2E7D32" strokeWidth="2.4" />
                  <path d="M 11 -17 l 1.8 4.4 4.6 0.6 -3.4 3.2 0.9 4.6 -3.9 -2.3 -3.9 2.3 0.9 -4.6 -3.4 -3.2 4.6 -0.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" />
                </g>
              </RuneCardArt>
            </button>
          </div>
        )}

        {/* STAR rune card — not draggable */}
        <div className="absolute" style={{ left: "52%", top: "10%", width: "38%", aspectRatio: "100 / 66", zIndex: 5, cursor: "default" }} aria-hidden>
          <RuneCardArt>
            <path d="M 0 -14 L 4.1 -4.6 L 14 -3.8 L 6.6 3 L 8.8 12.8 L 0 7.6 L -8.8 12.8 L -6.6 3 L -14 -3.8 L -4.1 -4.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.6" strokeLinejoin="round" />
          </RuneCardArt>
        </div>

        {/* CLOUD rune card — not draggable */}
        <div className="absolute" style={{ left: "52%", top: "54%", width: "38%", aspectRatio: "100 / 66", zIndex: 5, cursor: "default" }} aria-hidden>
          <RuneCardArt>
            <g>
              <path d="M -16 8 Q -22 8 -22 2 Q -22 -4 -15 -4 Q -14 -12 -5 -12 Q 3 -12 5 -5 Q 14 -6 15 1 Q 16 8 8 8 L -16 8 Z" fill="#ECEFF1" stroke="#90A4AE" strokeWidth="2.8" strokeLinejoin="round" />
              <circle cx="-6" cy="0" r="1.7" fill="#607D8B" />
              <circle cx="4" cy="0" r="1.7" fill="#607D8B" />
              <path d="M -3 3.5 q 3 3 6 0" fill="none" stroke="#607D8B" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </RuneCardArt>
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E8D5]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "درخت نجات پیدا کرد!"
              : "The tree is saved!"
            : fa
              ? "واژهٔ تبدیل را از کتاب پیدا کن و روی درخت بکش!"
              : "Find the transform word in the book and drag it onto the tree!"}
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
            <span className="text-sm font-black">{fa ? "درخت نجات پیدا کرد! 🌳✨" : "The tree is saved! 🌳✨"}</span>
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

/* parchment rune card tile with decorative squiggles */
function RuneCardArt({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 100 66" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <rect x="2" y="2" width="96" height="62" rx="9" fill="#F7E7C3" stroke="#D9C08A" strokeWidth="3" />
      <path d="M 14 52 h 20 M 40 52 h 14 M 60 52 h 22" stroke="#B99B62" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" fill="none" />
      <path d="M 14 58 h 30 M 50 58 h 18" stroke="#C9B48A" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 4" fill="none" />
      <g transform="translate(50 25)">{children}</g>
    </svg>
  );
}
