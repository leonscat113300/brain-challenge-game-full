"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 369 — The Guardian Ghost. DOCX: «روح نگهبان اجازه ورود        */
/* نمی‌دهد.» / راه‌حل: «فانوس جادویی را روشن کن تا سایه روح ناپدید      */
/* شود.» (لمس) Castle doorway at dusk (deep purple-navy stone wall):   */
/* a cute translucent ghost (#C5CAE9 @ ~75% opacity, wavy-tail body,   */
/* shy-spooky face, arms spread blocking) floats in front of the big   */
/* wooden door; LEFT of the door a magic lantern hangs unlit from a    */
/* shepherd's-hook post. Tap the LANTERN: the wick flashes twice       */
/* (sfx.click × 2), the flame pops in (sfx.pop), a warm radial light   */
/* overlay expands from the lantern (scale .2 → 2.4 over ~1.2s) and    */
/* the ghost dissolves upward on the same timing (opacity .75 → 0 with */
/* a short delay); the door then unlocks with a golden glow + seam     */
/* (sfx.unlock → sfx.sparkle → sfx.fanfare) → win, onProgress(1) at    */
/* ignition. Tapping the GHOST instead = giggle wobble + dark puff +   */
/* sfx.fail + rate-limited mistake («روح از نور می‌ترسد؛ فانوس جادویی   */
/* را روشن کن!»). hintPulse highlights the lantern. Differs from all   */
/* tap-reveal levels: the tap TRIGGERS a light-radius animation that   */
/* removes the obstacle indirectly.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const AMBIENT = [
  { x: 200, y: 90 },
  { x: 320, y: 60 },
  { x: 740, y: 80 },
  { x: 860, y: 170 },
  { x: 90, y: 300 },
  { x: 260, y: 250 },
  { x: 480, y: 60 },
];

export default function Level369({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stage, setStage] = useState(0); // 0 unlit, 1 sparking, 2 lit
  const [doorGlow, setDoorGlow] = useState(false);
  const [giggle, setGiggle] = useState(0);
  const [puffT, setPuffT] = useState(0);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlLantern = hintPulse > 0 && stage === 0 && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setStage(1);
    sfx.click();
    timers.current.push(setTimeout(() => sfx.click(), 240));
    timers.current.push(
      setTimeout(() => {
        setStage(2);
        sfx.pop();
        onProgress(1);
      }, 520)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 720));
    timers.current.push(
      setTimeout(() => {
        setDoorGlow(true);
        sfx.unlock();
      }, 1700)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 2100));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2450)
    );
  }

  function tapLantern() {
    if (solved || doneRef.current || stage !== 0) return;
    winSeq();
  }

  function tapGhost() {
    if (solved || doneRef.current || stage >= 2) return;
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    setGiggle((g) => g + 1);
    setPuffT(Date.now());
    onMistake({
      fa: "روح از نور می‌ترسد؛ فانوس جادویی را روشن کن!",
      en: "Ghosts fear light; light the magic lantern!",
    });
  }

  return (
    <Scene bg="linear-gradient(180deg,#191233 0%,#2A2148 55%,#392E5E 100%)">
      {/* drifting dusk sparkles */}
      {AMBIENT.map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.1%", opacity: 0.55, animation: `breathe ${1.4 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#D1C4E9" />
        </svg>
      ))}

      {/* castle doorway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* stone wall */}
          <rect x="0" y="36" width="900" height="336" fill="#372D5C" />
          {Array.from({ length: 15 }).map((_, i) => (
            <rect key={i} x={10 + i * 62} y={12} width={40} height={26} fill="#372D5C" />
          ))}
          <g stroke="#2C234E" strokeWidth="3">
            {[36, 116, 196, 276].map((y) =>
              [45, 135, 225, 315, 405, 495, 585, 675, 765, 855].map((x) => (
                <line key={`a${y}-${x}`} x1={x} y1={y} x2={x} y2={y + 80} />
              ))
            )}
            {[76, 156, 236, 316].map((y) =>
              [0, 90, 180, 270, 360, 450, 540, 630, 720, 810, 900].map((x) => (
                <line key={`b${y}-${x}`} x1={x} y1={y} x2={x} y2={y + 80} />
              ))
            )}
            {[76, 116, 156, 196, 236, 276, 316, 356].map((y) => (
              <line key={`h${y}`} x1="0" y1={y} x2="900" y2={y} />
            ))}
          </g>
          {/* wall torches (warm ambient light) */}
          {[120, 842].map((x, i) => (
            <g key={i} transform={`translate(${x} 180)`}>
              <circle r="44" fill="#FFB300" opacity="0.2" />
              <rect x="-6" y="4" width="12" height="30" rx="4" fill="#3E2E28" />
              <path d="M 0 4 Q 10 -10 0 -26 Q -10 -10 0 4 Z" fill="#FFB300" stroke="#EF6C00" strokeWidth="2.5" style={{ animation: "breathe .9s ease-in-out infinite" }} />
              <path d="M 0 -2 Q 5 4 0 10 Q -5 4 0 -2 Z" fill="#FFE082" />
            </g>
          ))}
          {/* floor */}
          <rect x="0" y="372" width="900" height="88" fill="#2A2148" />
          <rect x="0" y="372" width="900" height="6" fill="#221B3D" />
          <ellipse cx="450" cy="428" rx="90" ry="10" fill="#332A56" opacity="0.7" />
          <ellipse cx="200" cy="442" rx="60" ry="8" fill="#332A56" opacity="0.7" />
          <ellipse cx="700" cy="444" rx="66" ry="9" fill="#332A56" opacity="0.7" />

          {/* stone arch + wooden door (center-right) */}
          <g style={{ filter: doorGlow ? "drop-shadow(0 0 24px rgba(255,209,84,.95))" : undefined, transition: "filter .5s ease" }}>
            <path d="M 542 372 L 542 234 Q 542 170 620 170 Q 698 170 698 234 L 698 372 Z" fill="#4A3F78" stroke="#5E529A" strokeWidth="6" />
            <path d="M 560 372 L 560 242 Q 560 190 620 190 Q 680 190 680 242 L 680 372 Z" fill="#6D4C41" stroke="#4E342E" strokeWidth="5" />
            <g stroke="#5D4037" strokeWidth="3" opacity="0.85">
              <line x1="593" y1="196" x2="593" y2="370" />
              <line x1="647" y1="196" x2="647" y2="370" />
            </g>
            <rect x="566" y="258" width="34" height="10" rx="4" fill="#3E2723" />
            <rect x="600" y="258" width="34" height="10" rx="4" fill="#3E2723" />
            <rect x="566" y="318" width="34" height="10" rx="4" fill="#3E2723" />
            <rect x="600" y="318" width="34" height="10" rx="4" fill="#3E2723" />
            <circle cx="620" cy="296" r="11" fill="#C9A227" stroke="#8A6D3B" strokeWidth="3" />
            <circle cx="620" cy="293" r="3.5" fill="#4E342E" />
            <rect x="618" y="293" width="4" height="8" rx="1.5" fill="#4E342E" />
          </g>
          {/* golden seam under the door once unlocked */}
          <rect x="556" y="356" width="128" height="14" rx="7" fill="#FFE082" opacity={doorGlow ? 0.85 : 0} style={{ transition: "opacity .5s ease", filter: "drop-shadow(0 0 10px rgba(255,209,84,.9))" }} />

          {/* ground shadow under the ghost (fades with it) */}
          <ellipse cx="620" cy="382" rx="72" ry="12" fill="#171130" style={{ opacity: stage >= 2 ? 0 : 0.5, transition: "opacity 1s ease .4s" }} />

          {/* the guardian ghost (dissolves as the light reaches it) */}
          <g transform="translate(620 246)">
            <g style={{ opacity: stage >= 2 ? 0 : 0.75, transform: stage >= 2 ? "translateY(-40px) scale(.82)" : "translateY(0px) scale(1)", transition: "opacity .95s ease .35s, transform 1.05s ease .35s" }}>
              <g key={giggle} style={giggle > 0 ? { animation: "bob .22s 3" } : undefined}>
                <ellipse cx="-62" cy="-2" rx="15" ry="9" transform="rotate(-52 -62 -2)" fill="#C5CAE9" stroke="#9FA8DA" strokeWidth="3.5" />
                <ellipse cx="62" cy="-2" rx="15" ry="9" transform="rotate(52 62 -2)" fill="#C5CAE9" stroke="#9FA8DA" strokeWidth="3.5" />
                <path d="M -52 44 Q -58 -18 -40 -44 Q -20 -60 0 -60 Q 20 -60 40 -44 Q 58 -18 52 44 L 40 30 L 28 48 L 14 30 L 0 48 L -14 30 L -28 48 L -40 30 Z" fill="#C5CAE9" stroke="#9FA8DA" strokeWidth="4" />
                <ellipse cx="-17" cy="-16" rx="7" ry="10" fill="#454B7A" />
                <ellipse cx="17" cy="-16" rx="7" ry="10" fill="#454B7A" />
                <circle cx="-17" cy="-12" r="2.6" fill="#C5CAE9" />
                <circle cx="17" cy="-12" r="2.6" fill="#C5CAE9" />
                <path d="M -6 6 Q 0 2 6 6" stroke="#454B7A" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx="-30" cy="0" r="5" fill="#F8BBD0" opacity="0.6" />
                <circle cx="30" cy="0" r="5" fill="#F8BBD0" opacity="0.6" />
              </g>
            </g>
          </g>

          {/* shepherd's-hook post with the unlit lantern (left of the door) */}
          <g style={{ filter: hlLantern ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <ellipse cx="300" cy="424" rx="26" ry="8" fill="#221B3D" />
            <path d="M 300 424 L 300 196 Q 300 152 338 152 Q 368 152 368 182" fill="none" stroke="#4E342E" strokeWidth="10" strokeLinecap="round" />
            <line x1="368" y1="182" x2="368" y2="200" stroke="#4E342E" strokeWidth="4" />
            <g transform="translate(368 228)">
              <circle cx="0" cy="-28" r="6" fill="none" stroke="#4E342E" strokeWidth="4" />
              <path d="M -24 -22 Q 0 -34 24 -22 L 24 -14 L -24 -14 Z" fill="#4E342E" />
              <rect x="-20" y="-14" width="40" height="44" rx="8" fill={stage >= 2 ? "#FFE082" : "#37474F"} stroke="#4E342E" strokeWidth="5" style={{ transition: "fill .5s ease" }} />
              <line x1="-8" y1="-12" x2="-8" y2="28" stroke="#4E342E" strokeWidth="3.5" />
              <line x1="8" y1="-12" x2="8" y2="28" stroke="#4E342E" strokeWidth="3.5" />
              <rect x="-24" y="30" width="48" height="10" rx="5" fill="#4E342E" />
              {stage >= 2 && (
                <g>
                  <circle cx="0" cy="8" r="32" fill="#FFD154" opacity="0.32" style={{ animation: "breathe 1.5s ease-in-out infinite" }} />
                  <g style={{ animation: "pop-in .35s ease both" }}>
                    <path d="M 0 -4 Q 9 4 9 12 Q 9 22 0 22 Q -9 22 -9 12 Q -9 4 0 -4 Z" fill="#FFB300" stroke="#EF6C00" strokeWidth="2.5" />
                    <path d="M 0 4 Q 4.5 9 4.5 13 Q 4.5 18 0 18 Q -4.5 18 -4.5 13 Q -4.5 9 0 4 Z" fill="#FFE082" />
                  </g>
                </g>
              )}
              {stage === 1 && (
                <g>
                  <path d="M -10 -8 l 1.8 4.4 4.4 0.6 -3.2 3 0.8 4.4 -3.8 -2.2 -3.8 2.2 0.8 -4.4 -3.2 -3 4.4 -0.6 Z" fill="#FFE082" style={{ animation: "pop-in .22s ease both" }} />
                  <path d="M 10 -2 l 1.5 3.6 3.6 0.5 -2.6 2.4 0.7 3.6 -3.2 -1.8 -3.2 1.8 0.7 -3.6 -2.6 -2.4 3.6 -0.5 Z" fill="#FFE082" style={{ animation: "pop-in .22s .16s ease both" }} />
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* expanding warm light overlay (lantern → fills the scene) */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(368)}%`,
          top: `${pctY(236)}%`,
          width: "52%",
          aspectRatio: "1 / 1",
          transform: `translate(-50%, -50%) scale(${stage >= 2 ? 2.4 : 0.2})`,
          opacity: stage >= 2 ? 0.85 : 0,
          transition: "transform 1.2s cubic-bezier(.22,.61,.36,1), opacity 1.2s ease",
          background: "radial-gradient(circle, rgba(255,199,100,0.55) 0%, rgba(255,183,77,0.3) 38%, rgba(255,170,60,0) 70%)",
          borderRadius: "50%",
          zIndex: 12,
        }}
        aria-hidden
      />

      {/* dark puff when the ghost is poked */}
      {puffT > 0 && (
        <div key={puffT} className="pointer-events-none absolute" style={{ left: `${pctX(620)}%`, top: `${pctY(246)}%`, width: "12%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 25 }}>
          {[0, 1, 2].map((k) => (
            <svg key={k} viewBox="0 0 20 20" className="absolute" style={{ left: `${10 + k * 26}%`, top: `${10 + (k % 2) * 36}%`, width: "34%", animation: `float-up .65s ${k * 0.08}s ease-out both` }} aria-hidden>
              <circle cx="10" cy="10" r="8" fill="#4A4260" opacity="0.8" />
            </svg>
          ))}
        </div>
      )}

      {/* lantern tap button */}
      <button
        type="button"
        aria-label={fa ? "فانوس جادویی" : "magic lantern"}
        disabled={solved || done || stage !== 0}
        onClick={tapLantern}
        className="absolute rounded-full border-none bg-transparent p-0"
        style={{ left: `${pctX(368)}%`, top: `${pctY(228)}%`, width: "10%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 18, cursor: stage === 0 ? "pointer" : "default" }}
      />

      {/* ghost tap button (mistake path) */}
      <button
        type="button"
        aria-label={fa ? "روح نگهبان" : "guardian ghost"}
        disabled={solved || done || stage >= 2}
        onClick={tapGhost}
        className="absolute rounded-full border-none bg-transparent p-0"
        style={{ left: `${pctX(620)}%`, top: `${pctY(246)}%`, width: "17%", aspectRatio: "1.15 / 1", transform: "translate(-50%, -50%)", zIndex: 18, pointerEvents: stage >= 2 ? "none" : "auto", cursor: "pointer" }}
      />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={CAPTION_STYLE}>
          {done
            ? fa ? "روح ناپدید شد و در باز شد! 🏮✨" : "The ghost vanished and the door opened! 🏮✨"
            : stage === 0
              ? fa ? "روح نگهبان اجازهٔ ورود نمی‌دهد؛ فانوس جادویی را روشن کن!" : "The guardian ghost blocks the way; light the magic lantern!"
              : stage === 1
                ? fa ? "فتیله جرقه می‌زند..." : "The wick is sparking..."
                : fa ? "نور گرم پخش می‌شود و روح محو می‌شود..." : "Warm light spreads and the ghost fades away..."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "روح ناپدید شد! ✨" : "The ghost vanished! ✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F8BBD0", "#FFE082", "#B39DDB", "#A5D6A7"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
