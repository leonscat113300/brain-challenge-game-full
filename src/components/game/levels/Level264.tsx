"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 264 — The Silent Fountain. DOCX: فوارهٔ میدان شهر خاموش شده    */
/* است / لولهٔ جداشده را به خروجی پمپ وصل کن و شیر آب را باز کن.         */
/* (ترکیب اشیا) Two ordered phases: (1) drag the detached pipe piece    */
/* onto the pump outlet gap at the fountain base — it snaps in;         */
/* (2) tap the red valve wheel — it spins, water jets burst up with     */
/* droplets and pigeons visit → win. Turning the valve before the pipe  */
/* is connected = mistake. Differs from L261 (plug+switch): hydraulic   */
/* pipe fitting + a rotating valve wheel instead of electricity.        */
/* ------------------------------------------------------------------ */

export default function Level264({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [flowing, setFlowing] = useState(false);
  const [done, setDone] = useState(false);
  const pipeRef = useRef<HTMLDivElement | null>(null);
  const outletRef = useRef<HTMLDivElement | null>(null);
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
    if (doneRef.current || connected || flowing) return;
    if (!d.everMoved) return;
    if (pipeRef.current && outletRef.current && overElement(pipeRef, outletRef, 22)) {
      setConnected(true);
      sfx.click();
      onProgress(0.5);
      timers.current.push(setTimeout(() => sfx.sparkle(), 250));
      return;
    }
    sfx.tick();
    onMistake({
      fa: "لوله را به خروجی پمپِ پای فواره بکش و رها کن!",
      en: "Drag the pipe onto the pump outlet at the fountain base!",
    });
  });

  const turnValve = () => {
    if (solved || doneRef.current || flowing) return;
    if (!connected) {
      sfx.fail();
      onMistake({
        fa: "بدون لوله آب راه نمی‌افتد؛ اول لوله را وصل کن!",
        en: "No water without the pipe; connect it first!",
      });
      return;
    }
    setSpinning(true);
    sfx.click();
    onProgress(0.85);
    timers.current.push(
      setTimeout(() => {
        setFlowing(true);
        sfx.whoosh();
        timers.current.push(setTimeout(() => sfx.chime(), 700));
        timers.current.push(setTimeout(finish, 1800));
      }, 900)
    );
  };

  const highlightPipe = hintPulse > 0 && !solved && !connected && !flowing;
  const highlightValve = hintPulse > 0 && !solved && connected && !flowing;

  return (
    <Scene bg="linear-gradient(180deg,#E1F5FE 0%,#D8EEE9 60%,#D7CCC8 100%)">
      {/* square tiles */}
      <div className="absolute inset-x-0 bottom-0" style={{ height: "22%" }} aria-hidden>
        <svg viewBox="0 0 400 60" className="block h-full w-full" preserveAspectRatio="none">
          <rect x="0" y="0" width="400" height="60" fill="#C8B8A6" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <line key={i} x1={i * 60} y1="0" x2={i * 60} y2="60" stroke="#B7A693" strokeWidth="3" />
          ))}
          <line x1="0" y1="30" x2="400" y2="30" stroke="#B7A693" strokeWidth="3" />
        </svg>
      </div>

      {/* fountain */}
      <div className="absolute" style={{ left: "24%", top: "26%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 260 240" className="block w-full">
          {/* water jets */}
          {(flowing || done) && (
            <g>
              <path d="M130 96 C112 56 106 40 130 8 C154 40 148 56 130 96" fill="#81D4FA" opacity="0.85" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
              <path d="M112 96 C90 66 84 56 96 34 C112 52 116 70 118 90" fill="#81D4FA" opacity="0.7" style={{ animation: "breathe 1.9s ease-in-out infinite" }} />
              <path d="M148 96 C170 66 176 56 164 34 C148 52 144 70 142 90" fill="#81D4FA" opacity="0.7" style={{ animation: "breathe 2.1s ease-in-out infinite" }} />
              {[
                [104, 40], [156, 36], [130, 6], [92, 66], [170, 60], [120, 22], [142, 20],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="4" fill="#B3E5FC" stroke="#4FC3F7" strokeWidth="2" style={{ animation: `bob ${1 + (i % 3) * 0.3}s ease-in-out infinite` }} />
              ))}
            </g>
          )}
          {/* basin */}
          <ellipse cx="130" cy="120" rx="112" ry="34" fill="#B0BEC5" stroke="#37474F" strokeWidth="5" />
          <ellipse cx="130" cy="116" rx="94" ry="24" fill={flowing || done ? "#4FC3F7" : "#8FA6AD"} stroke="#37474F" strokeWidth="4" />
          {(flowing || done) && (
            <g>
              <ellipse cx="100" cy="118" rx="10" ry="4" fill="#B3E5FC" opacity="0.9" style={{ animation: "bob 1.3s ease-in-out infinite" }} />
              <ellipse cx="150" cy="120" rx="12" ry="4.5" fill="#B3E5FC" opacity="0.9" style={{ animation: "bob 1.7s ease-in-out infinite" }} />
            </g>
          )}
          {/* central column + bowl */}
          <rect x="118" y="84" width="24" height="34" rx="6" fill="#78909C" stroke="#37474F" strokeWidth="4" />
          <ellipse cx="130" cy="86" rx="26" ry="9" fill="#90A4AE" stroke="#37474F" strokeWidth="4" />
          {/* pump housing with outlet gap */}
          <rect x="86" y="152" width="88" height="42" rx="10" fill="#546E7A" stroke="#263238" strokeWidth="4.5" />
          <text x="130" y="180" textAnchor="middle" fontSize="16" fontWeight="900" fill="#CFD8DC">PUMP</text>
          {/* outlet stub (left) — connects to pipe */}
          <rect x="60" y="164" width="26" height="16" rx="5" fill={connected || flowing || done ? "#4CAF50" : "#455A64"} stroke="#263238" strokeWidth="3.5" strokeDasharray={connected || flowing || done ? undefined : "6 5"} />
          {/* valve wheel */}
          <g style={{ transform: spinning ? "rotate(180deg)" : "rotate(0deg)", transformOrigin: "196px 173px", transition: "transform .85s cubic-bezier(.3,.7,.4,1)" }}>
            <line x1="176" y1="173" x2="216" y2="173" stroke="#263238" strokeWidth="5" />
            <circle cx="196" cy="173" r="15" fill="none" stroke="#E53935" strokeWidth="6" />
            <line x1="196" y1="158" x2="196" y2="188" stroke="#E53935" strokeWidth="5" />
            <circle cx="196" cy="173" r="4.5" fill="#263238" />
          </g>
          {/* pigeons visit when flowing */}
          {(flowing || done) && (
            <g>
              <circle cx="52" cy="102" r="8" fill="#90A4AE" stroke="#37474F" strokeWidth="2.5" />
              <circle cx="46" cy="98" r="3" fill="#78909C" />
              <path d="M44 98 l-6 -2 6 -3 Z" fill="#546E7A" />
              <circle cx="204" cy="104" r="8" fill="#90A4AE" stroke="#37474F" strokeWidth="2.5" />
              <circle cx="210" cy="100" r="3" fill="#78909C" />
              <path d="M212 100 l6 -2 -6 -3 Z" fill="#546E7A" />
            </g>
          )}
        </svg>
        {/* outlet drop target */}
        <div ref={outletRef} className="absolute" style={{ left: "16%", top: "64%", width: "22%", height: "26%" }} aria-hidden />
        {/* valve tap zone */}
        <button
          onClick={turnValve}
          disabled={solved || done || spinning}
          aria-label={fa ? "شیر آب" : "water valve"}
          className="absolute cursor-pointer"
          style={{ left: "66%", top: "60%", width: "28%", height: "30%", background: "transparent", border: "none", filter: highlightValve ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* detached pipe on the square edge */}
      {!connected && (
        <div
          ref={pipeRef}
          {...drag.bind}
          aria-label={fa ? "لولهٔ جداشده" : "detached pipe"}
          className="absolute cursor-grab"
          style={{ left: "6%", top: "62%", width: "17%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightPipe ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 90 46" className="block w-full">
            <path d="M6 34 q22 10 44 0 q14 -7 32 -2" fill="none" stroke="#455A64" strokeWidth="14" strokeLinecap="round" />
            <path d="M6 34 q22 10 44 0 q14 -7 32 -2" fill="none" stroke="#78909C" strokeWidth="6" strokeLinecap="round" />
            <circle cx="6" cy="34" r="8" fill="#90A4AE" stroke="#37474F" strokeWidth="3" />
            <circle cx="82" cy="31" r="8" fill="#90A4AE" stroke="#37474F" strokeWidth="3" />
          </svg>
        </div>
      )}
      {/* pipe installed */}
      {connected && !done && (
        <div className="absolute" style={{ left: "18%", top: "46%", width: "16%" }} aria-hidden>
          <svg viewBox="0 0 90 46" className="block w-full" style={{ transform: "rotate(-8deg)" }}>
            <path d="M6 34 q22 6 44 -4 q16 -6 36 -6" fill="none" stroke="#455A64" strokeWidth="14" strokeLinecap="round" />
            <path d="M6 34 q22 6 44 -4 q16 -6 36 -6" fill="none" stroke="#78909C" strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#00695C]">
          {done
            ? fa
              ? "فواره جوشید؛ میدان خوشحال شد!"
              : "The fountain sparkles — the square is joyful!"
            : flowing
              ? fa
                ? "آب جاری شد!"
                : "The water is flowing!"
              : connected
                ? fa
                  ? "حالا شیر آب را بچرخان."
                  : "Now turn the water valve."
                : fa
                  ? "لولهٔ جداشده را به خروجی پمپ بکش."
                  : "Drag the detached pipe onto the pump outlet."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#00838F", color: "#fff", border: "3px solid #005662", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "فواره روشن شد!" : "Fountain on!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4FC3F7", "#FFD54F", "#7CFFB2", "#00838F"][i]} stroke="#005662" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
