"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 354 — The Little Dragon's Flame. DOCX: «اژدهای کوچک آتش تولید  */
/* نمی‌کند.» / راه‌حل: «غذای مخصوص اژدها را به او بده تا شعله کوچکی       */
/* ایجاد کند.» (تعامل) A daylight magic meadow. A small sad dragon      */
/* sits center-right with NO flame; an unlit torch stands beside it; a  */
/* cloth food sack with a sparkling trail rests in the bottom-left.     */
/* STEP 1: drag the sack (useDragMove) to the dragon's mouth (invisible */
/* target verified with overElement, pad 16): the dragon chews (mouth   */
/* animation + crumb particles + pop), the sack disappears, progress    */
/* 0.5. STEP 2: the eager dragon now responds to a TAP on its belly →   */
/* a small cute flame puffs out and lights the torch (torch flame +     */
/* hearts) → win (progress 1). Tapping the dragon before feeding =      */
/* mistake + dragon shake; dropping the sack elsewhere = gentle return  */
/* (no mistake). hintPulse targets the sack before feeding, then the    */
/* dragon. Differs from L351 (find + hand-off the wizard's wand):       */
/* feed-THEN-command sequence ending in a torch-lighting flame puff.    */
/* ------------------------------------------------------------------ */

const MOUTH = { x: 606, y: 262 }; /* dragon mouth (SVG coords) */
const TORCH = { x: 545, y: 292 }; /* torch bowl */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

const CRUMBS: Array<[number, number]> = [
  [-22, -6],
  [-2, -14],
  [18, -4],
  [-12, 6],
  [10, 10],
];

