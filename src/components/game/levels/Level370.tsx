"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 370 — The Locked Spellbook. DOCX: «کتاب جادو قفل شده است.»    */
/* / راه‌حل: «سه نماد روی جلد را مطابق ترتیب نوشته‌شده در صفحه اول      */
/* تنظیم کن.» (ترتیب) A big closed spellbook (purple cover, gold trim, */
/* lock clasp at its right edge) lies on a wooden desk in a castle     */
/* study. The cover carries THREE empty circular sockets (faint        */
/* numbers 1/2/3); the top-right page corner peeks up with a curl.     */
/* Stage 1: tap the page corner → a first-page card flips open above   */
/* the book (pop-in, stays open) showing the ORDER eye → key → heart   */
/* with arrows (sfx.pop, onProgress(0.2)). Stage 2: three round tokens */
/* sit shuffled on a wooden tray below (heart, eye, key) and are       */
/* DRAGGED onto the sockets; judging is ORDER-BASED — socket 1 (left)  */
/* must get the eye first, then the key, then the heart. A wrong       */
/* socket or wrong-order token springs back to the tray + sfx.fail +   */
/* rate-limited mistake («اول ترتیب صفحهٔ اول را ببین...»); a correct   */
/* drop snaps into the socket (sfx.pop, socket ring turns green,       */
/* onProgress(0.2 + n*0.25)). After all 3: the clasp flips open, a     */
/* golden seam glows, the book lifts slightly and tiny runes float up  */
/* → win. hintPulse highlights the page corner, then the next required */
/* token + its socket. NOT L353's rotating dials: drag-to-socket       */
/* tokens + a page-peek reference.                                     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

type SymId = "eye" | "key" | "heart";
const ORDER: SymId[] = ["eye", "key", "heart"];
const SOCKETS = [
  { x: 365, y: 196 },
  { x: 450, y: 196 },
  { x: 535, y: 196 },
];

export default function Level370({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pageOpen, setPageOpen] = useState(false);
  const [placed, setPlaced] = useState(0);
  const [claspOpen, setClaspOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [runesOn, setRunesOn] = useState(false);
  const [puffSock, setPuffSock] = useState<{ i: number; t: number } | null>(null);
  const [done, setDone] = useState(false);
  const socketRefs = useRef<Array<HTMLDivElement | null>>([]);
  const eyeRef = useRef<HTMLDivElement | null>(null);
  const keyRef = useRef<HTMLDivElement | null>(null);
  const heartRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlCorner = hintPulse > 0 && !pageOpen && !done && !solved;
  const hlToken = (sym: SymId) => hintPulse > 0 && pageOpen && placed < 3 && ORDER[placed] === sym && !done && !solved;
  const hlSocket = (i: number) => hintPulse > 0 && pageOpen && placed < 3 && i === placed && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setClaspOpen(true);
    sfx.unlock();
    timers.current.push(
      setTimeout(() => {
        setBookOpen(true);
        sfx.pop();
      }, 500)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 660));
    timers.current.push(
      setTimeout(() => {
        setRunesOn(true);
        sfx.sparkle();
      }, 980)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1280));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1600)
    );
  }

  function openPage() {
    if (solved || doneRef.current || pageOpen) return;
    setPageOpen(true);
    sfx.pop();
    onProgress(0.2);
  }

  function dropTok(sym: SymId, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) {
    if (solved || doneRef.current || placed >= 3) {
      api.reset();
      return;
    }
    let hit = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(ref, socketRefs.current[i], 12)) {
        hit = i;
        break;
      }
    }
    api.reset(); // springs back to the tray with the springy transition
    if (hit === -1) {
      sfx.click();
      return;
    }
    if (hit !== placed || sym !== ORDER[placed]) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      setPuffSock({ i: hit, t: Date.now() });
      onMistake({
        fa: "اول ترتیب صفحهٔ اول را ببین؛ سپس نمادها را به همان ترتیب بگذار!",
        en: "Check the first page's order first, then place the symbols in that order!",
      });
      return;
    }
    const n = placed + 1;
    setPlaced(n);
    sfx.pop();
    if (n >= 3) {
      winSeq();
    } else {
      onProgress(0.2 + n * 0.25);
    }
  }

  const dragEye = useDragMove((_d, api) => dropTok("eye", eyeRef, api));
  const dragKey = useDragMove((_d, api) => dropTok("key", keyRef, api));
  const dragHeart = useDragMove((_d, api) => dropTok("heart", heartRef, api));

  return (
    <Scene bg="linear-gradient(180deg,#3A2C50 0%,#4A3A64 55%,#5A4A78 100%)">
      {/* floating dust motes */}
      {[
        { x: 180, y: 90 },
        { x: 300, y: 50 },
        { x: 640, y: 70 },
        { x: 800, y: 120 },
        { x: 100, y: 260 },
        { x: 720, y: 300 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.1%", opacity: 0.5, animation: `breathe ${1.4 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <circle cx="6" cy="6" r="3.6" fill="#FFE9A8" />
        </svg>
      ))}

      {/* castle study scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l370-seam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFB300" />
              <stop offset="50%" stopColor="#FFF3C4" />
              <stop offset="100%" stopColor="#FFB300" />
            </linearGradient>
          </defs>

          {/* stone wall + vine + torch */}
          <rect x="0" y="0" width="900" height="404" fill="#3E3458" />
          <g stroke="#332A4C" strokeWidth="3">
            {[70, 140, 210, 280, 350].map((y) => (
              <line key={y} x1="0" y1={y} x2="900" y2={y} />
            ))}
            {[60, 150, 240, 330, 420, 510, 600, 690, 780, 870].map((x, i) => (
              <line key={x} x1={x + (i % 2) * 45} y1={i % 2 ? 70 : 0} x2={x + (i % 2) * 45} y2={i % 2 ? 140 : 70} />
            ))}
            {[105, 195, 285, 375, 465, 555, 645, 735, 825].map((x, i) => (
              <line key={`v${x}`} x1={x + (i % 2) * 45} y1={i % 2 ? 140 : 70} x2={x + (i % 2) * 45} y2={i % 2 ? 210 : 140} />
            ))}
          </g>
          <g>
            <path d="M 70 30 Q 58 110 72 190 Q 62 270 76 350" stroke="#2E7D32" strokeWidth="6" fill="none" strokeLinecap="round" />
            <ellipse cx="60" cy="80" rx="14" ry="7" fill="#43A047" transform="rotate(-30 60 80)" />
            <ellipse cx="82" cy="140" rx="14" ry="7" fill="#43A047" transform="rotate(24 82 140)" />
            <ellipse cx="58" cy="210" rx="14" ry="7" fill="#43A047" transform="rotate(-24 58 210)" />
            <ellipse cx="86" cy="280" rx="14" ry="7" fill="#43A047" transform="rotate(30 86 280)" />
            <ellipse cx="66" cy="340" rx="13" ry="6.5" fill="#43A047" transform="rotate(-20 66 340)" />
          </g>
          <g transform="translate(845 170)">
            <circle r="42" fill="#FFB300" opacity="0.2" />
            <rect x="-6" y="4" width="12" height="30" rx="4" fill="#3E2E28" />
            <path d="M 0 4 Q 10 -10 0 -26 Q -10 -10 0 4 Z" fill="#FFB300" stroke="#EF6C00" strokeWidth="2.5" style={{ animation: "breathe .9s ease-in-out infinite" }} />
            <path d="M 0 -2 Q 5 4 0 10 Q -5 4 0 -2 Z" fill="#FFE082" />
          </g>
          {/* floor */}
          <rect x="0" y="404" width="900" height="56" fill="#463A66" />
          <rect x="0" y="404" width="900" height="6" fill="#3B3059" />

          {/* wooden desk */}
          <ellipse cx="450" cy="430" rx="330" ry="12" fill="#2E2545" opacity="0.7" />
          <rect x="165" y="352" width="26" height="68" rx="8" fill="#5D4037" />
          <rect x="709" y="352" width="26" height="68" rx="8" fill="#5D4037" />
          <rect x="150" y="270" width="600" height="82" rx="8" fill="#6D4C41" stroke="#5D4037" strokeWidth="5" />
          <rect x="180" y="288" width="240" height="48" rx="8" fill="none" stroke="#5D4037" strokeWidth="3" opacity="0.6" />
          <rect x="480" y="288" width="240" height="48" rx="8" fill="none" stroke="#5D4037" strokeWidth="3" opacity="0.6" />
          <rect x="130" y="240" width="640" height="30" rx="10" fill="#8A6D3B" stroke="#5D4037" strokeWidth="5" />

          {/* spellbook: page block first, then the (lift-able) cover */}
          <rect x="308" y="232" width="284" height="30" rx="6" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
          <line x1="318" y1="243" x2="582" y2="243" stroke="#D9C08A" strokeWidth="2" opacity="0.7" />
          <line x1="318" y1="251" x2="582" y2="251" stroke="#D9C08A" strokeWidth="2" opacity="0.7" />
          {/* golden seam revealed when the cover lifts */}
          <rect x="310" y="234" width="280" height="9" rx="4.5" fill="url(#l370-seam)" opacity={bookOpen ? 0.95 : 0} style={{ transition: "opacity .4s ease", filter: "drop-shadow(0 0 10px rgba(255,209,84,.9))" }} />
          <g style={{ transform: bookOpen ? "translateY(-12px)" : "translateY(0px)", transition: "transform .5s cubic-bezier(.3,1.2,.5,1)" }}>
            <path d="M 300 160 Q 300 148 312 148 L 588 148 Q 600 148 600 160 L 600 226 Q 600 238 588 238 L 312 238 Q 300 238 300 226 Z" fill="#7B1FA2" stroke="#4A148C" strokeWidth="6" />
            <rect x="312" y="158" width="276" height="70" rx="10" fill="none" stroke="#C9A227" strokeWidth="3" />
            <line x1="402" y1="165" x2="438" y2="165" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
            <line x1="462" y1="165" x2="498" y2="165" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
            {/* three sockets with faint numbers */}
            {SOCKETS.map((s, i) => (
              <g key={i}>
                <circle cx={s.x} cy={s.y} r="26" fill="#4A148C" stroke={placed > i ? "#7FCB8F" : "#C9A227"} strokeWidth="4" style={{ filter: hlSocket(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined, transition: "stroke .3s ease" }} />
                {placed <= i && (
                  <text x={s.x} y={s.y + 7} textAnchor="middle" fontSize="17" fontWeight="900" fill="#E1BEE7" opacity="0.5">
                    {i + 1}
                  </text>
                )}
                {placed > i && (
                  <g transform={`translate(${s.x} ${s.y}) scale(0.58)`} style={{ animation: "pop-in .35s ease both" }}>
                    {ORDER[i] === "eye" ? <EyeArt /> : ORDER[i] === "key" ? <KeyArt /> : <HeartArt />}
                  </g>
                )}
              </g>
            ))}
            {/* lock clasp (flips open on win) */}
            <g style={{ transformBox: "fill-box", transformOrigin: "0% 0%", transform: claspOpen ? "rotate(-55deg)" : "rotate(0deg)", transition: "transform .45s cubic-bezier(.3,1.3,.5,1)" }}>
              <rect x="600" y="180" width="36" height="40" rx="7" fill="#C9A227" stroke="#8A6D3B" strokeWidth="4" />
              <circle cx="618" cy="196" r="5" fill="#5D4037" />
              <rect x="615" y="196" width="6" height="11" rx="2" fill="#5D4037" />
            </g>
            <rect x="592" y="184" width="10" height="14" rx="4" fill="#8A6D3B" />
          </g>
          {/* peeking page corner (stage 1 tap target) */}
          <g style={{ filter: hlCorner ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <path d="M 556 148 L 600 148 L 600 104 Q 582 130 556 148 Z" fill="#FFF8E1" stroke="#D9C08A" strokeWidth="3" />
            <path d="M 588 120 Q 580 134 566 142" stroke="#D9C08A" strokeWidth="2.5" fill="none" />
            {!pageOpen && (
              <path d="M 610 110 l 2 5 5 0.7 -3.6 3.4 1 5 -4.4 -2.6 -4.4 2.6 1 -5 -3.6 -3.4 5 -0.7 Z" fill="#FFE082" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
            )}
          </g>
          {/* tiny runes float up from the seam after the book opens */}
          {runesOn &&
            [0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i} transform={`translate(${350 + i * 44} 246)`} style={{ animation: `float-up 1.4s ${i * 0.14}s ease-out infinite` }}>
                <circle r="7" fill="none" stroke="#FFE082" strokeWidth="2.5" />
                <path d="M -3 -3 L 3 3 M 3 -3 L -1 0" stroke="#FFE082" strokeWidth="2" strokeLinecap="round" />
              </g>
            ))}

          {/* wooden token tray below the desk */}
          <rect x="250" y="398" width="400" height="32" rx="10" fill="#8A6D3B" stroke="#5D4037" strokeWidth="5" />
          <line x1="262" y1="406" x2="638" y2="406" stroke="#5D4037" strokeWidth="3" opacity="0.5" />
        </svg>
      </div>

      {/* invisible socket drop zones */}
      {SOCKETS.map((s, i) => (
        <div
          key={i}
          ref={(el) => {
            socketRefs.current[i] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "9%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }}
          aria-hidden
        />
      ))}

      {/* first-page order card (flips open above the book) */}
      {pageOpen && (
        <div className="absolute" style={{ left: "50%", top: "5.5%", width: "36%", minWidth: 250, transform: "translateX(-50%)", zIndex: 30, background: "#FFF8E1", border: "4px solid #D9C08A", borderRadius: 18, boxShadow: "0 6px 14px rgba(0,0,0,.35)", animation: "pop-in .4s ease both" }}>
          <p className="mb-1 text-center text-[11px] font-black text-[#6D4C41]">{fa ? "ترتیب صفحهٔ اول" : "First page order"}</p>
          <div className="flex items-center justify-center gap-1 px-2 pb-2">
            {ORDER.map((sym, i) => (
              <React.Fragment key={sym}>
                {i > 0 && (
                  <svg viewBox="0 0 28 16" className="w-[9%]" aria-hidden>
                    <path d="M 2 8 H 22 M 16 2 L 23 8 L 16 14" stroke="#8A6D3B" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <div className="flex flex-col items-center" style={{ width: "22%" }}>
                  <svg viewBox="0 0 72 72" className="block w-full" aria-hidden>
                    <g transform="translate(36 38) scale(0.9)">{sym === "eye" ? <EyeArt /> : sym === "key" ? <KeyArt /> : <HeartArt />}</g>
                  </svg>
                  <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black" style={{ background: "#C9A227", color: "#4E342E" }}>
                    {i + 1}
                  </span>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* peeking page corner tap button */}
      <button
        type="button"
        aria-label={fa ? "گوشهٔ صفحهٔ اول" : "first page corner"}
        disabled={solved || done || pageOpen}
        onClick={openPage}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(580)}%`, top: `${pctY(126)}%`, width: "8.5%", aspectRatio: "1.1 / 1", transform: "translate(-50%, -50%)", zIndex: 18, cursor: pageOpen ? "default" : "pointer" }}
      />

      {/* wrong-drop puff at the socket */}
      {puffSock && (
        <div key={puffSock.t} className="pointer-events-none absolute" style={{ left: `${pctX(SOCKETS[puffSock.i].x)}%`, top: `${pctY(SOCKETS[puffSock.i].y)}%`, width: "8%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 28 }}>
          {[0, 1, 2].map((k) => (
            <svg key={k} viewBox="0 0 20 20" className="absolute" style={{ left: `${10 + k * 26}%`, top: `${8 + (k % 2) * 34}%`, width: "36%", animation: `float-up .6s ${k * 0.07}s ease-out both` }} aria-hidden>
              <circle cx="10" cy="10" r="8" fill="#CE93D8" opacity="0.75" />
            </svg>
          ))}
        </div>
      )}

      {/* draggable tokens on the tray (shuffled: heart, eye, key) */}
      {([
        { sym: "heart" as SymId, left: "31.5%", fa: "نشان قلب", en: "heart token", drag: dragHeart, refEl: heartRef },
        { sym: "eye" as SymId, left: "44.5%", fa: "نشان چشم", en: "eye token", drag: dragEye, refEl: eyeRef },
        { sym: "key" as SymId, left: "57.5%", fa: "نشان کلید", en: "key token", drag: dragKey, refEl: keyRef },
      ]).map(({ sym, left, fa: faLabel, en, drag, refEl }) => {
        if (ORDER.indexOf(sym) < placed) return null;
        return (
          <div
            key={sym}
            ref={refEl}
            {...(solved || done ? {} : drag.bind)}
            className="absolute"
            style={{
              left,
              bottom: "26.5%",
              width: "9%",
              minWidth: 52,
              zIndex: drag.dragging ? 35 : 20,
              transform: `translate(${drag.x}px, ${drag.y}px)`,
              transition: drag.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            }}
          >
            <button type="button" aria-label={fa ? faLabel : en} disabled={solved || done} className="block w-full rounded-full border-none bg-transparent p-0" style={{ cursor: drag.dragging ? "grabbing" : "grab", filter: hlToken(sym) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
              <svg viewBox="0 0 72 72" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
                <g transform="translate(36 38) scale(0.9)">{sym === "eye" ? <EyeArt /> : sym === "key" ? <KeyArt /> : <HeartArt />}</g>
              </svg>
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={CAPTION_STYLE}>
          {done
            ? fa ? "کتاب جادو باز شد! 📖✨" : "The spellbook unlocked! 📖✨"
            : !pageOpen
              ? fa ? "کتاب جادو قفل‌شده است؛ گوشهٔ صفحهٔ اول را لمس کن تا ترتیب را ببینی!" : "The spellbook is locked; tap the page corner to peek at the order!"
              : placed === 0
                ? fa ? "توکن‌ها را به ترتیب بکش: اول چشم، بعد کلید، بعد قلب!" : "Drag the tokens in order: eye first, then key, then heart!"
                : placed === 1
                  ? fa ? "عالی! حالا کلید را جای دوم بگذار." : "Great! Now the key goes in the second spot."
                  : fa ? "آخرین نماد: قلب را جای سوم بگذار!" : "Last one: the heart goes in the third spot!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "طلسم باز شد! 📖✨" : "Spellbook unlocked! 📖✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B39DDB", "#FFD154", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function EyeArt() {
  return (
    <g>
      <circle r="26" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="4" />
      <circle cx="0" cy="2" r="12" fill="#26A69A" stroke="#00796B" strokeWidth="3" />
      <circle cx="0" cy="2" r="5.5" fill="#263238" />
      <circle cx="-5" cy="-3" r="3" fill="#FFFFFF" />
      <path d="M -26 -6 Q -18 -14 -8 -16 M 26 -6 Q 18 -14 8 -16" stroke="#5D4037" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function KeyArt() {
  return (
    <g>
      <circle cx="0" cy="-12" r="12" fill="none" stroke="#C9A227" strokeWidth="7" />
      <circle cx="0" cy="-12" r="12" fill="none" stroke="#8A6D3B" strokeWidth="2" />
      <line x1="0" y1="0" x2="0" y2="24" stroke="#C9A227" strokeWidth="7" strokeLinecap="round" />
      <line x1="0" y1="14" x2="9" y2="14" stroke="#C9A227" strokeWidth="6" strokeLinecap="round" />
      <line x1="0" y1="22" x2="7" y2="22" stroke="#C9A227" strokeWidth="6" strokeLinecap="round" />
      <circle cx="0" cy="-12" r="3.5" fill="#FFF3C4" />
    </g>
  );
}

function HeartArt() {
  return (
    <g>
      <path d="M 0 24 Q -26 6 -26 -8 Q -26 -24 -12 -24 Q -4 -24 0 -14 Q 4 -24 12 -24 Q 26 -24 26 -8 Q 26 6 0 24 Z" fill="#EF5350" stroke="#C62828" strokeWidth="4" />
      <path d="M -14 -14 Q -18 -10 -17 -4" stroke="#FFCDD2" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
}
