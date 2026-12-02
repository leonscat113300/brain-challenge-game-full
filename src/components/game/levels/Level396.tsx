"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 396 — The Dark Path. DOCX: «پری باید از تاریکی عبور کند.» /    */
/* "The fairy must cross the darkness."                               */
/* Mechanic: Firefly Path Light Drag (medium). A dark forest night      */
/* panel (#2E2438 dark plum): a winding S-path of stones runs from LEFT */
/* (the sad fairy waiting at the start) to RIGHT (her glowing flower    */
/* home). The path is DARK; along it FOUR faint dashed circles (drop    */
/* spots). BOTTOM-LEFT a glass JAR holds FOUR glowing fireflies —       */
/* draggable buttons (one useDragMove per firefly). Dropping a firefly  */
/* into any unoccupied circle (overElement pad 22) locks it in: the     */
/* circle bursts into a warm radial glow, nearby stones brighten,       */
/* sfx.pop + onProgress(n/4). Dropped outside → falls back into the     */
/* jar (reset) with a gentle sfx.whoosh, no mistake. Tapping the FAIRY  */
/* before the path is lit → sfx.fail + onMistake «اول مسیر را با        */
/* کرم‌های شب‌تاب روشن کن!» (rate-limited). All 4 placed → the whole    */
/* path glows gold and the fairy walks across (local l396-walk          */
/* keyframes + a gentle bob), reaches home, hearts sparkle,             */
/* sfx.chime → fanfare, onSolved. hintPulse dashes gold outlines on     */
/* the four faint circles.                                              */
/* DIFFERS from L361 (collect light shards) and L387: fireflies-from-   */
/* jar into path sockets, then the character walks.                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const WAYPOINTS: Array<[number, number]> = [
  [110, 305],
  [230, 325],
  [360, 300],
  [490, 250],
  [620, 300],
  [760, 205],
];
const SPOTS = [1, 2, 3, 4].map((k) => ({ x: WAYPOINTS[k][0], y: WAYPOINTS[k][1] }));
const STONES: Array<{ x: number; y: number }> = [];
for (let s = 0; s < WAYPOINTS.length - 1; s++) {
  const [x0, y0] = WAYPOINTS[s];
  const [x1, y1] = WAYPOINTS[s + 1];
  for (const t of [0.25, 0.5, 0.75]) STONES.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
}
const FF_START: Array<[number, number]> = [
  [320, 420],
  [360, 425],
  [400, 420],
  [440, 425],
];
const FF_FA = ["کرم شب‌تاب اول", "کرم شب‌تاب دوم", "کرم شب‌تاب سوم", "کرم شب‌تاب چهارم"];
const FF_EN = ["first firefly", "second firefly", "third firefly", "fourth firefly"];
const WALK_STOPS: Array<[number, number]> = [
  [110, 250],
  [230, 325],
  [360, 300],
  [490, 250],
  [620, 300],
  [780, 196],
];
const CONFETTI_COLORS = ["#FFE082", "#F48FB1", "#AB47BC", "#7FCB8F"];

function FireflyArt() {
  return (
    <svg viewBox="0 0 64 64" className="block w-full" aria-hidden>
      <circle cx="32" cy="34" r="22" fill="#FFE082" opacity="0.3" />
      <g style={{ animation: "breathe .5s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <ellipse cx="22" cy="20" rx="10" ry="5.5" fill="#FFF9C4" stroke="#E8D890" strokeWidth="2" transform="rotate(-28 22 20)" />
        <ellipse cx="42" cy="20" rx="10" ry="5.5" fill="#FFF9C4" stroke="#E8D890" strokeWidth="2" transform="rotate(28 42 20)" />
      </g>
      <circle cx="32" cy="34" r="12" fill="#FFE082" stroke="#D9A93E" strokeWidth="3" />
      <circle cx="28" cy="32" r="2" fill="#4E342E" />
      <circle cx="36" cy="32" r="2" fill="#4E342E" />
      <path d="M 28 38 Q 32 41 36 38" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g stroke="#FFE082" strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
        <line x1="32" y1="14" x2="32" y2="7" />
        <line x1="14" y1="22" x2="9" y2="18" />
        <line x1="50" y1="22" x2="55" y2="18" />
        <line x1="11" y1="40" x2="5" y2="40" />
        <line x1="53" y1="40" x2="59" y2="40" />
      </g>
    </svg>
  );
}

function FairyArt({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 90 110" className="block w-full" aria-hidden>
      {happy ? (
        <>
          <ellipse cx="20" cy="52" rx="13" ry="22" fill="#F3C6E2" stroke="#D793C0" strokeWidth="3" transform="rotate(-14 20 52)" />
          <ellipse cx="70" cy="52" rx="13" ry="22" fill="#F3C6E2" stroke="#D793C0" strokeWidth="3" transform="rotate(14 70 52)" />
        </>
      ) : (
        <>
          <ellipse cx="22" cy="64" rx="11" ry="19" fill="#F3C6E2" stroke="#D793C0" strokeWidth="3" transform="rotate(-34 22 64)" />
          <ellipse cx="68" cy="64" rx="11" ry="19" fill="#F3C6E2" stroke="#D793C0" strokeWidth="3" transform="rotate(34 68 64)" />
        </>
      )}
      <path d="M 45 50 Q 30 54 26 88 Q 45 98 64 88 Q 60 54 45 50 Z" fill="#E58FB8" stroke="#C46A96" strokeWidth="3" />
      <circle cx="45" cy="30" r="16" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <path d="M 29 26 Q 45 8 61 26" stroke="#8D5A3B" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="11" r="6" fill="#8D5A3B" />
      {happy ? (
        <>
          <circle cx="38" cy="29" r="2.7" fill="#4E342E" />
          <circle cx="52" cy="29" r="2.7" fill="#4E342E" />
          <path d="M 39 37 Q 45 43 51 37" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="33" cy="34" r="2.6" fill="#F8BBD0" opacity="0.8" />
          <circle cx="57" cy="34" r="2.6" fill="#F8BBD0" opacity="0.8" />
        </>
      ) : (
        <>
          <path d="M 34 30 Q 38 34 42 30" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M 48 30 Q 52 34 56 30" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M 59 33 Q 62 38 59 41 Q 56 38 59 33 Z" fill="#9FD8CB" />
          <path d="M 41 40 Q 45 37 49 40" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level396({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [spotFilled, setSpotFilled] = useState<Array<number | null>>([null, null, null, null]);
  const [walkT, setWalkT] = useState(0);
  const [done, setDone] = useState(false);
  const ffRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const spotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const filledCount = spotFilled.filter((v) => v !== null).length;
  const allPlaced = filledCount === 4;
  const walking = walkT > 0;
  const hlSpots = hintPulse > 0 && !allPlaced && !walking && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setWalkT(Date.now());
    sfx.sparkle();
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        sfx.chime();
      }, 2650)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 3100));
    timers.current.push(setTimeout(() => onSolved(), 3900));
  }

  function dropFirefly(i: number, api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    let hit = -1;
    let bestD = Infinity;
    /* nearest-center match among free spots (spots sit close together,
       so a first-match loop can steal drops in the overlap band) */
    for (let j = 0; j < 4; j++) {
      const ffEl = ffRefs.current[i];
      const spotEl = spotRefs.current[j];
      if (!ffEl || !spotEl || spotFilled[j] !== null || !overElement(ffEl, spotEl, 22)) continue;
      const a = ffEl.getBoundingClientRect();
      const b = spotEl.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        hit = j;
      }
    }
    api.reset();
    if (hit >= 0) {
      const nf = [...spotFilled];
      nf[hit] = i;
      setSpotFilled(nf);
      sfx.pop();
      const n = nf.filter((v) => v !== null).length;
      onProgress(n / 4);
      if (n >= 4) winSeq();
    } else {
      /* dropped outside: the firefly floats gently back into the jar */
      sfx.whoosh();
    }
  }

  function tapFairy() {
    if (solved || doneRef.current) return;
    if (walking) {
      sfx.click();
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "اول مسیر را با کرم‌های شب‌تاب روشن کن!",
      en: "First light the path with the fireflies!",
    });
  }

  const drag0 = useDragMove((_d, api) => dropFirefly(0, api));
  const drag1 = useDragMove((_d, api) => dropFirefly(1, api));
  const drag2 = useDragMove((_d, api) => dropFirefly(2, api));
  const drag3 = useDragMove((_d, api) => dropFirefly(3, api));
  const drags = [drag0, drag1, drag2, drag3];

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l396-walk {
          ${WALK_STOPS.map(([x, y], k) => `${k * 20}% { left: ${pctX(x)}%; top: ${pctY(y)}%; }`).join("\n")}
        }
        @keyframes l396-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes l396-heart { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 25% { transform: scale(1.25) translateY(0); opacity: 1; } 60% { transform: scale(1) translateY(-10px); opacity: 1; } 100% { transform: scale(1) translateY(-20px); opacity: .85; } }
      `}</style>

      {/* dark forest night scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#2E2438" stroke="#1B1526" strokeWidth="6" />
          <rect x="42" y="42" width="816" height="376" rx="20" fill="none" stroke="#3C3152" strokeWidth="3" opacity="0.8" />
          {/* twinkling stars + sleepy moon */}
          {[
            [150, 80],
            [260, 120],
            [420, 70],
            [540, 110],
            [700, 140],
            [360, 180],
            [640, 60],
          ].map((p, k) => (
            <circle key={`st${k}`} cx={p[0]} cy={p[1]} r={k % 2 ? 2.2 : 3} fill="#E8DFC8" opacity="0.85" style={{ animation: `breathe ${1.4 + (k % 3) * 0.3}s ${k * 0.25}s ease-in-out infinite` }} />
          ))}
          <circle cx="812" cy="74" r="22" fill="#FFF3C4" />
          <circle cx="821" cy="66" r="17" fill="#2E2438" />
          <path d="M 800 76 Q 804 80 808 76" stroke="#8A6D3B" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* dark tree silhouettes */}
          {[
            [290, 200],
            [560, 160],
            [130, 200],
            [835, 250],
          ].map(([tx, ty], k) => (
            <g key={`tr${k}`}>
              <rect x={tx - 7} y={ty} width="14" height="62" rx="5" fill="#201830" />
              <circle cx={tx} cy={ty - 26} r="40" fill="#1B1526" />
              <circle cx={tx - 20} cy={ty - 6} r="24" fill="#1B1526" />
              <circle cx={tx + 20} cy={ty - 8} r="22" fill="#1B1526" />
            </g>
          ))}
          {/* forest floor */}
          <rect x="40" y="360" width="820" height="76" fill="#241C33" />
          <rect x="40" y="360" width="820" height="7" fill="#1B1526" />
          {/* the dark winding trail */}
          <polyline
            points={WAYPOINTS.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke="#3A2F4C"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={allPlaced ? 0.5 : 1}
          />
          {/* stones along the path — brighten near lit spots */}
          {STONES.map((s, k) => {
            const lit = allPlaced || SPOTS.some((sp, j) => spotFilled[j] !== null && Math.hypot(s.x - sp.x, s.y - sp.y) < 95);
            return (
              <ellipse
                key={`sn${k}`}
                cx={s.x}
                cy={s.y}
                rx="15"
                ry="8.5"
                fill={allPlaced ? "#EDCB79" : lit ? "#C7A45B" : "#443856"}
                stroke={allPlaced ? "#C9A227" : lit ? "#E8C878" : "#5A4C70"}
                strokeWidth="2.5"
                style={lit ? { filter: "drop-shadow(0 0 6px rgba(255,209,84,.7))" } : undefined}
              />
            );
          })}
          {/* faint dashed drop circles along the path */}
          {SPOTS.map((sp, j) =>
            spotFilled[j] === null ? (
              <circle
                key={`spc${j}`}
                cx={sp.x}
                cy={sp.y}
                r="28"
                fill="none"
                stroke={hlSpots ? "#FFD154" : "#6B5B8A"}
                strokeWidth="3"
                strokeDasharray="8 8"
                style={hlSpots ? { filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))" } : undefined}
              />
            ) : null
          )}
          {/* her glowing flower home */}
          <circle cx="800" cy="185" r="34" fill="#FFE082" opacity="0.3" style={{ animation: "breathe 1.8s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          <line x1="800" y1="205" x2="800" y2="252" stroke="#4E7A4E" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="800" cy="258" rx="24" ry="10" fill="#3C5C3C" />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k * 60 * Math.PI) / 180;
            return <circle key={`hp${k}`} cx={800 + 30 * Math.cos(a)} cy={185 + 30 * Math.sin(a)} r="15" fill="#F48FB1" stroke="#D16A97" strokeWidth="3" />;
          })}
          <circle cx="800" cy="185" r="20" fill="#FFF3C4" stroke="#E8C87A" strokeWidth="4" />
          {/* the glass jar of fireflies (bottom-center, clear of the
              fairy and of every drop zone's padded rect) */}
          <circle cx="320" cy="420" r="13" fill="#FFE082" opacity="0.2" />
          <circle cx="360" cy="425" r="13" fill="#FFE082" opacity="0.2" />
          <circle cx="400" cy="420" r="13" fill="#FFE082" opacity="0.2" />
          <circle cx="440" cy="425" r="13" fill="#FFE082" opacity="0.2" />
          <rect x="290" y="388" width="180" height="47" rx="14" fill="#D8CDF0" fillOpacity="0.14" stroke="#B9A8D0" strokeWidth="4" />
          <rect x="320" y="374" width="120" height="14" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <line x1="305" y1="398" x2="305" y2="428" stroke="#E8E0F7" strokeWidth="3" opacity="0.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* invisible drop-spot zones */}
      {SPOTS.map((sp, j) => (
        <div
          key={`spz${j}`}
          ref={(el) => {
            spotRefs.current[j] = el;
          }}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(sp.x)}%`,
            top: `${pctY(sp.y)}%`,
            width: "10%",
            minWidth: 84,
            height: "18%",
            transform: "translate(-50%, -50%)",
            zIndex: 6,
            border: hlSpots && spotFilled[j] === null ? "4px dashed #FFD154" : undefined,
            borderRadius: 999,
          }}
          aria-hidden
        />
      ))}

      {/* warm glow bursts on filled spots */}
      {SPOTS.map((sp, j) =>
        spotFilled[j] !== null ? (
          <div
            key={`gl${j}`}
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(sp.x)}%`,
              top: `${pctY(sp.y)}%`,
              width: "16%",
              minWidth: 130,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              zIndex: 8,
              background: "radial-gradient(circle, rgba(255,236,154,.95) 0%, rgba(255,209,84,.4) 52%, rgba(255,209,84,0) 72%)",
              animation: "pop-in .5s ease both, breathe 2s .5s ease-in-out infinite",
            }}
            aria-hidden
          />
        ) : null
      )}

      {/* fireflies locked into their spots */}
      {SPOTS.map((sp, j) =>
        spotFilled[j] !== null ? (
          <div
            key={`pff${j}`}
            className="pointer-events-none absolute"
            style={{ left: `${pctX(sp.x)}%`, top: `${pctY(sp.y)}%`, width: "6%", minWidth: 46, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 10, animation: "pop-in .4s ease both" }}
            aria-hidden
          >
            <div style={{ filter: "drop-shadow(0 0 10px rgba(255,224,130,.9))" }}>
              <FireflyArt />
            </div>
          </div>
        ) : null
      )}

      {/* the fairy: waiting sadly at the start, then walking home */}
      {!walking ? (
        <button
          type="button"
          aria-label={fa ? "پری کوچولو" : "little fairy"}
          disabled={solved || done}
          onClick={tapFairy}
          className="absolute block border-none bg-transparent p-0"
          style={{ left: `${pctX(110)}%`, top: `${pctY(250)}%`, width: "7%", minWidth: 50, aspectRatio: "90 / 110", transform: "translate(-50%, -50%)", zIndex: 14, cursor: solved || done ? "default" : "pointer" }}
        >
          <div style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.4))" }}>
            <FairyArt happy={false} />
          </div>
        </button>
      ) : (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(95)}%`, top: `${pctY(300)}%`, width: "10%", minWidth: 72, aspectRatio: "90 / 110", transform: "translate(-50%, -50%)", zIndex: 14, animation: "l396-walk 2.6s ease-in-out forwards" }}
          aria-hidden
        >
          <div style={{ animation: "l396-bob .5s ease-in-out infinite", filter: "drop-shadow(0 3px 4px rgba(0,0,0,.4))" }}>
            <FairyArt happy />
          </div>
        </div>
      )}

      {/* draggable fireflies inside the jar */}
      {FF_START.map((p, i) =>
        spotFilled.includes(i) ? null : (
          <div
            key={`ff${i}`}
            className="absolute"
            style={{ left: `${pctX(p[0])}%`, top: `${pctY(p[1])}%`, width: "4%", minWidth: 36, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: drags[i].dragging ? 50 : 12 }}
          >
            <button
              type="button"
              ref={(el) => {
                ffRefs.current[i] = el;
              }}
              {...(solved || done ? {} : drags[i].bind)}
              aria-label={fa ? FF_FA[i] : FF_EN[i]}
              disabled={solved || done}
              className="block h-full w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${drags[i].x}px, ${drags[i].y}px)`,
                transition: drags[i].dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: drags[i].dragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 0 10px rgba(255,224,130,.9))",
              }}
            >
              <FireflyArt />
            </button>
          </div>
        )
      )}

      {/* arrival hearts */}
      {done &&
        [
          { x: 778, y: 128, d: 0 },
          { x: 818, y: 116, d: 0.15 },
          { x: 792, y: 92, d: 0.3 },
          { x: 832, y: 150, d: 0.45 },
        ].map((h, k) => (
          <svg
            key={`ah${k}`}
            viewBox="0 0 24 22"
            className="pointer-events-none absolute z-30 w-[2.6%]"
            style={{ left: `${pctX(h.x)}%`, top: `${pctY(h.y)}%`, animation: `l396-heart 1.3s ${h.d}s ease both` }}
            aria-hidden
          >
            <path d="M 12 21 C 5 15 1 10.5 1 6.5 C 1 3 3.6 1 6.4 1 C 8.6 1 10.8 2.4 12 4.6 C 13.2 2.4 15.4 1 17.6 1 C 20.4 1 23 3 23 6.5 C 23 10.5 19 15 12 21 Z" fill="#F06292" stroke="#C2185B" strokeWidth="1.6" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F5EBDC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "پری به خانه رسید!"
              : "The fairy reached home!"
            : walking
              ? fa
                ? "پری از مسیر روشن عبور می‌کند!"
                : "The fairy is crossing the lit path!"
              : filledCount > 0
                ? fa
                  ? "آفرین! بقیهٔ کرم‌های شب‌تاب را هم بگذار."
                  : "Great! Place the rest of the fireflies too."
                : fa
                  ? "کرم‌های شب‌تاب را روی دایره‌های مسیر بگذار تا پری از تاریکی عبور کند!"
                  : "Put the fireflies on the path circles so the fairy can cross the darkness!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2E1F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پری به خانه رسید!" : "The fairy reached home!"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
