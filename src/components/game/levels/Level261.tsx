"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 261 — The Park Lamp. DOCX: پارک شهر تاریک است / چراغ خیابان    */
/* را به سیم برق وصل کن و کلید اصلی را روشن کن. (ترکیب اشیا) Two        */
/* ordered phases: (1) drag the fallen plug to the lamp's socket — the  */
/* cable snaps in; (2) tap the main switch on the panel — the lamp      */
/* glows warm, the dark park brightens and fireflies appear → win.      */
/* Tapping the switch before connecting = mistake. Differs from         */
/* L224 (filter + valve): plug-to-socket cable connection + a master    */
/* switch finale.                                                       */
/* ------------------------------------------------------------------ */

export default function Level261({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(false);
  const [lit, setLit] = useState(false);
  const [done, setDone] = useState(false);
  const plugRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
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
      }, 2000)
    );
  };

  const drag = useDragMove((d, api) => {
    api.reset();
    if (doneRef.current || connected || lit) return;
    if (!d.everMoved) return;
    if (plugRef.current && socketRef.current && overElement(plugRef, socketRef, 20)) {
      setConnected(true);
      sfx.click();
      onProgress(0.5);
      timers.current.push(setTimeout(() => sfx.sparkle(), 250));
      return;
    }
    sfx.tick();
    onMistake({
      fa: "دوشاخه را به پریزِ پای چراغ بکش و رها کن!",
      en: "Drag the plug to the socket under the lamp and release!",
    });
  });

  const flipSwitch = () => {
    if (solved || doneRef.current || lit) return;
    if (!connected) {
      sfx.fail();
      onMistake({
        fa: "کلید بی‌سیم کاری نمی‌کند؛ اول دوشاخه را به چراغ وصل کن!",
        en: "The switch does nothing without the wire; connect the plug first!",
      });
      return;
    }
    setLit(true);
    sfx.unlock();
    onProgress(0.9);
    timers.current.push(setTimeout(() => sfx.chime(), 400));
    timers.current.push(setTimeout(finish, 1700));
  };

  const highlightPlug = hintPulse > 0 && !solved && !connected && !lit;
  const highlightSwitch = hintPulse > 0 && !solved && connected && !lit;

  return (
    <Scene bg={lit || done ? "linear-gradient(180deg,#3E3A44 0%,#4A4450 60%,#3E3328 100%)" : "linear-gradient(180deg,#2C2932 0%,#332E38 60%,#2A2520 100%)"}>
      {/* stars */}
      {[
        [8, 10],
        [20, 6],
        [40, 12],
        [58, 8],
        [74, 14],
        [88, 7],
        [30, 20],
        [66, 22],
      ].map(([x, y], i) => (
        <div key={i} className="pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden>
          <div className="rounded-full" style={{ width: 6, height: 6, background: lit || done ? "#FFE082" : "#8D84A3", opacity: lit || done ? 0.95 : 0.5, animation: `breathe ${1.4 + (i % 3) * 0.4}s ease-in-out infinite` }} />
        </div>
      ))}

      {/* lamp post with socket */}
      <div className="absolute" style={{ left: "16%", top: "16%", width: "30%" }} aria-hidden>
        <svg viewBox="0 0 150 260" className="block w-full">
          {/* glow when lit */}
          {lit || done ? (
            <g>
              <circle cx="75" cy="46" r="52" fill="#FFE082" opacity="0.28" style={{ animation: "pulse-ring 2s ease-in-out infinite", transformOrigin: "75px 46px" }} />
              <circle cx="75" cy="46" r="34" fill="#FFD54F" opacity="0.4" />
            </g>
          ) : null}
          {/* lamp head */}
          <path d="M45 46 a30 26 0 0 1 60 0 l-8 12 h-44 Z" fill={lit || done ? "#FFE082" : "#546E7A"} stroke="#263238" strokeWidth="4.5" />
          <line x1="75" y1="58" x2="75" y2="76" stroke="#37474F" strokeWidth="9" />
          {/* pole */}
          <rect x="70" y="76" width="10" height="150" rx="5" fill="#546E7A" stroke="#263238" strokeWidth="3.5" />
          {/* base + socket */}
          <rect x="52" y="224" width="46" height="20" rx="8" fill="#37474F" stroke="#263238" strokeWidth="4" />
          <rect x="104" y="216" width="26" height="30" rx="7" fill={connected || lit || done ? "#66BB6A" : "#455A64"} stroke="#263238" strokeWidth="3.5" strokeDasharray={connected || lit || done ? undefined : "6 5"} />
          <circle cx="117" cy="231" r="7" fill={connected || lit || done ? "#1B5E20" : "#37474F"} stroke="#263238" strokeWidth="2.5" />
          {/* fireflies when lit */}
          {lit || done ? (
            <g fill="#FFD54F">
              <circle cx="30" cy="120" r="4" style={{ animation: "float-up 2.2s ease-in-out infinite", transformOrigin: "30px 120px" }} />
              <circle cx="120" cy="100" r="3.4" style={{ animation: "float-up 2.6s .4s ease-in-out infinite", transformOrigin: "120px 100px" }} />
              <circle cx="52" cy="180" r="3.6" style={{ animation: "float-up 2.4s .8s ease-in-out infinite", transformOrigin: "52px 180px" }} />
            </g>
          ) : null}
        </svg>
        {/* socket drop zone */}
        <div ref={socketRef} className="absolute" style={{ left: "58%", top: "80%", width: "34%", height: "18%" }} aria-hidden />
      </div>

      {/* bench */}
      <div className="absolute" style={{ left: "58%", top: "56%", width: "26%" }} aria-hidden>
        <svg viewBox="0 0 130 90" className="block w-full">
          <rect x="6" y="20" width="118" height="14" rx="6" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3.5" />
          <rect x="6" y="42" width="118" height="12" rx="6" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3.5" />
          <rect x="14" y="54" width="12" height="30" rx="4" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="3.5" />
          <rect x="104" y="54" width="12" height="30" rx="4" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="3.5" />
        </svg>
      </div>

      {/* switch panel */}
      <div className="absolute" style={{ left: "70%", top: "32%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 110 130" className="block w-full">
          <rect x="8" y="8" width="94" height="114" rx="14" fill="#546E7A" stroke="#263238" strokeWidth="4.5" />
          <text x="55" y="36" textAnchor="middle" fontSize="12" fontWeight="900" fill="#CFD8DC">
            {fa ? "کلید اصلی" : "main switch"}
          </text>
          {/* switch lever */}
          <g style={{ transformOrigin: "55px 84px", transform: lit || done ? "rotate(-26deg)" : "rotate(26deg)", transition: "transform .4s cubic-bezier(.4,1.6,.6,1)" }}>
            <rect x="48" y="56" width="14" height="46" rx="7" fill={lit || done ? "#7CFFB2" : "#EF9A9A"} stroke="#263238" strokeWidth="4" />
            <circle cx="55" cy="56" r="12" fill={lit || done ? "#66BB6A" : "#E57373"} stroke="#263238" strokeWidth="4" />
          </g>
          <circle cx="55" cy="104" r="9" fill="#37474F" stroke="#263238" strokeWidth="3" />
        </svg>
        <button
          onClick={flipSwitch}
          disabled={solved || done || lit}
          aria-label={fa ? "کلید اصلی" : "main switch"}
          className="absolute cursor-pointer rounded-2xl"
          style={{ left: "10%", top: "12%", width: "80%", height: "80%", background: "transparent", border: "none", filter: highlightSwitch ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* cable (drawn when connected) */}
      {(connected || lit || done) && (
        <div className="pointer-events-none absolute" style={{ left: "16%", top: "76%", width: "66%", height: "24%" }} aria-hidden>
          <svg viewBox="0 0 340 80" className="block h-full w-full" preserveAspectRatio="none">
            <path d="M20 18 q120 60 300 40" fill="none" stroke="#263238" strokeWidth="7" strokeLinecap="round" />
            <path d="M20 18 q120 60 300 40" fill="none" stroke={lit || done ? "#FFD54F" : "#66BB6A"} strokeWidth="3" strokeLinecap="round" strokeDasharray="10 14" style={lit || done ? { animation: "breathe 1.2s ease-in-out infinite" } : undefined} />
          </svg>
        </div>
      )}

      {/* draggable plug */}
      {!connected && !lit && (
        <div
          ref={plugRef}
          {...drag.bind}
          aria-label={fa ? "دوشاخهٔ سیم" : "wire plug"}
          className="absolute cursor-grab"
          style={{ left: "52%", top: "80%", width: "12%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightPlug ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 44" className="block w-full">
            <path d="M0 22 q14 -6 30 0" fill="none" stroke="#263238" strokeWidth="6" strokeLinecap="round" />
            <rect x="28" y="8" width="28" height="28" rx="7" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3.5" />
            <rect x="52" y="12" width="6" height="8" rx="2" fill="#B0BEC5" />
            <rect x="52" y="24" width="6" height="8" rx="2" fill="#B0BEC5" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black" style={{ color: lit || done ? "#FFE082" : "#B0A8C0" }}>
          {lit || done
            ? fa
              ? "پارک روشن شد؛ شب‌ها هم زیبا هستند!"
              : "The park is glowing — nights are lovely too!"
            : connected
              ? fa
                ? "حالا کلید اصلی را لمس کن."
                : "Now tap the main switch."
              : fa
                ? "دوشاخهٔ سیم را به پریز چراغ بکش."
                : "Drag the wire plug to the lamp's socket."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFD54F", color: "#3B2E5A", border: "3px solid #BF360C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چراغ پارک روشن شد!" : "The park lamp shines!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD54F", "#FFE082", "#7CFFB2", "#EF6C00"][i]} stroke="#BF360C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
