"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 408 — The Fingerprint. DOCX: «اثر انگشت مجرم را پیدا کن.» /   */
/* «ذره‌بین را روی دستگیره در حرکت بده تا اثر انگشت مشخص شود.» /        */
/* "Find the criminal's fingerprint." / "Move the magnifier over the   */
/* doorknob until the fingerprint shows."                              */
/* Mechanic: Magnifier Drag Print Reveal (medium). A cozy detective    */
/* room (cream walls #FBF3E7, wood floor, mini corkboard + rug):       */
/* CENTER-LEFT a big wooden door (x 166-364, y 86-410) with a brass    */
/* round HANDLE at (300,250) r 19; the door sits under a soft dim      */
/* veil. A cute gold-rimmed MAGNIFYING GLASS (lens r 52 + brown        */
/* handle, kawaii face) is draggable anywhere on the scene (starts     */
/* bottom-right at (650,350)) and casts a light circle under the lens. */
/* On drop, if the lens center is over the knob zone (overElement      */
/* pad 40 ≈ 70-80px reach) a glowing gold fingerprint (concentric      */
/* oval ridges + sparkles) pops onto the knob: sfx.pop +               */
/* onProgress(0.5). Tapping the knob BEFORE the reveal → rate-limited  */
/* mistake «با چشم غیرمسلح چیزی دیده نمی‌شود؛ ذره‌بین را امتحان کن!»     */
/* + knob shake. Tapping the revealed print → it zooms/pulses,         */
/* sfx.chime → sparkle → fanfare → celebration pill + confetti →       */
/* onSolved after ~2s. hintPulse pulses the magnifier gold.            */
/* KEY COORDS: knob/fingerprint (300,250); knob drop zone (300,250);   */
/* magnifier start (650,350).                                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#C9A227", "#8D6E63", "#F48FB1"];
const KNOB = { x: 300, y: 250 };
const MAG_START = { x: 650, y: 350 };

function MagnifierArt({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 144 144" className="block h-full w-full" aria-hidden>
      <path d="M 104 104 L 130 130" stroke="#5D4037" strokeWidth="17" strokeLinecap="round" />
      <path d="M 104 104 L 130 130" stroke="#8D6E63" strokeWidth="10" strokeLinecap="round" />
      <circle cx="70" cy="70" r="52" fill="rgba(214,236,255,.42)" stroke="#C9A227" strokeWidth="8" />
      <circle cx="70" cy="70" r="43" fill="none" stroke="#FFFDF5" strokeWidth="2" opacity=".5" />
      <path d="M 42 54 Q 50 36 72 32" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".75" />
      {/* kawaii face on the lens */}
      <circle cx="60" cy="66" r="3" fill="#4E342E" />
      <circle cx="80" cy="66" r="3" fill="#4E342E" />
      <path d="M 62 76 Q 70 82 78 76" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="53" cy="73" r="3.2" fill="#F8BBD0" opacity=".8" />
      <circle cx="87" cy="73" r="3.2" fill="#F8BBD0" opacity=".8" />
      <circle cx="70" cy="47" r="3.4" fill={lit ? "#FFD154" : "#FFFDF5"} />
    </svg>
  );
}

function PrintArt() {
  return (
    <svg viewBox="0 0 90 90" className="block h-full w-full" aria-hidden>
      <g fill="none" stroke="#FFD154" strokeWidth="4" strokeLinecap="round">
        <ellipse cx="45" cy="47" rx="6" ry="11" />
        <ellipse cx="45" cy="47" rx="13" ry="20" />
        <ellipse cx="45" cy="47" rx="20" ry="28" opacity=".85" />
        <ellipse cx="45" cy="47" rx="27" ry="35" opacity=".5" />
      </g>
      <circle cx="45" cy="47" r="2.6" fill="#FFFDF5" />
      <path d="M 68 14 L 70.2 21 L 77 23 L 70.2 25 L 68 32 L 65.8 25 L 59 23 L 65.8 21 Z" fill="#FFFDF5" stroke="#C9A227" strokeWidth="1.2" />
      <path d="M 19 56 L 20.8 61.4 L 26 63 L 20.8 64.6 L 19 70 L 17.2 64.6 L 12 63 L 17.2 61.4 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
    </svg>
  );
}

