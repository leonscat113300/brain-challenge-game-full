"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 187 — Find the Answer in the Book. DOCX: دانش‌آموز می‌خواهد    */
/* جواب را از روی کتاب پیدا کند / کتاب را باز کن و صفحه‌ای را انتخاب    */
/* کن که تصویر سؤال در آن وجود دارد. The exam question shows apples    */
/* (۳ + ۲). Tap the closed book: it opens into four page thumbnails    */
/* (apple, fish, kite, ball). Tap the apple page to win; the other     */
/* pages are mistakes.                                                 */
/* ------------------------------------------------------------------ */

type PageKind = "apple" | "fish" | "kite" | "ball";

const PAGES: { kind: PageKind; color: string }[] = [
  { kind: "fish", color: "#1EC8CF" },
  { kind: "apple", color: "#FF6B81" },
  { kind: "ball", color: "#FFD154" },
  { kind: "kite", color: "#8BC34A" },
];

function PageIcon({ kind }: { kind: PageKind }) {
  if (kind === "apple") {
    return (
      <svg viewBox="0 0 40 40" className="block w-3/4" aria-hidden>
        <circle cx="20" cy="24" r="12" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
        <path d="M20 12 q1 -5 6 -6" fill="none" stroke="#8C5A2B" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20 10 q6 -4 10 0 q-5 4 -10 0" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === "fish") {
    return (
      <svg viewBox="0 0 40 40" className="block w-3/4" aria-hidden>
        <ellipse cx="17" cy="20" rx="12" ry="7" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.4" />
        <path d="M29 20 l8 -6 v12 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="12" cy="18" r="1.8" fill="#3B2E5A" />
      </svg>
    );
  }
  if (kind === "kite") {
    return (
      <svg viewBox="0 0 40 40" className="block w-3/4" aria-hidden>
        <path d="M20 4 L32 18 L20 32 L8 18 Z" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M20 32 q-4 6 2 8" fill="none" stroke="#3B2E5A" strokeWidth="2" />
        <path d="M8 18 h24 M20 4 v28" stroke="#3B2E5A" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="block w-3/4" aria-hidden>
      <circle cx="20" cy="20" r="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
      <path d="M9 14 Q20 21 31 14 M9 26 Q20 19 31 26" stroke="#E8A81C" strokeWidth="2.2" fill="none" />
    </svg>
  );
}

export default function Level187({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<PageKind | null>(null);
  const [shake, setShake] = useState<PageKind | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const openBook = () => {
    if (solved || doneRef.current || open) return;
    setOpen(true);
    sfx.unlock();
    onProgress(0.45);
  };
  const pickPage = (kind: PageKind) => {
    if (solved || doneRef.current || !open) return;
    if (kind === "apple") {
      doneRef.current = true;
      setPicked("apple");
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.sparkle(), 550));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else {
      sfx.pop();
      setShake(kind);
      timers.current.push(setTimeout(() => setShake(null), 450));
      onMistake(fa ? { fa: "تصویر سؤال این صفحه نیست!", en: "The question's picture is not on this page!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F3E2C0 100%)">
      {/* exam question card with the apple picture */}
      <div className="absolute card-chunky bg-white px-3 py-2" style={{ left: "6%", top: "5%", width: "40%" }}>
        <p className="text-center text-sm font-black text-[#3B2E5A]" dir="ltr">
          ۳ + ۲ = ؟
        </p>
        <svg viewBox="0 0 90 34" className="mx-auto mt-1 block w-3/4" aria-hidden>
          {[14, 38, 62].map((x) => (
            <g key={x} transform={`translate(${x} 8)`}>
              <circle cx="8" cy="14" r="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
              <path d="M8 6 q1 -4 4 -5" fill="none" stroke="#8C5A2B" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
          <text x="76" y="20" fontSize="12" fontWeight="900" fill="#3B2E5A">
            +۲
          </text>
        </svg>
      </div>

      {/* book: closed then open with pages */}
      {!open ? (
        <button
          onClick={openBook}
          disabled={solved}
          aria-label={fa ? "کتاب بسته" : "closed book"}
          className="absolute cursor-pointer"
          style={{ left: "50%", top: "36%", width: "34%", transform: "translateX(-50%)", animation: "breathe 2s ease-in-out infinite", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 90 70" className="block w-full drop-shadow-[0_4px_0_rgba(59,46,90,0.3)]" aria-hidden>
            <rect x="6" y="8" width="78" height="56" rx="9" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.2" />
            <rect x="12" y="8" width="7" height="56" fill="#C9712F" stroke="#3B2E5A" strokeWidth="2.4" />
            <path d="M30 34 h30 M30 44 h22" stroke="#FAFAFA" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="text-[10px] font-bold text-[#6B6584]">{fa ? "" : ""}</span>
        </button>
      ) : (
        <div className="absolute" style={{ inset: "10% 6% 8% 6%" }} dir="ltr">
          {/* open book spread */}
          <svg viewBox="0 0 200 90" className="absolute inset-x-0 block w-full" style={{ bottom: "-4%" }} aria-hidden>
            <path d="M10 78 Q55 60 100 74 Q145 60 190 78 L190 30 Q145 14 100 30 Q55 14 10 30 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
            <path d="M100 30 v44" stroke="#3B2E5A" strokeWidth="2.4" />
          </svg>
          {/* four page cards — centered as a group, set slightly lower */}
          <div className="absolute grid grid-cols-4 gap-1.5" style={{ left: "50%", top: "12%", width: "72%", transform: "translateX(-50%)" }}>
            {PAGES.map((p) => {
              const dim = done && picked !== p.kind;
              return (
                <button
                  key={p.kind}
                  onClick={() => pickPage(p.kind)}
                  disabled={solved}
                  aria-label={fa ? `صفحهٔ ${p.kind === "apple" ? "سیب" : p.kind === "fish" ? "ماهی" : p.kind === "kite" ? "بادبادک" : "توپ"}` : `${p.kind} page`}
                  className="card-chunky grid aspect-square place-items-center bg-white p-1 transition-all duration-300"
                  style={{
                    opacity: dim ? 0.25 : 1,
                    transform: picked === p.kind ? "scale(1.14)" : undefined,
                    animation: shake === p.kind ? "shake-hard .4s ease-in-out" : undefined,
                    filter: hintPulse > 0 && !solved && p.kind === "apple" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                  }}
                >
                  <PageIcon kind={p.kind} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "صفحهٔ سیب‌ها پیدا شد؛ جواب: ۵!" : "Found the apple page — answer: 5!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
