"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 358 — The Flying Hat. DOCX: «کلاه جادوگر پرواز نمی‌کند.» /     */
/* راه‌حل: «پر جادویی را به کلاه وصل کن و ورد روی کاغذ را لمس کن.»       */
/* (ترکیب اشیا) Cozy wizard-tower room: a big purple wizard hat (with  */
/* star band) on a wooden stool at center-right; a glowing golden      */
/* feather on the floor bottom-left; a pinned parchment at the left    */
/* shows the spell word آبَرَکَدَبَرا (identical string in both         */
/* languages) drawn large with a star. STEP 1: drag the feather onto   */
/* the hat (overElement vs hatRef, pad 16) → it sticks into the hat    */
/* band (pop + sparkle, progress 0.5). STEP 2: tap the scroll's spell  */
/* word → the hat lifts off the stool and hovers/bobs mid-air with a   */
/* golden glow and tiny trailing stars → win (progress 1). Tapping the */
/* scroll before the feather = mistake («کلاه هنوز پر ندارد؛ اول پر را */
/* وصل کن!»); dropping the feather elsewhere = gentle return (no       */
/* mistake). hintPulse targets the feather first, then the scroll.     */
/* Differs from L351 (hidden wand + hand-off delivery drag): here two  */
/* objects are COMBINED (feather attach) and the trigger is a spell-   */
/* word tap, not a delivery drop.                                      */
/* ------------------------------------------------------------------ */

