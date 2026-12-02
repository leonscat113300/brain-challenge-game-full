"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 200 — The School's Secret Door (MILESTONE). DOCX: سه نشانه    */
/* را پیدا کن: عدد روی تخته، کتاب روی قفسه و کلید زیر میز؛ رمز را با   */
/* ترتیب نشانه‌ها وارد کن / چندمرحله‌ای. Clues in order: board → 4,    */
/* shelf book → 2, key under the desk → 9. Set the three door dials   */
/* to 4-2-9 and press the handle. Gold milestone celebration.          */
/* ------------------------------------------------------------------ */

const CODE = [4, 2, 9];

function BoardSvg({ revealed }: { revealed: boolean }) {
  return (
    <svg viewBox="0 0 150 100" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="144" height="94" rx="10" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.2" />
      <rect x="11" y="11" width="128" height="78" rx="7" fill="#3E6B5B" stroke="#2C4A3E" strokeWidth="2.8" />
      {revealed ? (
        <>
          <text x="75" y="62" textAnchor="middle" fontSize="40" fontWeight="900" fill="#FAFAFA">
            ۴
          </text>
          <path d="M30 78 h90" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
        </>
      ) : (
        <>
          <path d="M24 30 h60 M24 44 h84 M24 58 h48" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
          <text x="112" y="40" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FAFAFA" opacity="0.85">
            ؟
          </text>
        </>
      )}
    </svg>
  );
}

function ShelfBookSvg({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 90 60" className="block w-full" aria-hidden>
      <path d="M8 12 Q25 4 42 12 L42 54 Q25 46 8 54 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M82 12 Q65 4 48 12 L48 54 Q65 46 82 54 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
      <text x="25" y="38" textAnchor="middle" fontSize="24" fontWeight="900" fill="#E02B4E">
        ۲
      </text>
      <path d="M60 22 h14 M60 30 h14 M60 38 h10" stroke="#C9C3D8" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 70 56" className="block w-full" aria-hidden>
      <rect x="6" y="6" width="58" height="46" rx="6" fill="#D95FA6" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="12" y="12" width="46" height="10" rx="4" fill="#F7D9EC" />
      <rect x="12" y="28" width="30" height="8" rx="4" fill="#F7D9EC" opacity="0.7" />
    </svg>
  );
}

function KeySvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 80 44" className={`block ${className}`} style={style} aria-hidden>
      <circle cx="16" cy="22" r="12" fill="none" stroke="#FFD154" strokeWidth="6" />
      <path d="M28 22 h44" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" />
      <path d="M58 22 v12 M66 22 v10" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" />
      <circle cx="16" cy="22" r="4.5" fill="#3B2E5A" />
      <rect x="46" y="2" width="26" height="15" rx="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
      <text x="59" y="13.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#3B2E5A">
        ۹
      </text>
    </svg>
  );
}

