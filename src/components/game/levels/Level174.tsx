"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 174 — Which Bag Is the Athlete's? DOCX: کدام کیف متعلق به      */
/* دانش‌آموز ورزشکار است؟ / کیفی را انتخاب کن که توپ و لباس ورزشی       */
/* داخل آن دیده می‌شود. Three backpacks hang from a shelf; sports      */
/* gear (a ball and a jersey sleeve) peeks out of the teal one. Tap    */
/* the teal bag to win; the other two are mistakes.                    */
/* ------------------------------------------------------------------ */

function BagSvg({ color, dark, open }: { color: string; dark: string; open: boolean }) {
  return (
    <svg viewBox="0 0 120 130" className="block w-full" aria-hidden>
      <path d="M34 34 Q34 8 60 8 Q86 8 86 34" fill="none" stroke={dark} strokeWidth="8" strokeLinecap="round" />
      <rect x="14" y="32" width="92" height="90" rx="22" fill={color} stroke="#3B2E5A" strokeWidth="3.6" />
      {/* top opening with items peeking or closed flap */}
      {open ? (
        <g>
          <path d="M28 56 Q60 44 92 56" fill="none" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M26 56 Q60 42 94 56 L90 70 Q60 58 30 70 Z" fill="#4A2E88" />
        </g>
      ) : (
        <g>
          <path d="M28 56 h64" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
          <path d="M34 56 h9 M43 56 v6 M52 56 h9 M61 56 v6 M70 56 h9 M79 56 v6" stroke="#FAFAFA" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <rect x="38" y="88" width="44" height="20" rx="9" fill={dark} stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function JerseySleeve({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 46 40" className={`block ${className}`} style={style} aria-hidden>
      <path d="M4 6 L26 2 L42 10 L38 34 L12 36 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M10 14 h26 M12 22 h24" stroke="#FF6B81" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function Level174({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState(false);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState<string | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (id: string) => {
    if (solved || doneRef.current) return;
    if (id === "teal") {
      doneRef.current = true;
      setFound(true);
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.sparkle(), 550));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else {
      sfx.pop();
      setShake(id);
      timers.current.push(setTimeout(() => setShake(null), 450));
      onMistake(lang === "fa" ? { fa: "این کیف ورزشی نیست!", en: "That is not the sports bag!" } : undefined);
    }
  };

  const bagStyle = (id: string, glow: boolean): React.CSSProperties => ({
    animation: shake === id ? "shake-hard .4s ease-in-out" : undefined,
    filter: glow ? "drop-shadow(0 0 12px #FFD154)" : undefined,
  });

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F3E2C0 100%)">
      {/* shelf with hooks */}
      <svg viewBox="0 0 400 46" preserveAspectRatio="none" className="absolute inset-x-0 w-full" style={{ top: "6%", height: "9%" }} aria-hidden>
        <rect x="0" y="10" width="400" height="18" rx="9" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
        {[70, 200, 330].map((x) => (
          <circle key={x} cx={x} cy="19" r="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
        ))}
      </svg>

      {/* red bag: book corner + apple peek out (not sports gear) */}
      <div className="absolute" style={{ left: "6%", top: "13%", width: "28%" }}>
        {found && (
          <div className="absolute inset-x-0" style={{ top: "-30%", animation: "pop-in .4s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 40" className="block w-[46%]">
              <rect x="6" y="10" width="28" height="24" rx="4" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.6" />
              <path d="M12 18 h16 M12 24 h10" stroke="#FAFAFA" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
        )}
        <button
          aria-label={lang === "fa" ? "کیف قرمز" : "red bag"}
          onClick={() => pick("red")}
          disabled={solved}
          className="w-full cursor-pointer"
          style={bagStyle("red", false)}
        >
          <BagSvg color="#FF6B81" dark="#B02E44" open={false} />
          {/* book + apple peeking from the front pocket */}
          <svg viewBox="0 0 60 40" className="absolute" style={{ left: "8%", top: "44%", width: "44%" }} aria-hidden>
            <rect x="2" y="10" width="30" height="26" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            <path d="M8 18 h18 M8 24 h12" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 30 30" className="absolute" style={{ right: "8%", top: "40%", width: "26%" }} aria-hidden>
            <circle cx="15" cy="17" r="11" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
            <path d="M15 6 q1 -4 5 -5" fill="none" stroke="#8C5A2B" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* teal bag: ball + jersey sleeve peek out — the athlete's bag */}
      <div className="absolute" style={{ left: "36%", top: "12%", width: "30%" }}>
        {found && (
          <>
            <div className="absolute" style={{ left: "-4%", top: "-58%", width: "52%", animation: "star-pop .5s ease both", zIndex: 30 }} aria-hidden>
              <svg viewBox="0 0 40 40" className="block w-full">
                <circle cx="20" cy="20" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" />
                <path d="M8 12 Q20 20 32 12 M8 28 Q20 20 32 28" stroke="#E8A81C" strokeWidth="2.4" fill="none" />
              </svg>
            </div>
            <div className="absolute" style={{ right: "-6%", top: "-44%", width: "58%", animation: "star-pop .5s .12s ease both", zIndex: 30 }} aria-hidden>
              <JerseySleeve className="w-full" />
            </div>
          </>
        )}
        {!found && (
          <button
            aria-label={lang === "fa" ? "کیف فیروزه‌ای" : "teal bag"}
            onClick={() => pick("teal")}
            disabled={solved}
            className="relative w-full cursor-pointer"
            style={{ ...bagStyle("teal", hintPulse > 0 && !solved), animation: hintPulse > 0 && !solved ? undefined : "breathe 1.8s ease-in-out infinite" }}
          >
            <BagSvg color="#1EC8CF" dark="#12869C" open={false} />
            {/* ball half visible at the top opening */}
            <svg viewBox="0 0 40 26" className="absolute" style={{ left: "12%", top: "26%", width: "42%" }} aria-hidden>
              <circle cx="20" cy="26" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" />
              <path d="M6 20 Q20 27 34 20" stroke="#E8A81C" strokeWidth="2.4" fill="none" />
            </svg>
            {/* jersey sleeve sticking out of the pocket */}
            <JerseySleeve className="absolute" style={{ right: "6%", top: "52%", width: "42%", transform: "rotate(12deg)" }} />
          </button>
        )}
        {found && <BagSvg color="#1EC8CF" dark="#12869C" open />}
      </div>

      {/* yellow bag: pencils + sandwich peek out */}
      <div className="absolute" style={{ right: "6%", top: "13%", width: "28%" }}>
        {found && (
          <div className="absolute inset-x-0" style={{ top: "-30%", animation: "pop-in .4s .1s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 40" className="block w-[46%]">
              <rect x="4" y="18" width="32" height="12" rx="6" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" />
            </svg>
          </div>
        )}
        <button
          aria-label={lang === "fa" ? "کیف زرد" : "yellow bag"}
          onClick={() => pick("yellow")}
          disabled={solved}
          className="w-full cursor-pointer"
          style={bagStyle("yellow", false)}
        >
          <BagSvg color="#FFD154" dark="#E8A81C" open={false} />
          {/* pencils peeking */}
          <svg viewBox="0 0 60 30" className="absolute" style={{ left: "6%", top: "46%", width: "46%" }} aria-hidden>
            <rect x="4" y="14" width="34" height="7" rx="3.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.2" transform="rotate(-8 20 18)" />
            <rect x="10" y="20" width="34" height="7" rx="3.5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.2" transform="rotate(6 26 24)" />
          </svg>
          {/* sandwich peeking */}
          <svg viewBox="0 0 30 22" className="absolute" style={{ right: "6%", top: "50%", width: "28%" }} aria-hidden>
            <path d="M3 16 Q15 4 27 16 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
            <rect x="3" y="14" width="24" height="6" rx="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
          </svg>
        </button>
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کیف ورزشکار پیدا شد!" : "Found the athlete's bag!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
