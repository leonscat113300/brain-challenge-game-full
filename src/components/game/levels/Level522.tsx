"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 522 — The Road Counter («جاده‌شمار»). DOCX:                   */
/* «کدام مسیر کوتاه‌ترین مسیر واقعی است؟» — apparent length deceives;  */
/* count the grid cells.                                              */
/* Mechanic: Cell-Walk True Shortest Path (special).                  */
/* SCENE: village map on a subtle 8x4 grid (cell 100px, x 50-850,     */
/* y 30-430). خانه house at cell (0,1) = (100,180); مدرسه school at   */
/* cell (7,1) = (800,180). Three roads along cell centers:            */
/*  A (copper #C77B3B) arches over the top row — looks direct, 7 cells */
/*  B (moss #7A8B3F) wiggles through row 1 — looks LONG, 6 cells =    */
/*    TRUE SHORTEST                                                   */
/*  C (plum #9C4A5A) sweeps through row 2 — 8 cells.                  */
/* INTERACTION: tap a road's flag (A above the house, B right, C      */
/* below) → the walker kid walks that road cell-by-cell (~350ms per   */
/* step), every visited cell flashes, a live counter bubble follows   */
/* («۳ خانه…»). Arrival: the count is stamped on the flag. Road B →   */
/* school bell + «کوتاه‌ترین: ۶ خانه!» + win; A or C → mistake +       */
/* «طولانی‌تر بود!…» and the walker heads home.                       */
/* hintPulse: the three flags until the shortest is found.            */
/* KEY LAYOUT: flags (100,108)/(172,180)/(100,254); walker from house. */
/* DIFFERS from L503 bridge planning and every drag level: commit-and-*/
/* walk traversal with live cell counting — new mechanism.            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const cx = (col: number) => 100 * col + 100;
const cy = (row: number) => 100 * row + 80;

interface Road {
  key: "A" | "B" | "C";
  color: string;
  dark: string;
  cells: [number, number][];
}

const ROADS: Road[] = [
  {
    key: "A",
    color: "#C77B3B",
    dark: "#8C5A2B",
    cells: [
      [0, 1],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
      [6, 0],
      [7, 0],
      [7, 1],
    ],
  },
  {
    key: "B",
    color: "#7A8B3F",
    dark: "#55632B",
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 1],
      [6, 1],
      [7, 1],
    ],
  },
  {
    key: "C",
    color: "#9C4A5A",
    dark: "#6E2F3C",
    cells: [
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
      [5, 2],
      [6, 2],
      [7, 2],
      [7, 1],
    ],
  },
];
const HOUSE: [number, number] = [cx(0), cy(1)];
const SCHOOL: [number, number] = [cx(7), cy(1)];
const FLAG_POS: Record<string, [number, number]> = { A: [100, 108], B: [172, 180], C: [100, 254] };

/* road path with a wiggle so B FEELS longer than it is */
function roadPath(road: Road): string {
  const pts = road.cells.map(([c, r]) => [cx(c), cy(r)] as [number, number]);
  const out: string[] = [`M ${pts[0][0]} ${pts[0][1]}`];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    if (road.key === "B") {
      const off = i % 2 === 0 ? -26 : 26;
      /* wiggle perpendicular: row-1 road wiggles vertically */
      out.push(`Q ${mx} ${my + off} ${x1} ${y1}`);
    } else {
      out.push(`L ${x1} ${y1}`);
    }
  }
  return out.join(" ");
}

function WalkerArt() {
  return (
    <svg viewBox="0 0 80 100" className="block h-full w-full" aria-hidden>
      <circle cx="40" cy="26" r="17" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <path d="M 24 22 Q 28 6 44 8 Q 56 10 56 22 Q 46 16 36 18 Q 29 19 24 22 Z" fill="#6D4C41" />
      <circle cx="35" cy="27" r="2.4" fill="#4E342E" />
      <circle cx="45" cy="27" r="2.4" fill="#4E342E" />
      <path d="M 36 34 Q 40 31 44 34" fill="none" stroke="#B0713C" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="27" y="44" width="26" height="30" rx="10" fill="#7A8B3F" stroke="#55632B" strokeWidth="2.5" />
      <circle cx="21" cy="56" r="6" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2" />
      <circle cx="59" cy="56" r="6" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2" />
      <rect x="30" y="72" width="9" height="18" rx="4" fill="#5D4037" transform="rotate(12 34 80)" />
      <rect x="42" y="72" width="9" height="18" rx="4" fill="#5D4037" transform="rotate(-12 46 80)" />
    </svg>
  );
}