function Sparkle({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="pointer-events-none absolute z-20 w-[2.6%] min-w-[18px]"
      style={{ left: `${pctX(x)}%`, top: `${pctY(y)}%`, transform: "translate(-50%, -50%)", animation: `l408-spark .5s ${delay}s ease both` }}
      aria-hidden
    >
      <path d="M 12 1 L 14.2 8.2 L 22 10 L 14.2 11.8 L 12 19 L 9.8 11.8 L 2 10 L 9.8 8.2 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
    </svg>
  );
}

export default function Level408({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [revealed, setRevealed] = useState(false);
  const [printPicked, setPrintPicked] = useState(false);
  const [done, setDone] = useState(false);
  const [knobShake, setKnobShake] = useState(false);
  const magRef = useRef<HTMLButtonElement | null>(null);
  const knobZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlMag = hintPulse > 0 && !revealed && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setPrintPicked(true);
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

  function reveal() {
    setRevealed(true);
    if (!progRef.current) {
      progRef.current = true;
      onProgress(0.5);
    }
    sfx.pop();
  }

  function dropMag(api: { reset: () => void }) {
    if (solved || doneRef.current || revealed) {
      api.reset();
      return;
    }
    const hit = overElement(magRef.current, knobZoneRef.current, 40);
    api.reset();
    if (hit) {
      reveal();
      return;
    }
    sfx.whoosh();
  }

  function tapKnob() {
    if (solved || doneRef.current) return;
    if (revealed) {
      winSeq();
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setKnobShake(true);
    timers.current.push(setTimeout(() => setKnobShake(false), 700));
    onMistake({
      fa: "با چشم غیرمسلح چیزی دیده نمی‌شود؛ ذره‌بین را امتحان کن!",
      en: "Nothing visible to the naked eye; try the magnifier!",
    });
  }

  const drag = useDragMove((_d, api) => dropMag(api));

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l408-hint { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l408-no { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 60% { transform: translateX(4px); } }
        @keyframes l408-spark { 0% { transform: translate(-50%,-50%) scale(.2) rotate(-30deg); opacity: 0; } 60% { transform: translate(-50%,-50%) scale(1.2) rotate(15deg); opacity: 1; } 100% { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: .95; } }
        @keyframes l408-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.14); } }
        @keyframes l408-zoom { 0% { transform: scale(1); } 45% { transform: scale(1.42); } 100% { transform: scale(1.2); } }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="6" />
          {/* wooden floor */}
          <rect x="25" y="330" width="850" height="105" rx="28" fill="#E3C9A0" />
          {[130, 230, 330, 430, 530, 630, 730, 830].map((x) => (
            <line key={x} x1={x} y1="338" x2={x} y2="428" stroke="#CBA96E" strokeWidth="3" />
          ))}
          <line x1="25" y1="330" x2="875" y2="330" stroke="#B98E5A" strokeWidth="5" />
          {/* mini detective corkboard on the right wall */}
          <rect x="524" y="66" width="124" height="92" rx="10" fill="#D9A86C" stroke="#8D6E63" strokeWidth="4" />
          <rect x="536" y="80" width="42" height="34" rx="4" fill="#FFFDF5" stroke="#B98E5A" strokeWidth="2" transform="rotate(-4 557 97)" />
          <rect x="590" y="98" width="42" height="34" rx="4" fill="#FFFDF5" stroke="#B98E5A" strokeWidth="2" transform="rotate(5 611 115)" />
          <path d="M 560 84 L 616 112" stroke="#C43B3B" strokeWidth="2" opacity=".7" />
          <circle cx="557" cy="78" r="4" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          <circle cx="612" cy="106" r="4" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
          {/* rug under the magnifier start spot */}
          <ellipse cx="650" cy="408" rx="128" ry="17" fill="#EAD9C0" stroke="#D9C3A4" strokeWidth="3" />
          <ellipse cx="650" cy="408" rx="86" ry="10" fill="none" stroke="#D9C3A4" strokeWidth="2.5" />
          {/* door frame + slab */}
          <rect x="166" y="86" width="198" height="324" rx="14" fill="#6D4C41" stroke="#4E342E" strokeWidth="5" />
          <rect x="182" y="100" width="166" height="296" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="196" y="114" width="134" height="110" rx="10" fill="#A98274" stroke="#6D4C41" strokeWidth="3.5" />
          <rect x="196" y="246" width="78" height="130" rx="10" fill="#A98274" stroke="#6D4C41" strokeWidth="3.5" />
          {/* brass knob at (300,250) */}
          <circle cx="300" cy="250" r="24" fill="#5D4037" />
          <circle cx="300" cy="250" r="19" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" />
          <circle cx="294" cy="244" r="4.5" fill="#FFF8DC" opacity=".9" />
          <circle cx="300" cy="250" r="3" fill="#8D6E63" />
          {/* soft dim veil over the door until the reveal */}
          <rect x="166" y="86" width="198" height="324" rx="14" fill="#4E342E" opacity={revealed ? 0.05 : 0.17} style={{ transition: "opacity .6s" }} />
        </svg>
      </div>

      {/* invisible knob drop zone (magnifier target) */}
      <div
        ref={(el) => {
          knobZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(KNOB.x)}%`, top: `${pctY(KNOB.y)}%`, width: "9%", minWidth: 64, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 6 }}
        aria-hidden
      />

      {/* revealed fingerprint on the knob */}
      {revealed && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(KNOB.x)}%`, top: `${pctY(KNOB.y)}%`, width: "14%", minWidth: 86, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 15, filter: "drop-shadow(0 0 10px rgba(255,209,84,.95))" }}
          aria-hidden
        >
          <div style={{ animation: printPicked ? "l408-zoom .55s ease-in-out 2 both" : "l408-pulse 1.3s ease-in-out infinite" }}>
            <PrintArt />
          </div>
        </div>
      )}

      {/* sparkles around the revealed print */}
      {revealed && !done && (
        <>
          <Sparkle x={344} y={214} delay={0.05} />
          <Sparkle x={256} y={224} delay={0.2} />
          <Sparkle x={330} y={296} delay={0.35} />
        </>
      )}

      {/* knob tap target: mistake before reveal, win after */}
      <button
        type="button"
        aria-label={revealed ? (fa ? "اثر انگشت را بررسی کن" : "inspect the fingerprint") : fa ? "دستگیرهٔ در" : "the doorknob"}
        onClick={tapKnob}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(KNOB.x)}%`,
          top: `${pctY(KNOB.y)}%`,
          width: "13%",
          minWidth: 82,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: solved || done ? "default" : "pointer",
          border: revealed && !printPicked ? "3px dashed rgba(201,162,39,.85)" : undefined,
          borderRadius: "50%",
        }}
      >
        <div style={knobShake ? { animation: "l408-no .5s ease both" } : undefined} className="h-full w-full" />
      </button>

      {/* draggable magnifier */}
      <div
        className="absolute"
        style={{
          left: `${pctX(MAG_START.x)}%`,
          top: `${pctY(MAG_START.y)}%`,
          width: "17%",
          minWidth: 118,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: drag.dragging ? 50 : 20,
          pointerEvents: revealed ? "none" : "auto",
        }}
      >
        {/* soft light circle under the lens */}
        <div
          className="pointer-events-none absolute"
          style={{
            left: "50%",
            top: "50%",
            width: "215%",
            height: "215%",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,241,196,.5) 0%, rgba(255,241,196,.24) 45%, rgba(255,241,196,0) 70%)",
            opacity: drag.dragging ? 1 : 0.55,
            transition: "opacity .3s",
          }}
          aria-hidden
        />
        <button
          type="button"
          ref={(el) => {
            magRef.current = el;
          }}
          {...(solved || done || revealed ? {} : drag.bind)}
          disabled={solved || done || revealed}
          aria-label={fa ? "ذره‌بین کارآگاه" : "the detective's magnifier"}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            transition: drag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
            cursor: drag.dragging ? "grabbing" : revealed ? "default" : "grab",
          }}
        >
          <div style={{ animation: hlMag ? "l408-hint 1s ease-in-out infinite" : undefined }}>
            <MagnifierArt lit={drag.dragging} />
          </div>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "اثر انگشت روی دستگیره پیدا شد! 🔍✨"
              : "The fingerprint on the doorknob is found! 🔍✨"
            : revealed
              ? fa
                ? "آفرین! حالا روی اثر انگشت بزن تا بررسی‌اش کنی."
                : "Great! Now tap the fingerprint to examine it."
              : fa
                ? "ذره‌بین را روی دستگیرهٔ در ببر تا اثر انگشت پیدا شود!"
                : "Drag the magnifier onto the doorknob to reveal the fingerprint!"}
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
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "اثر انگشت پیدا شد! 🔍✨" : "Fingerprint found! 🔍✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
