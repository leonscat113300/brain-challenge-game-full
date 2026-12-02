"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 357 — The Vanished Magic Bridge. DOCX: «پل جادویی ناپدید شده    */
/* است.» / راه‌حل: «سنگ‌های نورانی را به ترتیب از نزدیک‌ترین تا دورترین   */
/* روی رودخانه قرار بده.» (Drag) A daylight garden cut by a diagonal    */
/* blue river. A cute frog waits on the near bank (bottom-left) and     */
/* wants to reach its lily-pad friend (top-right). THREE glowing stones */
/* (small r16, medium r22, large r28) lie scattered on the near bank,   */
/* and three dashed stone-shaped sockets span the river at increasing   */
/* distance from it. RULE: sockets must be filled from NEAREST to       */
/* FARTHEST — the socket to fill next glows softly. Dragging a stone    */
/* onto the next socket locks it (splash sparkle + it settles); any     */
/* other drop (a later socket or nowhere) returns the stone + mistake   */
/* «اول جایگاه نزدیک‌تر را پر کن!». The order is positional only — any   */
/* stone fits any socket. After all three lock, the stones light up as  */
/* a path and the frog hops across (3 hops) to its friend → win.        */
/* Progress = placed/3, then 1 on arrival. hintPulse targets the next   */
/* socket. Differs from L348 (size-to-ring moon sorting): NO size       */
/* matching — a strict nearest-first FILL ORDER with a hop-the-bridge   */
/* finale.                                                              */
/* ------------------------------------------------------------------ */

const SOCKETS: Array<{ x: number; y: number }> = [
  { x: 333, y: 325 }, /* nearest to the near bank / frog */
  { x: 424, y: 288 },
  { x: 516, y: 250 }, /* farthest, closest to the far bank */
];
const SOCKET_R = 27;

const STONES: Array<{ r: number; x: number; y: number; fa: string; en: string }> = [
  { r: 16, x: 140, y: 428, fa: "سنگ نورانی کوچک", en: "small glowing stone" },
  { r: 22, x: 245, y: 436, fa: "سنگ نورانی متوسط", en: "medium glowing stone" },
  { r: 28, x: 350, y: 420, fa: "سنگ نورانی بزرگ", en: "large glowing stone" },
];

