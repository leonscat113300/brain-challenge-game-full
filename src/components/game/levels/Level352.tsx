"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 352 — The Magic Tree. DOCX: «درخت جادویی خشک شده است.» /       */
/* راه‌حل: «قطره آب را از ابر بگیر و روی ریشه درخت بریز.» (Drag) A      */
/* daylight magic garden. Right side: a dried magic tree — bare zigzag  */
/* branches, a sad face on the trunk, dry cracked ground and visible    */
/* roots at its base. Left-top: a fluffy gray cloud holding ONE plump   */
/* glossy blue water drop that gently bobs. The kid DRAGS the drop out  */
/* of the cloud down to the root zone (invisible target verified with   */
/* overElement): the drop sinks in with expanding splash ripples, then  */
/* the tree revives in stages — green leaf clusters pop in one-by-one,  */
/* pink blossoms appear, the trunk face smiles, a heart floats up →     */
/* win (progress 0.5 at splash, 1 at full bloom). Dropping elsewhere =  */
/* the drop returns to the cloud (no mistake). Tapping the tree before  */
/* watering = gentle mistake + shake. hintPulse targets the cloud drop. */
/* Differs from L305/L347 charge mechanics and any earlier jar/tap      */
/* watering: one glossy drop drag with a staged revival animation.      */
/* ------------------------------------------------------------------ */

const LEAVES: Array<[number, number, number]> = [
  [645, 222, 15],
  [752, 214, 15],
  [690, 226, 13],
  [660, 280, 14],
  [740, 272, 14],
  [700, 258, 14],
  [672, 250, 11],
  [728, 244, 11],
];

const BLOSSOMS: Array<[number, number]> = [
  [660, 285],
  [700, 262],
  [740, 276],
  [645, 224],
  [752, 216],
  [690, 228],
];

