"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 349 — The Way Home. DOCX: «سفینه باید به خانه برگردد.» /       */
/* راه‌حل: «مختصات مقصد را با نقشه ستاره‌ای تطبیق بده و مسیر را انتخاب    */
/* کن.» (نقشه و منطق) A holographic 4x4 star map: columns A–D (left→   */
/* right), rows 1–4 (top→bottom); letters/numbers are language-neutral. */
/* A screen chip top-right shows the destination «C-2», and cute Earth  */
/* sits in cell C-2. STEP 1: tap the matching cell (C-2) → golden flash, */
/* progress 0.5, and three dashed route paths appear from the rocket:   */
/* RED crosses an asteroid cluster, GREEN runs through a clear corridor */
/* (safe), ORANGE crosses a comet. STEP 2: tap the green route pill →   */
/* the rocket flies along the green path via SVG animateMotion, reaches */
/* Earth → win. Wrong cell → mistake + shake; wrong route → mistake +   */
/* that path shakes and fades. hintPulse highlights cell C-2 first,     */
/* then the green route. Differs from L341 (rail-follow DRAG along a    */
/* rope) and L322 (trace your own path): pure two-stage READ→TAP→CHOOSE */
/* logic with no dragging.                                              */
/* ------------------------------------------------------------------ */

const PX = 150;
const PY = 90;
const CW = 100;
const CH = 80;
const DEST = { col: 2, row: 1 }; /* column C (3rd), row 2 */
const EARTH = { x: PX + DEST.col * CW + 50, y: PY + DEST.row * CH + 40 };
const LETTERS = ["A", "B", "C", "D"];

const CELLS = Array.from({ length: 16 }, (_, i) => ({ col: i % 4, row: Math.floor(i / 4) }));

interface RouteDef {
  id: "red" | "green" | "orange";
  color: string;
  dark: string;
  d: string;
  label: { x: number; y: number };
  name: { fa: string; en: string };
}

const ROUTES: RouteDef[] = [
  {
    id: "red",
    color: "#EF5350",
    dark: "#C62828",
    d: "M 105 408 C 150 385 200 352 250 335 C 300 318 332 330 352 300 C 372 272 382 240 400 210",
    label: { x: 232, y: 372 },
    name: { fa: "قرمز", en: "Red" },
  },
  {
    id: "green",
    color: "#66BB6A",
    dark: "#2E7D32",
    d: "M 105 408 C 140 330 225 250 400 210",
    label: { x: 258, y: 240 },
    name: { fa: "سبز", en: "Green" },
  },
  {
    id: "orange",
    color: "#FFA726",
    dark: "#E65100",
    d: "M 105 408 C 230 436 430 428 520 362 C 556 334 520 258 400 210",
    label: { x: 450, y: 410 },
    name: { fa: "نارنجی", en: "Orange" },
  },
];

const ASTEROIDS: Array<{ x: number; y: number; r: number }> = [
  { x: 248, y: 338, r: 20 },
  { x: 298, y: 322, r: 16 },
  { x: 338, y: 308, r: 13 },
];

