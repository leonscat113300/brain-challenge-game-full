"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 186 — Find the New Chalk. DOCX: گچ معلم تمام شده؛ یک گچ جدید   */
/* پیدا کن / گچ داخل جعبه زیر میز است؛ کشو را باز کن. Chain: tap the  */
/* drawer → it opens showing a box → tap the box → it opens showing   */
/* the chalk → tap the chalk → it flies to the board ledge. Tapping   */
/* the pencil cup on the desk is a mistake.                           */
/* ------------------------------------------------------------------ */

function ChalkSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 44 16" className={`block ${className}`} style={style} aria-hidden>
      <rect x="2" y="3" width="40" height="10" rx="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M6 6 h14" stroke="#C9C3D8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Level186({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  const [took, setTook] = useState(false);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const openDrawer = () => {
    if (solved || doneRef.current || took) return;
    setDrawerOpen(true);
    sfx.unlock();
    onProgress(0.4);
  };
  const openBox = () => {
    if (solved || doneRef.current || took) return;
    setBoxOpen(true);
    sfx.unlock();
    onProgress(0.7);
  };
  const takeChalk = () => {
    if (solved || doneRef.current || took) return;
    doneRef.current = true;
    setTook(true);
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
  };
  const wrongTap = () => {
    if (solved || doneRef.current || took) return;
    sfx.pop();
    setShake(true);
    timers.current.push(setTimeout(() => setShake(false), 450));
    onMistake(fa ? { fa: "این گچ نیست! کشو را بگرد.", en: "That is not the chalk! Search the drawer." } : undefined);
  };

  return (
    <Scene bg="linear-gradient(180deg,#2E5E4E 0%,#24503F 100%)">
      {/* blackboard top with empty chalk ledge */}
      <div className="absolute rounded-2xl border-[6px] border-[#8C5A2B] bg-[#2E5E4E]" style={{ left: "6%", top: "4%", width: "88%", height: "30%" }}>
        <svg viewBox="0 0 200 60" className="block h-full w-full" aria-hidden>
          <text x="100" y="34" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FAFAFA" opacity="0.85">
            {fa ? "ریاضی: صفحهٔ ۵۲" : "Math: page 52"}
          </text>
        </svg>
        {/* ledge: empty until chalk arrives */}
        <div className="absolute" style={{ left: "0%", right: "0%", bottom: "-22%", height: "18%", background: "#B57748", border: "3px solid #3B2E5A", borderRadius: 8 }} aria-hidden />
        {took && (
          <div className="absolute z-30" style={{ left: "10%", bottom: "-26%", width: "18%", animation: "float-up 1s ease-out forwards" }} aria-hidden>
            <ChalkSvg className="w-full" />
          </div>
        )}
        {took && (
          <span className="absolute z-30 rounded-full border-2 border-[#3B2E5A] bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ right: "8%", bottom: "-24%" }}>
            {fa ? "گچ جدید!" : "new chalk!"}
          </span>
        )}
      </div>

      {/* pencil cup decoy on the desk */}
      <button
        onClick={wrongTap}
        disabled={solved || took}
        aria-label={fa ? "جام مداد" : "pencil cup"}
        className="absolute cursor-pointer"
        style={{ right: "10%", top: "38%", width: "16%", animation: shake ? "shake-hard .4s ease-in-out" : undefined }}
      >
        <svg viewBox="0 0 40 46" className="block w-full" aria-hidden>
          <rect x="8" y="16" width="24" height="26" rx="6" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="12" y="2" width="5" height="18" rx="2.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" transform="rotate(-8 14 10)" />
          <rect x="22" y="4" width="5" height="16" rx="2.5" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" transform="rotate(8 24 10)" />
        </svg>
      </button>

      {/* teacher desk with drawer */}
      <div className="absolute" style={{ left: "22%", bottom: "6%", width: "56%" }}>
        <svg viewBox="0 0 200 130" className="block w-full" aria-hidden>
          {/* desk top */}
          <rect x="6" y="8" width="188" height="18" rx="8" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* drawer cavity */}
          <rect x="30" y="34" width="140" height="62" rx="10" fill={drawerOpen ? "#5A4632" : "#B57748"} stroke="#3B2E5A" strokeWidth="3.4" />
          {drawerOpen ? (
            <>
              {/* box inside the drawer */}
              <rect x="52" y="44" width="96" height="42" rx="7" fill={boxOpen ? "#8C5A2B" : "#C98A5B"} stroke="#3B2E5A" strokeWidth="3" />
              {boxOpen ? (
                <>
                  <rect x="52" y="44" width="96" height="16" rx="7" fill="#6E4620" stroke="#3B2E5A" strokeWidth="2.6" />
                  <g transform="translate(64 60)">
                    <ChalkSvg style={{ width: 71, height: 25.8 }} />
                  </g>
                </>
              ) : (
                <>
                  {/* closed lid with handle */}
                  <path d="M52 52 h96" stroke="#3B2E5A" strokeWidth="2.6" />
                  <rect x="88" y="46" width="24" height="10" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
                </>
              )}
            </>
          ) : (
            <>
              {/* closed drawer front with handle */}
              <path d="M40 65 h120" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <rect x="82" y="56" width="36" height="12" rx="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            </>
          )}
          {/* legs */}
          <rect x="34" y="96" width="14" height="28" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="152" y="96" width="14" height="28" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3" />
        </svg>

        {/* drawer / box / chalk tap targets stacked by state */}
        {!drawerOpen ? (
          <button
            onClick={openDrawer}
            disabled={solved}
            aria-label={fa ? "کشوی میز" : "desk drawer"}
            className="absolute cursor-pointer"
            style={{ left: "12%", top: "26%", width: "74%", height: "52%", filter: hintPulse > 0 && !solved && !drawerOpen ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          >
            <span className="sr-only">{fa ? "باز کردن کشو" : "open the drawer"}</span>
          </button>
        ) : !boxOpen ? (
          <button
            onClick={openBox}
            disabled={solved}
            aria-label={fa ? "جعبهٔ گچ" : "chalk box"}
            className="absolute cursor-pointer"
            style={{ left: "22%", top: "36%", width: "52%", height: "34%", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          >
            <span className="sr-only">{fa ? "باز کردن جعبه" : "open the box"}</span>
          </button>
        ) : !took ? (
          <button
            onClick={takeChalk}
            disabled={solved}
            aria-label={fa ? "گچ" : "chalk"}
            className="absolute cursor-pointer"
            style={{ left: "34%", top: "46%", width: "26%", height: "16%", animation: "breathe 1.4s ease-in-out infinite", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          >
            <span className="sr-only">{fa ? "برداشتن گچ" : "take the chalk"}</span>
          </button>
        ) : null}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "گچ نو لبهٔ تخته!" : "Fresh chalk on the ledge!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "24%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
