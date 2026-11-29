"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 193 — Which Student Is Lying? DOCX: کدام دانش‌آموز دروغ       */
/* می‌گوید؟ / استنتاج. Three students at desks each make a claim:      */
/* Sayna "my pencil is on my desk" (pencil visible), Arman "my book is */
/* in my bag" (book peeking out), Reza "I never used the scissors"     */
/* (scissors + cut scraps on HIS desk = contradiction). Tap the liar.  */
/* ------------------------------------------------------------------ */

interface KidSpec {
  id: "a" | "b" | "c";
  body: string;
  hair: string;
  claimFa: string;
  claimEn: string;
}

const KIDS: KidSpec[] = [
  {
    id: "a",
    body: "#E15A74",
    hair: "#4A2E88",
    claimFa: "مدادم روی میزم است!",
    claimEn: "My pencil is on my desk!",
  },
  {
    id: "b",
    body: "#2BAE9C",
    hair: "#5B3A1E",
    claimFa: "کتابم توی کیف است!",
    claimEn: "My book is in my bag!",
  },
  {
    id: "c",
    body: "#F2A93B",
    hair: "#7A2830",
    claimFa: "من قیچی استفاده نکردم!",
    claimEn: "I never used the scissors!",
  },
];

function KidSvg({ body, hair, mood }: { body: string; hair: string; mood: "normal" | "sad" | "happy" }) {
  return (
    <svg viewBox="0 0 60 78" className="block w-full" aria-hidden>
      <rect x="26" y="58" width="8" height="16" rx="4" fill="#3B2E5A" opacity="0.18" />
      <rect x="15" y="40" width="30" height="30" rx="12" fill={body} stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="30" cy="20" r="14" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M16 16 Q18 4 30 4 Q42 4 44 16 Q37 9 30 9 Q23 9 16 16 Z" fill={hair} />
      {mood === "happy" ? (
        <>
          <path d="M22 19 Q25 15 28 19" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 19 Q35 15 38 19" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 25 Q30 31 36 25" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : mood === "sad" ? (
        <>
          <circle cx="24" cy="19" r="2.4" fill="#3B2E5A" />
          <circle cx="36" cy="19" r="2.4" fill="#3B2E5A" />
          <path d="M24 27 Q30 22 36 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24" cy="19" r="2.4" fill="#3B2E5A" />
          <circle cx="36" cy="19" r="2.4" fill="#3B2E5A" />
          <path d="M25 26 Q30 30 35 26" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      <circle cx="19" cy="24" r="3" fill="#F2A3A3" opacity="0.75" />
      <circle cx="41" cy="24" r="3" fill="#F2A3A3" opacity="0.75" />
    </svg>
  );
}

function DeskSvg({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 120 84" className="block w-full" aria-hidden>
      <rect x="4" y="26" width="112" height="14" rx="7" fill={tone} stroke="#3B2E5A" strokeWidth="3" />
      <rect x="16" y="40" width="10" height="40" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="94" y="40" width="10" height="40" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
    </svg>
  );
}

function PencilIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 12" className={`block ${className}`} aria-hidden>
      <rect x="1" y="2" width="20" height="8" rx="3" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="2" />
      <path d="M21 2 L28 6 L21 10 Z" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function ScissorsIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 26" className={`block ${className}`} aria-hidden>
      <path d="M6 4 L24 18 M6 22 L24 8" stroke="#7C8BA1" strokeWidth="4" strokeLinecap="round" />
      <circle cx="5" cy="3" r="4" fill="none" stroke="#E05A7E" strokeWidth="3" />
      <circle cx="5" cy="23" r="4" fill="none" stroke="#E05A7E" strokeWidth="3" />
    </svg>
  );
}

function BagIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 40" className={`block ${className}`} aria-hidden>
      <rect x="4" y="10" width="36" height="28" rx="9" fill="#2BAE9C" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M14 10 Q22 1 30 10" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <rect x="15" y="19" width="8" height="12" rx="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <rect x="26" y="19" width="8" height="12" rx="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
    </svg>
  );
}

function BookIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 26" className={`block ${className}`} aria-hidden>
      <rect x="2" y="3" width="30" height="20" rx="4" fill="#D95FA6" stroke="#3B2E5A" strokeWidth="2.6" />
      <path d="M17 4 v18" stroke="#3B2E5A" strokeWidth="2.2" />
      <path d="M6 9 h7 M6 13 h7 M21 9 h7 M21 13 h7" stroke="#F7D9EC" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ScrapIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 18" className={`block ${className}`} aria-hidden>
      <path d="M3 3 L15 5 L11 9 L16 14 L5 15 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function Level193({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [liarFound, setLiarFound] = useState(false);
  const [done, setDone] = useState(false);
  const [wrongPick, setWrongPick] = useState<"a" | "b" | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const pick = (id: KidSpec["id"]) => {
    if (solved || doneRef.current) return;
    if (id === "c") {
      doneRef.current = true;
      setLiarFound(true);
      sfx.unlock();
      onProgress(0.6);
      timers.current.push(setTimeout(() => sfx.chime(), 650));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1150));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1850)
      );
    } else {
      sfx.fail();
      setWrongPick(id);
      timers.current.push(setTimeout(() => setWrongPick(null), 700));
      onMistake(
        id === "a"
          ? { fa: "مداد روی میز سینا دیده می‌شود؛ حرفش درست است!", en: "Sayna's pencil is right there on her desk — she tells the truth!" }
          : { fa: "کتاب واقعاً داخل کیف آرمان است؛ حرفش درست است!", en: "Arman's book really is inside his bag — he tells the truth!" }
      );
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CFE8E4 100%)">
      {/* chalk rail decor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 top-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#3E6B5B" opacity="0.14" />
        <path d="M0 28 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.2" />
      </svg>

      {/* three students with desks + claims (compact so evidence stays visible) */}
      <div className="absolute inset-x-0 flex items-start justify-center gap-[3%]" style={{ top: "2%", padding: "0 3%" }}>
        {KIDS.map((k) => {
          const isLiar = k.id === "c";
          const mood = liarFound ? (isLiar ? "sad" : "happy") : "normal";
          return (
            <div key={k.id} className="relative flex flex-col items-center" style={{ width: "30%" }}>
              {/* speech bubble with the claim */}
              <div
                className="relative mb-[4%] w-full rounded-xl bg-white px-1.5 py-0.5 text-center"
                style={{ border: "2.5px solid #3B2E5A", animation: "pop-in .35s ease both" }}
              >
                <span className="block text-[9px] leading-tight font-bold text-[#3B2E5A] sm:text-[10px]">{fa ? k.claimFa : k.claimEn}</span>
                {liarFound && isLiar && (
                  <span className="absolute -top-2.5 -left-2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-white" style={{ background: "#E02B4E", border: "2px solid #3B2E5A", animation: "pop-in .3s .25s ease both" }}>
                    ✕
                  </span>
                )}
                {liarFound && !isLiar && (
                  <span className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-white" style={{ background: "#4CAF50", border: "2px solid #3B2E5A", animation: "pop-in .3s .25s ease both" }}>
                    ✓
                  </span>
                )}
                <svg viewBox="0 0 20 10" className="absolute -bottom-[8px] left-1/2 w-4 -translate-x-1/2" aria-hidden>
                  <path d="M2 0 L10 9 L18 0 Z" fill="#ffffff" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
                </svg>
              </div>

              {/* the student (tap target = the answer) */}
              <button
                onClick={() => pick(k.id)}
                disabled={solved}
                aria-label={fa ? (k.id === "c" ? "رضا" : k.id === "a" ? "سینا" : "آرمان") : k.id === "c" ? "Reza" : k.id === "a" ? "Sayna" : "Arman"}
                className="relative block w-[44%] cursor-pointer"
                style={{
                  animation: wrongPick === k.id ? "shake-hard .5s ease" : undefined,
                  filter: hintPulse > 0 && isLiar && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                }}
              >
                <KidSvg body={k.body} hair={k.hair} mood={mood} />
              </button>

              {/* desk with evidence items — overlaps the kid's lower half (click-transparent) */}
              <div className="relative -mt-[30%] w-full" style={{ zIndex: 5, pointerEvents: "none" }}>
                <DeskSvg tone={isLiar ? "#C98A5B" : "#A97142"} />
                {/* Sayna: pencil on desk (truth) */}
                {k.id === "a" && (
                  <div className="absolute" style={{ left: "36%", top: "-14%", width: "24%", pointerEvents: "none" }} aria-hidden>
                    <PencilIcon className="w-full" />
                  </div>
                )}
                {/* Arman: bag with book peeking (truth) */}
                {k.id === "b" && (
                  <div className="absolute" style={{ left: "32%", top: "-30%", width: "34%", pointerEvents: "none" }} aria-hidden>
                    <BagIcon className="w-full" />
                    <div className="absolute" style={{ left: "38%", top: "16%", width: "54%" }} aria-hidden>
                      <BookIcon className="w-full rotate-12" />
                    </div>
                  </div>
                )}
                {/* Reza: scissors + cut scraps (the contradiction) */}
                {k.id === "c" && (
                  <div className="absolute" style={{ left: "26%", top: "-34%", width: "48%", pointerEvents: "none" }} aria-hidden>
                    <ScissorsIcon className="w-full" />
                    <div className="absolute" style={{ right: "-10%", top: "30%", width: "42%" }} aria-hidden>
                      <ScrapIcon className="w-full -rotate-12" />
                    </div>
                    <div className="absolute" style={{ right: "22%", top: "62%", width: "30%" }} aria-hidden>
                      <ScrapIcon className="w-full rotate-45" />
                    </div>
                  </div>
                )}
                {liarFound && isLiar && (
                  <div className="absolute inset-x-0 -top-7 flex justify-center" style={{ animation: "pop-in .4s .3s ease both" }} aria-hidden>
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[8px] font-black text-[#E02B4E]" style={{ border: "2px solid #3B2E5A", whiteSpace: "nowrap" }}>
                      {fa ? "قیچی روی میز خودش!" : "scissors on HIS desk!"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "رضا دروغ می‌گفت! قیچی‌ها ردش دادند." : "Reza was lying — scissors gave him away!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "18%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
