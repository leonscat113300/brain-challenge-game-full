"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 266 — The Lost Kite. DOCX: کودک در پارک بادبادکش را گم کرده    */
/* است / نخ بادبادک را از پشت درخت پیدا کن و به دست کودک برگردان.       */
/* (Hidden Object) Two phases: (1) the kite string spool hides behind   */
/* the tree trunk — only a tiny loop peeks out; tap the loop to reveal  */
/* the spool; (2) drag the spool to the child's empty hands → the       */
/* string stretches to the kite stuck in the tree, the kite sails       */
/* down and the child hugs it → win. Tapping the kite itself = mistake. */
/* Differs from other hidden-object levels: peek-loop discovery + a     */
/* spool delivery that physically re-draws the string to the kite.      */
/* ------------------------------------------------------------------ */

export default function Level266({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [kiteDown, setKiteDown] = useState(false);
  const [done, setDone] = useState(false);
  const spoolRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  };

  const findString = () => {
    if (solved || doneRef.current || found) return;
    setFound(true);
    sfx.sparkle();
    onProgress(0.45);
  };

  const tapKite = () => {
    if (solved || doneRef.current || kiteDown || delivering) return;
    sfx.fail();
    onMistake({
      fa: found
        ? "بادبادک توی درخت گیر کرده؛ قرقرهٔ نخ را به دست کودک برسان!"
        : "بادبادک بلند است؛ اول نخش را از پشت درخت پیدا کن!",
      en: found
        ? "The kite is stuck in the tree; bring the spool to the child's hand!"
        : "The kite is high up; first find its string behind the tree!",
    });
  };

  const drag = useDragMove((d, api) => {
    api.reset();
    if (doneRef.current || !found || delivering) return;
    if (!d.everMoved) return;
    if (spoolRef.current && handRef.current && overElement(spoolRef, handRef, 20)) {
      setDelivering(true);
      sfx.click();
      onProgress(0.85);
      timers.current.push(
        setTimeout(() => {
          setKiteDown(true);
          sfx.whoosh();
          timers.current.push(setTimeout(() => sfx.chime(), 800));
          timers.current.push(setTimeout(finish, 2000));
        }, 700)
      );
      return;
    }
    sfx.tick();
    onMistake({
      fa: "قرقرهٔ نخ را بکش و در دست کودک رها کن!",
      en: "Drag the spool into the child's hand and release!",
    });
  });

  const highlightLoop = hintPulse > 0 && !solved && !found;
  const highlightSpool = hintPulse > 0 && !solved && found && !delivering;

  return (
    <Scene bg="linear-gradient(180deg,#DCEDC8 0%,#C5E1A5 55%,#AED581 100%)">
      {/* sun */}
      <div className="pointer-events-none absolute" style={{ right: "6%", top: "5%" }} aria-hidden>
        <div className="rounded-full" style={{ width: 40, height: 40, background: "#FFE082", border: "3px solid #FFB300", animation: "breathe 3s ease-in-out infinite" }} />
      </div>

      {/* kite stuck in the tree */}
      <div className="absolute cursor-pointer" style={{ left: "56%", top: "6%", width: "20%" }} onClick={tapKite} aria-hidden>
        <svg
          viewBox="0 0 100 120"
          className="block w-full"
          style={{
            transform: kiteDown ? "translate(-200%, 215%) rotate(-14deg)" : "rotate(-8deg)",
            transition: "transform 1.6s cubic-bezier(.4,.1,.3,1)",
            animation: kiteDown || delivering ? undefined : "bob 2.6s ease-in-out infinite",
          }}
        >
          <path d="M50 6 L82 44 L50 82 L18 44 Z" fill="#F06292" stroke="#AD3B66" strokeWidth="4" />
          <path d="M50 6 L50 82 M18 44 L82 44" stroke="#AD3B66" strokeWidth="3" />
          <path d="M50 82 q-8 10 -2 18 q8 8 -2 14" fill="none" stroke="#AD3B66" strokeWidth="2.5" strokeDasharray="4 4" />
        </svg>
      </div>

      {/* big tree */}
      <div className="absolute" style={{ right: "4%", top: "14%", width: "42%" }} aria-hidden>
        <svg viewBox="0 0 200 300" className="block w-full">
          {/* canopy */}
          <circle cx="100" cy="86" r="66" fill="#66BB6A" stroke="#2E7D32" strokeWidth="5" />
          <circle cx="52" cy="110" r="40" fill="#81C784" stroke="#2E7D32" strokeWidth="4" />
          <circle cx="148" cy="112" r="42" fill="#81C784" stroke="#2E7D32" strokeWidth="4" />
          {/* trunk */}
          <path d="M84 150 q-4 90 -10 132 h52 q-6 -42 -10 -132 Z" fill="#795548" stroke="#4E342E" strokeWidth="5" />
        </svg>
        {/* hidden string loop peeking at trunk edge — invisible-ish */}
        {!found && !delivering && !kiteDown && (
          <button
            onClick={findString}
            disabled={solved || done}
            aria-label={fa ? "نخ پشت درخت" : "string behind tree"}
            className="absolute cursor-pointer"
            style={{ left: "34%", top: "62%", width: "22%", height: "16%", background: "transparent", border: "none", filter: highlightLoop ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 40 30" className="block h-full w-full">
              <ellipse cx="20" cy="15" rx="13" ry="8" fill="none" stroke="#AD3B66" strokeWidth="3.5" strokeDasharray="5 3" opacity="0.85" />
            </svg>
          </button>
        )}
      </div>

      {/* child with empty hands */}
      <div className="absolute" style={{ left: "8%", top: "38%", width: "34%" }} aria-hidden>
        <svg viewBox="0 0 170 210" className="block w-full">
          {/* head */}
          <circle cx="82" cy="42" r="24" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M58 38 a24 24 0 0 1 48 0 q0 -14 -10 -18 q-16 -6 -28 0 q-10 4 -10 18 Z" fill="#5D4037" stroke="#3B2E5A" strokeWidth="3" />
          {/* face: sad until kite returns */}
          {kiteDown || done ? (
            <path d="M72 48 q10 8 20 0" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          ) : (
            <path d="M72 52 q10 -6 20 0" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          )}
          <circle cx="73" cy="42" r="2.2" fill="#3B2E5A" />
          <circle cx="91" cy="42" r="2.2" fill="#3B2E5A" />
          {/* tear when sad */}
          {!(kiteDown || done) && <path d="M96 50 q3 6 0 10 q-3 -4 0 -10" fill="#90CAF9" />}
          {/* body */}
          <rect x="62" y="68" width="40" height="52" rx="13" fill="#26A69A" stroke="#3B2E5A" strokeWidth="3.5" />
          {/* arms: reach out when delivering; hold kite at end */}
          {kiteDown || done ? (
            <g>
              <path d="M64 80 q-14 8 -10 24" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
              <path d="M100 80 q14 8 10 24" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
              <path d="M74 128 q8 10 18 0 l-9 16 Z" fill="#26A69A" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M68 148 l8 42 M92 148 l-4 42" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path d="M64 78 q-12 4 -12 16" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
              <path d="M100 78 q12 4 12 16" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
              <path d="M70 132 l8 42 M92 132 l-4 42" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
            </g>
          )}
        </svg>
        {/* hand drop zone */}
        <div ref={handRef} className="absolute" style={{ left: "28%", top: "34%", width: "44%", height: "24%" }} aria-hidden />
      </div>

      {/* revealed spool — draggable */}
      {found && !delivering && !kiteDown && (
        <div
          ref={spoolRef}
          {...drag.bind}
          aria-label={fa ? "قرقرهٔ نخ" : "string spool"}
          className="absolute cursor-grab"
          style={{ left: "62%", top: "56%", width: "13%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightSpool ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 70 60" className="block w-full">
            <path d="M8 30 q26 -26 54 -14" fill="none" stroke="#AD3B66" strokeWidth="3.5" strokeDasharray="5 4" />
            <rect x="18" y="28" width="34" height="22" rx="6" fill="#8D6E63" stroke="#4E342E" strokeWidth="3.5" />
            <ellipse cx="35" cy="39" rx="12" ry="7" fill="#F06292" stroke="#AD3B66" strokeWidth="3" />
          </svg>
        </div>
      )}
      {/* spool flying string after delivery */}
      {delivering && !kiteDown && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M420 330 C330 240 300 200 280 120" fill="none" stroke="#AD3B66" strokeWidth="3" strokeDasharray="6 5" opacity="0.8" />
        </svg>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33691E]">
          {done
            ? fa
              ? "بادبادک برگشت؛ بچه شاد است!"
              : "The kite is back — the child is happy!"
            : kiteDown
              ? fa
                ? "بادبادک پایین آمد!"
                : "The kite sailed down!"
              : delivering
                ? fa
                  ? "نخ به دست کودک رسید..."
                  : "The string reached the child..."
                : found
                  ? fa
                    ? "قرقرهٔ نخ را به دست کودک برسان."
                    : "Bring the spool to the child's hand."
                  : fa
                    ? "به پشت درخت نگاه کن؛ چیزی بیرون زده!"
                    : "Look behind the tree — something peeks out!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#F06292", color: "#fff", border: "3px solid #AD3B66", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "بادبادک برگشت!" : "Kite recovered!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F06292", "#FFD54F", "#7CFFB2", "#66BB6A"][i]} stroke="#AD3B66" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
