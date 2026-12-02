"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 155 — The Silent Bell. DOCX: سیم زنگ را به منبع برق وصل کن    */
/* و کلید را فشار بده. Drag the loose plug into the bell's power box   */
/* (the lamp socket sparks — wrong), then press the red switch to      */
/* ring the bell. Two steps, in order.                                 */
/* ------------------------------------------------------------------ */

export default function Level155({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(false);
  const [spark, setSpark] = useState(false);
  const [switchShake, setSwitchShake] = useState(false);
  const [ringing, setRinging] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const plugRef = useRef<HTMLDivElement | null>(null);
  const powerRef = useRef<HTMLDivElement | null>(null);
  const lampRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* drop the plug: power box = connect, lamp socket = spark, elsewhere = return */
  const dropPlug = (_d: DragState, api: { reset: () => void }) => {
    if (solved || doneRef.current || connected) return;
    if (overElement(plugRef, powerRef, 26)) {
      /* correct: bell power box */
      setConnected(true);
      sfx.unlock();
      onProgress(0.5);
    } else if (overElement(plugRef, lampRef, 20)) {
      /* wrong: the lamp socket */
      sfx.pop();
      setSpark(true);
      timers.current.push(setTimeout(() => setSpark(false), 550));
      api.reset();
      onMistake(lang === "fa" ? { fa: "این چراغ است، نه برقِ زنگ!", en: "That's the lamp, not the bell's power!" } : undefined);
    } else {
      api.reset();
    }
  };

  const plug = useDragMove(dropPlug);

  const pressSwitch = () => {
    if (solved || doneRef.current) return;
    if (!connected) {
      sfx.pop();
      setSwitchShake(true);
      timers.current.push(setTimeout(() => setSwitchShake(false), 480));
      onMistake(lang === "fa" ? { fa: "اول سیم را به جعبهٔ برق وصل کن!", en: "Connect the wire to the power box first!" } : undefined);
      return;
    }
    /* ring the bell */
    doneRef.current = true;
    setRinging(true);
    setDone(true);
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(setTimeout(() => onSolved(), 1700));
  };

  return (
    <Scene bg="linear-gradient(180deg,#F2E8FF 0%,#E6D9F7 100%)">
      {/* bell */}
      <div className="absolute" style={{ right: "4%", top: "3%", width: "24%" }}>
        <svg viewBox="0 0 120 120" className="block w-full" aria-hidden style={{ animation: ringing ? "wobble .4s ease-in-out 3" : undefined, filter: done ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <rect x="42" y="6" width="36" height="12" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M60 20 C60 30 44 44 40 62 L80 62 C76 44 60 30 60 20 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="60" cy="70" r="8" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M36 62 h48" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
        </svg>
        {/* ring waves */}
        {ringing &&
          [0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ right: "2%", top: "10%", width: "80%", animation: `pulse-ring 1s ${i * 0.25}s ease-out both` }} aria-hidden>
              <circle cx="30" cy="30" r="22" fill="none" stroke="#FFD154" strokeWidth="3" />
            </svg>
          ))}
      </div>

      {/* lamp with its own socket (wrong target) */}
      <div className="absolute" style={{ left: "5%", top: "5%", width: "17%" }}>
        <svg viewBox="0 0 100 120" className="block w-full" aria-hidden>
          <rect x="40" y="6" width="20" height="14" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M50 20 L30 44 L70 44 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="50" cy="62" r="16" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M42 62 h16 M50 54 v16" stroke="#E8A81C" strokeWidth="3" strokeLinecap="round" />
          <path d="M44 84 L56 84" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      <div ref={lampRef} className="absolute grid place-items-center" style={{ left: "8%", top: "34%", width: "12%", height: "11%" }}>
        <svg viewBox="0 0 60 40" className="w-full" aria-hidden>
          <rect x="8" y="6" width="44" height="28" rx="8" fill="#4A4460" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="20" r="7" fill="#2E2A44" stroke="#FAFAFA" strokeWidth="2" />
        </svg>
        {spark && (
          <svg viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ width: "180%", animation: "pop-in .3s ease both" }} aria-hidden>
            <path d="M30 6 L34 24 L52 20 L38 32 L48 46 L30 38 L14 48 L22 32 L8 26 L26 24 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
          </svg>
        )}
      </div>

      {/* bell power box (correct target) */}
      <div className="absolute" style={{ right: "6%", top: "46%", width: "32%" }}>
        <svg viewBox="0 0 160 110" className="block w-full" aria-hidden style={{ filter: connected ? "drop-shadow(0 0 10px #9FE3B0)" : hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>
          <rect x="4" y="8" width="152" height="94" rx="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="14" y="18" width="132" height="34" rx="10" fill="#DFF2F6" stroke="#3B2E5A" strokeWidth="3" />
          <text x="80" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#2B9EB3">
            {lang === "fa" ? "برق زنگ" : "BELL POWER"}
          </text>
          {/* socket hole */}
          <circle cx="80" cy="76" r="20" fill="#4A4460" stroke="#3B2E5A" strokeWidth="3.6" />
          <circle cx="80" cy="76" r="11" fill="#2E2A44" stroke="#FAFAFA" strokeWidth="2.4" />
          {connected && <path d="M76 66 L72 78 L80 78 L76 88 L88 74 L80 74 Z" fill="#9FE3B0" stroke="#3B2E5A" strokeWidth="2" />}
        </svg>
        <div ref={powerRef} className="absolute" style={{ right: "12%", bottom: "2%", width: "46%", height: "42%" }} aria-hidden />
      </div>

      {/* red switch */}
      <button
        onClick={pressSwitch}
        aria-label={lang === "fa" ? "کلید زنگ" : "bell switch"}
        className="absolute cursor-pointer"
        style={{ left: "7%", bottom: "7%", width: "24%", touchAction: "manipulation", animation: switchShake ? "shake-hard .45s ease-in-out" : undefined, filter: hintPulse > 0 && connected && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
      >
        <svg viewBox="0 0 120 96" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
          <rect x="10" y="52" width="100" height="38" rx="10" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.6" />
          <circle cx="60" cy="42" r="30" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="60" cy="38" r="18" fill="#FF87A0" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </button>

      {/* loose plug (drag) */}
      {!connected && (
        <div
          ref={plugRef}
          {...plug.bind}
          role="button"
          aria-label={lang === "fa" ? "سیم قطع‌شده" : "loose wire plug"}
          className="absolute cursor-grab"
          style={{ left: "40%", top: "58%", width: "15%", touchAction: "none", transform: `translate(${plug.x}px, ${plug.y}px)`, zIndex: 25, filter: hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 80 110" className="block w-full">
            {/* curly cord stub */}
            <path d="M40 6 Q10 22 24 40 Q38 56 22 66" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
            <rect x="22" y="64" width="36" height="34" rx="10" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4" />
            <rect x="28" y="96" width="8" height="12" rx="3" fill="#4A4460" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="44" y="96" width="8" height="12" rx="3" fill="#4A4460" stroke="#3B2E5A" strokeWidth="2.6" />
          </svg>
        </div>
      )}

      {/* connected wire: bell -> power box */}
      {connected && (
        <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M330 55 C330 100 320 120 300 138" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M330 55 C330 100 320 120 300 138" fill="none" stroke="#1EC8CF" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="6 8" vectorEffect="non-scaling-stroke" />
        </svg>
      )}

      {/* banner */}
      {done && (
        <div
          className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
          style={{ left: 0, right: 0, top: "6%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
          role="status"
        >
          <span className="text-sm font-black">{lang === "fa" ? "زنگ تفریح! زنگ افتاد" : "Ding ding! Recess!"}</span>
        </div>
      )}
      {done &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${22 + i * 22}%`, top: "24%", animation: `confetti-fall 1.4s ${i * 0.16}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#1EC8CF", "#FF6B81"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
