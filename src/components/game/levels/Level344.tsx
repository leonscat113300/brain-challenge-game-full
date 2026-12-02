"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 344 — Pattern Paint. DOCX: موجود فضایی رنگ خود را گم کرده    */
/* است. / سه رنگ قرمز، آبی و زرد را طبق الگوی روی بدنش ترکیب کن.       */
/* (ترکیب رنگ) A gray colorless alien stands center with three faint  */
/* body spots, each outlined by a dashed ring in its target color:    */
/* top = RED, left-middle = BLUE, bottom-right = YELLOW. Three paint  */
/* jars sit on a shelf below. Drag a jar onto a spot: matching color  */
/* pops the spot in, jar returns to the shelf; wrong color = mistake  */
/* + spot shake, jar returns. All three painted → the alien turns     */
/* colorful (mint body tint, pink cheeks, wobbling antennas, smile).  */
/* Differs from L202 "Color Mixing" (mixing two jars to CREATE a new  */
/* color): no mixing here — pure pattern-following placement onto     */
/* ring-marked spots, judged per spot.                                */
/* ------------------------------------------------------------------ */

type SpotId = "top" | "left" | "bottomRight";
type JarColor = "red" | "blue" | "yellow";

const SPOTS: { id: SpotId; want: JarColor; x: number; y: number; r: number; fill: string }[] = [
  { id: "top", want: "red", x: 450, y: 122, r: 28, fill: "#EF5350" },
  { id: "left", want: "blue", x: 376, y: 194, r: 24, fill: "#42A5F5" },
  { id: "bottomRight", want: "yellow", x: 496, y: 330, r: 25, fill: "#FFD154" },
];

