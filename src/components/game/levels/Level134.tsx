"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 134 — The Bear Wants Honey. Step 1: drag the little campfire  */
/* into the dashed zone under the hive. Step 2: gentle smoke rises and */
/* the bees flee one by one. Step 3: the honey pot glows — tap it so   */
/* the bear finally gets his honey.                                    */
/* ------------------------------------------------------------------ */

function FireSvg({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {lit && (
        <g style={{ animation: "breathe 1.1s ease-in-out infinite", transformOrigin: "50px 46px" }}>
          <path d="M50 10 Q64 30 60 44 Q58 56 50 58 Q42 56 40 44 Q36 30 50 10 Z" fill="#FF9E5E" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M50 30 Q57 40 54 50 Q52 56 50 56 Q48 56 46 50 Q43 40 50 30 Z" fill="#FFD154" />
        </g>
      )}
      <rect x="26" y="62" width="48" height="14" rx="7" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-8 50 69)" />
      <rect x="26" y="62" width="48" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="4" transform="rotate(9 50 69)" />
    </svg>
  );
}

function BeeSvg() {
  return (
    <svg viewBox="0 0 40 36" className="block h-full w-full" aria-hidden>
      <ellipse cx="14" cy="12" rx="9" ry="6" fill="#BFE7F5" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-24 14 12)" />
      <ellipse cx="26" cy="11" rx="9" ry="6" fill="#DCF7F8" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(18 26 11)" />
      <ellipse cx="20" cy="24" rx="13" ry="10" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M14 15 L14 33 M22 14 L22 34" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="29" cy="22" r="2.2" fill="#3B2E5A" />
      <path d="M31 13 Q34 9 36 10" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function HiveSvg() {
  return (
    <svg viewBox="0 0 100 90" className="block h-full w-full" aria-hidden>
      <ellipse cx="50" cy="46" rx="36" ry="38" fill="#FFB84D" stroke="#3B2E5A" strokeWidth="4.5" />
      <path d="M16 34 Q50 26 84 34 M14 48 Q50 40 86 48 M16 62 Q50 54 84 62" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="50" cy="74" rx="9" ry="7" fill="#5E3E1F" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function PotSvg({ glowing }: { glowing: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <path d="M18 34 L62 34 L56 66 Q55 72 48 72 L32 72 Q25 72 24 66 Z" fill="#E2725B" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <rect x="14" y="26" width="52" height="12" rx="6" fill="#D05B41" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M30 44 Q40 40 50 44 Q46 56 40 56 Q34 56 30 44 Z" fill={glowing ? "#FFD154" : "#E8A81C"} stroke="#3B2E5A" strokeWidth="3" />
      {glowing && <circle cx="40" cy="42" r="4" fill="#FFF3D6" />}
    </svg>
  );
}

function BearSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      <circle cx="30" cy="30" r="12" fill="#B98A5E" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="90" cy="30" r="12" fill="#B98A5E" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="60" cy="52" r="36" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="60" cy="66" rx="14" ry="10" fill="#E8D2B8" stroke="#3B2E5A" strokeWidth="3" />
      {happy ? (
        <>
          <path d="M46 44 Q50 40 54 44" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <path d="M66 44 Q70 40 74 44" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="60" cy="64" rx="4" ry="5" fill="#3B2E5A" />
          <path d="M50 72 Q60 80 70 72" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="50" cy="46" r="4" fill="#3B2E5A" />
          <circle cx="70" cy="46" r="4" fill="#3B2E5A" />
          <ellipse cx="60" cy="64" rx="4" ry="5" fill="#3B2E5A" />
          <path d="M50 76 Q60 70 70 76" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      )}
      {/* arms */}
      <ellipse cx="24" cy="72" rx="12" ry="9" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="96" cy="72" rx="12" ry="9" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

export default function Level134({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [beesGone, setBeesGone] = useState(false);
  const [honeyOut, setHoneyOut] = useState(false);
  const [shakePot, setShakePot] = useState(false);
  const [shakeFire, setShakeFire] = useState(false);

  const fireRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const potRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const placedRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fire = useDragMove((d, api) => {
    if (placedRef.current) return;
    if (overElement(fireRef, zoneRef, 6)) {
      placedRef.current = true;
      api.reset();
      setPlaced(true);
      sfx.whoosh();
      onProgress(0.45);
      /* smoke rises, bees flee one by one */
      [0, 1, 2].forEach((i) => timers.current.push(setTimeout(() => sfx.tick(), 500 + i * 300)));
      timers.current.push(setTimeout(() => { setBeesGone(true); sfx.sparkle(); }, 1600));
      timers.current.push(setTimeout(() => { onProgress(0.8); sfx.coin(); }, 2100));
    } else {
      api.reset();
      sfx.boing();
      setShakeFire(true);
      onMistake({ fa: "آتش را دقیقاً زیر کندو بگذار!", en: "Place the fire right under the hive!" });
      timers.current.push(setTimeout(() => setShakeFire(false), 480));
    }
  });

  const tapPot = useCallback(() => {
    if (solved || !beesGone || doneRef.current) {
      if (!beesGone && !solved) {
        sfx.boing();
        setShakePot(true);
        onMistake({ fa: "زنبورها هنوز آنجا هستند!", en: "The bees are still there!" });
        timers.current.push(setTimeout(() => setShakePot(false), 480));
      }
      return;
    }
    doneRef.current = true;
    sfx.fanfare();
    setHoneyOut(true);
    onProgress(1);
    timers.current.push(setTimeout(() => onSolved(), 1400));
  }, [solved, beesGone, onMistake, onProgress, onSolved]);

  return (
    <Scene bg="linear-gradient(180deg,#DCF7F8 0%,#FDEEDC 100%)">
      {/* tree branch + hive */}
      <svg viewBox="0 0 400 120" className="absolute right-0 top-0 h-[24%] w-[78%]" aria-hidden>
        <path d="M400 18 Q300 26 220 44" fill="none" stroke="#8C5A2B" strokeWidth="14" strokeLinecap="round" />
        <path d="M400 18 Q300 26 220 44" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" opacity="0.5" />
        <path d="M290 24 Q270 10 250 14 M310 22 Q316 8 336 10" fill="none" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <div className="absolute right-[10%] top-[4%] w-[15%]">
        <HiveSvg />
      </div>

      {/* bees */}
      {[
        { l: "63%", t: "16%", d: "0s" },
        { l: "80%", t: "26%", d: ".35s" },
        { l: "72%", t: "38%", d: ".7s" },
      ].map((p, i) => (
        <div
          key={i}
          className="absolute w-[9%]"
          style={{
            left: p.l,
            top: p.t,
            animation: placed && !beesGone ? undefined : "bob 1.6s ease-in-out infinite",
            animationDelay: p.d,
            transform: placed ? "translate(150px,-130px)" : undefined,
            opacity: placed ? 0 : 1,
            transition: `transform .9s ease ${i * 0.25}s, opacity .9s ease ${i * 0.25}s`,
          }}
          aria-hidden
        >
          <BeeSvg />
        </div>
      ))}

      {/* honey pot on the branch */}
      <div className="absolute w-[11%]" style={{ left: "70%", top: "26%" }}>
        <Pulse active={hintPulse > 0 && beesGone && !honeyOut} color="#FFD154">
          <button
            type="button"
            onClick={tapPot}
            disabled={solved || honeyOut}
            aria-label={lang === "fa" ? "کوزه عسل" : "honey pot"}
            className="block w-full"
            style={{ animation: shakePot ? "shake-hard .45s ease-in-out" : beesGone ? "breathe 1.4s ease-in-out infinite" : undefined }}
          >
            <span className={beesGone ? "" : "opacity-90"} style={{ display: "block", filter: beesGone ? "drop-shadow(0 0 8px rgba(255,209,84,.9))" : undefined }}>
              <PotSvg glowing={beesGone} />
            </span>
          </button>
        </Pulse>
      </div>

      {/* bear */}
      <div className="absolute bottom-[4%] left-[3%] w-[30%]" style={{ animation: honeyOut ? "breathe .8s ease-in-out infinite" : undefined }}>
        <BearSvg happy={honeyOut} />
      </div>

      {/* drop zone under the hive */}
      <div
        ref={zoneRef}
        className="absolute h-[16%] w-[16%] rounded-full border-[4px] border-dashed"
        style={{ left: "64%", top: "64%", borderColor: placed ? "#4CAF50" : "#B98A5E", background: placed ? "rgba(76,175,80,.14)" : "rgba(185,138,94,.14)", transition: "border-color .4s" }}
        aria-hidden
      />

      {/* settled fire */}
      {placed && (
        <div className="absolute w-[14%]" style={{ left: "65%", top: "66%" }}>
          <FireSvg lit />
          {/* smoke puffs rising toward the hive */}
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="absolute w-[26%] rounded-full"
              style={{ left: `${20 + i * 18}%`, top: "-30%", height: 0, paddingBottom: "26%", background: "#C9C2D8", opacity: beesGone ? 0 : 0.85, animation: `float-up 1.5s ${i * 0.4}s linear infinite`, transition: "opacity .6s" }}
              aria-hidden
            />
          ))}
        </div>
      )}

      {/* draggable campfire */}
      {!placed && (
        <div
          ref={(el) => {
            fireRef.current = el;
          }}
          {...fire.bind}
          role="button"
          aria-label={lang === "fa" ? "آتش کوچک را بکش" : "drag the little fire"}
          className="absolute w-[18%] cursor-grab"
          style={{
            left: "24%",
            top: "58%",
            transform: `translate(${fire.x}px, ${fire.y}px)`,
            zIndex: fire.dragging ? 40 : 10,
            touchAction: "none",
            animation: shakeFire ? "shake-hard .45s ease-in-out" : undefined,
          }}
        >
          <FireSvg lit />
        </div>
      )}

      {/* honey drips + hearts on success */}
      {honeyOut && (
        <>
          {[0, 1, 2].map((i) => (
            <div key={`d${i}`} className="pointer-events-none absolute w-[4%]" style={{ left: `${71 + i * 2}%`, top: "40%", animation: `drop-fall .8s ${i * 0.15}s ease-in infinite` }} aria-hidden>
              <svg viewBox="0 0 16 20" className="block w-full">
                <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
              </svg>
            </div>
          ))}
          {[0, 1].map((i) => (
            <svg key={`h${i}`} viewBox="0 0 24 24" className="pointer-events-none absolute w-[7%]" style={{ left: `${20 + i * 12}%`, top: "18%", animation: `float-up 1.4s ${i * 0.3}s ease-out infinite` }} aria-hidden>
              <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          ))}
        </>
      )}

      {/* grass */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[7%] w-full" aria-hidden>
        <path d="M0 40 L0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24 L400 40 Z" fill="#8BC34A" />
        <path d="M0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