const SPELL = "آبَرَکَدَبَرا";

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level358({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [attached, setAttached] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [shakeScroll, setShakeScroll] = useState(false);
  const [done, setDone] = useState(false);
  const featherRef = useRef<HTMLDivElement | null>(null);
  const hatRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlFeather = hintPulse > 0 && !attached && !done && !solved;
  const hlScroll = hintPulse > 0 && attached && !done && !solved;

  function tapScroll() {
    if (solved || doneRef.current) return;
    if (!attached) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "کلاه هنوز پر ندارد؛ اول پر را وصل کن!",
        en: "The hat has no feather yet; attach it first!",
      });
      setShakeScroll(true);
      timers.current.push(setTimeout(() => setShakeScroll(false), 500));
      return;
    }
    /* spell tap → the hat takes off */
    doneRef.current = true;
    setHovering(true);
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

  const featherDrag = useDragMove((_d, { reset }) => {
    if (solved || doneRef.current || attached) {
      reset();
      return;
    }
    if (overElement(featherRef, hatRef, 16)) {
      /* feather sticks into the hat band */
      reset();
      setAttached(true);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 140));
      onProgress(0.5);
    } else {
      /* dropped anywhere else → gentle return, no mistake */
      reset();
      sfx.click();
    }
  });

  return (
    <Scene bg="linear-gradient(180deg,#3B2A55 0%,#5A3E7E 60%,#6B4E9B 100%)">
      {/* floating sparkles */}
      {[
        { x: 300, y: 200 },
        { x: 420, y: 70 },
        { x: 530, y: 140 },
        { x: 760, y: 80 },
        { x: 845, y: 210 },
        { x: 60, y: 320 },
        { x: 250, y: 330 },
        { x: 870, y: 60 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* round star window */}
          <g transform="translate(368 86)">
            <circle r="44" fill="#241A4D" stroke="#8A6D3B" strokeWidth="7" />
            <line x1="-44" y1="0" x2="44" y2="0" stroke="#8A6D3B" strokeWidth="6" />
            <line x1="0" y1="-44" x2="0" y2="44" stroke="#8A6D3B" strokeWidth="6" />
            <path d="M -12 -12 L -8 -4 L 1 -3 L -5 3 L -3 12 L -12 7 L -21 12 L -19 3 L -25 -3 L -16 -4 Z" fill="#FFE9A8" opacity="0.9" />
            <circle cx="17" cy="15" r="6" fill="#B39DDB" opacity="0.85" />
          </g>
          {/* floor + rug */}
          <rect x="0" y="372" width="900" height="88" fill="#4A3368" />
          <rect x="0" y="372" width="900" height="8" fill="#3E2B58" />
          <ellipse cx="470" cy="410" rx="250" ry="24" fill="#5E4390" stroke="#7E63B5" strokeWidth="4" strokeDasharray="16 10" />
          {/* stool shadow */}
          <ellipse cx="628" cy="418" rx="88" ry="12" fill="#2F2143" opacity="0.6" />
          {/* wooden stool */}
          <g>
            <line x1="594" y1="354" x2="582" y2="414" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
            <line x1="662" y1="354" x2="674" y2="414" stroke="#5D4037" strokeWidth="10" strokeLinecap="round" />
            <line x1="588" y1="392" x2="668" y2="392" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="628" cy="348" rx="64" ry="14" fill="#8A6D3B" stroke="#5D4037" strokeWidth="5" />
          </g>
          {/* the wizard hat (lifts + bobs after the spell is tapped) */}
          <g style={{ animation: hovering ? "bob 2s ease-in-out infinite" : undefined, filter: hovering ? "drop-shadow(0 0 16px rgba(255,209,84,.9))" : undefined, transition: "filter .4s ease" }}>
            {/* bent-tip cone */}
            <path d="M 566 336 C 578 268 596 218 618 186 C 627 172 642 168 645 181 C 648 194 636 200 641 214 C 656 260 678 306 690 336 Z" fill="#7E57C2" stroke="#5E4B8B" strokeWidth="6" strokeLinejoin="round" />
            {/* hat band */}
            <rect x="566" y="316" width="124" height="22" fill="#5E4B8B" />
            {/* the feather sticks into the band after STEP 1 */}
            {attached && (
              <g transform="translate(672 314) rotate(24)">
                <g style={{ animation: "pop-in .35s ease both", transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                  <path d="M 0 0 C -14 -18 -14 -52 0 -74 C 14 -52 14 -18 0 0 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
                  <line x1="0" y1="-8" x2="0" y2="-66" stroke="#FFE082" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="0" y1="0" x2="0" y2="14" stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
                </g>
              </g>
            )}
            {/* star + buckle on the band */}
            <path d="M 598 318 L 602 328 L 613 329 L 605 336 L 608 346 L 598 340 L 588 346 L 591 336 L 583 329 L 594 328 Z" fill="#FFD154" opacity="0.95" />
            <rect x="614" y="319" width="28" height="15" rx="6" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            {/* brim */}
            <ellipse cx="628" cy="338" rx="78" ry="15" fill="#7E57C2" stroke="#5E4B8B" strokeWidth="6" />
          </g>
          {/* tiny trailing stars while the hat hovers */}
          {hovering &&
            [
              { x: 536, y: 240, s: 1, d: 0 },
              { x: 716, y: 226, s: 0.8, d: 0.12 },
              { x: 628, y: 132, s: 0.9, d: 0.24 },
            ].map((st, i) => (
              <g key={i} transform={`translate(${st.x} ${st.y}) scale(${st.s})`}>
                <g style={{ animation: `star-pop .5s ${st.d}s ease both` }}>
                  <path d="M0 -11 L3.4 -3.6 L11 -2.6 L5.4 3 L7.4 11 L0 6.8 L-7.4 11 L-5.4 3 L-11 -2.6 L-3.4 -3.6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" />
                </g>
              </g>
            ))}
        </svg>
      </div>

      {/* invisible drop zone over the hat */}
      <div ref={hatRef} className="pointer-events-none absolute" style={{ left: `${pctX(628)}%`, top: `${pctY(270)}%`, width: "21%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }} aria-hidden />

      {/* pinned parchment scroll with the spell word */}
      <div className="absolute" style={{ left: "4%", top: "15%", width: "21%", minWidth: 108, zIndex: 15, animation: shakeScroll ? "shake-hard .45s ease-in-out" : undefined }}>
        <button type="button" onClick={tapScroll} disabled={solved || done} aria-label={fa ? "طومار ورد جادویی" : "magic spell scroll"} className="block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hlScroll ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <svg viewBox="0 0 210 140" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
            <circle cx="105" cy="10" r="8" fill="#EF5350" stroke="#B34A42" strokeWidth="3" />
            <path d="M 14 20 Q 105 6 196 20 L 190 118 Q 105 132 20 118 Z" fill="#FFF7E0" stroke="#D9C08A" strokeWidth="4" />
            <path d="M 105 34 L 110 47 L 124 48 L 113 56 L 117 70 L 105 62 L 93 70 L 97 56 L 86 48 L 100 47 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            <text x="105" y="100" textAnchor="middle" fontSize="30" fontWeight="900" fill="#5E4B8B">{SPELL}</text>
            <path d="M 40 116 h 24 M 76 116 h 18 M 110 116 h 26 M 148 116 h 20" stroke="#C9A227" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          </svg>
        </button>
      </div>

      {/* the glowing feather (draggable until attached) */}
      {!attached && (
        <div
          ref={featherRef}
          {...(solved || done ? {} : featherDrag.bind)}
          className="absolute"
          style={{
            left: `${pctX(170)}%`,
            top: `${pctY(362)}%`,
            width: "9%",
            minWidth: 52,
            transform: `translate(${featherDrag.x}px, ${featherDrag.y}px) translate(-50%, -50%)`,
            transition: featherDrag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            zIndex: featherDrag.dragging ? 35 : 20,
          }}
        >
          <button type="button" aria-label={fa ? "پر جادویی درخشان" : "glowing magic feather"} disabled={solved || done} className="block w-full rounded-full border-none bg-transparent p-0" style={{ cursor: featherDrag.dragging ? "grabbing" : "grab", filter: hlFeather ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <svg viewBox="0 0 64 116" className="block w-full" style={{ animation: "breathe 2s ease-in-out infinite" }} aria-hidden>
              <g style={{ filter: "drop-shadow(0 0 8px rgba(255,224,130,.9))" }}>
                <path d="M 32 6 C 12 20 10 56 32 82 C 54 56 52 20 32 6 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
                <line x1="32" y1="14" x2="32" y2="74" stroke="#FFE082" strokeWidth="3.5" strokeLinecap="round" />
              </g>
              <line x1="32" y1="80" x2="32" y2="106" stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
              <path d="M 32 106 l -5 6 M 32 106 l 5 6" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "کلاه پرواز کرد! ورد جادویی کار کرد." : "The hat is flying! The spell worked."
            : attached
              ? fa ? "حالا ورد روی طومار را لمس کن تا کلاه پرواز کند!" : "Now tap the spell on the scroll to make the hat fly!"
              : fa ? "کلاه جادوگر پرواز نمی‌کند؛ پر جادویی را روی کلاه بکش." : "The wizard's hat can't fly; drag the magic feather onto the hat."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "کلاه پر دارد و پرواز می‌کند! 🎩✨" : "The hat has its feather and flies! 🎩✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B39DDB", "#7E57C2", "#FFE082"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