export default function Level522({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [walking, setWalking] = useState<number | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [cellCount, setCellCount] = useState(0);
  const [stamps, setStamps] = useState<Record<string, number>>({});
  const [done, setDone] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const walkTimer = useRef<number | null>(null);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (walkTimer.current !== null) clearInterval(walkTimer.current);
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2100));
    onMistake(msg);
  }

  function win() {
    setDone(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* walk a road cell by cell, counting the cells between house & school */
  function walkRoad(ri: number) {
    if (solved || celebrate || walking !== null || done) return;
    const road = ROADS[ri];
    setWalking(ri);
    setStepIdx(0);
    setCellCount(0);
    sfx.tick();
    let idx = 0;
    let count = 0;
    walkTimer.current = window.setInterval(() => {
      idx += 1;
      setStepIdx(idx);
      if (idx < road.cells.length - 1) {
        count += 1;
        setCellCount(count);
        sfx.tick();
      } else {
        /* arrived at the school */
        if (walkTimer.current !== null) clearInterval(walkTimer.current);
        walkTimer.current = null;
        const total = road.cells.length - 2;
        setCellCount(total);
        setStamps((s) => ({ ...s, [road.key]: total }));
        if (!progressRef.current) {
          progressRef.current = true;
          onProgress(0.5);
        }
        if (road.key === "B") {
          timers.current.push(window.setTimeout(() => win(), 450));
        } else {
          timers.current.push(
            window.setTimeout(() => {
              setWalking(null);
              setStepIdx(0);
              setCellCount(0);
              wrong({ fa: "طولانی‌تر بود! جاده‌های دیگر را هم بشمار.", en: "That one is longer! Count the other roads too." });
            }, 650)
          );
        }
      }
    }, 350);
  }

  const frozen = solved || celebrate;
  const road = walking !== null ? ROADS[walking] : null;
  const walkerPos: [number, number] = road ? [cx(road.cells[stepIdx][0]), cy(road.cells[stepIdx][1])] : HOUSE;
  const hlFlags = hintPulse > 0 && !frozen && !done;

  return (
    <Scene bg="#FAF3E8">
      <style>{`
        @keyframes l522-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l522-cell-flash { 0% { opacity: .75; } 100% { opacity: 0; } }
        @keyframes l522-hop { 0%,100% { transform: translate(-50%, -62%); } 50% { transform: translate(-50%, -70%); } }
        @keyframes l522-bell { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-14deg); } 75% { transform: rotate(14deg); } }
      `}</style>

      {/* map backdrop: grid, roads, house, school */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAF3E8" stroke="#C9B187" strokeWidth="7" />
          {/* subtle grid */}
          {Array.from({ length: 7 }).map((_, c) => (
            <line key={`gv${c}`} x1={50 + (c + 1) * 100} y1="30" x2={50 + (c + 1) * 100} y2="430" stroke="#E8DCC0" strokeWidth="2" />
          ))}
          {Array.from({ length: 3 }).map((_, r) => (
            <line key={`gh${r}`} x1="50" y1={30 + (r + 1) * 100} x2="850" y2={30 + (r + 1) * 100} stroke="#E8DCC0" strokeWidth="2" />
          ))}
          {/* roads */}
          {ROADS.map((rd) => (
            <g key={`rd${rd.key}`}>
              <path d={roadPath(rd)} fill="none" stroke={rd.dark} strokeWidth="18" strokeLinecap="round" opacity="0.35" />
              <path d={roadPath(rd)} fill="none" stroke={rd.color} strokeWidth="12" strokeLinecap="round" />
              <path d={roadPath(rd)} fill="none" stroke="#FFFDF5" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 14" opacity="0.85" />
            </g>
          ))}
          {/* house */}
          <g transform={`translate(${HOUSE[0] - 42} ${HOUSE[1] - 36})`}>
            <rect x="0" y="24" width="84" height="48" rx="9" fill="#E8B471" stroke="#8C5A2B" strokeWidth="4" />
            <path d="M -8 26 L 42 -6 L 92 26 Z" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="4" />
            <rect x="32" y="42" width="20" height="30" rx="5" fill="#8C5A2B" />
            <rect x="10" y="34" width="14" height="12" rx="3" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="2.5" />
            <rect x="60" y="34" width="14" height="12" rx="3" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="2.5" />
          </g>
          {/* school */}
          <g transform={`translate(${SCHOOL[0] - 52} ${SCHOOL[1] - 52})`}>
            <rect x="0" y="30" width="104" height="70" rx="10" fill="#E2A45C" stroke="#8C5A2B" strokeWidth="4" />
            <path d="M -6 32 L 52 -2 L 110 32 Z" fill="#9C4A5A" stroke="#6E2F3C" strokeWidth="4" />
            <rect x="40" y="60" width="24" height="40" rx="6" fill="#8C5A2B" />
            <rect x="10" y="46" width="18" height="14" rx="3" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="2.5" />
            <rect x="76" y="46" width="18" height="14" rx="3" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="2.5" />
            <circle cx="52" cy="18" r="10" fill="#FFFDF5" stroke="#6E2F3C" strokeWidth="3" />
            <line x1="52" y1="18" x2="52" y2="12" stroke="#6E2F3C" strokeWidth="2" />
            <line x1="52" y1="18" x2="57" y2="18" stroke="#6E2F3C" strokeWidth="2" />
            {/* bell rings on win */}
            <g style={celebrate ? { transformOrigin: "52px 8px", animation: "l522-bell .55s ease-in-out 3" } : undefined}>
              <path d="M 45 6 Q 52 -2 59 6 L 58 12 L 46 12 Z" fill="#C9A227" stroke="#8C5A2B" strokeWidth="2" />
            </g>
            <text x="52" y="112" textAnchor="middle" fontSize="14" fontWeight={800} fill="#5D4037">
              {fa ? "مدرسه" : "school"}
            </text>
          </g>
        </svg>
      </div>

      {/* flashing current cell */}
      {road && (
        <div
          className="pointer-events-none absolute rounded-xl"
          style={{
            left: `${pctX(walkerPos[0])}%`,
            top: `${pctY(walkerPos[1])}%`,
            width: "10.5%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            background: road.color,
            opacity: 0.3,
            animation: "l522-cell-flash .7s ease-out both",
            zIndex: 14,
          }}
          aria-hidden
        />
      )}

      {/* road flags */}
      {ROADS.map((rd, ri) => {
        const stamp = stamps[rd.key];
        return (
          <button
            key={`flag${rd.key}`}
            type="button"
            onClick={() => walkRoad(ri)}
            disabled={frozen || walking !== null || done}
            aria-label={fa ? `جادهٔ ${rd.key}` : `road ${rd.key}`}
            className="absolute flex flex-col items-center border-0 bg-transparent p-0"
            style={{
              left: `${pctX(FLAG_POS[rd.key][0])}%`,
              top: `${pctY(FLAG_POS[rd.key][1])}%`,
              transform: "translate(-50%, -50%)",
              zIndex: 24,
              cursor: frozen || walking !== null || done ? "default" : "pointer",
            }}
          >
            <span
              className="flex items-center justify-center rounded-full"
              style={{
                width: 46,
                height: 46,
                background: rd.color,
                border: `3.5px solid ${rd.dark}`,
                color: "#FFFDF5",
                fontSize: 18,
                fontWeight: 900,
                animation: hlFlags ? `l522-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                boxShadow: "0 3px 7px rgba(0,0,0,.2)",
              }}
              aria-hidden
            >
              {rd.key}
            </span>
            {stamp !== undefined && (
              <span className="mt-1 rounded-full px-2 py-0.5 text-[11px] font-black" style={{ background: "#FFFDF5", border: `2.5px solid ${rd.dark}`, color: "#5D4037", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `${num(stamp, lang)} خانه` : `${stamp} cells`}
              </span>
            )}
          </button>
        );
      })}

      {/* the walker */}
      <div
        className="absolute"
        style={{
          left: `${pctX(walkerPos[0])}%`,
          top: `${pctY(walkerPos[1])}%`,
          width: "8.5%",
          minWidth: 62,
          aspectRatio: "80 / 100",
          transform: "translate(-50%, -62%)",
          transition: "left .32s linear, top .32s linear",
          zIndex: 20,
          animation: walking !== null ? "l522-hop .34s ease-in-out infinite" : undefined,
          filter: "drop-shadow(0 3px 5px rgba(0,0,0,.18))",
        }}
        aria-hidden
      >
        <WalkerArt />
      </div>

      {/* live counter bubble */}
      {road && !celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(walkerPos[0])}%`, top: `${pctY(walkerPos[1] - 62)}%`, transform: "translate(-50%, -50%)", zIndex: 26, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: `3px solid ${road.dark}`, color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `${num(cellCount, lang)} خانه…` : `${cellCount} cells…`}
          </span>
        </div>
      )}

      {/* question banner */}
      <div className="pointer-events-none absolute" style={{ left: "50%", top: "7%", transform: "translateX(-50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام جاده کوتاه‌ترین مسیر واقعی است؟" : "Which road is the truly shortest?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "15%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "95.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "جاده‌ها را قدم‌به‌قدم شمردم؛ جادهٔ موج‌دار با ۶ خانه کوتاه‌ترین بود."
              : "I counted the roads step by step; the wavy road with 6 cells is the true shortest."
            : fa
              ? "طول ظاهری فریب می‌دهد؛ پرچم هر جاده را بزن تا خانه‌هایش شمرده شود."
              : "Looks deceive; tap a road's flag so its cells get counted."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `کوتاه‌ترین: ${num(6, lang)} خانه!` : "Shortest: 6 cells!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
