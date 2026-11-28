"use client";

import React, { useRef, useState } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 216 — The Incomplete Molecule. DOCX: یک مولکول ناقص است؛       */
/* آن را کامل کن / قطعه اتمی مناسب را در جای خالی ساختار مولکول قرار    */
/* بده. (پازل تصویری)                                                  */
/* A molecule diagram has one dashed empty socket; three loose atoms    */
/* lie on the bench in different sizes. Only the small blue atom        */
/* matches the socket. Wrong piece in the socket = mistake + shake.     */
/* Correct piece clicks in, the molecule glows and the level is solved. */
/* ------------------------------------------------------------------ */

type PieceKey = "big-red" | "blue" | "tiny-green";

const PIECES: Array<{ key: PieceKey; label: string; labelEn: string; fill: string; width: string; left: string }> = [
  { key: "big-red", label: "اتم بزرگ قرمز", labelEn: "big red atom", fill: "#EF5350", width: "19%", left: "5%" },
  { key: "blue", label: "اتم کوچک آبی", labelEn: "small blue atom", fill: "#42A5F5", width: "13%", left: "40%" },
  { key: "tiny-green", label: "اتم خیلی کوچک سبز", labelEn: "tiny green atom", fill: "#8BC34A", width: "9%", left: "72%" },
];

function Piece({ p, placed, disabled, hintOn, lang, gapRef, onDrop }: {
  p: (typeof PIECES)[number];
  placed: boolean;
  disabled: boolean;
  hintOn: boolean;
  lang: Lang;
  gapRef: React.RefObject<HTMLDivElement | null>;
  onDrop: (key: PieceKey) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    const over = overElement(ref, gapRef, 18);
    api.reset();
    if (!over) {
      sfx.pop();
      return;
    }
    onDrop(p.key);
  });
  if (placed) return null;
  return (
    <div
      {...drag.bind}
      ref={ref}
      role="button"
      aria-label={lang === "fa" ? p.label : p.labelEn}
      className="absolute z-20 cursor-grab active:cursor-grabbing"
      style={{
        left: p.left,
        bottom: "7%",
        width: p.width,
        touchAction: "none",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        animation: drag.dragging ? undefined : "bob 3s ease-in-out infinite",
        filter: hintOn && p.key === "blue" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        sfx.pop();
        drag.bind.onPointerDown(e);
      }}
    >
      <svg viewBox="0 0 80 80" className="block w-full">
        <circle cx="40" cy="40" r="26" fill={p.fill} stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="40" cy="40" rx="34" ry="13" fill="none" stroke="#3B2E5A" strokeWidth="2.2" opacity="0.5" transform="rotate(-24 40 40)" />
        <circle cx="26" cy="32" r="6" fill="#FFF8F0" opacity="0.7" />
      </svg>
    </div>
  );
}

export default function Level216({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<PieceKey | null>(null);
  const [done, setDone] = useState(false);
  const [shakeGap, setShakeGap] = useState(false);
  const doneRef = useRef(false);
  const gapRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const handleDrop = (key: PieceKey) => {
    if (doneRef.current) return;
    if (key === "blue") {
      doneRef.current = true;
      setPlaced("blue");
      sfx.unlock();
      onProgress(0.8);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2000)
      );
    } else {
      sfx.fail();
      setShakeGap(true);
      timers.current.push(setTimeout(() => setShakeGap(false), 650));
      onMistake({
        fa: "این قطعه اندازه‌اش با جای خالی جور نیست!",
        en: "That piece does not match the empty socket's size!",
      });
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#E1DCF2 100%)">
      {/* molecule diagram */}
      <div className="absolute" style={{ left: "24%", top: "6%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 300 250" className="block w-full">
          {/* bonds */}
          <line x1="150" y1="115" x2="72" y2="58" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
          <line x1="150" y1="115" x2="228" y2="58" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
          <line x1="150" y1="115" x2="150" y2="205" stroke={placed ? "#3B2E5A" : "#B0A6B5"} strokeWidth="7" strokeLinecap="round" strokeDasharray={placed ? undefined : "9 8"} />
          {/* central atom */}
          <circle cx="150" cy="115" r="42" fill="#B39DDB" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="136" cy="102" r="10" fill="#FFF8F0" opacity="0.65" />
          <text x="150" y="124" textAnchor="middle" fontSize="22" fontWeight="900" fill="#3B2E5A">A</text>
          {/* filled satellites */}
          <circle cx="72" cy="58" r="24" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="228" cy="58" r="24" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* empty socket */}
          <circle
            cx="150"
            cy="205"
            r="20"
            fill={placed ? "#42A5F5" : "#FFF8F0"}
            stroke="#3B2E5A"
            strokeWidth="3.4"
            strokeDasharray={placed ? undefined : "7 6"}
            style={{ animation: shakeGap ? "shake-hard .5s ease both" : undefined, transformBox: "fill-box", transformOrigin: "center" }}
          />
          {placed ? (
            <g style={{ animation: "pop-in .35s ease both", transformBox: "fill-box", transformOrigin: "center" }}>
              <circle cx="150" cy="205" r="20" fill="#42A5F5" stroke="#3B2E5A" strokeWidth="3.4" />
              <circle cx="143" cy="198" r="5" fill="#FFF8F0" opacity="0.7" />
            </g>
          ) : (
            <text x="150" y="211" textAnchor="middle" fontSize="13" fontWeight="900" fill="#B0A6B5">?</text>
          )}
          {/* glow when complete */}
          {done && (
            <circle cx="150" cy="120" r="105" fill="none" stroke="#FFD154" strokeWidth="5" opacity="0.65" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
          )}
        </svg>
        {/* socket hit zone */}
        <div ref={gapRef} aria-hidden className="absolute" style={{ left: "36.5%", top: "64%", width: "27%", aspectRatio: "1" }} />
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFE8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* loose atoms */}
      {PIECES.map((p) => (
        <Piece
          key={p.key}
          p={p}
          placed={placed === p.key}
          disabled={solved || done}
          hintOn={hintPulse > 0 && !solved}
          lang={lang}
          gapRef={gapRef}
          onDrop={handleDrop}
        />
      ))}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#B39DDB", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مولکول کامل شد!" : "The molecule is complete!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${18 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#42A5F5", "#FFD154", "#EF5350", "#B39DDB"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