export default function Level352({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [delivered, setDelivered] = useState(false);
  const [splash, setSplash] = useState(false);
  const [leavesIn, setLeavesIn] = useState(false);
  const [smile, setSmile] = useState(false);
  const [bloom, setBloom] = useState(false);
  const [heartIn, setHeartIn] = useState(false);
  const [shakeTree, setShakeTree] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlDrop = hintPulse > 0 && !delivered && !done && !solved;

  function tapTree() {
    if (solved || doneRef.current || delivered) return;
    sfx.fail();
    onMistake({
      fa: "ریشه‌ها تشنه‌اند؛ اول آب بگیر!",
      en: "The roots are thirsty; get water first!",
    });
    setShakeTree(true);
    timers.current.push(setTimeout(() => setShakeTree(false), 500));
  }

  const dropRef = useRef<HTMLDivElement | null>(null);
  const rootZoneRef = useRef<HTMLDivElement | null>(null);
  const drop = useDragMove((_, { reset }) => {
    if (solved || doneRef.current || delivered) return;
    if (overElement(dropRef, rootZoneRef, 18)) {
      /* the drop sinks into the roots: splash, then staged revival */
      setDelivered(true);
      setSplash(true);
      sfx.pop();
      onProgress(0.5);
      timers.current.push(
        setTimeout(() => {
          setLeavesIn(true);
          sfx.chime();
        }, 900)
      );
      timers.current.push(
        setTimeout(() => {
          setSmile(true);
          setBloom(true);
          sfx.unlock();
          onProgress(1);
        }, 1800)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 2150));
      timers.current.push(
        setTimeout(() => {
          setHeartIn(true);
        }, 2400)
      );
      timers.current.push(setTimeout(() => sfx.fanfare(), 2750));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 3100)
      );
    } else {
      /* dropped elsewhere → the drop returns to its cloud (no mistake) */
      sfx.whoosh();
      reset();
    }
  });

  return (
    <Scene bg="linear-gradient(180deg,#7EC8E3 0%,#A8D8B9 60%,#CDEBC9 100%)">
      {/* local keyframes for the splash ripples (not in globals.css) */}
      <style>{`@keyframes ripple { 0% { transform: scale(0.3); opacity: 0.95; } 100% { transform: scale(1.9); opacity: 0; } }`}</style>

      {/* garden scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* sun with a cute face */}
          <g transform="translate(830 58)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="0" y1="-32" x2="0" y2="-42" stroke="#F9A825" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a})`} />
            ))}
            <circle r="24" fill="#FFE082" stroke="#F9A825" strokeWidth="5" />
            <circle cx="-8" cy="-2" r="3.2" fill="#795548" />
            <circle cx="8" cy="-2" r="3.2" fill="#795548" />
            <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#795548" strokeWidth="3.4" strokeLinecap="round" />
          </g>

          {/* soft hills + meadow */}
          <ellipse cx="180" cy="352" rx="280" ry="55" fill="#BFDCA6" opacity="0.85" />
          <ellipse cx="720" cy="345" rx="320" ry="65" fill="#B2D89E" opacity="0.85" />
          <rect x="0" y="352" width="900" height="108" fill="#A5D6A7" />
          <path d="M 120 444 q 3 -10 6 0 M 126 444 q 3 -8 6 0 M 400 448 q 3 -10 6 0 M 406 448 q 3 -8 6 0 M 560 446 q 3 -10 6 0 M 866 440 q 3 -10 6 0" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* two little flowers */}
          {[
            { x: 150, y: 418, petal: "#F48FB1", mid: "#FFF176" },
            { x: 320, y: 428, petal: "#FFF176", mid: "#F48FB1" },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <line x1="0" y1="0" x2="0" y2="-14" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx="0" cy="-19" r="4.5" fill={f.petal} transform={`rotate(${a} 0 -14) translate(0 -5)`} />
              ))}
              <circle cx="0" cy="-19" r="3" fill={f.mid} />
            </g>
          ))}

          {/* fluffy gray cloud with a sleepy face */}
          <g transform="translate(185 105)">
            <ellipse cx="0" cy="8" rx="85" ry="36" fill="#B0BEC5" stroke="#90A4AE" strokeWidth="5" />
            <circle cx="-52" cy="-2" r="26" fill="#B0BEC5" stroke="#90A4AE" strokeWidth="5" />
            <circle cx="-10" cy="-20" r="30" fill="#B0BEC5" stroke="#90A4AE" strokeWidth="5" />
            <circle cx="38" cy="-8" r="27" fill="#B0BEC5" stroke="#90A4AE" strokeWidth="5" />
            <path d="M -24 0 q 5 5 10 0 M 12 0 q 5 5 10 0" fill="none" stroke="#546E7A" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M -6 14 q 8 7 16 0" fill="none" stroke="#546E7A" strokeWidth="3.4" strokeLinecap="round" />
          </g>

          {/* the dried magic tree */}
          <g style={{ animation: shakeTree ? "shake-hard .45s ease-in-out" : undefined, transformBox: "fill-box", transformOrigin: "center" }}>
            {/* dry cracked patch (turns grassy when blooming) */}
            <ellipse cx="700" cy="428" rx="115" ry="20" fill={bloom ? "#9CCC65" : "#D7CCC8"} stroke={bloom ? "#7CB342" : "#BCAAA4"} strokeWidth="4" />
            {!bloom && (
              <g stroke="#A1887F" strokeWidth="3" strokeLinecap="round" fill="none">
                <path d="M 640 428 l 14 -6 l 12 4" />
                <path d="M 700 436 l 10 -8 l 14 2" />
                <path d="M 762 426 l -12 -6 l -10 4" />
              </g>
            )}
            {/* roots */}
            <g stroke="#6D4C41" strokeWidth="7" strokeLinecap="round" fill="none">
              <path d="M 700 404 C 685 412 668 410 650 418" />
              <path d="M 700 404 C 716 412 734 412 752 420" />
              <path d="M 700 406 C 700 414 696 420 690 424" />
              <path d="M 702 406 C 704 414 710 418 718 424" />
            </g>
            {/* trunk */}
            <path d="M 686 405 C 690 360 688 330 690 302 L 712 302 C 714 335 712 365 716 405 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
            {/* bare zigzag branches */}
            <g stroke="#8D6E63" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M 692 312 L 660 280 L 672 250 L 645 222" />
              <path d="M 710 302 L 740 272 L 728 244 L 752 214" />
              <path d="M 701 304 L 705 258 L 690 226" />
            </g>
            {/* trunk face: sad → happy */}
            {smile ? (
              <g>
                <circle cx="692" cy="340" r="4.6" fill="#3E2723" />
                <circle cx="710" cy="340" r="4.6" fill="#3E2723" />
                <path d="M 693 352 q 8 8 16 0" fill="none" stroke="#3E2723" strokeWidth="4" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <circle cx="692" cy="340" r="4.6" fill="#3E2723" />
                <circle cx="710" cy="340" r="4.6" fill="#3E2723" />
                <path d="M 693 358 q 8 -8 16 0" fill="none" stroke="#3E2723" strokeWidth="4" strokeLinecap="round" />
                <path d="M 686 331 l 10 3 M 716 331 l -10 3" stroke="#3E2723" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}
            {/* leaves pop in one-by-one */}
            {leavesIn &&
              LEAVES.map(([x, y, s], i) => (
                <g key={`l-${i}`} transform={`translate(${x} ${y})`} style={{ animation: `pop-in .4s ${i * 0.15}s ease both` }}>
                  <circle r={s} fill="#7FCB8F" stroke="#4E9E63" strokeWidth="4" />
                  <circle cx={s * 0.45} cy={s * 0.4} r={s * 0.62} fill="#66BB6A" stroke="#4E9E63" strokeWidth="3.4" />
                </g>
              ))}
            {/* pink blossoms */}
            {bloom &&
              BLOSSOMS.map(([x, y], i) => (
                <g key={`b-${i}`} transform={`translate(${x} ${y})`} style={{ animation: `pop-in .35s ${i * 0.1}s ease both` }}>
                  <circle r="7" fill="#F8BBD0" stroke="#F48FB1" strokeWidth="3" />
                  <circle r="2.6" fill="#F48FB1" />
                </g>
              ))}
            {/* magic sparkles when blooming */}
            {bloom &&
              [
                [640, 250],
                [762, 240],
                [700, 192],
              ].map(([x, y], i) => (
                <path key={`s-${i}`} d="M0 -8 L2.3 -2.3 L8 0 L2.3 2.3 L0 8 L-2.3 2.3 L-8 0 L-2.3 -2.3 Z" fill="#FFE082" transform={`translate(${x} ${y})`} style={{ animation: `breathe ${1.2 + i * 0.2}s ease-in-out infinite` }} />
              ))}
            {/* floating heart */}
            {heartIn && (
              <g transform="translate(700 250)" style={{ animation: "float-up 1.6s ease-out forwards" }}>
                <path d="M 0 5 C -1.5 -2 -13 -4 -13 4 C -13 9.5 -5.5 13.5 0 19 C 5.5 13.5 13 9.5 13 4 C 13 -4 1.5 -2 0 5 Z" fill="#F48FB1" stroke="#C24B78" strokeWidth="3" />
              </g>
            )}
          </g>

          {/* splash ripples at the roots */}
          {splash && (
            <g fill="none" stroke="#4FC3F7" strokeWidth="5">
              {[0, 1, 2].map((i) => (
                <circle key={i} cx="700" cy="406" r="20" opacity="0" style={{ animation: `ripple .9s ${i * 0.16}s ease-out forwards`, transformBox: "fill-box", transformOrigin: "center" }} />
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* invisible root drop zone */}
      <div ref={rootZoneRef} className="pointer-events-none absolute" style={{ left: "77%", top: "75.9%", width: "14.4%", height: "8.6%", transform: "translate(-50%, -50%)" }} aria-hidden />
      {/* dashed affordance while dragging the drop */}
      {drop.dragging && !delivered && (
        <div className="pointer-events-none absolute rounded-full" style={{ left: "77%", top: "75.9%", width: "14.4%", height: "8.6%", border: "3px dashed #0288D1", opacity: 0.7, transform: "translate(-50%, -50%)" }} aria-hidden />
      )}

      {/* dried tree tap target (gentle mistake before watering) */}
      <button type="button" onClick={tapTree} disabled={delivered || solved || done} className="absolute rounded-2xl" style={{ left: "76.7%", top: "59.4%", width: "18.1%", height: "43.7%", transform: "translate(-50%, -50%)", background: "transparent", cursor: "pointer" }} aria-label={fa ? "درخت خشک" : "dried tree"} />

      {/* the glossy water drop (drag it to the roots) */}
      <div
        ref={dropRef}
        {...(delivered || solved || done ? {} : drop.bind)}
        className="absolute"
        style={{
          left: "21.8%",
          top: "23.4%",
          width: "6%",
          minWidth: 44,
          aspectRatio: "44 / 60",
          transform: `translate(${drop.x}px, ${drop.y}px) translate(-50%, -50%)`,
          transition: drop.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1), opacity .4s ease",
          opacity: delivered ? 0 : 1,
          zIndex: drop.dragging ? 35 : 20,
          pointerEvents: delivered ? "none" : "auto",
        }}
      >
        <button type="button" aria-label={fa ? "قطرهٔ آب" : "water drop"} disabled={delivered || solved || done} className="block w-full rounded-full border-none bg-transparent p-0" style={{ cursor: drop.dragging ? "grabbing" : "grab", filter: hlDrop ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <span className="block" style={{ width: "100%", animation: "bob 1.8s ease-in-out infinite alternate" }}>
            <svg viewBox="0 0 44 60" className="block w-full" aria-hidden>
              <path d="M 22 6 C 28 18 36 28 36 40 A 14 14 0 1 1 8 40 C 8 28 16 18 22 6 Z" fill="#4FC3F7" stroke="#0288D1" strokeWidth="4" />
              <ellipse cx="16" cy="38" rx="4.5" ry="7" fill="#fff" opacity="0.75" transform="rotate(-18 16 38)" />
              <circle cx="27" cy="30" r="2.5" fill="#fff" opacity="0.9" />
            </svg>
          </span>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33513C]">
          {done
            ? fa
              ? "درخت جادویی دوباره سبز شد!"
              : "The magic tree is green again!"
            : splash
              ? fa
                ? "آب به ریشه‌ها رسید؛ درخت جان می‌گیرد..."
                : "Water reached the roots; the tree is waking up..."
              : fa
                ? "قطرهٔ آب را از ابر بگیر و روی ریشه‌های درخت ببر."
                : "Grab the water drop from the cloud and bring it to the tree roots."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "درخت جان گرفت! 🌳" : "The tree lives! 🌳"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#FFD154", "#7FCB8F", "#4FC3F7"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
