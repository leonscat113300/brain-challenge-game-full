"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 146 — The Cat and the Fishbowl. Drag the bowl horizontally   */
/* to tilt it toward the cat. Past the 60° threshold the water pours  */
/* in an arc into the side dish and the fish slides along the arc     */
/* (SVG SMIL). Release under the threshold and the bowl springs back. */
/* DOCX: تنگ را به سمت گربه کج کن تا آب و ماهی به ظرف کناری منتقل شوند*/
/* ------------------------------------------------------------------ */

function FishArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* tail with a gentle sway */}
      <path d="M8 0 L14 -4.4 L14 4.4 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round">
        <animateTransform attributeName="transform" type="rotate" values="-9 8 0; 9 8 0; -9 8 0" dur="1.1s" repeatCount="indefinite" />
      </path>
      {/* dorsal fin */}
      <path d="M-2.5 -4.6 Q0.5 -8 3.2 -4.8 Z" fill="#15AEB8" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="0" cy="0" rx="9" ry="5.6" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" />
      <path d="M2.5 -3.2 Q4.6 0 2.5 3.2" fill="none" stroke="#3B2E5A" strokeWidth="1.4" opacity="0.6" />
      <circle cx="-4.4" cy="-1.6" r="1.4" fill="#3B2E5A" />
      <circle cx="-3.9" cy="-2.1" r="0.55" fill="#FAFAFA" />
    </g>
  );
}

function BowlSvg({ tilt, water, pouring }: { tilt: number; water: boolean; pouring: boolean }) {
  return (
    <svg viewBox="0 0 140 150" className="block h-full w-full" aria-hidden>
      <ellipse cx="70" cy="140" rx="44" ry="7" fill="#3B2E5A" opacity="0.12" />
      <g style={{ transform: `rotate(${-tilt}deg)`, transformOrigin: "70px 128px", transition: pouring ? "transform .4s ease-out" : "transform .3s ease" }}>
        {/* glass bowl */}
        <circle cx="70" cy="72" r="56" fill="#DCF7F8" opacity="0.55" stroke="#3B2E5A" strokeWidth="4.4" />
        {water && <path d="M18 62 A56 56 0 0 0 122 62 Q70 84 18 62 Z" fill="#7FD6E8" opacity="0.9" />}
        {water && <path d="M18 62 Q70 84 122 62" fill="none" stroke="#4FB8CC" strokeWidth="3" strokeLinecap="round" opacity="0.85" />}
        {/* glass highlights */}
        <path d="M33 40 Q25 58 33 76" fill="none" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
        <path d="M104 28 Q112 42 110 58" fill="none" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
        {water && !pouring && (
          <g>
            {/* fish swimming gently inside the bowl */}
            <g transform="translate(64 93)">
              <g style={{ animation: "fish-swim 3.4s ease-in-out infinite" }}>
                <FishArt scale={1.4} />
              </g>
            </g>
            <circle cx="34" cy="84" r="3" fill="#3B2E5A" opacity="0.5" />
            <circle cx="102" cy="74" r="3" fill="#3B2E5A" opacity="0.5" />
            <circle cx="94" cy="102" r="2.2" fill="#3B2E5A" opacity="0.4" />
          </g>
        )}
        {/* small plant */}
        <path d="M60 40 Q56 30 50 28 M60 40 Q64 28 70 26" stroke="#4CAF50" strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="49" cy="27" rx="7" ry="4.4" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-30 49 27)" />
        {/* base */}
        <rect x="46" y="122" width="48" height="12" rx="6" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="4" />
      </g>
    </svg>
  );
}

function CatSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 110 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="55" cy="94" rx="36" ry="5" fill="#3B2E5A" opacity="0.12" />
      {/* tail */}
      <path d="M78 80 Q98 76 94 56" fill="none" stroke="#3B2E5A" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M78 80 Q98 76 94 56" fill="none" stroke="#F6E3C5" strokeWidth="4" strokeLinecap="round" />
      {/* ears with inner pink */}
      <path d="M37 27 L33 7 L53 16 Z" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M73 27 L77 7 L57 16 Z" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M39 21 L37.5 12 L47 16.5 Z" fill="#FF9FB2" opacity="0.85" />
      <path d="M71 21 L72.5 12 L63 16.5 Z" fill="#FF9FB2" opacity="0.85" />
      {/* sitting body with chest patch and paws */}
      <ellipse cx="55" cy="68" rx="27" ry="23" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="4.4" />
      <ellipse cx="55" cy="73" rx="14" ry="12" fill="#FFF6E8" />
      <ellipse cx="45" cy="87" rx="6.5" ry="4.4" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="65" cy="87" rx="6.5" ry="4.4" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <circle cx="55" cy="36" r="21" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="4.4" />
      {happy ? (
        <>
          <path d="M42 37 Q47 31 52 37 M58 37 Q63 31 68 37" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <path d="M50 48 Q55 53 60 48" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="47" cy="36" r="3.4" fill="#3B2E5A" />
          <circle cx="63" cy="36" r="3.4" fill="#3B2E5A" />
          <path d="M50 47 Q55 43.5 60 47" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      <path d="M52.4 39 h5.2 l-2.6 3.6 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="37" cy="43" r="4.4" fill="#FF9FB2" opacity="0.85" />
      <circle cx="73" cy="43" r="4.4" fill="#FF9FB2" opacity="0.85" />
      <path d="M33 40 L19 36 M33 45 L19 47 M77 40 L91 36 M77 45 L91 47" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      {/* eager paw */}
      <path d="M30 66 Q16 64 8 56" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="7" cy="55" r="5" fill="#F6E3C5" stroke="#3B2E5A" strokeWidth="3.4" />
    </svg>
  );
}