const JARS: { color: JarColor; fill: string; dark: string; left: string; fa: string; en: string }[] = [
  { color: "red", fill: "#EF5350", dark: "#B34A42", left: "29.5%", fa: "قوطی رنگ قرمز", en: "red paint jar" },
  { color: "blue", fill: "#42A5F5", dark: "#2E7CB8", left: "44.5%", fa: "قوطی رنگ آبی", en: "blue paint jar" },
  { color: "yellow", fill: "#FFD154", dark: "#C9A227", left: "59.5%", fa: "قوطی رنگ زرد", en: "yellow paint jar" },
];

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level344({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [painted, setPainted] = useState<Record<SpotId, boolean>>({ top: false, left: false, bottomRight: false });
  const [shakeSpot, setShakeSpot] = useState<SpotId | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  const redRef = useRef<HTMLButtonElement | null>(null);
  const blueRef = useRef<HTMLButtonElement | null>(null);
  const yellowRef = useRef<HTMLButtonElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<HTMLDivElement | null>(null);
  const brRef = useRef<HTMLDivElement | null>(null);
  const spotRefs: Record<SpotId, React.RefObject<HTMLDivElement | null>> = { top: topRef, left: leftRef, bottomRight: brRef };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const win = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const dropJar = (color: JarColor, jarRef: React.RefObject<HTMLButtonElement | null>, api: { reset: () => void }) => {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = SPOTS.find((s) => overElement(jarRef, spotRefs[s.id], 16));
    if (!hit) {
      api.reset();
      sfx.click();
      return;
    }
    if (painted[hit.id]) {
      api.reset();
      return;
    }
    if (hit.want === color) {
      api.reset();
      const next = { ...painted, [hit.id]: true };
      setPainted(next);
      sfx.pop();
      const n = SPOTS.filter((s) => next[s.id]).length;
      if (n === SPOTS.length) {
        win();
      } else {
        onProgress(n / SPOTS.length);
      }
      return;
    }
    api.reset();
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "این لکه رنگ دیگری می‌خواهد؛ حلقه‌اش را نگاه کن!",
      en: "This spot wants another color; look at its ring!",
    });
    setShakeSpot(hit.id);
    timers.current.push(setTimeout(() => setShakeSpot(null), 500));
  };

  const dragRed = useDragMove((d, api) => dropJar("red", redRef, api));
  const dragBlue = useDragMove((d, api) => dropJar("blue", blueRef, api));
  const dragYellow = useDragMove((d, api) => dropJar("yellow", yellowRef, api));

  const dragOf = (c: JarColor) => (c === "red" ? dragRed : c === "blue" ? dragBlue : dragYellow);
  const refOf = (c: JarColor) => (c === "red" ? redRef : c === "blue" ? blueRef : yellowRef);

  const paintedCount = SPOTS.filter((s) => painted[s.id]).length;
  const allPainted = paintedCount === SPOTS.length;
  const hlAlien = hintPulse > 0 && !allPainted && !solved;
  const bodyFill = allPainted ? "#B2DFDB" : "#B0BEC5";
  const bodyDark = allPainted ? "#5FA39B" : "#78909C";

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#1A2547 55%,#0E1528 100%)">
      {/* twinkling stars */}
      {[
        { l: "6%", t: "6%" }, { l: "18%", t: "14%" }, { l: "34%", t: "5%" }, { l: "62%", t: "8%" },
        { l: "80%", t: "5%" }, { l: "91%", t: "16%" }, { l: "10%", t: "30%" }, { l: "93%", t: "36%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* the colorless alien */}
          <g style={{ filter: hlAlien ? "drop-shadow(0 0 12px #FFD154)" : done ? "drop-shadow(0 0 16px #A5D6A7)" : undefined }}>
            {/* antennas (wiggle when colorful) */}
            <g style={done ? { animation: "wobble 1s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" } : undefined}>
              <line x1="424" y1="102" x2="402" y2="58" stroke={bodyDark} strokeWidth="6" strokeLinecap="round" />
              <line x1="476" y1="102" x2="498" y2="58" stroke={bodyDark} strokeWidth="6" strokeLinecap="round" />
              <circle cx="400" cy="54" r="12" fill={done ? "#EF5350" : "#90A4AE"} stroke={bodyDark} strokeWidth="4" />
              <circle cx="500" cy="54" r="12" fill={done ? "#42A5F5" : "#90A4AE"} stroke={bodyDark} strokeWidth="4" />
            </g>
            {/* body */}
            <ellipse cx="450" cy="322" rx="72" ry="58" fill={bodyFill} stroke={bodyDark} strokeWidth="6" style={{ transition: "fill .5s ease" }} />
            {/* arms + legs */}
            <line x1="384" y1="296" x2="358" y2="320" stroke={bodyDark} strokeWidth="14" strokeLinecap="round" />
            <line x1="516" y1="296" x2="542" y2="320" stroke={bodyDark} strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="416" cy="384" rx="17" ry="10" fill={bodyDark} />
            <ellipse cx="484" cy="384" rx="17" ry="10" fill={bodyDark} />
            {/* head */}
            <circle cx="450" cy="190" r="95" fill={bodyFill} stroke={bodyDark} strokeWidth="6" style={{ transition: "fill .5s ease" }} />
            {/* cheeks appear when colorful */}
            <circle cx="412" cy="206" r="10" fill="#F8BBD0" opacity={done ? 0.9 : 0} style={{ transition: "opacity .4s ease" }} />
            <circle cx="488" cy="206" r="10" fill="#F8BBD0" opacity={done ? 0.9 : 0} style={{ transition: "opacity .4s ease" }} />
            {/* face */}
            <circle cx="420" cy="172" r="9" fill="#26343B" />
            <circle cx="480" cy="172" r="9" fill="#26343B" />
            <circle cx="423" cy="169" r="3" fill="#fff" />
            <circle cx="483" cy="169" r="3" fill="#fff" />
            {done ? (
              <path d="M 428 218 q 22 24 44 0" fill="none" stroke="#26343B" strokeWidth="5.5" strokeLinecap="round" />
            ) : (
              <path d="M 432 222 q 18 -16 36 0" fill="none" stroke="#26343B" strokeWidth="5.5" strokeLinecap="round" />
            )}
            {/* pattern spots */}
            {SPOTS.map((s) => {
              const isPainted = painted[s.id];
              return (
                <g key={s.id} transform={`translate(${s.x} ${s.y})`} style={{ animation: shakeSpot === s.id ? "shake-hard .45s ease-in-out" : undefined }}>
                  {isPainted ? (
                    <>
                      <circle r={s.r} fill={s.fill} style={{ animation: "pop-in .35s ease both", transformBox: "fill-box", transformOrigin: "center" }} />
                      <circle r={s.r} fill="none" stroke={s.fill} strokeWidth="5" opacity="0.9" />
                    </>
                  ) : (
                    <>
                      <circle r={s.r} fill="rgba(255,255,255,0.24)" />
                      <circle r={s.r} fill="none" stroke={s.fill} strokeWidth="5" strokeDasharray="8 7" opacity="0.95" />
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* invisible drop targets over the spots */}
      {SPOTS.map((s) => (
        <div
          key={s.id}
          ref={(el) => {
            if (s.id === "top") topRef.current = el;
            else if (s.id === "left") leftRef.current = el;
            else brRef.current = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: `${(s.r * 2.2 / 900) * 96}%`, aspectRatio: "1 / 1", transform: "translate(-50%,-50%)" }}
          aria-hidden
        />
      ))}

      {/* shelf */}
      <div className="absolute" style={{ left: "18%", right: "18%", bottom: "17.5%", height: "3.2%", background: "#8D6E63", border: "4px solid #5D4037", borderRadius: 10, zIndex: 10 }} aria-hidden />

      {/* paint jars (draggable) */}
      {JARS.map((j) => {
        const drag = dragOf(j.color);
        return (
          <button
            key={j.color}
            ref={refOf(j.color)}
            {...drag.bind}
            className="absolute cursor-grab active:cursor-grabbing"
            style={{
              left: j.left,
              bottom: "20.5%",
              width: "11%",
              zIndex: drag.dragging ? 30 : 20,
              transform: `translate(${drag.x}px, ${drag.y}px)`,
              touchAction: "none",
              background: "transparent",
              border: "none",
              padding: 0,
              filter: hintPulse > 0 && !painted[j.color === "red" ? "top" : j.color === "blue" ? "left" : "bottomRight"] && !solved ? "drop-shadow(0 0 10px rgba(255,209,84,.7))" : undefined,
            }}
            aria-label={fa ? j.fa : j.en}
            disabled={solved || done}
          >
            <svg viewBox="0 0 80 100" className="block w-full" aria-hidden>
              <rect x="24" y="4" width="32" height="13" rx="5" fill="#90A4AE" stroke="#546E7A" strokeWidth="3" />
              <rect x="14" y="17" width="52" height="76" rx="15" fill={j.fill} stroke={j.dark} strokeWidth="4" />
              <line x1="21" y1="26" x2="21" y2="44" stroke="#FFFFFF" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
              <rect x="14" y="52" width="52" height="24" fill="#FFF7E8" stroke={j.dark} strokeWidth="3" opacity="0.95" />
              <circle cx="32" cy="61" r="3" fill="#26343B" />
              <circle cx="48" cy="61" r="3" fill="#26343B" />
              <path d="M 35 68 q 5 5 10 0" fill="none" stroke="#26343B" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </button>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "موجود فضایی رنگارنگ شد!" : "The alien is colorful again!"
            : paintedCount > 0
              ? fa ? `${paintedCount} لکه رنگ شد؛ قوطی‌های دیگر را هم بکش!` : `${paintedCount} spot painted; keep dragging the jars!`
              : fa ? "موجود فضایی رنگ خود را گم کرده؛ هر قوطی را روی لکهٔ هم‌رنگش بکش." : "The alien lost its colors; drag each jar onto the matching ringed spot."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "رنگ‌ها برگشت! 🎨" : "Colors restored! 🎨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#42A5F5", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