export default function Level354({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [fed, setFed] = useState(false);
  const [chewing, setChewing] = useState(false);
  const [crumbKey, setCrumbKey] = useState(0);
  const [puff, setPuff] = useState(false);
  const [torchLit, setTorchLit] = useState(false);
  const [hearts, setHearts] = useState(false);
  const [shakeDragon, setShakeDragon] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  const sackRef = useRef<HTMLDivElement | null>(null);
  const mouthRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlSack = hintPulse > 0 && !fed && !done && !solved;
  const hlDragon = hintPulse > 0 && fed && !done && !solved;

  /* STEP 2 — command tap on the (now fed) dragon */
  const tapDragon = () => {
    if (solved || doneRef.current) return;
    if (!fed) {
      if (Date.now() - lastWrongRef.current < 700) return;
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "اول غذای مخصوصش را بده!",
        en: "Feed it its special food first!",
      });
      setShakeDragon(true);
      timers.current.push(setTimeout(() => setShakeDragon(false), 500));
      return;
    }
    /* the flame puffs out and lights the torch → win */
    doneRef.current = true;
    setPuff(true);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(
      setTimeout(() => {
        setTorchLit(true);
        sfx.pop();
        onProgress(1);
      }, 480)
    );
    timers.current.push(setTimeout(() => setHearts(true), 800));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  /* STEP 1 — drag the food sack to the dragon's mouth */
  const dragSack = useDragMove((_, api) => {
    if (solved || doneRef.current || fed) {
      api.reset();
      return;
    }
    if (overElement(sackRef, mouthRef, 16)) {
      api.reset();
      setFed(true);
      setChewing(true);
      setCrumbKey((k) => k + 1);
      sfx.pop();
      onProgress(0.5);
      timers.current.push(setTimeout(() => setChewing(false), 1400));
      return;
    }
    /* dropped elsewhere → gentle return, no mistake */
    sfx.whoosh();
    api.reset();
  });

  return (
    <Scene bg="linear-gradient(180deg,#7EC8E3 0%,#A8D8B9 60%,#CDEBC9 100%)">
      {/* local keyframes for chewing + the flame puff (not in globals.css) */}
      <style>{`
        @keyframes l354-chew { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.25); } }
        @keyframes l354-puff { 0% { transform: translate(0px, 0px) scale(0.3); opacity: 0; } 20% { opacity: 1; } 55% { transform: translate(-34px, 16px) scale(0.8); opacity: 1; } 100% { transform: translate(-67px, 42px) scale(1.05); opacity: 1; } }
      `}</style>

      {/* magic sparkles */}
      {[
        { l: "6%", t: "10%" },
        { l: "26%", t: "6%" },
        { l: "44%", t: "12%" },
        { l: "86%", t: "8%" },
        { l: "93%", t: "26%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* sun with a cute face */}
          <g transform="translate(838 58)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="0" y1="-30" x2="0" y2="-40" stroke="#F9A825" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a})`} />
            ))}
            <circle r="23" fill="#FFE082" stroke="#F9A825" strokeWidth="5" />
            <circle cx="-8" cy="-2" r="3" fill="#795548" />
            <circle cx="8" cy="-2" r="3" fill="#795548" />
            <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#795548" strokeWidth="3.2" strokeLinecap="round" />
          </g>

          {/* meadow */}
          <ellipse cx="200" cy="360" rx="300" ry="55" fill="#BFDCA6" opacity="0.85" />
          <ellipse cx="720" cy="352" rx="320" ry="62" fill="#B2D89E" opacity="0.85" />
          <rect x="0" y="360" width="900" height="100" fill="#A5D6A7" />
          <path d="M 90 446 q 3 -10 6 0 M 96 446 q 3 -8 6 0 M 380 450 q 3 -10 6 0 M 386 450 q 3 -8 6 0 M 560 444 q 3 -10 6 0 M 850 446 q 3 -10 6 0" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" fill="none" />
          {[
            { x: 120, y: 424, petal: "#F48FB1", mid: "#FFF176" },
            { x: 300, y: 434, petal: "#FFF176", mid: "#F48FB1" },
            { x: 830, y: 428, petal: "#F8BBD0", mid: "#FFF176" },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <line x1="0" y1="0" x2="0" y2="-14" stroke="#7CB342" strokeWidth="3" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx="0" cy="-19" r="4.5" fill={f.petal} transform={`rotate(${a} 0 -14) translate(0 -5)`} />
              ))}
              <circle cx="0" cy="-19" r="3" fill={f.mid} />
            </g>
          ))}

          {/* ---------------- the unlit torch beside the dragon ---------------- */}
          <g>
            <line x1={TORCH.x} y1="402" x2={TORCH.x} y2={TORCH.y + 4} stroke="#8D6E63" strokeWidth="11" strokeLinecap="round" />
            <line x1={TORCH.x} y1="402" x2={TORCH.x} y2={TORCH.y + 4} stroke="#A1887F" strokeWidth="5" strokeLinecap="round" />
            <path d={`M ${TORCH.x - 17} ${TORCH.y + 6} L ${TORCH.x + 17} ${TORCH.y + 6} L ${TORCH.x + 11} ${TORCH.y - 14} L ${TORCH.x - 11} ${TORCH.y - 14} Z`} fill="#795548" stroke="#5D4037" strokeWidth="4" />
            {torchLit ? (
              <g style={{ animation: "pop-in .3s ease both" }}>
                <path d={`M ${TORCH.x} ${TORCH.y - 40} C ${TORCH.x + 13} ${TORCH.y - 22} ${TORCH.x + 15} ${TORCH.y - 10} ${TORCH.x} ${TORCH.y - 6} C ${TORCH.x - 15} ${TORCH.y - 10} ${TORCH.x - 13} ${TORCH.y - 22} ${TORCH.x} ${TORCH.y - 40} Z`} fill="#FFB74D" stroke="#F57C00" strokeWidth="3.5" style={{ animation: "breathe .8s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" }} />
                <path d={`M ${TORCH.x} ${TORCH.y - 24} C ${TORCH.x + 7} ${TORCH.y - 15} ${TORCH.x + 8} ${TORCH.y - 9} ${TORCH.x} ${TORCH.y - 6} C ${TORCH.x - 8} ${TORCH.y - 9} ${TORCH.x - 7} ${TORCH.y - 15} ${TORCH.x} ${TORCH.y - 24} Z`} fill="#FFE082" />
                <circle cx={TORCH.x} cy={TORCH.y - 12} r="20" fill="#FFE082" opacity="0.25" style={{ animation: "breathe 1.1s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" }} />
              </g>
            ) : (
              <circle cx={TORCH.x} cy={TORCH.y - 8} r="7" fill="#4E342E" />
            )}
          </g>

          {/* hearts once the torch is lit */}
          {hearts &&
            [
              [TORCH.x - 34, TORCH.y - 48],
              [TORCH.x + 30, TORCH.y - 52],
              [630, 190],
            ].map(([x, y], i) => (
              <g key={`h-${i}`} transform={`translate(${x} ${y})`}>
                <g style={{ animation: `float-up 1.5s ${i * 0.2}s ease-out forwards` }}>
                  <path d="M 0 5 C -1.5 -2 -12 -4 -12 4 C -12 9.5 -5 13 0 18 C 5 13 12 9.5 12 4 C 12 -4 1.5 -2 0 5 Z" fill="#F48FB1" stroke="#C24B78" strokeWidth="3" />
                </g>
              </g>
            ))}

          {/* ---------------- the little dragon ---------------- */}
          <g style={{ animation: shakeDragon ? "shake-hard .45s ease-in-out" : undefined, transformBox: "fill-box", transformOrigin: "center", filter: hlDragon ? "drop-shadow(0 0 12px #FFD154)" : torchLit ? "drop-shadow(0 0 14px #A5D6A7)" : undefined }}>
            {/* tail */}
            <path d="M 770 340 C 812 356 826 322 800 306 C 816 318 806 340 778 330" fill="#8BC98F" stroke="#4E9E63" strokeWidth="5" strokeLinejoin="round" />
            {/* back spikes */}
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M ${726 + i * 24} ${272 - i * 6} l 8 -18 l 8 18 Z`} fill="#FFB74D" stroke="#C98820" strokeWidth="3" />
            ))}
            {/* wings (flutter when eager) */}
            <g style={fed ? { animation: "wobble .9s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 100%" } : undefined}>
              <path d="M 726 268 C 758 216 800 214 812 246 C 786 244 760 262 748 286 Z" fill="#C8E6C0" stroke="#4E9E63" strokeWidth="5" strokeLinejoin="round" />
            </g>
            {/* body */}
            <ellipse cx="700" cy="332" rx="86" ry="58" fill="#8BC98F" stroke="#4E9E63" strokeWidth="6" />
            <ellipse cx="700" cy="344" rx="52" ry="36" fill="#D5EDCB" />
            {/* feet */}
            <ellipse cx="656" cy="390" rx="20" ry="10" fill="#6BAF72" stroke="#4E9E63" strokeWidth="4" />
            <ellipse cx="746" cy="390" rx="20" ry="10" fill="#6BAF72" stroke="#4E9E63" strokeWidth="4" />
            {/* head (faces the torch) */}
            <circle cx="648" cy="238" r="50" fill="#8BC98F" stroke="#4E9E63" strokeWidth="6" />
            {/* snout */}
            <ellipse cx="610" cy="252" rx="27" ry="19" fill="#D5EDCB" stroke="#4E9E63" strokeWidth="5" />
            <circle cx="602" cy="246" r="2.6" fill="#33513C" />
            <circle cx="616" cy="246" r="2.6" fill="#33513C" />
            {/* horns */}
            <path d="M 630 196 l -7 -18 l 14 8 Z" fill="#FFB74D" stroke="#C98820" strokeWidth="3" />
            <path d="M 662 192 l 0 -19 l 13 12 Z" fill="#FFB74D" stroke="#C98820" strokeWidth="3" />
            {/* eyes: sad before feeding, eager after */}
            {fed ? (
              <g>
                <circle cx="634" cy="222" r="10" fill="#fff" stroke="#33513C" strokeWidth="3" />
                <circle cx="664" cy="220" r="10" fill="#fff" stroke="#33513C" strokeWidth="3" />
                <circle cx="636" cy="224" r="4.6" fill="#26343B" />
                <circle cx="666" cy="222" r="4.6" fill="#26343B" />
                <circle cx="638" cy="220" r="1.6" fill="#fff" />
                <circle cx="668" cy="218" r="1.6" fill="#fff" />
              </g>
            ) : (
              <g>
                <circle cx="634" cy="222" r="9" fill="#fff" stroke="#33513C" strokeWidth="3" />
                <circle cx="664" cy="220" r="9" fill="#fff" stroke="#33513C" strokeWidth="3" />
                <circle cx="634" cy="226" r="4" fill="#26343B" />
                <circle cx="664" cy="224" r="4" fill="#26343B" />
                <path d="M 624 212 q 10 -7 20 -2 M 654 210 q 10 -5 20 0" fill="none" stroke="#33513C" strokeWidth="3.4" strokeLinecap="round" />
              </g>
            )}
            {/* cheeks */}
            <circle cx="624" cy="244" r="6" fill="#F8BBD0" opacity={fed ? 0.9 : 0.45} />
            <circle cx="672" cy="238" r="6" fill="#F8BBD0" opacity={fed ? 0.9 : 0.45} />
            {/* mouth: frown → happy open smile → chewing */}
            {chewing ? (
              <ellipse cx="606" cy="264" rx="12" ry="8" fill="#8D4E42" stroke="#33513C" strokeWidth="3" style={{ animation: "l354-chew .5s ease-in-out 3", transformBox: "fill-box", transformOrigin: "center" }} />
            ) : fed ? (
              <path d="M 596 262 q 12 12 24 2" fill="none" stroke="#33513C" strokeWidth="4.5" strokeLinecap="round" />
            ) : (
              <path d="M 596 266 q 12 -9 24 0" fill="none" stroke="#33513C" strokeWidth="4.5" strokeLinecap="round" />
            )}
            {/* crumb particles while chewing */}
            {chewing &&
              CRUMBS.map(([dx, dy], i) => (
                <circle key={`${crumbKey}-${i}`} cx={MOUTH.x + dx} cy={MOUTH.y + dy - 10} r="4" fill="#C98850" style={{ animation: `float-up .9s ${i * 0.08}s ease-out forwards`, transformBox: "fill-box", transformOrigin: "center" }} />
              ))}
            {/* puffing flame from the mouth toward the torch */}
            {puff && (
              <g transform={`translate(${MOUTH.x - 6} ${MOUTH.y - 14})`}>
                <g style={{ animation: "l354-puff .55s ease-out forwards", transformBox: "fill-box", transformOrigin: "center" }}>
                  <path d="M 0 -26 C 11 -12 13 -2 0 4 C -13 -2 -11 -12 0 -26 Z" fill="#FFB74D" stroke="#F57C00" strokeWidth="3.5" />
                  <path d="M 0 -14 C 6 -6 6 0 0 3 C -6 0 -6 -6 0 -14 Z" fill="#FFE082" />
                </g>
              </g>
            )}
          </g>

          {/* sparkling trail behind the sack's home spot */}
          {!fed &&
            [
              [26, 442],
              [52, 428],
              [78, 444],
            ].map(([x, y], i) => (
              <g key={`t-${i}`} transform={`translate(${x} ${y})`}>
                <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#FFE082" style={{ animation: `breathe ${1 + i * 0.25}s ease-in-out infinite`, transformBox: "fill-box", transformOrigin: "center" }} />
              </g>
            ))}
        </svg>
      </div>

      {/* invisible drop target at the dragon's mouth (+ dashed affordance while dragging) */}
      <div ref={mouthRef} className="pointer-events-none absolute" style={{ left: `${pctX(MOUTH.x)}%`, top: `${pctY(MOUTH.y)}%`, width: "11.5%", height: "14%", transform: "translate(-50%,-50%)" }} aria-hidden />
      {dragSack.dragging && !fed && (
        <div className="pointer-events-none absolute rounded-full" style={{ left: `${pctX(MOUTH.x)}%`, top: `${pctY(MOUTH.y)}%`, width: "11.5%", height: "14%", border: "3px dashed #2E7CB8", opacity: 0.75, transform: "translate(-50%,-50%)" }} aria-hidden />
      )}

      {/* the dragon tap target (belly / whole body) */}
      <button
        type="button"
        onClick={tapDragon}
        disabled={solved || done}
        className="absolute rounded-3xl"
        style={{
          left: "76.7%",
          top: "55.5%",
          width: "26%",
          height: "46%",
          transform: "translate(-50%,-50%)",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: solved || done ? "default" : "pointer",
        }}
        aria-label={fa ? (fed ? "اژدهای کوچکِ سیرشده؛ روی شکمش بزن" : "اژدهای کوچک گرسنه") : fed ? "well-fed little dragon; tap its belly" : "hungry little dragon"}
      />

      {/* the magic food sack (drag it to the mouth) */}
      {!fed && (
        <div
          ref={sackRef}
          {...(solved || done ? {} : dragSack.bind)}
          className="absolute"
          style={{
            left: "8%",
            top: "86%",
            width: "11%",
            minWidth: 52,
            aspectRatio: "1 / 1",
            transform: `translate(${dragSack.x}px, ${dragSack.y}px) translate(-50%, -50%)`,
            transition: dragSack.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            zIndex: dragSack.dragging ? 35 : 20,
          }}
        >
          <button
            type="button"
            aria-label={fa ? "کیسهٔ غذای جادویی اژدها" : "dragon's magic food sack"}
            disabled={solved || done}
            className="block h-full w-full rounded-full border-none bg-transparent p-0"
            style={{ cursor: dragSack.dragging ? "grabbing" : "grab", filter: hlSack ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          >
            <span className="block w-full" style={{ animation: "bob 2s ease-in-out infinite alternate" }}>
              <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
                <path d="M 40 22 C 22 22 12 40 14 56 C 15 68 26 74 40 74 C 54 74 65 68 66 56 C 68 40 58 22 40 22 Z" fill="#D9A66C" stroke="#A9713C" strokeWidth="5" />
                <path d="M 31 22 Q 40 12 49 22" fill="none" stroke="#A9713C" strokeWidth="5" strokeLinecap="round" />
                <path d="M 30 20 Q 40 26 50 20" fill="none" stroke="#8A5A2B" strokeWidth="6" strokeLinecap="round" />
                <path d="M 26 40 Q 40 34 54 40" fill="none" stroke="#B9854E" strokeWidth="4" strokeLinecap="round" />
                <circle cx="33" cy="50" r="3" fill="#8A5A2B" />
                <circle cx="47" cy="52" r="3" fill="#8A5A2B" />
                <path d="M 35 58 q 5 5 10 0" fill="none" stroke="#8A5A2B" strokeWidth="3" strokeLinecap="round" />
                <path d="M 63 18 L 65.4 24 L 71 26.5 L 65.4 29 L 63 35 L 60.6 29 L 55 26.5 L 60.6 24 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="2" />
                <path d="M 16 12 L 17.8 16.8 L 22 18.6 L 17.8 20.4 L 16 25 L 14.2 20.4 L 10 18.6 L 14.2 16.8 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.6" />
              </svg>
            </span>
          </button>
        </div>
      )}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%", pointerEvents: "none" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: torchLit ? "#7FCB8F" : "#2A3A55", color: torchLit ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa
            ? torchLit ? "مشعل روشن شد!" : fed ? "شکمش پر شد؛ حالا بزن تا فوت کند!" : "قدم ۱ از ۲: اژدها را سیر کن"
            : torchLit ? "The torch is lit!" : fed ? "Belly full; now tap it to puff!" : "Step 1 of 2: feed the dragon"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33513C]">
          {done
            ? fa ? "اژدهای کوچک شعله‌اش را پیدا کرد!" : "The little dragon found its flame!"
            : fed
              ? fa ? "حالا روی شکم اژدها بزن تا شعلهٔ کوچکی فوت کند." : "Now tap the dragon's belly so it puffs a little flame."
              : fa ? "کیسهٔ غذای جادویی را به دهان اژدها بکش." : "Drag the magic food sack to the dragon's mouth."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "شعلهٔ کوچک! 🔥" : "A little flame! 🔥"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFB74D", "#FFE082", "#7FCB8F", "#F48FB1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