export default function Level146({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [tilt, setTilt] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [fishIn, setFishIn] = useState(false);
  const [happy, setHappy] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const release = useCallback(
    (d: { x: number; everMoved: boolean }, api: { reset: () => void }) => {
      api.reset();
      if (solved || doneRef.current) return;
      const t = Math.max(0, Math.min(90, -d.x * 0.4));
      if (t < 60) {
        // released too early (or toward the wrong side): spring back
        setTilt(0);
        sfx.boing();
        onMistake(
          d.x > 26
            ? { fa: "به سمت ظرفِ کنار گربه کجش کن!", en: "Tilt it toward the dish beside the cat!" }
            : { fa: "بیشتر کجش کن؛ هنوز چیزی نمی‌ریزد!", en: "Tilt it more; nothing pours yet!" }
        );
        return;
      }
      // pour!
      doneRef.current = true;
      setTilt(75);
      setPouring(true);
      sfx.whoosh();
      onProgress(0.7);
      timers.current.push(setTimeout(() => { setFishIn(true); sfx.sparkle(); onProgress(1); }, 1200));
      timers.current.push(setTimeout(() => { setHappy(true); sfx.chime(); }, 1700));
      timers.current.push(setTimeout(() => { sfx.fanfare(); onSolved(); }, 2600));
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const drag = useDragMove(release);

  // live tilt derived from drag state (render-time)
  const liveTilt = drag.dragging && !pouring ? Math.max(0, Math.min(90, -drag.x * 0.4)) : tilt;
  const wrongSide = drag.dragging && !pouring && drag.x > 26;

  return (
    <Scene bg="linear-gradient(180deg,#FFE9DC 0%,#FFDFC8 62%,#EFC9A6 100%)">
      {/* local keyframes: gentle swim for the bowl fish */}
      <style>{"@keyframes fish-swim { 0%, 100% { transform: translate(-7px, 0); } 50% { transform: translate(7px, 0); } }"}</style>
      {/* room backdrop: window + plant */}
      <svg viewBox="0 0 90 110" className="pointer-events-none absolute right-[4%] top-[8%] w-[16%]" aria-hidden>
        <rect x="10" y="14" width="70" height="82" rx="10" fill="#CFEAF4" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M45 14 L45 96 M10 55 L80 55" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>
      <svg viewBox="0 0 70 90" className="pointer-events-none absolute left-[6%] top-[6%] w-[12%]" aria-hidden>
        <path d="M35 60 L35 78" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M35 60 Q20 48 16 34 M35 60 Q50 48 54 34 M35 60 Q30 40 35 28" fill="none" stroke="#4CAF50" strokeWidth="4" strokeLinecap="round" />
        <rect x="18" y="78" width="34" height="12" rx="5" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>

      {/* wooden table */}
      <div className="pointer-events-none absolute inset-x-0" style={{ bottom: "12%", height: "9%", background: "#C98A5B", borderTop: "5px solid #3B2E5A", borderRadius: "10px 10px 0 0" }} aria-hidden />
      <div className="pointer-events-none absolute" style={{ left: "16%", bottom: "3%", width: "5%", height: "10%", background: "#A97142", border: "4px solid #3B2E5A" }} aria-hidden />
      <div className="pointer-events-none absolute" style={{ left: "74%", bottom: "3%", width: "5%", height: "10%", background: "#A97142", border: "4px solid #3B2E5A" }} aria-hidden />

      {/* the dish (destination) */}
      <div className="pointer-events-none absolute" style={{ left: "20%", bottom: "20%", width: "13%" }} aria-hidden>
        <svg viewBox="0 0 70 40" className="block w-full">
          <path d="M6 10 L64 10 L54 34 Q35 40 16 34 Z" fill={fishIn ? "#7FD6E8" : "#FAFAFA"} stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
          {fishIn && (
            <g style={{ animation: "bob 1.4s ease-in-out infinite" }}>
              <ellipse cx="35" cy="22" rx="11" ry="6" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.4" />
              <circle cx="30" cy="20" r="1.6" fill="#3B2E5A" />
            </g>
          )}
        </svg>
      </div>

      {/* pour arc + flying fish */}
      {pouring && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d="M40 47 Q30 62 26 74" fill="none" stroke="#7FD6E8" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.9" />
          {!fishIn && (
            <g>
              <FishArt scale={1.6} />
              <animateMotion dur="1.15s" fill="freeze" path="M 40 47 Q 30 62 26 74" />
            </g>
          )}
        </svg>
      )}

      {/* droplets when tilted the wrong way */}
      {wrongSide &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 16 20" className="pointer-events-none absolute z-20 w-[2.6%]" style={{ left: `${52 + i * 4}%`, bottom: "19%", animation: `drop-fall .6s ${i * 0.1}s ease-in 2` }} aria-hidden>
            <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#7FD6E8" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}

      {/* the bowl (draggable) */}
      <div
        {...drag.bind}
        role="button"
        aria-label={lang === "fa" ? "تنگ ماهی" : "fishbowl"}
        className="absolute cursor-grab"
        style={{
          left: "34%",
          top: "30%",
          width: "34%",
          zIndex: 30,
          touchAction: "none",
          filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
      >
        <BowlSvg tilt={liveTilt} water={!fishIn} pouring={pouring} />
      </div>

      {/* the cat */}
      <div className="pointer-events-none absolute" style={{ left: "2%", bottom: "12%", width: "26%", animation: happy ? "wobble 1s ease-in-out 2" : undefined }} aria-hidden>
        <CatSvg happy={happy} />
      </div>

      {/* hearts when happy */}
      {happy &&
        [0, 1].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[5.5%]" style={{ left: `${14 + i * 8}%`, bottom: "42%", animation: `float-up 1.4s ${i * 0.25}s ease-out infinite` }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}
    </Scene>
  );
}
