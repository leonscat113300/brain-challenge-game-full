"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 246 — The Sugar Test. DOCX: کدام ماده در آب حل می‌شود؟ /       */
/* شکر را انتخاب کن و داخل لیوان آب بریز؛ سپس هم بزن. (آزمایش)          */
/* Two jars on a shelf: sugar (white grains) and sand (coarse yellow).  */
/* Drag a jar over the water glass to pour. Sugar pours in as falling   */
/* white grains; then the spoon pulses — tap it to stir (spoon spins,   */
/* water swirls) and the sugar dissolves → win. Sand sinks into a mud   */
/* layer and refuses to dissolve → teaching mistake, glass resets.      */
/* ------------------------------------------------------------------ */

type Phase = "idle" | "pouring" | "sugar-in" | "stirring" | "dissolved" | "sand-in" | "resetting";

export default function Level246({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [done, setDone] = useState(false);
  const sugarRef = useRef<HTMLDivElement | null>(null);
  const sandRef = useRef<HTMLDivElement | null>(null);
  const glassRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const startPour = (what: "sugar" | "sand") => {
    setPhase("pouring");
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        if (what === "sugar") {
          sfx.pop();
          setPhase("sugar-in");
          onProgress(0.55);
          timers.current.push(setTimeout(() => sfx.tick(), 250));
        } else {
          sfx.pop();
          setPhase("sand-in");
        }
      }, 950)
    );
  };

  const sugarDrag = useDragMove((d, api) => {
    if (phase !== "idle" || doneRef.current) return;
    if (d.everMoved && overElement(sugarRef, glassRef, 16)) {
      api.reset();
      startPour("sugar");
    } else {
      api.reset();
      if (d.everMoved) {
        sfx.tick();
        onMistake({ fa: "شیشه را روی لیوان آب بکش تا بریزی!", en: "Drag the jar over the water glass to pour!" });
      }
    }
  });

  const sandDrag = useDragMove((d, api) => {
    if (phase !== "idle" || doneRef.current) return;
    if (d.everMoved && overElement(sandRef, glassRef, 16)) {
      api.reset();
      startPour("sand");
    } else {
      api.reset();
      if (d.everMoved) {
        sfx.tick();
        onMistake({ fa: "شیشه را روی لیوان آب بکش تا بریزی!", en: "Drag the jar over the water glass to pour!" });
      }
    }
  });

  const stir = () => {
    if (phase === "sand-in") {
      sfx.fail();
      onMistake({
        fa: "شن در آب حل نمی‌شود؛ دانه‌هایش ته‌نشین شد! مادهٔ درست را پیدا کن.",
        en: "Sand does not dissolve — it sank to the bottom! Find the right substance.",
      });
      setPhase("resetting");
      timers.current.push(
        setTimeout(() => {
          setPhase("idle");
          sfx.whoosh();
        }, 1500)
      );
      return;
    }
    if (phase !== "sugar-in") return;
    setPhase("stirring");
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        sfx.chime();
        setPhase("dissolved");
        onProgress(0.9);
        timers.current.push(setTimeout(() => sfx.sparkle(), 350));
        timers.current.push(setTimeout(finish, 1500));
      }, 1200)
    );
  };

  const busy = phase !== "idle" && phase !== "sugar-in" && phase !== "sand-in";
  const highlightSugar = hintPulse > 0 && !solved && phase === "idle";
  const highlightSpoon = hintPulse > 0 && !solved && phase === "sugar-in";

  return (
    <Scene bg="linear-gradient(180deg,#FFF8E1 0%,#F1EAD3 100%)">
      {/* local keyframes: smooth stirring arc pivoting on the spoon-bowl center (0deg at rest → no snap) */}
      <style>{`@keyframes stir-spoon { 0%,50%,100% { transform: rotate(0deg); } 25% { transform: rotate(-24deg); } 75% { transform: rotate(16deg); } }`}</style>
      {/* shelf + jars */}
      <div className="absolute" style={{ left: "8%", top: "10%", width: "46%" }} aria-hidden>
        <svg viewBox="0 0 240 120" className="block w-full">
          <rect x="0" y="100" width="240" height="14" rx="7" fill="#BCAAA4" stroke="#3B2E5A" strokeWidth="4" />
          {/* sugar jar */}
          <g>
            <rect x="30" y="34" width="70" height="66" rx="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="46" y="20" width="38" height="18" rx="6" fill="#E0E0E0" stroke="#3B2E5A" strokeWidth="4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <circle key={`${r}${c}`} cx={46 + c * 13} cy={58 + r * 13} r="4.4" fill="#fff" stroke="#B0BEC5" strokeWidth="1.6" />
              ))
            )}
            <text x="65" y="96" textAnchor="middle" fontSize="15" fontWeight="900" fill="#546E7A">
              {fa ? "شکر" : "sugar"}
            </text>
          </g>
          {/* sand jar */}
          <g>
            <rect x="140" y="34" width="70" height="66" rx="12" fill="#FFE0B2" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="156" y="20" width="38" height="18" rx="6" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <circle key={`${r}${c}`} cx={156 + c * 13} cy={58 + r * 13} r="5" fill="#D89544" />
              ))
            )}
            <text x="175" y="96" textAnchor="middle" fontSize="15" fontWeight="900" fill="#795548">
              {fa ? "شن" : "sand"}
            </text>
          </g>
        </svg>
      </div>

      {/* draggable jars */}
      {phase === "idle" && (
        <>
          <div
            ref={sugarRef}
            {...sugarDrag.bind}
            aria-label={fa ? "شیشهٔ شکر" : "sugar jar"}
            className="absolute cursor-grab"
            style={{ left: "15%", top: "16%", width: "10.5%", transform: `translate(${sugarDrag.x}px, ${sugarDrag.y}px)`, touchAction: "none", filter: highlightSugar ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 70 84" className="block w-full">
              <rect x="6" y="20" width="58" height="60" rx="10" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" />
              <rect x="20" y="6" width="30" height="16" rx="5" fill="#E0E0E0" stroke="#3B2E5A" strokeWidth="3.5" />
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={18 + c * 12} cy={40 + r * 12} r="4" fill="#fff" stroke="#B0BEC5" strokeWidth="1.5" />)
              )}
            </svg>
          </div>
          <div
            ref={sandRef}
            {...sandDrag.bind}
            aria-label={fa ? "شیشهٔ شن" : "sand jar"}
            className="absolute cursor-grab"
            style={{ left: "36%", top: "16%", width: "10.5%", transform: `translate(${sandDrag.x}px, ${sandDrag.y}px)`, touchAction: "none" }}
          >
            <svg viewBox="0 0 70 84" className="block w-full">
              <rect x="6" y="20" width="58" height="60" rx="10" fill="#FFE0B2" stroke="#3B2E5A" strokeWidth="4" />
              <rect x="20" y="6" width="30" height="16" rx="5" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={18 + c * 12} cy={40 + r * 12} r="4.4" fill="#D89544" />)
              )}
            </svg>
          </div>
        </>
      )}

      {/* glass + spoon */}
      <div className="absolute" style={{ left: "58%", top: "18%", width: "30%" }} aria-hidden>
        <svg viewBox="0 0 170 210" className="block w-full">
          <g style={{ animation: phase === "resetting" ? "shake-hard .5s ease" : undefined, transformOrigin: "85px 130px" }}>
            {/* glass body */}
            <path d="M40 40 L50 190 a10 8 0 0 0 20 0 h30 a10 8 0 0 0 20 0 L130 40 Z" fill={phase === "dissolved" || phase === "stirring" ? "#B2EBF2" : "#B3E5FC"} opacity="0.85" stroke="#546E7A" strokeWidth="5" />
            {/* water surface */}
            <ellipse cx="85" cy="70" rx="44" ry="9" fill={phase === "dissolved" ? "#80DEEA" : "#E1F5FE"} opacity="0.9" />
            {/* stirring ripples on the surface */}
            {phase === "stirring" && (
              <>
                <ellipse cx="85" cy="70" rx="28" ry="6" fill="none" stroke="#E1F5FE" strokeWidth="3" style={{ animation: "pulse-ring .6s ease-in-out infinite", transformOrigin: "85px 70px" }} />
                <ellipse cx="85" cy="70" rx="38" ry="7.5" fill="none" stroke="#E1F5FE" strokeWidth="2.2" opacity="0.7" style={{ animation: "pulse-ring .6s .3s ease-in-out infinite", transformOrigin: "85px 70px" }} />
              </>
            )}
            {/* sugar grains falling during pour */}
            {phase === "pouring" &&
              [0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={66 + i * 9} cy="46" r="4" fill="#fff" stroke="#B0BEC5" strokeWidth="1.4" style={{ animation: `drop-fall ${0.55 + i * 0.09}s linear infinite` }} />
              ))}
            {/* settled sugar (pre-stir) */}
            {phase === "sugar-in" &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <circle key={i} cx={62 + (i % 3) * 16} cy={168 - Math.floor(i / 3) * 12} r="4.6" fill="#fff" stroke="#B0BEC5" strokeWidth="1.4" />
              ))}
            {/* sand layer */}
            {(phase === "sand-in" || phase === "resetting") && (
              <>
                <path d="M52 172 a33 10 0 0 1 66 0 v6 a8 6 0 0 1 -8 6 h-50 a8 6 0 0 1 -8 -6 Z" fill="#D89544" stroke="#a06a2c" strokeWidth="2.5" />
                {[0, 1, 2, 3, 4].map((i) => (
                  <circle key={i} cx={60 + i * 13} cy={176 + (i % 2) * 3} r="3.4" fill="#B77B33" />
                ))}
              </>
            )}
            {/* dissolved sparkle */}
            {(phase === "dissolved" || done) && (
              <g fill="#FFD154">
                <path d="M60 90 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" style={{ animation: "breathe 1.1s ease-in-out infinite", transformOrigin: "63px 101px" }} />
                <path d="M108 120 l2.6 7 7 2.6 -7 2.6 -2.6 7 -2.6 -7 -7 -2.6 7 -2.6 Z" style={{ animation: "breathe 1.3s .2s ease-in-out infinite", transformOrigin: "110px 129px" }} />
              </g>
            )}
            {/* spoon — stirs with a smooth eased arc around the bowl center (94,132) */}
            <g style={{ transformOrigin: "94px 132px", animation: phase === "stirring" ? "stir-spoon .6s ease-in-out 2" : undefined }}>
              <line x1="128" y1="18" x2="98" y2="120" stroke="#90A4AE" strokeWidth="7" strokeLinecap="round" />
              <ellipse cx="94" cy="132" rx="14" ry="19" fill="#CFD8DC" stroke="#546E7A" strokeWidth="4" />
            </g>
          </g>
          {/* pouring stream */}
          {phase === "pouring" && <path d="M60 -10 q-6 60 0 100" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.9" />}
        </svg>
        {/* spoon tap zone */}
        <button
          onClick={stir}
          disabled={solved || done || busy}
          aria-label={fa ? "هم زدن با قاشق" : "stir with spoon"}
          className="absolute cursor-pointer"
          style={{ left: "62%", top: "2%", width: "38%", height: "72%", background: "transparent", border: "none", filter: highlightSpoon ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
        {/* glass drop target */}
        <div ref={glassRef} className="absolute" style={{ left: "8%", top: "14%", width: "80%", height: "84%" }} aria-hidden />
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#4DB6AC", color: "#fff", border: "3px solid #00695C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "شکر در آب حل شد!" : "The sugar dissolved!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFF", "#FFD154", "#4DB6AC", "#D89544"][i]} stroke="#00695C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