export default function Level200({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [boardSeen, setBoardSeen] = useState(false);
  const [bookSeen, setBookSeen] = useState(false);
  const [keySeen, setKeySeen] = useState(false);
  const [dials, setDials] = useState([0, 0, 0]);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [dialShake, setDialShake] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const clues = boardSeen && bookSeen && keySeen;

  const seeBoard = () => {
    if (solved || doneRef.current || boardSeen) return;
    setBoardSeen(true);
    sfx.tick();
    onProgress(0.2);
  };
  const seeBook = () => {
    if (solved || doneRef.current || bookSeen) return;
    setBookSeen(true);
    sfx.pop();
    onProgress(0.4);
  };
  const seeDesk = () => {
    if (solved || doneRef.current || keySeen) return;
    setKeySeen(true);
    sfx.unlock();
    onProgress(0.6);
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
  };

  const cycleDial = (i: number) => {
    if (solved || doneRef.current || doorOpen) return;
    setDials((d) => {
      const next = [...d];
      next[i] = (next[i] + 1) % 10;
      sfx.tick();
      return next;
    });
  };

  const pressHandle = () => {
    if (solved || doneRef.current || doorOpen) return;
    if (dials[0] === CODE[0] && dials[1] === CODE[1] && dials[2] === CODE[2]) {
      doneRef.current = true;
      setDoorOpen(true);
      sfx.unlock();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.chime(), 650));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1150));
      timers.current.push(setTimeout(() => sfx.cheer(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2300)
      );
    } else {
      sfx.fail();
      setDialShake(true);
      timers.current.push(setTimeout(() => setDialShake(false), 600));
      onMistake(
        clues
          ? { fa: "چرخ‌ها را به ترتیب نشانه‌ها تنظیم کن: تخته، کتاب، کلید.", en: "Set the dials in clue order: board, book, key." }
          : { fa: "اول سه نشانه را پیدا کن: تخته، قفسه و زیر میز!", en: "First find the three clues: the board, the shelf, under the desk!" }
      );
    }
  };

  const dialChar = (v: number) => num(v, lang);

  return (
    <Scene bg="linear-gradient(180deg,#F2E4F5 0%,#E4D3EA 100%)">
      {/* board clue (left) */}
      <button onClick={seeBoard} disabled={solved || boardSeen} aria-label={fa ? "تختهٔ کلاس" : "classroom board"} className="absolute block w-[30%] cursor-pointer" style={{ left: "3%", top: "6%", filter: !boardSeen && hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
        <BoardSvg revealed={boardSeen} />
      </button>

      {/* shelf clue (top-center, clear of the door) */}
      <div className="absolute" style={{ left: "34%", top: "4%", width: "25%" }}>
        <svg viewBox="0 0 120 110" className="block w-full" aria-hidden>
          <rect x="4" y="88" width="112" height="14" rx="7" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="4" y="46" width="112" height="12" rx="6" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="8" y="4" width="104" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="100" y="14" width="10" height="74" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="10" y="14" width="10" height="74" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
        </svg>
        <button onClick={seeBook} disabled={solved || bookSeen} aria-label={fa ? "کتاب روی قفسه" : "shelf book"} className="absolute block cursor-pointer" style={{ left: "18%", top: "8%", width: "56%", filter: bookSeen ? undefined : hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <ShelfBookSvg open={bookSeen} />
        </button>
        {bookSeen && (
          <span className="absolute right-0 top-0 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", animation: "pop-in .3s ease both" }} aria-hidden>
            {fa ? "کتاب باز شد!" : "opened!"}
          </span>
        )}
      </div>

      {/* desk clue (bottom-left) — tap desk, then key pops out */}
      <div className="absolute" style={{ left: "6%", bottom: "7%", width: "26%" }}>
        <button onClick={seeDesk} disabled={solved || keySeen} aria-label={fa ? "زیر میز" : "under the desk"} className="relative block w-full cursor-pointer">
          <svg viewBox="0 0 130 78" className="block w-full" aria-hidden>
            <rect x="4" y="8" width="122" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="14" y="22" width="11" height="52" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="105" y="22" width="11" height="52" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="30" y="34" width="70" height="34" rx="6" fill="#5C4632" opacity="0.4" />
          </svg>
          {!keySeen && (
            <span className="absolute left-1/2 top-1 -translate-x-1/2 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
              {fa ? "زیرش را نگاه کن!" : "peek under!"}
            </span>
          )}
        </button>
        {keySeen && (
          <div className="absolute" style={{ left: "10%", bottom: "-30%", width: "80%", animation: "pop-in .45s .1s ease both" }} aria-hidden>
            <KeySvg className="w-full" style={{ animation: "bob 2s ease-in-out infinite" }} />
          </div>
        )}
      </div>

      {/* the secret door with 3 dials */}
      <div className="absolute" style={{ right: "4%", bottom: "9%", width: "32%" }}>
        <button onClick={pressHandle} disabled={solved || doorOpen} aria-label={fa ? "دستگیرهٔ در مخفی" : "secret door handle"} className="relative block w-full cursor-pointer">
          <svg viewBox="0 0 150 210" className="block w-full" aria-hidden>
            <rect x="2" y="2" width="146" height="206" rx="12" fill="#7B1FA2" stroke="#3B2E5A" strokeWidth="3.6" />
            <g style={{ transform: doorOpen ? "rotateY(70deg)" : undefined, transformOrigin: "14px 105px", transition: "transform .9s cubic-bezier(.5,0,.3,1)" }}>
              <rect x="10" y="10" width="130" height="190" rx="9" fill="#9C4DD3" stroke="#3B2E5A" strokeWidth="3" />
              {/* dials panel */}
              <rect x="28" y="30" width="94" height="54" rx="12" fill="#3B2E5A" />
              <rect x="36" y="38" width="24" height="38" rx="7" fill={dials[0] === CODE[0] ? "#4CAF50" : "#FAFAFA"} stroke="#2C2C4A" strokeWidth="2" />
              <rect x="63" y="38" width="24" height="38" rx="7" fill={dials[1] === CODE[1] ? "#4CAF50" : "#FAFAFA"} stroke="#2C2C4A" strokeWidth="2" />
              <rect x="90" y="38" width="24" height="38" rx="7" fill={dials[2] === CODE[2] ? "#4CAF50" : "#FAFAFA"} stroke="#2C2C4A" strokeWidth="2" />
              <text x="48" y="64" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
                {dialChar(dials[0])}
              </text>
              <text x="75" y="64" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
                {dialChar(dials[1])}
              </text>
              <text x="102" y="64" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
                {dialChar(dials[2])}
              </text>
              {/* handle */}
              <circle cx="112" cy="150" r="10" fill={clues ? "#FFD154" : "#C98A5B"} stroke="#3B2E5A" strokeWidth="3" />
              <path d="M112 150 h14" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              {/* little door window */}
              <rect x="38" y="108" width="52" height="64" rx="9" fill={doorOpen ? "#FFF7D6" : "#5E35B1"} stroke="#3B2E5A" strokeWidth="2.6" opacity={doorOpen ? 0.9 : 0.85} />
              {doorOpen && (
                <text x="64" y="146" textAnchor="middle" fontSize="15" fontWeight="900" fill="#3B2E5A">
                  {fa ? "۲۰۰" : "200"}
                </text>
              )}
            </g>
            {doorOpen && <rect x="0" y="0" width="150" height="210" rx="12" fill="#FFF7D6" opacity="0.4" />}
          </svg>
          {dialShake && (
            <div className="absolute inset-0" style={{ animation: "shake-hard .5s ease" }} aria-hidden />
          )}
        </button>
        {/* dial tap targets aligned over the three dial windows */}
        {!doorOpen && (
          <div className="absolute flex" style={{ left: "24%", top: "18.1%", width: "52%", height: "18.1%" }}>
            <button onClick={() => cycleDial(0)} disabled={solved || doorOpen} aria-label={fa ? "چرخ اول" : "dial one"} className="flex-1 cursor-pointer opacity-0" />
            <button onClick={() => cycleDial(1)} disabled={solved || doorOpen} aria-label={fa ? "چرخ دوم" : "dial two"} className="flex-1 cursor-pointer opacity-0" />
            <button onClick={() => cycleDial(2)} disabled={solved || doorOpen} aria-label={fa ? "چرخ سوم" : "dial three"} className="flex-1 cursor-pointer opacity-0" />
          </div>
        )}
        {/* clue checklist */}
        <div className="mt-1 flex justify-center gap-1" aria-hidden>
          {[
            { ok: boardSeen, fa: "تخته", en: "board" },
            { ok: bookSeen, fa: "کتاب", en: "book" },
            { ok: keySeen, fa: "کلید", en: "key" },
          ].map((c, i) => (
            <span
              key={i}
              className="rounded-full px-1.5 py-0.5 text-[9px] font-black"
              style={{
                background: c.ok ? "#4CAF50" : "#ffffff",
                color: c.ok ? "#fff" : "#3B2E5A",
                border: "2px solid #3B2E5A",
                whiteSpace: "nowrap",
              }}
            >
              {c.ok ? "✓" : "?"} {fa ? c.fa : c.en}
            </span>
          ))}
        </div>
      </div>

      {/* milestone badge */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "3%" }} aria-hidden>
        <span className="w-fit rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFD154", color: "#3B2E5A", border: "3px solid #3B2E5A", whiteSpace: "nowrap" }}>
          {fa ? "معمای شمارهٔ ۲۰۰!" : "Puzzle No. 200!"}
        </span>
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration: gold milestone confetti */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "9%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "در مخفی باز شد — مرحلهٔ ۲۰۰ تمام!" : "Secret door open — level 200 cleared!"}</span>
          </div>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${12 + i * 15}%`, top: "14%", animation: `confetti-fall 1.7s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FF6B81", "#1EC8CF", "#8BC34A", "#9C4DD3", "#E8A20C"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
