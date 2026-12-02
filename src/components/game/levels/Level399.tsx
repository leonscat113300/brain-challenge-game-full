"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 399 — Castle Doors. DOCX: «همهٔ درهای قلعه باید باز شوند.»     */
/* / "All the castle doors must be opened."                            */
/* Mechanic: Shaped Keys Lock Sort Drag (medium). A warm stone castle  */
/* corridor with torches: THREE arched wood-plank doors side by side,  */
/* each with a metal lock plate cut in a different shape — STAR,       */
/* CRESCENT-MOON, HEART. On a wooden rack below sit three kawaii       */
/* draggable keys with matching head shapes (gold star, silver moon,   */
/* rose heart). Drag a key onto its matching lock zone                 */
/* (overElement pad 18): the key slides in and turns 90°               */
/* (l399-turn), the plate turns gold and the door swings open          */
/* (perspective rotateY) revealing a cozy lit room, sfx.pop + chime,   */
/* onProgress(opened/3). Wrong door → the key shakes and flies back,   */
/* sfx.fail + rate-limited onMistake. All three open → the corridor    */
/* lights up with sparkles, sfx.fanfare → onSolved after ~1.8s.        */
/* DIFFERS from L364 (tap ONE key with matching teeth) and L38 (one    */
/* key drag): three doors, three shapes, drag-to-lock + turn.          */
/* hintPulse outlines all unopened lock zones in dashed gold.          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

type Kind = "star" | "moon" | "heart";

const DOORS: Array<{ x: number; kind: Kind; nameFa: string; nameEn: string }> = [
  { x: 210, kind: "star", nameFa: "در با قفل ستاره‌ای", nameEn: "door with the star lock" },
  { x: 450, kind: "moon", nameFa: "در با قفل هلالی", nameEn: "door with the crescent-moon lock" },
  { x: 690, kind: "heart", nameFa: "در با قفل قلبی", nameEn: "door with the heart lock" },
];

const KEYS: Array<{ x: number; kind: Kind; body: string; dark: string; nameFa: string; nameEn: string }> = [
  { x: 250, kind: "star", body: "#FFD54F", dark: "#C9A227", nameFa: "کلید ستاره‌ای طلایی", nameEn: "golden star key" },
  { x: 450, kind: "moon", body: "#D6D6D6", dark: "#9E9E9E", nameFa: "کلید هلالی نقره‌ای", nameEn: "silver moon key" },
  { x: 650, kind: "heart", body: "#F48FB1", dark: "#C48B9F", nameFa: "کلید قلبی صورتی", nameEn: "rose heart key" },
];

const SHAPE_PATHS: Record<Kind, string> = {
  star: "M 20 3 L 23.6 13.2 L 34.4 13.6 L 26 20.3 L 29 30.4 L 20 24.6 L 11 30.4 L 14 20.3 L 5.6 13.6 L 16.4 13.2 Z",
  moon: "M 27 5 A 15 15 0 1 0 27 35 A 20 20 0 0 1 27 5 Z",
  heart: "M 20 33 C 9 25 4 16 10 10 C 14 6 19 8 20 13 C 21 8 26 6 30 10 C 36 16 31 25 20 33 Z",
};

function KeyArt({ kind, body, dark }: { kind: Kind; body: string; dark: string }) {
  return (
    <svg viewBox="0 0 120 70" className="block w-full" aria-hidden>
      <rect x="52" y="30" width="52" height="10" rx="5" fill={body} stroke={dark} strokeWidth="3" />
      <rect x="88" y="40" width="8" height="13" rx="2.5" fill={body} stroke={dark} strokeWidth="2.5" />
      <rect x="98" y="40" width="7" height="10" rx="2.5" fill={body} stroke={dark} strokeWidth="2.5" />
      {kind === "star" && (
        <path d="M 30 9 L 35.9 24.9 L 52.8 25.6 L 39.5 36.1 L 44.1 52.4 L 30 43 L 15.9 52.4 L 20.5 36.1 L 7.2 25.6 L 24.1 24.9 Z" fill={body} stroke={dark} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {kind === "moon" && (
        <path d="M 36 12 A 22 22 0 1 0 36 56 A 30 30 0 0 1 36 12 Z" fill={body} stroke={dark} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {kind === "heart" && (
        <path d="M 30 54 C 12 42 6 30 13 21 C 18 14 27 16 30 23 C 33 16 42 14 47 21 C 54 30 48 42 30 54 Z" fill={body} stroke={dark} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      <circle cx="24" cy="30" r="2.7" fill="#4E342E" />
      <circle cx="35" cy="30" r="2.7" fill="#4E342E" />
      <path d="M 26 36 Q 30 40 33 36" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level399({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [opened, setOpened] = useState<boolean[]>([false, false, false]);
  const [swing, setSwing] = useState<boolean[]>([false, false, false]);
  const [shakeT, setShakeT] = useState<number[]>([0, 0, 0]);
  const [done, setDone] = useState(false);
  const keyRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lockZoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const allOpen = opened[0] && opened[1] && opened[2];

  const keyOnEnd = (idx: number) => (d: DragState, api: { reset: () => void }) => {
    if (solved || doneRef.current || opened[idx]) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      api.reset();
      return;
    }
    let target = -1;
    for (let i = 0; i < DOORS.length; i++) {
      if (overElement(keyRefs.current[idx], lockZoneRefs.current[i], 18)) {
        target = i;
        break;
      }
    }
    api.reset();
    if (target < 0) {
      sfx.whoosh();
      return;
    }
    if (target !== idx) {
      /* wrong door — key shakes and flies back to the rack */
      setShakeT((s) => {
        const c = [...s];
        c[idx] = Date.now();
        return c;
      });
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "شکل کلید با قفل این در نمی‌خواند!",
        en: "This key's shape does not fit that lock!",
      });
      return;
    }
    /* matching lock — key turns, plate goes gold, door swings open */
    const next = [...opened];
    next[idx] = true;
    setOpened(next);
    const n = next.filter(Boolean).length;
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.chime(), 350));
    timers.current.push(
      setTimeout(() => {
        setSwing((s) => {
          const c = [...s];
          c[idx] = true;
          return c;
        });
      }, 650)
    );
    onProgress(n / 3);
    if (n === 3 && !doneRef.current) {
      doneRef.current = true;
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1800)
      );
    }
  };

  const dragStar = useDragMove(keyOnEnd(0));
  const dragMoon = useDragMove(keyOnEnd(1));
  const dragHeart = useDragMove(keyOnEnd(2));
  const drags = [dragStar, dragMoon, dragHeart];

  const hlZones = hintPulse > 0 && !allOpen && !done && !solved;

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l399-turn { from { transform: rotate(0deg); } to { transform: rotate(90deg); } }
        @keyframes l399-shake { 0%, 100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-6px) rotate(-4deg); } 40% { transform: translateX(6px) rotate(4deg); } 60% { transform: translateX(-4px) rotate(-3deg); } 80% { transform: translateX(4px) rotate(3deg); } }
        @keyframes l399-twinkle { 0%, 100% { opacity: .25; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* corridor scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#6B4A32" stroke="#5D3F2A" strokeWidth="5" />
          {[70, 115, 160, 205, 250, 295].map((y) => (
            <line key={y} x1="30" y1={y} x2="870" y2={y} stroke="#5D3F2A" strokeWidth="3" opacity="0.7" />
          ))}
          {[180, 420, 660].map((x) => (
            <line key={`v${x}`} x1={x} y1="70" x2={x} y2="115" stroke="#5D3F2A" strokeWidth="3" opacity="0.55" />
          ))}
          {[300, 540, 780].map((x) => (
            <line key={`w${x}`} x1={x} y1="115" x2={x} y2="160" stroke="#5D3F2A" strokeWidth="3" opacity="0.55" />
          ))}
          {/* stone floor */}
          <path d="M 25 356 L 875 356 L 875 407 Q 875 435 847 435 L 53 435 Q 25 435 25 407 Z" fill="#4E342E" />
          <line x1="30" y1="388" x2="870" y2="388" stroke="#3E2723" strokeWidth="3" opacity="0.7" />
          {/* wall torches */}
          {[105, 795].map((x) => (
            <g key={`t${x}`}>
              <circle cx={x} cy="132" r="26" fill="#FFB74D" opacity="0.22" style={{ animation: "breathe 1.8s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }} />
              <rect x={x - 6} y="150" width="12" height="26" rx="3" fill="#6D4C41" stroke="#4E342E" strokeWidth="2.5" />
              <ellipse cx={x} cy="132" rx="13" ry="20" fill="#FFB74D" />
              <ellipse cx={x} cy="136" rx="7" ry="12" fill="#FFD54F" />
            </g>
          ))}
          {/* key rack */}
          <rect x="150" y="424" width="600" height="13" rx="6" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          {KEYS.map((k) => (
            <rect key={`peg${k.kind}`} x={k.x - 5} y="437" width="10" height="12" rx="3" fill="#4E342E" />
          ))}
          {/* the corridor lights up when every door is open */}
          {allOpen && <rect x="25" y="25" width="850" height="410" rx="28" fill="#FFE0B2" opacity="0.16" />}
        </svg>
      </div>

      {/* invisible lock drop zones (dashed gold outlines on hint) */}
      {DOORS.map((door, i) => (
        <div
          key={`zone${i}`}
          ref={(el) => {
            lockZoneRefs.current[i] = el;
          }}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(door.x)}%`,
            top: `${pctY(196)}%`,
            width: "15%",
            minWidth: 96,
            height: "16%",
            transform: "translate(-50%, -50%)",
            zIndex: 7,
            border: hlZones && !opened[i] ? "4px dashed #FFD154" : undefined,
            borderRadius: 16,
            background: hlZones && !opened[i] ? "rgba(255,209,84,.12)" : undefined,
          }}
          aria-hidden
        />
      ))}

      {/* the three arched doors */}
      {DOORS.map((door, i) => (
        <div
          key={`door${i}`}
          className="absolute"
          style={{ left: `${pctX(door.x)}%`, top: `${pctY(205)}%`, width: "18%", minWidth: 118, height: "52%", transform: "translate(-50%, -50%)", zIndex: 6 }}
        >
          {/* cozy lit room behind the panel */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ borderRadius: "50% 50% 10px 10px / 34% 34% 6px 6px", background: "linear-gradient(180deg,#FFE7BD 0%,#FFC98C 100%)" }}
            aria-hidden
          >
            <div
              className="absolute"
              style={{ left: "50%", top: "30%", width: "72%", aspectRatio: "1", transform: "translate(-50%, -50%)", borderRadius: "50%", background: "radial-gradient(circle, rgba(255,244,214,.95) 0%, rgba(255,244,214,0) 70%)" }}
            />
            <div className="absolute" style={{ left: "24%", top: "58%", width: "52%", height: "7%", borderRadius: 4, background: "#B07B4F" }} />
            <div className="absolute" style={{ left: "44%", top: "46%", width: "12%", height: "12%", borderRadius: 3, background: "#FFF3C4", border: "2px solid #C9A227" }} />
          </div>
          {/* swinging wood panel */}
          <div
            className="absolute inset-0"
            style={{
              borderRadius: "50% 50% 10px 10px / 34% 34% 6px 6px",
              background: "repeating-linear-gradient(90deg,#8D5A3B 0 24px,#7C4E33 24px 30px)",
              border: "3px solid #6E4526",
              transformOrigin: "left center",
              transform: swing[i] ? "perspective(700px) rotateY(-80deg)" : "none",
              transition: "transform .95s cubic-bezier(.6,0,.3,1)",
              boxShadow: "0 4px 8px rgba(0,0,0,.25)",
            }}
            aria-hidden
          >
            <div className="absolute" style={{ left: "8%", right: "8%", top: "30%", height: "8%", background: "#4E342E", borderRadius: 4 }} />
            <div className="absolute" style={{ left: "8%", right: "8%", top: "60%", height: "8%", background: "#4E342E", borderRadius: 4 }} />
          </div>
          {/* lock plate (turns gold) + inserted key (turns 90°) */}
          <div
            className="absolute flex items-center justify-center"
            style={{
              left: "50%",
              top: "44%",
              width: "38%",
              aspectRatio: "1",
              transform: "translate(-50%, -50%)",
              zIndex: 3,
              pointerEvents: "none",
              opacity: swing[i] ? 0 : 1,
              transition: "opacity .7s ease .15s",
              background: opened[i] ? "#FFD54F" : "#A8A29E",
              border: `3px solid ${opened[i] ? "#C9A227" : "#616161"}`,
              borderRadius: "50%",
              boxShadow: "0 2px 4px rgba(0,0,0,.3)",
            }}
            aria-hidden
          >
            <svg viewBox="0 0 40 40" className="block" style={{ width: "62%" }}>
              <path d={SHAPE_PATHS[door.kind]} fill={opened[i] ? "#8C6D1F" : "#4E342E"} />
            </svg>
            {opened[i] && (
              <div className="absolute" style={{ width: "94%", animation: "l399-turn .55s ease both", transformOrigin: "50% 50%" }}>
                <KeyArt kind={door.kind} body={KEYS[i].body} dark={KEYS[i].dark} />
              </div>
            )}
          </div>
          {/* neutral door tap */}
          <button
            type="button"
            aria-label={fa ? door.nameFa : door.nameEn}
            onClick={() => {
              if (!solved && !doneRef.current) sfx.click();
            }}
            disabled={solved || done}
            className="absolute inset-0 border-none bg-transparent p-0"
            style={{ cursor: "default", zIndex: 2 }}
          />
        </div>
      ))}

      {/* the three draggable shaped keys on the rack */}
      {KEYS.map((k, i) => {
        const d = drags[i];
        return (
          <div
            key={`key${i}`}
            className="absolute"
            style={{ left: `${pctX(k.x)}%`, top: `${pctY(396)}%`, width: "12%", minWidth: 90, transform: "translate(-50%, -50%)", zIndex: d.dragging ? 50 : 14 }}
          >
            <button
              type="button"
              ref={(el) => {
                keyRefs.current[i] = el;
              }}
              {...(solved || done || opened[i] ? {} : d.bind)}
              aria-label={fa ? k.nameFa : k.nameEn}
              disabled={solved || done || opened[i]}
              className="block w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${d.x}px, ${d.y}px)`,
                transition: d.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: d.dragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))",
              }}
            >
              <div key={shakeT[i]} style={{ animation: shakeT[i] ? "l399-shake .45s ease both" : undefined }}>
                <KeyArt kind={k.kind} body={k.body} dark={k.dark} />
              </div>
            </button>
          </div>
        );
      })}

      {/* tiny sparkles once the corridor is lit */}
      {allOpen &&
        [
          [180, 120],
          [320, 90],
          [450, 70],
          [580, 100],
          [730, 130],
          [450, 320],
        ].map(([x, y], i) => (
          <div key={`sp${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(x)}%`, top: `${pctY(y)}%`, width: "3%", minWidth: 22, zIndex: 20 }} aria-hidden>
            <div style={{ animation: `l399-twinkle 1.4s ${i * 0.2}s ease-in-out infinite` }}>
              <svg viewBox="0 0 24 24" className="block w-full">
                <path d="M 12 0 L 15 9 L 24 12 L 15 15 L 12 24 L 9 15 L 0 12 L 9 9 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "هر سه در باز شد!"
              : "All three doors are open!"
            : allOpen
              ? fa
                ? "هر سه در باز شد!"
                : "All three doors are open!"
              : opened[0] || opened[1] || opened[2]
                ? fa
                  ? "یک در باز شد! بقیه را هم باز کن."
                  : "One door is open — open the rest too!"
                : fa
                  ? "کلید هر شکل را روی قفلِ هم‌شکلش بکش تا هر سه در باز شود!"
                  : "Drag each shaped key onto its matching lock to open all three doors!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر سه در باز شد!" : "All three doors are open!"}
            </span>
          </div>
          {["#FFD54F", "#F48FB1", "#A5D68C", "#FFB74D"].map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
