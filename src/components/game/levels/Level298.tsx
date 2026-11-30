"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 298 — The Missing Map Piece. DOCX: نقشه شهر ناقص است؛ خیابان    */
/* گمشده را پیدا کن / قطعه نقشه را بچرخان و در جای خالی قرار بده.        */
/* (چرخاندن) A city map has one square gap where a street is missing.   */
/* A loose piece floats at the side, rotated 90° (its street is         */
/* vertical). Tap it to rotate 90° steps; when its street is horizontal */
/* drag it into the gap → it snaps in, the street completes and a car   */
/* drives across → win. Dropping it misaligned = mistake.               */
/* Differs from L286 (whole-map compass rotation) and L281 (asphalt     */
/* matching): tap-to-rotate a single piece with alignment-checked drop. */
/* ------------------------------------------------------------------ */

export default function Level298({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rot, setRot] = useState(90);
  const [snapped, setSnapped] = useState(false);
  const [driving, setDriving] = useState(false);
  const [done, setDone] = useState(false);
  const [misaligned, setMisaligned] = useState(0);
  const gapRef = useRef<HTMLDivElement>(null);
  const pieceRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const aligned = ((rot % 180) + 180) % 180 === 0;

  const piece = useDragMove((d, { reset, setPos }) => {
    if (doneRef.current || snapped) return;
    if (overElement(pieceRef, gapRef, 16)) {
      if (aligned) {
        // snap: translate so the piece covers the gap exactly
        const g = gapRef.current;
        const p = pieceRef.current;
        if (g && p) {
          const gr = g.getBoundingClientRect();
          const pr = p.getBoundingClientRect();
          setPos(d.x + (gr.left + gr.width / 2 - (pr.left + pr.width / 2)), d.y + (gr.top + gr.height / 2 - (pr.top + pr.height / 2)));
        }
        setSnapped(true);
        sfx.click();
        onProgress(0.55);
        timers.current.push(setTimeout(() => {
          setDriving(true);
          sfx.whoosh();
          onProgress(0.85);
        }, 650));
        timers.current.push(setTimeout(() => sfx.sparkle(), 2000));
        timers.current.push(setTimeout(() => sfx.fanfare(), 2500));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 3100)
        );
      } else {
        sfx.fail();
        setMisaligned((m) => m + 1);
        reset();
        onMistake({
          fa: "خط خیابانِ قطعه هنوز هم‌راستا نیست؛ اول بچرخان.",
          en: "The piece's street is not aligned yet; rotate it first.",
        });
      }
    } else {
      sfx.whoosh();
      reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const rotatePiece = () => {
    if (snapped || solved || doneRef.current) return;
    sfx.click();
    onProgress(0.25);
    setRot((r) => (r + 90) % 360);
  };

  const hlPiece = hintPulse > 0 && !solved && !snapped;

  return (
    <Scene bg="linear-gradient(180deg,#F3E7D3 0%,#E9D9BE 100%)">
      {/* desk items (decor) */}
      <div className="pointer-events-none absolute" style={{ right: "5%", bottom: "5%", width: "12%" }} aria-hidden>
        <svg viewBox="0 0 70 50" className="block w-full">
          <rect x="4" y="20" width="62" height="10" rx="5" fill="#FFB74D" stroke="#B07B3F" strokeWidth="3" />
          <rect x="14" y="30" width="42" height="12" rx="4" fill="#FFCC80" stroke="#B07B3F" strokeWidth="3" />
        </svg>
      </div>
      <div className="pointer-events-none absolute" style={{ left: "4%", top: "6%", width: "9%" }} aria-hidden>
        <svg viewBox="0 0 50 60" className="block w-full">
          <path d="M25 6 L38 46 L25 40 L12 46 Z" fill="#EF5350" stroke="#B23C39" strokeWidth="3" />
        </svg>
      </div>

      {/* city map board */}
      <div className="absolute" style={{ left: "8%", top: "10%", width: "66%", aspectRatio: "4 / 3" }}>
        <svg viewBox="0 0 400 300" className="block h-full w-full" aria-hidden>
          <rect x="4" y="4" width="392" height="292" rx="18" fill="#FDF6E3" stroke="#C7B18C" strokeWidth="6" />
          {/* city blocks */}
          {[
            { x: 30, y: 30, w: 90, h: 70, c: "#C8E6C9" },
            { x: 150, y: 30, w: 90, h: 70, c: "#FFE0B2" },
            { x: 280, y: 30, w: 90, h: 70, c: "#B3E5FC" },
            { x: 30, y: 130, w: 90, h: 70, c: "#FFCCBC" },
            { x: 280, y: 130, w: 90, h: 70, c: "#D1C4E9" },
            { x: 30, y: 230, w: 90, h: 44, c: "#B2DFDB" },
            { x: 150, y: 230, w: 90, h: 44, c: "#FFF9C4" },
            { x: 280, y: 230, w: 90, h: 44, c: "#FFCDD2" },
          ].map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill={b.c} stroke="#A89880" strokeWidth="3" />
          ))}
          {/* streets (horizontal band y=100..130 and y=200..230, vertical band x=120..150, x=250..280) */}
          <path d="M20 115 H380 M20 215 H380 M135 20 V280 M265 20 V280" stroke="#B0A895" strokeWidth="26" strokeLinecap="round" />
          <path d="M20 115 H380 M20 215 H380 M135 20 V280 M265 20 V280" stroke="#FDF6E3" strokeWidth="3" strokeDasharray="14 12" />
          {/* gap: missing street section in the middle of the central block area */}
          <rect x="150" y="130" width="90" height="70" rx="8" fill="#EFE3C8" stroke="#C7B18C" strokeWidth="4" strokeDasharray="12 9" />
          <text x="195" y="172" textAnchor="middle" fontSize="26" fontWeight="900" fill="#B0A895">؟</text>
          {/* little car drives across when complete */}
          {driving && (
            <g style={{ animation: "drive-by 2.2s .2s ease-in-out forwards" }}>
              <rect x="20" y="102" width="42" height="22" rx="7" fill="#EF5350" stroke="#B23C39" strokeWidth="3" />
              <rect x="30" y="106" width="12" height="9" rx="2" fill="#E3F2FD" />
              <rect x="46" y="106" width="12" height="9" rx="2" fill="#E3F2FD" />
              <circle cx="30" cy="126" r="6" fill="#37474F" />
              <circle cx="62" cy="126" r="6" fill="#37474F" />
            </g>
          )}
        </svg>
        {/* gap drop target */}
        <div ref={gapRef} className="absolute" style={{ left: "37.5%", top: "43%", width: "22.5%", height: "24%" }} aria-hidden />
        {/* dashed street stubs leading into the gap */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute" style={{ left: "37.5%", top: "43%", width: "22.5%", height: "24%" }} aria-hidden>
          <path d="M0 50 H100" stroke="#8A8065" strokeWidth="10" strokeDasharray="12 10" opacity={snapped ? 0 : 0.85} />
        </svg>
      </div>

      {/* loose piece (tap to rotate, drag to place) */}
      {!snapped && (
        <div
          ref={pieceRef}
          {...piece.bind}
          className="absolute"
          style={{
            left: "80%",
            top: "38%",
            width: "17%",
            transform: `translate(${piece.x}px, ${piece.y}px) rotate(${rot}deg)`,
            transition: piece.dragging ? undefined : "transform .3s ease",
            cursor: piece.dragging ? "grabbing" : "grab",
            zIndex: 30,
          }}
        >
          <button
            onClick={rotatePiece}
            aria-label={fa ? "قطعهٔ نقشه" : "map piece"}
            className="block w-full cursor-grab border-none bg-transparent p-0"
            style={{ filter: hlPiece ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 100 100" className="block w-full" style={{ animation: misaligned > 0 ? "shake-hard .4s ease" : undefined }}>
              <rect x="4" y="4" width="92" height="92" rx="10" fill="#FDF6E3" stroke="#C7B18C" strokeWidth="6" />
              <rect x="4" y="36" width="92" height="28" fill="#B0A895" />
              <path d="M4 50 H96" stroke="#FDF6E3" strokeWidth="3" strokeDasharray="10 8" />
              <circle cx="18" cy="20" r="7" fill="#C8E6C9" stroke="#A89880" strokeWidth="3" />
              <circle cx="82" cy="80" r="7" fill="#FFCDD2" stroke="#A89880" strokeWidth="3" />
            </svg>
          </button>
        </div>
      )}

      {/* rotation badge on the piece */}
      {!snapped && (
        <div className="pointer-events-none absolute" style={{ right: "1%", top: "26%", width: "16%" }} aria-hidden>
          <span className="block rounded-full px-1 py-0.5 text-center text-[10px] font-black text-white" style={{ background: "#8A8065" }}>
            {fa ? "بزن تا بچرخد" : "tap + drag"}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B5B3E]">
          {done
            ? fa ? "خیابان گمشده پیدا شد!" : "The missing street is found!"
            : driving
              ? fa ? "خیابان کامل شد؛ ماشین می‌گذرد!" : "Street completed; the car drives through!"
              : snapped
                ? fa ? "قطعه در جایش نشست..." : "The piece snapped in..."
                : fa ? "قطعه را بچرخان و در جای خالی بگذار." : "Rotate the piece, then drag it into the gap."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#B0A895", color: "#fff", border: "3px solid #7A7155", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "نقشه کامل شد!" : "Map completed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#C8E6C9", "#FFCC80", "#B3E5FC", "#FFCDD2"][i]} stroke="#7A7155" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