/* frog hop route: bank → stone1 → stone2 → stone3 → lily pad */
const FROG_POS: Array<[number, number]> = [
  [150, 392],
  [333, 303],
  [424, 266],
  [516, 228],
  [716, 176],
];

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level357({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [locked, setLocked] = useState<boolean[]>([false, false, false]);
  const [placed, setPlaced] = useState(0);
  const [splashAt, setSplashAt] = useState(-1);
  const [pathLit, setPathLit] = useState(false);
  const [frogStep, setFrogStep] = useState(0);
  const [friendWave, setFriendWave] = useState(false);
  const [hearts, setHearts] = useState(false);
  const [shakeStone, setShakeStone] = useState(-1);
  const [done, setDone] = useState(false);
  const stoneRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const socketRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlNext = hintPulse > 0 && placed < 3 && !pathLit && !done && !solved;

  /* after the third stone: the path lights up and the frog hops across */
  const startCrossing = () => {
    setPathLit(true);
    sfx.unlock();
    timers.current.push(setTimeout(() => setFrogStep(1), 300));
    timers.current.push(setTimeout(() => sfx.pop(), 320));
    timers.current.push(setTimeout(() => setFrogStep(2), 750));
    timers.current.push(setTimeout(() => sfx.pop(), 770));
    timers.current.push(setTimeout(() => setFrogStep(3), 1200));
    timers.current.push(setTimeout(() => sfx.pop(), 1220));
    timers.current.push(setTimeout(() => sfx.sparkle(), 900));
    timers.current.push(setTimeout(() => setFrogStep(4), 1650));
    timers.current.push(
      setTimeout(() => {
        setFriendWave(true);
        setHearts(true);
        onProgress(1);
        sfx.fanfare();
      }, 1700)
    );
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1850)
    );
  };

  function dropStone(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    if (locked[i]) {
      api.reset();
      return;
    }
    /* hit-testing against ref'd socket targets (stone wrapper refs via .current[i]) */
    let hit = -1;
    for (let si = 0; si < 3; si++) {
      if (overElement(stoneRefs.current[i], socketRefs.current[si], 12)) {
        hit = si;
        break;
      }
    }
    if (hit === placed) {
      /* correct: fill the next socket in the nearest-first order */
      api.reset();
      sfx.pop();
      const nextLocked = [...locked];
      nextLocked[i] = true;
      setLocked(nextLocked);
      setSplashAt(hit);
      const n = placed + 1;
      setPlaced(n);
      if (n === 3) {
        startCrossing();
      } else {
        onProgress(n / 3);
      }
      return;
    }
    /* a later socket (or anywhere else) → stone returns + mistake */
    api.reset();
    if (Date.now() - lastWrongRef.current < 700) return;
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "اول جایگاه نزدیک‌تر را پر کن!",
      en: "Fill the nearer spot first!",
    });
    setShakeStone(i);
    timers.current.push(setTimeout(() => setShakeStone(-1), 500));
  }

  const drag0 = useDragMove((_, api) => dropStone(0, api));
  const drag1 = useDragMove((_, api) => dropStone(1, api));
  const drag2 = useDragMove((_, api) => dropStone(2, api));
  const drags = [drag0, drag1, drag2];
  const anyDragging = drags.some((d) => d.dragging);

  return (
    <Scene bg="linear-gradient(180deg,#7EC8E3 0%,#A8D8B9 60%,#CDEBC9 100%)">
      {/* local keyframes for the splash ripples + frog hops (not in globals.css) */}
      <style>{`@keyframes l357-ripple { 0% { transform: scale(0.35); opacity: 0.95; } 100% { transform: scale(1.8); opacity: 0; } } @keyframes l357-hop { 0%, 100% { transform: translateY(0px); } 45% { transform: translateY(-34px); } }`}</style>

      {/* magic sparkles */}
      {[
        { l: "5%", t: "9%" },
        { l: "20%", t: "5%" },
        { l: "38%", t: "10%" },
        { l: "88%", t: "7%" },
        { l: "94%", t: "22%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* sun with a cute face */}
          <g transform="translate(838 56)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="0" y1="-30" x2="0" y2="-40" stroke="#F9A825" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a})`} />
            ))}
            <circle r="23" fill="#FFE082" stroke="#F9A825" strokeWidth="5" />
            <circle cx="-8" cy="-2" r="3" fill="#795548" />
            <circle cx="8" cy="-2" r="3" fill="#795548" />
            <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#795548" strokeWidth="3.2" strokeLinecap="round" />
          </g>

          {/* far bank (top-right) */}
          <path d="M 0 0 L 900 0 L 900 300 L 0 170 Z" fill="#B2D89E" />
          <path d="M 640 96 q 3 -12 6 0 M 646 96 q 3 -9 6 0 M 720 66 q 3 -12 6 0 M 726 66 q 3 -9 6 0 M 520 40 q 3 -12 6 0" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" fill="none" />
          <ellipse cx="765" cy="172" rx="102" ry="40" fill="#81D4FA" stroke="#4FC3F7" strokeWidth="5" />
          {/* lily pad with the friend frog */}
          <ellipse cx="755" cy="164" rx="46" ry="22" fill="#7FCB8F" stroke="#4E9E63" strokeWidth="5" />
          <path d="M 755 164 L 793 154" stroke="#4E9E63" strokeWidth="3" opacity="0.6" strokeLinecap="round" />
          <g transform="translate(762 134)">
            <ellipse cx="0" cy="6" rx="26" ry="20" fill="#8BC98F" stroke="#4E9E63" strokeWidth="4.5" />
            <circle cx="-13" cy="-14" r="10" fill="#8BC98F" stroke="#4E9E63" strokeWidth="4" />
            <circle cx="13" cy="-14" r="10" fill="#8BC98F" stroke="#4E9E63" strokeWidth="4" />
            <circle cx="-13" cy="-14" r="5.5" fill="#fff" />
            <circle cx="13" cy="-14" r="5.5" fill="#fff" />
            <circle cx="-12" cy="-13" r="2.6" fill="#26343B" />
            <circle cx="14" cy="-13" r="2.6" fill="#26343B" />
            <path d="M -8 4 q 8 7 16 0" fill="none" stroke="#26343B" strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="-18" cy="2" r="4" fill="#F8BBD0" />
            <circle cx="18" cy="2" r="4" fill="#F8BBD0" />
            {/* waving arm (raised when the frog arrives) */}
            <line x1="24" y1="8" x2={friendWave ? "44" : "34"} y2={friendWave ? "-22" : "-6"} stroke="#8BC98F" strokeWidth="7" strokeLinecap="round" style={{ transition: "all .3s ease" }} />
            <circle cx={friendWave ? "45" : "35"} cy={friendWave ? "-24" : "-7"} r="6" fill="#8BC98F" stroke="#4E9E63" strokeWidth="3" />
          </g>
          {/* hearts on arrival */}
          {hearts &&
            [
              [706, 120],
              [812, 110],
            ].map(([x, y], i) => (
              <g key={`h-${i}`} transform={`translate(${x} ${y})`} style={{ animation: `float-up 1.5s ${i * 0.2}s ease-out forwards` }}>
                <path d="M 0 5 C -1.5 -2 -12 -4 -12 4 C -12 9.5 -5 13 0 18 C 5 13 12 9.5 12 4 C 12 -4 1.5 -2 0 5 Z" fill="#F48FB1" stroke="#C24B78" strokeWidth="3" />
              </g>
            ))}

          {/* ---------------- the river (diagonal band) ---------------- */}
          <path d="M 0 170 L 900 300 L 900 420 L 0 290 Z" fill="#4FC3F7" stroke="#29B6F6" strokeWidth="5" />
          <path d="M 0 178 L 900 308" stroke="#81D4FA" strokeWidth="6" opacity="0.65" fill="none" />
          {[
            { x: 120, y: 236 },
            { x: 300, y: 292 },
            { x: 560, y: 330 },
            { x: 730, y: 362 },
            { x: 210, y: 268 },
          ].map((w, i) => (
            <path key={i} d={`M ${w.x - 26} ${w.y} q 13 -9 26 0 q 13 9 26 0`} fill="none" stroke="#E1F5FE" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
          ))}
          {/* two decorative lily pads in the river */}
          <ellipse cx="95" cy="252" rx="20" ry="10" fill="#7FCB8F" stroke="#4E9E63" strokeWidth="3.5" />
          <ellipse cx="710" cy="336" rx="24" ry="12" fill="#7FCB8F" stroke="#4E9E63" strokeWidth="3.5" />

          {/* near bank (bottom-left) */}
          <path d="M 0 290 L 900 420 L 900 460 L 0 460 Z" fill="#A5D6A7" />
          <path d="M 90 444 q 3 -10 6 0 M 96 444 q 3 -8 6 0 M 420 452 q 3 -10 6 0 M 426 452 q 3 -8 6 0 M 640 448 q 3 -10 6 0" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" fill="none" />
          <g transform="translate(470 438)">
            <line x1="0" y1="0" x2="0" y2="-13" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx="0" cy="-18" r="4.2" fill="#F48FB1" transform={`rotate(${a} 0 -13) translate(0 -5)`} />
            ))}
            <circle cx="0" cy="-18" r="3" fill="#FFF176" />
          </g>

          {/* the glowing light-path once all stones are placed */}
          {pathLit && (
            <g>
              <path d="M 333 325 L 424 288 L 516 250 L 716 176" fill="none" stroke="#FFE082" strokeWidth="7" strokeLinecap="round" strokeDasharray="14 12" opacity="0.9" style={{ animation: "pop-in .5s ease both" }} />
              {[
                [376, 306],
                [470, 269],
                [614, 214],
              ].map(([x, y], i) => (
                <path key={`p-${i}`} d="M0 -8 L2.3 -2.3 L8 0 L2.3 2.3 L0 8 L-2.3 2.3 L-8 0 L-2.3 -2.3 Z" fill="#FFE082" transform={`translate(${x} ${y})`} style={{ animation: `star-pop .5s ${i * 0.14}s ease both` }} />
              ))}
            </g>
          )}

          {/* ---------------- the three dashed sockets (nearest → farthest) ---------------- */}
          {SOCKETS.map((s, si) => {
            const isLocked = si < placed;
            const isNext = si === placed && placed < 3 && !pathLit && !done && !solved;
            return (
              <g key={`sk-${si}`} transform={`translate(${s.x} ${s.y})`}>
                {isNext && anyDragging && <circle r={SOCKET_R + 9} fill="none" stroke="#FFD154" strokeWidth="3" strokeDasharray="7 6" opacity="0.85" />}
                <circle
                  r={SOCKET_R}
                  fill={isLocked ? "rgba(159,182,217,0.35)" : "rgba(255,255,255,0.14)"}
                  stroke={isLocked ? "#7FCB8F" : isNext ? "#FFD154" : "#E1F5FE"}
                  strokeWidth={isNext ? 5 : 4}
                  strokeDasharray={isLocked ? undefined : "9 7"}
                  style={{
                    animation: isNext ? "breathe 1.2s ease-in-out infinite" : undefined,
                    filter: isNext ? (hlNext ? "drop-shadow(0 0 12px #FFD154)" : "drop-shadow(0 0 6px rgba(255,213,84,.7))") : isLocked && pathLit ? "drop-shadow(0 0 10px rgba(255,224,130,.95))" : undefined,
                  }}
                />
                {/* splash sparkle when a stone just settled here */}
                {splashAt === si && (
                  <g>
                    {[0, 1].map((k) => (
                      <circle key={k} r={SOCKET_R} fill="none" stroke="#B3E5FC" strokeWidth="4" opacity="0" style={{ animation: `l357-ripple .8s ${k * 0.18}s ease-out forwards`, transformBox: "fill-box", transformOrigin: "center" }} />
                    ))}
                    {[
                      [-20, -18],
                      [18, -14],
                      [-10, 22],
                      [16, 20],
                    ].map(([dx, dy], k) => (
                      <path key={`d-${k}`} d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z" fill="#B3E5FC" transform={`translate(${dx} ${dy})`} style={{ animation: `star-pop .45s ${k * 0.08}s ease both` }} />
                    ))}
                  </g>
                )}
                {/* settled stone (any stone fits any socket → drawn at socket size) */}
                {isLocked && (
                  <g style={{ animation: "pop-in .35s ease both" }}>
                    <StoneArt r={26} lit={pathLit} />
                  </g>
                )}
              </g>
            );
          })}

          {/* ---------------- the frog protagonist (hops when the path is complete) ---------------- */}
          <g
            style={{
              transform: `translate(${FROG_POS[frogStep][0] - 150}px, ${FROG_POS[frogStep][1] - 392}px)`,
              transition: frogStep > 0 ? "transform .45s ease-in-out" : undefined,
            }}
          >
            <g key={`hop-${frogStep}`} style={frogStep > 0 ? { animation: "l357-hop .45s ease" } : undefined}>
              <FrogArt />
            </g>
          </g>
        </svg>
      </div>

      {/* invisible socket drop targets */}
      {SOCKETS.map((s, si) => (
        <div
          key={si}
          ref={(el) => {
            socketRefs.current[si] = el;
          }}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(s.x)}%`,
            top: `${pctY(s.y)}%`,
            width: `${((SOCKET_R * 2.3) / 900) * 96}%`,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
          }}
          aria-hidden
        />
      ))}

      {/* draggable glowing stones (HTML wrappers over the SVG field) */}
      {STONES.map((st, i) => {
        const d = drags[i];
        if (locked[i]) return null;
        return (
          <div
            key={i}
            ref={(el) => {
              stoneRefs.current[i] = el;
            }}
            {...(solved || done ? {} : d.bind)}
            className="absolute"
            style={{
              left: `${pctX(st.x)}%`,
              top: `${pctY(st.y)}%`,
              width: `${((st.r * 2 + 26) / 900) * 96}%`,
              minWidth: 44,
              aspectRatio: "1 / 1",
              transform: `translate(${d.x}px, ${d.y}px) translate(-50%, -50%)`,
              transition: d.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
              zIndex: d.dragging ? 35 : 20,
              animation: shakeStone === i ? "shake-hard .45s ease-in-out" : undefined,
            }}
          >
            <button
              type="button"
              aria-label={fa ? st.fa : st.en}
              disabled={solved || done}
              className="block h-full w-full rounded-full border-none bg-transparent p-0"
              style={{ cursor: d.dragging ? "grabbing" : "grab" }}
            >
              <svg viewBox="-42 -42 84 84" className="block w-full" aria-hidden>
                <g style={{ animation: "bob 2.2s ease-in-out infinite alternate" }}>
                  <StoneArt r={st.r} lit={false} />
                </g>
              </svg>
            </button>
          </div>
        );
      })}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: placed === 3 ? "#7FCB8F" : "#2A3A55", color: placed === 3 ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `سنگ‌های جاگذاری‌شده: ${placed}/3` : `Stones placed: ${placed}/3`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33513C]">
          {done
            ? fa ? "قورباغه با پل سنگی از رودخانه عبور کرد!" : "The frog crossed the river on its stone bridge!"
            : pathLit
              ? fa ? "پل سنگی نورانی شد؛ قورباغه در حال پریدن است..." : "The stone path is lit; the frog is hopping across..."
              : fa ? "سنگ‌های نورانی را به ترتیب روی رودخانه بکش: اول جایگاه نزدیک‌تر، بعد دورتر." : "Drag the glowing stones onto the river in order: nearest spot first, then farther."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "پل ساخته شد! 🪨" : "Bridge built! 🪨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4FC3F7", "#FFE082", "#7FCB8F", "#B3E5FC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* cute frog protagonist, drawn around (150, 392) with feet at y≈+26 */
function FrogArt() {
  return (
    <g transform="translate(150 392)">
      <ellipse cx="-16" cy="26" rx="12" ry="6" fill="#6BAF72" stroke="#4E9E63" strokeWidth="3" />
      <ellipse cx="16" cy="26" rx="12" ry="6" fill="#6BAF72" stroke="#4E9E63" strokeWidth="3" />
      <ellipse cx="0" cy="0" rx="34" ry="26" fill="#8BC98F" stroke="#4E9E63" strokeWidth="5.5" />
      <circle cx="-14" cy="-22" r="12" fill="#8BC98F" stroke="#4E9E63" strokeWidth="4.5" />
      <circle cx="14" cy="-22" r="12" fill="#8BC98F" stroke="#4E9E63" strokeWidth="4.5" />
      <circle cx="-14" cy="-22" r="6.5" fill="#fff" />
      <circle cx="14" cy="-22" r="6.5" fill="#fff" />
      <circle cx="-13" cy="-21" r="3" fill="#26343B" />
      <circle cx="15" cy="-21" r="3" fill="#26343B" />
      <circle cx="-14" cy="-23" r="1.1" fill="#fff" />
      <circle cx="14" cy="-23" r="1.1" fill="#fff" />
      <path d="M -8 6 q 8 7 16 0" fill="none" stroke="#26343B" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="-20" cy="4" r="4.5" fill="#F8BBD0" />
      <circle cx="20" cy="4" r="4.5" fill="#F8BBD0" />
    </g>
  );
}

/* a luminous stepping stone with a cute face, centered at (0,0) */
function StoneArt({ r, lit }: { r: number; lit: boolean }) {
  return (
    <g>
      <circle r={r + 11} fill="#B3E5FC" opacity={lit ? 0.4 : 0.28} />
      <circle r={r} fill="#9FB6D9" stroke="#5F7BA8" strokeWidth="5" />
      <path d={`M ${-r * 0.5} ${-r * 0.55} q ${r * 0.45} -${r * 0.28} ${r * 0.8} 0`} fill="none" stroke="#7C93BD" strokeWidth="4" opacity="0.7" strokeLinecap="round" />
      {lit && <circle r={r + 5} fill="none" stroke="#FFE082" strokeWidth="3" opacity="0.85" />}
      {/* cute face */}
      <circle cx={-r * 0.28} cy={r * 0.05} r={r * 0.13} fill="#33513C" />
      <circle cx={r * 0.28} cy={r * 0.05} r={r * 0.13} fill="#33513C" />
      <circle cx={-r * 0.28 + r * 0.05} cy={r * 0.05 - r * 0.05} r={r * 0.05} fill="#fff" />
      <circle cx={r * 0.28 + r * 0.05} cy={r * 0.05 - r * 0.05} r={r * 0.05} fill="#fff" />
      <path d={`M ${-r * 0.14} ${r * 0.34} q ${r * 0.14} ${r * 0.14} ${r * 0.28} 0`} fill="none" stroke="#33513C" strokeWidth={r * 0.1} strokeLinecap="round" />
    </g>
  );
}