export default function Level349({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [cellFound, setCellFound] = useState(false);
  const [shakeCell, setShakeCell] = useState<string | null>(null);
  const [routeChosen, setRouteChosen] = useState<string | null>(null);
  const [fadedRoute, setFadedRoute] = useState<string | null>(null);
  const [shakeRoute, setShakeRoute] = useState<string | null>(null);
  const [traveling, setTraveling] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlCell = hintPulse > 0 && !cellFound && !done && !solved;
  const hlRoute = hintPulse > 0 && cellFound && !routeChosen && !done && !solved;

  function tapCell(col: number, row: number) {
    if (solved || doneRef.current || cellFound || traveling) return;
    if (col === DEST.col && row === DEST.row) {
      sfx.pop();
      setCellFound(true);
      onProgress(0.5);
    } else {
      sfx.fail();
      onMistake({
        fa: "این خانه با مختصات مقصد جور نیست؛ حرف و عدد را دوباره بخوان!",
        en: "That cell doesn't match the destination; re-read the letter and number!",
      });
      setShakeCell(`${col}-${row}`);
      timers.current.push(setTimeout(() => setShakeCell(null), 500));
    }
  }

  function pickRoute(id: "red" | "green" | "orange") {
    if (solved || doneRef.current || !cellFound || routeChosen) return;
    if (id === "green") {
      sfx.click();
      setRouteChosen("green");
      setTraveling(true);
      timers.current.push(
        setTimeout(() => {
          sfx.unlock();
          onProgress(1);
        }, 1800)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 2150));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2750));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 3100)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: "این مسیر از میان خطر رد می‌شود؛ مسیر امن را انتخاب کن!",
        en: "This route crosses a hazard; pick the safe one!",
      });
      setFadedRoute(id);
      setShakeRoute(id);
      timers.current.push(setTimeout(() => setShakeRoute(null), 500));
    }
  }

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      {/* twinkling stars */}
      {[
        { l: "4%", t: "8%" },
        { l: "18%", t: "20%" },
        { l: "36%", t: "6%" },
        { l: "56%", t: "16%" },
        { l: "78%", t: "9%" },
        { l: "93%", t: "26%" },
        { l: "8%", t: "58%" },
        { l: "90%", t: "56%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* map panel */}
          <rect x="108" y="50" width="484" height="380" rx="20" fill="#0F1930" opacity="0.82" stroke="#3E4F7E" strokeWidth="4" />
          {CELLS.map(({ col, row }) => {
            const x = PX + col * CW;
            const y = PY + row * CH;
            const isDest = col === DEST.col && row === DEST.row;
            const flashing = isDest && cellFound;
            return (
              <rect
                key={`${col}-${row}`}
                x={x}
                y={y}
                width={CW}
                height={CH}
                fill={flashing ? "#FFE082" : "#17234A"}
                stroke={flashing ? "#C9A227" : "#26365F"}
                strokeWidth={flashing ? 5 : 2}
                style={flashing ? { animation: "pop-in .35s ease both", transformBox: "fill-box", transformOrigin: "center" } : undefined}
              />
            );
          })}
          {/* language-neutral grid labels: letters A-D + numbers 1-4 */}
          {LETTERS.map((L, i) => (
            <text key={L} x={PX + i * CW + 50} y={PY - 12} textAnchor="middle" fontSize="24" fontWeight="900" fill="#8FA6D9">
              {L}
            </text>
          ))}
          {[1, 2, 3, 4].map((n, i) => (
            <text key={n} x={PX - 22} y={PY + i * CH + 46} textAnchor="middle" fontSize="22" fontWeight="900" fill="#8FA6D9">
              {n}
            </text>
          ))}
          {/* hintPulse → dashed gold ring around cell C-2 (before selection) */}
          {hlCell && (
            <rect x={PX + DEST.col * CW - 5} y={PY + DEST.row * CH - 5} width={CW + 10} height={CH + 10} rx="12" fill="none" stroke="#FFD154" strokeWidth="5" strokeDasharray="12 9" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />
          )}

          {/* routes appear after the cell is found */}
          {cellFound &&
            ROUTES.map((r) => {
              const chosen = routeChosen === r.id;
              const faded = fadedRoute === r.id;
              return (
                <path
                  key={r.id}
                  id={`route-${r.id}`}
                  d={r.d}
                  fill="none"
                  stroke={chosen ? "#A5D6A7" : r.color}
                  strokeWidth={chosen ? 9 : 7}
                  strokeLinecap="round"
                  strokeDasharray="13 11"
                  opacity={faded ? 0.25 : 0.95}
                  style={{
                    filter: hlRoute && r.id === "green" ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                    animation: shakeRoute === r.id ? "shake-hard .45s ease-in-out" : undefined,
                    transformBox: "fill-box",
                    transformOrigin: "center",
                  }}
                />
              );
            })}

          {/* hazard: asteroid cluster on the red route */}
          {ASTEROIDS.map((a, i) => (
            <g key={`a-${i}`} transform={`translate(${a.x} ${a.y})`}>
              <ellipse rx={a.r} ry={a.r * 0.8} fill="#78909C" stroke="#546E7A" strokeWidth="4" />
              <circle cx={-a.r * 0.25} cy={-a.r * 0.15} r={a.r * 0.16} fill="#607D8B" />
              <circle cx={a.r * 0.3} cy={a.r * 0.25} r={a.r * 0.12} fill="#607D8B" />
            </g>
          ))}
          {/* hazard: comet on the orange route */}
          <g transform="translate(540 332)">
            <path d="M -44 -18 L -20 -8 M -48 2 L -22 2 M -44 20 L -20 10" stroke="#B3E5FC" strokeWidth="6" strokeLinecap="round" opacity="0.85" />
            <circle r="17" fill="#B3E5FC" stroke="#4DD0E1" strokeWidth="4.5" />
            <circle cx="-5" cy="-3" r="3" fill="#37474F" />
            <circle cx="5" cy="-3" r="3" fill="#37474F" />
            <path d="M -4 6 q 4 4 8 0" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* cute Earth in cell C-2 */}
          <g transform={`translate(${EARTH.x} ${EARTH.y})`} style={{ filter: cellFound || hlCell ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
            <EarthArt happy={cellFound} />
          </g>

          {/* destination screen chip */}
          <g>
            <rect x="648" y="64" width="216" height="88" rx="16" fill="#0D1B33" stroke="#4DD0E1" strokeWidth="5" />
            <circle cx="670" cy="86" r="5" fill="#4DD0E1" style={{ animation: "breathe 1s ease-in-out infinite" }} />
            <text x="760" y="92" textAnchor="middle" fontSize="16" fontWeight="900" fill="#7FD8E8">
              {fa ? "مقصد" : "TARGET"}
            </text>
            <text x="760" y="130" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FFD154">
              C-2
            </text>
          </g>

          {/* rocket waiting at the bottom-left corner of the panel */}
          {!traveling && (
            <g transform="translate(105 408) rotate(-40)">
              <RocketArt />
            </g>
          )}
          {/* rocket flying along the safe green route */}
          {traveling && (
            <g>
              <animateMotion dur="1.8s" fill="freeze" repeatCount="1">
                <mpath href="#route-green" xlinkHref="#route-green" />
              </animateMotion>
              <g transform="rotate(-40)">
                <RocketArt />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* grid cell tap targets */}
      {CELLS.map(({ col, row }) => {
        const x = PX + col * CW;
        const y = PY + row * CH;
        return (
          <button
            key={`b-${col}-${row}`}
            type="button"
            onClick={() => tapCell(col, row)}
            disabled={cellFound || solved || done}
            className="absolute rounded-xl"
            style={{
              left: `${(x / 900) * 96 + 2}%`,
              top: `${(y / 460) * 82 + 2}%`,
              width: `${(CW / 900) * 96}%`,
              height: `${(CH / 460) * 82}%`,
              background: "transparent",
              cursor: "pointer",
              animation: shakeCell === `${col}-${row}` ? "shake-hard .45s ease-in-out" : undefined,
            }}
            aria-label={fa ? `خانه ${LETTERS[col]}-${row + 1}` : `cell ${LETTERS[col]}-${row + 1}`}
          />
        );
      })}

      {/* route option pills (appear after the cell is found) */}
      {cellFound && !routeChosen &&
        ROUTES.map((r, i) => (
          <button
            key={`r-${r.id}`}
            type="button"
            onClick={() => pickRoute(r.id)}
            disabled={solved || done}
            className="absolute rounded-full font-black"
            style={{
              left: `${(r.label.x / 900) * 96 + 2}%`,
              top: `${(r.label.y / 460) * 82 + 2}%`,
              transform: "translate(-50%, -50%)",
              background: r.color,
              color: "#fff",
              border: `2.5px solid ${r.dark}`,
              fontSize: 12,
              padding: "10px 14px",
              minWidth: 44,
              minHeight: 44,
              cursor: "pointer",
              animation: `pop-in .35s ${i * 0.12}s ease both`,
              zIndex: 25,
              whiteSpace: "nowrap",
            }}
          >
            {fa ? `مسیر ${r.name.fa}` : `${r.name.en} route`}
          </button>
        ))}

      {/* stage chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#2A3A55", color: "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {done
            ? fa
              ? "مأموریت کامل شد!"
              : "Mission complete!"
            : cellFound
              ? fa
                ? "گام ۲: مسیر امن را انتخاب کن"
                : "Step 2: choose the safe route"
              : fa
                ? "گام ۱: خانهٔ مقصد را پیدا کن"
                : "Step 1: find the destination cell"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "سفینه به خانه رسید!"
              : "The ship is home!"
            : traveling
              ? fa
                ? "سفینه در راه خانه است..."
                : "The ship is heading home..."
              : cellFound
                ? fa
                  ? "حالا از میان سه مسیر، راه امن را انتخاب کن!"
                  : "Now pick the safe route among the three!"
                : fa
                  ? "مقصد «C-2» است: حرف C، عدد ۲. همان خانه را روی نقشه بزن."
                  : 'The destination is "C-2": letter C, number 2. Tap that cell on the map.'}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "بازگشت به خانه! 🚀" : "Home again! 🚀"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#66BB6A", "#4FC3F7", "#F48FB1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function EarthArt({ happy }: { happy: boolean }) {
  return (
    <g>
      <circle r="26" fill="#4FC3F7" stroke="#0288D1" strokeWidth="4.5" />
      <path d="M -18 -10 q 8 -8 16 -2 q 6 4 -2 8 q -10 4 -14 -6 Z" fill="#81C784" />
      <path d="M 4 8 q 10 -2 12 6 q -4 8 -12 4 q -6 -4 0 -10 Z" fill="#81C784" />
      <circle cx="-8" cy="-2" r="3.4" fill="#26343B" />
      <circle cx="8" cy="-2" r="3.4" fill="#26343B" />
      {happy ? (
        <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#26343B" strokeWidth="3.4" strokeLinecap="round" />
      ) : (
        <path d="M -6 11 q 6 -5 12 0" fill="none" stroke="#26343B" strokeWidth="3.4" strokeLinecap="round" />
      )}
    </g>
  );
}

function RocketArt() {
  return (
    <g>
      {/* fins */}
      <path d="M -14 16 L -27 33 L -8 27 Z" fill="#EF5350" stroke="#C62828" strokeWidth="3" />
      <path d="M 14 16 L 27 33 L 8 27 Z" fill="#EF5350" stroke="#C62828" strokeWidth="3" />
      {/* flame */}
      <path d="M -6 26 q 6 12 0 20 M 6 26 q -6 12 0 20" fill="none" stroke="#FFB74D" strokeWidth="5" strokeLinecap="round" />
      {/* body */}
      <path d="M 0 -34 C 14 -16 18 6 14 24 L -14 24 C -18 6 -14 -16 0 -34 Z" fill="#F4F6FA" stroke="#9AA5B1" strokeWidth="4" />
      <path d="M 0 -34 C 6 -24 9 -12 10 0 L -10 0 C -9 -12 -6 -24 0 -34 Z" fill="#EF5350" opacity="0.9" />
      {/* window + face */}
      <circle cx="0" cy="4" r="9" fill="#B3E5FC" stroke="#78909C" strokeWidth="3.5" />
      <circle cx="-3.4" cy="2.6" r="2.4" fill="#37474F" />
      <circle cx="3.4" cy="2.6" r="2.4" fill="#37474F" />
      <path d="M -3 15 q 3 3.5 6 0" fill="none" stroke="#37474F" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}
