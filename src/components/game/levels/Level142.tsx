"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 142 — The Croc's Stuck Stick. A wooden stick is wedged in     */
/* the crocodile's wide-open jaws. Grab the stick and pull it firmly   */
/* outward (≥ 60px): it pops free with a clack, the jaws snap shut,    */
/* the croc smiles and splash hearts rise. A short pull makes the      */
/* stick wobble back in (costs a life).                                */
/* ------------------------------------------------------------------ */

function CrocSvg({ closed, shake, happy }: { closed: boolean; shake: boolean; happy: boolean }) {
  return (
    <svg viewBox="0 0 220 150" className="block h-full w-full" aria-hidden style={{ animation: shake ? "shake-hard .45s ease-in-out" : undefined }}>
      {/* body */}
      <ellipse cx="52" cy="112" rx="46" ry="26" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4.5" />
      <path d="M20 104 Q10 96 16 86" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      {/* back scutes */}
      <path d="M34 90 L40 80 L46 90 M52 88 L58 78 L64 88" fill="none" stroke="#2E6B34" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* head base (lower jaw fixed) */}
      <path d="M84 96 Q120 100 176 96 Q196 94 198 106 Q198 118 176 118 L96 118 Q84 116 84 96 Z" fill="#58B85C" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      {/* lower teeth */}
      <path d="M104 96 L110 104 L116 96 L122 104 L128 96 L134 104 L140 96" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* upper jaw rotates open/closed around the hinge */}
      <g style={{ transform: closed ? "rotate(0deg)" : "rotate(-22deg)", transformOrigin: "92px 96px", transition: "transform .18s ease" }}>
        <path d="M84 96 Q90 58 132 54 Q176 50 196 66 Q206 74 196 82 Q160 92 120 92 Q96 94 84 96 Z" fill="#5FBF63" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
        {/* upper teeth */}
        <path d="M104 88 L110 96 L116 88 L122 96 L128 88 L134 96 L140 88 L146 96 L152 88" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
        {/* nostril bump + eye */}
        <circle cx="186" cy="62" r="7" fill="#5FBF63" stroke="#3B2E5A" strokeWidth="3.4" />
        <circle cx="160" cy="58" r="11" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        {happy ? (
          <path d="M154 58 Q160 53 166 58" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <circle cx="160" cy="58" r="4.4" fill="#3B2E5A" />
        )}
      </g>
      {/* mouth interior visible when open */}
      {!closed && <ellipse cx="130" cy="98" rx="34" ry="8" fill="#7A3B47" opacity="0.85" />}
      {/* smile + blush when closed & happy */}
      {closed && happy && (
        <>
          <path d="M120 106 Q140 114 164 108" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="112" cy="100" r="5" fill="#FF9FB2" opacity="0.8" />
        </>
      )}
      {/* legs */}
      <path d="M36 132 L36 142 M66 132 L66 142" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function StickSvg() {
  return (
    <svg viewBox="0 0 140 34" className="block h-full w-full" aria-hidden>
      <rect x="4" y="8" width="132" height="18" rx="9" fill="#A97142" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M24 12 L36 22 M58 12 L70 22 M92 12 L104 22" stroke="#8C5A2B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="130" cy="17" r="6" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

export default function Level142({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [out, setOut] = useState(false);
  const [closed, setClosed] = useState(false);
  const [shake, setShake] = useState(false);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pull = useDragMove((d, api) => {
    if (doneRef.current) return;
    const dist = Math.hypot(d.x, d.y);
    if (dist >= 60) {
      doneRef.current = true;
      api.reset();
      setOut(true);
      sfx.whoosh();
      onProgress(0.7);
      timers.current.push(
        setTimeout(() => {
          sfx.pop();
          setClosed(true);
          onProgress(1);
        }, 350)
      );
      timers.current.push(
        setTimeout(() => {
          sfx.fanfare();
          onSolved();
        }, 1300)
      );
    } else {
      api.reset();
      sfx.boing();
      setShake(true);
      onMistake({ fa: "گیر کرده! محکم‌تر و یک‌باره به بیرون بکش.", en: "It's stuck! Pull firmly, one strong tug outward." });
      timers.current.push(setTimeout(() => setShake(false), 480));
    }
  });

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F6 0%,#BFE7F5 100%)">
      {/* reeds */}
      <svg viewBox="0 0 60 120" className="absolute left-[3%] top-[8%] w-[9%]" aria-hidden>
        <path d="M20 120 Q16 70 20 30 M34 120 Q38 76 34 40 M48 120 Q44 84 48 56" fill="none" stroke="#4CAF50" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="20" cy="26" rx="6" ry="12" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="34" cy="36" rx="6" ry="12" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      <svg viewBox="0 0 60 120" className="absolute right-[3%] top-[12%] w-[9%]" aria-hidden>
        <path d="M30 120 Q26 66 30 26" fill="none" stroke="#4CAF50" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="30" cy="22" rx="6" ry="12" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* pond */}
      <div className="absolute inset-x-0 bottom-0" style={{ height: "34%", background: "linear-gradient(180deg,#1EC8CF 0%,#2FA898 100%)", borderTop: "4px solid #3B2E5A" }}>
        {/* ripples */}
        {[
          { l: "12%", t: "30%", d: "0s" },
          { l: "70%", t: "48%", d: ".8s" },
          { l: "40%", t: "62%", d: "1.4s" },
        ].map((p, i) => (
          <div key={i} className="absolute" style={{ left: p.l, top: p.t, animation: `pulse-ring 2.4s ${p.d} ease-in-out infinite` }} aria-hidden>
            <svg viewBox="0 0 80 20" className="block w-24">
              <ellipse cx="40" cy="10" rx="34" ry="6" fill="none" stroke="#FAFAFA" strokeWidth="3" opacity="0.7" />
            </svg>
          </div>
        ))}
      </div>

      {/* crocodile */}
      <div className="absolute left-1/2 w-[74%] -translate-x-1/2" style={{ top: "16%" }}>
        <CrocSvg closed={closed} shake={shake} happy={closed} />
      </div>

      {/* the stuck stick — draggable */}
      {!out && (
        <div
          ref={stickRef}
          {...pull.bind}
          role="button"
          aria-label={lang === "fa" ? "چوب را بکش بیرون" : "pull the stick out"}
          className="absolute cursor-grab"
          style={{
            left: "34%",
            top: "42%",
            width: "30%",
            transform: `translate(${pull.x}px, ${pull.y}px) rotate(-26deg)`,
            zIndex: pull.dragging ? 40 : 20,
            touchAction: "none",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved} color="#FFD154">
            <StickSvg />
          </Pulse>
        </div>
      )}

      {/* the flying stick on success */}
      {out && (
        <div
          className="pointer-events-none absolute w-[26%]"
          style={{
            left: "40%",
            top: "30%",
            transform: "translate(140px,-150px) rotate(70deg)",
            opacity: 0,
            transition: "transform .8s ease-in, opacity .8s ease-in",
          }}
          aria-hidden
        >
          <StickSvg />
        </div>
      )}

      {/* splash hearts when the jaws snap shut */}
      {closed &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[6%]" style={{ left: `${40 + i * 12}%`, top: "58%", animation: `float-up 1.4s ${i * 0.2}s ease-out infinite` }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}
    </Scene>
  );
}
