"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 307 — The Station Door. DOCX: کدام درِ ایستگاه فضایی باز          */
/* می‌شود؟ / کارت شناسایی فضانورد را روی دستگاه کنار در قرار بده.        */
/* (تطبیق) Three station doors with badges: astronaut, cargo, lab; a   */
/* reader glows under each. An ID card showing the astronaut badge is  */
/* draggable. Drop the card on a reader: astronaut door → light green, */
/* door slides up, astronaut waves → win. Wrong reader → red flash +   */
/* "compare the badge" mistake.                                        */
/* Differs from L230 (shadow match) and L271 (letter match): physical  */
/* drag-to-reader access control with door animation.                  */
/* ------------------------------------------------------------------ */

const DOORS = [
  { kind: "astro", left: "5%", sign: "#7E57C2" },
  { kind: "cargo", left: "36%", sign: "#E64A19" },
  { kind: "lab", left: "67%", sign: "#2E8B84" },
];

export default function Level307({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [opened, setOpened] = useState(false);
  const [wrongFlash, setWrongFlash] = useState(-1);
  const [docked, setDocked] = useState(false);
  const [done, setDone] = useState(false);
  const readerRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const cardRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const snapToReader = (d: DragState, setPos: (x: number, y: number) => void, target: HTMLElement | null) => {
    const el = cardRef.current;
    if (el && target) {
      const tr = target.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      setPos(d.x + (tr.left + tr.width / 2 - (er.left + er.width / 2)), d.y + (tr.top + tr.height / 2 - (er.top + er.height / 2)));
    }
  };

  const card = useDragMove((d, { reset, setPos }) => {
    if (doneRef.current || solved || docked) return;
    let hit = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(cardRef, readerRefs[i], 12)) {
        hit = i;
        break;
      }
    }
    if (hit < 0) {
      sfx.whoosh();
      reset();
      return;
    }
    if (hit === 0) {
      snapToReader(d, setPos, readerRefs[0].current);
      setDocked(true);
      sfx.unlock();
      onProgress(0.5);
      timers.current.push(setTimeout(() => {
        setOpened(true);
        sfx.chime();
      }, 550));
      timers.current.push(setTimeout(() => sfx.sparkle(), 1600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2000));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2600));
    } else {
      setWrongFlash(hit);
      sfx.fail();
      timers.current.push(setTimeout(() => setWrongFlash(-1), 700));
      reset();
      onMistake({
        fa: "چراغش قرمز شد! نشان روی کارت را با درها مقایسه کن.",
        en: "The light turned red! Compare the card badge with the doors.",
      });
    }
  });

  const tapDoor = (i: number) => {
    if (doneRef.current || solved || opened) return;
    sfx.fail();
    onMistake({
      fa: "در با کارت شناسایی باز می‌شود؛ دستگاهش را پیدا کن!",
      en: "Doors open with the ID card; find their readers!",
    });
  };

  const SignIcon = ({ kind }: { kind: string }) => {
    if (kind === "astro") {
      return (
        <svg viewBox="0 0 40 40" className="block w-[62%]">
          <circle cx="20" cy="20" r="15" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
          <ellipse cx="20" cy="19" rx="8" ry="6.5" fill="#5E4370" />
        </svg>
      );
    }
    if (kind === "cargo") {
      return (
        <svg viewBox="0 0 40 40" className="block w-[62%]">
          <rect x="7" y="12" width="26" height="20" rx="3" fill="#FFB74D" stroke="#B26A12" strokeWidth="3" />
          <line x1="7" y1="22" x2="33" y2="22" stroke="#B26A12" strokeWidth="3" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 40 40" className="block w-[62%]">
        <path d="M17 8 L17 18 L11 30 Q9 34 13 34 L27 34 Q31 34 29 30 L23 18 L23 8" fill="#B3E5FC" stroke="#2E8B84" strokeWidth="3" strokeLinejoin="round" />
        <line x1="14" y1="8" x2="26" y2="8" stroke="#2E8B84" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#3A2B55 0%,#4A3660 55%,#2B2150 100%)">
      {/* wall ribs */}
      {[14, 30, 46, 62, 78].map((t, i) => (
        <div key={i} className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${t}%`, height: 2, background: "rgba(255,255,255,0.06)" }} aria-hidden />
      ))}

      {/* doors */}
      {DOORS.map((dr, i) => (
        <div key={i} className="absolute" style={{ left: dr.left, top: "13%", width: "27%" }}>
          {/* sign plate */}
          <div className="pointer-events-none absolute" style={{ left: "22%", top: "-14%", width: "56%", background: dr.sign, borderRadius: 10, padding: "4% 0", textAlign: "center", border: "3px solid rgba(255,255,255,0.4)" }} aria-hidden>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <SignIcon kind={dr.kind} />
            </div>
          </div>
          {/* door frame */}
          <div className="relative" style={{ width: "100%", aspectRatio: "3 / 4" }}>
            <div className="absolute inset-0" style={{ background: "#2B2150", borderRadius: "46% 46% 8px 8px", border: "4px solid #9E9E9E" }} />
            {/* sliding door leaf */}
            <div
              className="absolute inset-x-[7%] inset-y-[4%] overflow-hidden"
              style={{ borderRadius: "44% 44% 6px 6px", border: "3px solid #78909C", background: "#5E6BAA", transition: "transform .9s ease-in-out", transform: opened && i === 0 ? "translateY(-84%)" : "translateY(0)" }}
            >
              <div className="absolute" style={{ left: "30%", top: "30%", width: "40%", height: "24%", background: "#B3E5FC", borderRadius: 999, opacity: 0.7 }} aria-hidden />
              <div className="absolute" style={{ left: "42%", top: "68%", width: "16%", height: "16%", background: "#E8DCCE", borderRadius: "50%" }} aria-hidden />
            </div>
            {/* astronaut revealed behind door 0 */}
            {opened && i === 0 && (
              <div className="absolute" style={{ left: "22%", bottom: "6%", width: "56%", animation: "pop-in .5s ease .8s both" }} aria-hidden>
                <svg viewBox="0 0 60 70" className="block w-full">
                  <circle cx="30" cy="20" r="15" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
                  <ellipse cx="30" cy="19" rx="8" ry="6" fill="#5E4370" />
                  <rect x="18" y="36" width="24" height="26" rx="8" fill="#F5F5F5" stroke="#B0B0B0" strokeWidth="3" />
                  <rect x="8" y="40" width="9" height="20" rx="4" fill="#F5F5F5" stroke="#B0B0B0" strokeWidth="2.5" style={{ transformOrigin: "12px 42px", animation: "wobble 1s ease-in-out infinite" }} />
                </svg>
              </div>
            )}
          </div>
          {/* tap area */}
          <button
            onClick={() => tapDoor(i)}
            disabled={solved || opened}
            aria-label={fa ? `در ایستگاه ${i + 1}` : `station door ${i + 1}`}
            className="absolute inset-0 cursor-pointer border-none bg-transparent p-0"
            style={{ opacity: 0 }}
          >
            <span className="sr-only">{fa ? "در" : "door"}</span>
          </button>
          {/* reader device */}
          <div ref={readerRefs[i]} className="absolute" style={{ left: "32%", bottom: "-22%", width: "36%" }}>
            <div
              className="relative"
              style={{
                background: "#37474F",
                borderRadius: 8,
                border: "3px solid #1E6B66",
                padding: "10% 8%",
                boxShadow: wrongFlash === i ? "0 0 0 3px #EF5350" : opened && i === 0 ? "0 0 12px #66BB6A" : undefined,
                animation: wrongFlash === i ? "shake-hard .5s ease" : undefined,
              }}
            >
              <div style={{ height: 6, background: "#1C262B", borderRadius: 3, marginBottom: 6 }} aria-hidden />
              <div
                style={{
                  width: "42%",
                  aspectRatio: "1 / 1",
                  borderRadius: "50%",
                  margin: "0 auto",
                  background: opened && i === 0 ? "#66BB6A" : wrongFlash === i ? "#EF5350" : "#5E6BAA",
                  border: "2px solid rgba(255,255,255,0.5)",
                  animation: opened && i === 0 ? "breathe .8s ease-in-out infinite" : undefined,
                }}
                aria-hidden
              />
            </div>
          </div>
        </div>
      ))}

      {/* ID card (draggable) */}
      <div
        ref={cardRef}
        {...(docked ? {} : card.bind)}
        className="absolute"
        style={{
          left: "36%",
          top: "76%",
          width: "22%",
          transform: `translate(${card.x}px, ${card.y}px)`,
          cursor: docked ? "default" : card.dragging ? "grabbing" : "grab",
          pointerEvents: docked ? "none" : "auto",
          zIndex: 40,
        }}
      >
        <button
          aria-label={fa ? "کارت شناسایی فضانورد" : "astronaut ID card"}
          className="block w-full cursor-grab border-none bg-transparent p-0"
          style={{ filter: hintPulse > 0 && !docked && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          tabIndex={docked ? -1 : 0}
        >
          <svg viewBox="0 0 110 70" className="block w-full">
            <rect x="3" y="3" width="104" height="64" rx="10" fill="#FFF8E6" stroke="#8A6D1C" strokeWidth="4" />
            <rect x="10" y="12" width="34" height="42" rx="6" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
            <circle cx="27" cy="28" r="10" fill="#FFF" stroke="#5E4370" strokeWidth="3" />
            <ellipse cx="27" cy="28" rx="5" ry="4" fill="#5E4370" />
            <path d="M20 46 q7 5 14 0" fill="none" stroke="#37474F" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="52" y="16" width="44" height="7" rx="3.5" fill="#5E4370" opacity="0.8" />
            <rect x="52" y="28" width="34" height="6" rx="3" fill="#5E4370" opacity="0.5" />
            <rect x="52" y="39" width="40" height="6" rx="3" fill="#5E4370" opacity="0.5" />
          </svg>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "دروازهٔ فضانورد باز شد!" : "The astronaut door is open!"
            : opened
              ? ""
              : docked
                ? fa ? "در حال باز شدن..." : "Opening..."
                : fa ? "کارت را روی دستگاه در مناسب بگذار." : "Place the card on the matching door's reader."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "دسترسی داده شد!" : "Access granted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#66BB6A", "#FFE28A", "#F7B2CC"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
