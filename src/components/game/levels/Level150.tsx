"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 150 — Find the Forest Boss! The lion hides behind a bush.    */
/* Three clues wait to be tapped in any order: the giant paw print    */
/* on the ground, the golden crown on the stump and the maned lion    */
/* shadow on the boulder. After all three, the bush shakes open and   */
/* the lion steps out; tap him to win.                                */
/* DOCX: سه نشانه را پیدا کن: ردپای بزرگ، تاج و سایه شیر؛ سپس شیر را  */
/* انتخاب کن.                                                         */
/* ------------------------------------------------------------------ */

function PawPrintSvg() {
  return (
    <svg viewBox="0 0 90 80" className="block h-full w-full" aria-hidden>
      <ellipse cx="45" cy="52" rx="24" ry="18" fill="#C9A468" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="26" cy="30" rx="9" ry="12" fill="#C9A468" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="45" cy="24" rx="9" ry="12" fill="#C9A468" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="63" cy="30" rx="9" ry="12" fill="#C9A468" stroke="#3B2E5A" strokeWidth="3.6" />
    </svg>
  );
}

function StumpSvg({ crownTaken }: { crownTaken: boolean }) {
  return (
    <svg viewBox="0 0 100 90" className="block h-full w-full" aria-hidden>
      <rect x="24" y="40" width="52" height="42" rx="8" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="4.2" />
      <ellipse cx="50" cy="40" rx="26" ry="10" fill="#E3C79A" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="50" cy="40" rx="16" ry="6" fill="none" stroke="#8C5A2B" strokeWidth="3" />
      {!crownTaken && (
        <g>
          <path d="M32 30 L38 16 L48 26 L58 14 L64 28 L72 22 L70 34 Q50 40 34 34 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          <circle cx="50" cy="30" r="3.4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}

function BoulderSvg({ shadowFound }: { shadowFound: boolean }) {
  return (
    <svg viewBox="0 0 150 100" className="block h-full w-full" aria-hidden>
      <path d="M12 92 Q4 56 30 38 Q56 20 92 30 Q136 42 138 92 Z" fill="#B9BCC9" stroke="#3B2E5A" strokeWidth="4.4" />
      <path d="M40 40 Q60 30 88 40" fill="none" stroke="#DDD8EA" strokeWidth="4" strokeLinecap="round" />
      {/* maned lion shadow */}
      <g opacity={shadowFound ? 0.55 : 0.4}>
        <circle cx="86" cy="60" r="20" fill="#5A5570" />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
          <ellipse key={a} cx="86" cy="60" rx="27" ry="8" fill="#5A5570" transform={`rotate(${a} 86 60)`} opacity="0.85" />
        ))}
        <circle cx="86" cy="60" r="11" fill="#7A7490" />
      </g>
    </svg>
  );
}

function BushSvg({ shaking }: { shaking: boolean }) {
  return (
    <svg viewBox="0 0 130 110" className="block h-full w-full" aria-hidden style={{ animation: shaking ? "shake-hard .5s ease-in-out" : undefined }}>
      {/* peeking ears + tail */}
      <ellipse cx="52" cy="26" rx="10" ry="12" fill="#E8B87E" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="78" cy="26" rx="10" ry="12" fill="#E8B87E" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M104 54 Q120 44 118 32" fill="none" stroke="#C98A5B" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="118" cy="30" rx="7" ry="10" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="65" cy="72" rx="56" ry="34" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4.4" />
      <ellipse cx="40" cy="62" rx="26" ry="18" fill="#58B85C" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="90" cy="66" rx="24" ry="16" fill="#58B85C" stroke="#3B2E5A" strokeWidth="3.6" />
    </svg>
  );
}

function LionSvg({ crown, happy }: { crown: boolean; happy: boolean }) {
  return (
    <svg viewBox="0 0 150 130" className="block h-full w-full" aria-hidden>
      {/* mane */}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
        <ellipse key={a} cx="70" cy="62" rx="52" ry="15" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" transform={`rotate(${a} 70 62)`} />
      ))}
      <circle cx="70" cy="62" r="38" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.4" />
      <circle cx="58" cy="54" r="5" fill="#3B2E5A" />
      <circle cx="82" cy="54" r="5" fill="#3B2E5A" />
      <circle cx="52" cy="48" r="6" fill="#FAFAFA" />
      <circle cx="88" cy="48" r="6" fill="#FAFAFA" />
      <circle cx="58" cy="54" r="4.4" fill="#3B2E5A" />
      <circle cx="82" cy="54" r="4.4" fill="#3B2E5A" />
      {happy ? (
        <path d="M58 74 Q70 84 82 74" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      ) : (
        <path d="M62 74 Q70 78 78 74" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      )}
      <circle cx="46" cy="68" r="6" fill="#FF9FB2" opacity="0.85" />
      <circle cx="94" cy="68" r="6" fill="#FF9FB2" opacity="0.85" />
      <path d="M66 62 L60 66 M74 62 L80 66" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {crown && (
        <g style={{ animation: "star-pop .6s ease-out both" }}>
          <path d="M48 24 L54 8 L64 18 L74 6 L84 18 L94 8 L100 24 Q74 34 48 24 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          <circle cx="74" cy="20" r="3.4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}

const CLUES = [
  { id: "print", l: "10%", t: "62%", w: "20%" },
  { id: "crown", l: "12%", t: "26%", w: "20%" },
  { id: "shadow", l: "58%", t: "6%", w: "34%" },
];

export default function Level150({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<Record<string, boolean>>({ print: false, crown: false, shadow: false });
  const [revealed, setRevealed] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [crowned, setCrowned] = useState(false);
  const foundRef = useRef(found);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const count = Object.values(found).filter(Boolean).length;

  const tapClue = useCallback(
    (id: string) => {
      if (solved || doneRef.current) return;
      if (foundRef.current[id]) {
        sfx.click();
        onMistake({ fa: "این نشانه را قبلاً پیدا کرده‌ای!", en: "You already found this clue!" });
        return;
      }
      const next = { ...foundRef.current, [id]: true };
      foundRef.current = next;
      setFound(next);
      sfx.sparkle();
      const n = Object.values(next).filter(Boolean).length;
      onProgress(n / 3);
      if (n === 3) {
        timers.current.push(setTimeout(() => {
          setShaking(true);
          timers.current.push(setTimeout(() => {
            setShaking(false);
            setRevealed(true);
            sfx.pop();
          }, 560));
        }, 300));
      }
    },
    [solved, onMistake, onProgress]
  );

  const tapBoss = useCallback(() => {
    if (solved || doneRef.current) return;
    if (!revealed) {
      sfx.boing();
      setShaking(true);
      timers.current.push(setTimeout(() => setShaking(false), 520));
      onMistake({ fa: "اول هر سه نشانه را پیدا کن!", en: "Find all three clues first!" });
      return;
    }
    doneRef.current = true;
    setCrowned(true);
    sfx.cheer();
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(setTimeout(() => onSolved(), 1700));
  }, [solved, revealed, onMistake, onSolved]);

  const hintIdx = CLUES.findIndex((c) => !found[c.id]);
  const pulseTarget = revealed ? "boss" : hintIdx >= 0 ? CLUES[hintIdx].id : "boss";
  const isHint = (key: string) => hintPulse > 0 && !solved && pulseTarget === key;

  return (
    <Scene bg="linear-gradient(180deg,#E7F4DE 0%,#D7EDCB 55%,#C3E0AE 100%)">
      {/* pond */}
      <div className="pointer-events-none absolute" style={{ right: "4%", bottom: "4%", width: "34%", height: "16%", background: "#9FE3E6", border: "4px solid #3B2E5A", borderRadius: "46% 54% 50% 50% / 60% 60% 40% 40%" }} aria-hidden>
        <svg viewBox="0 0 80 20" className="absolute w-1/2" style={{ left: "24%", top: "30%" }}>
          <ellipse cx="40" cy="10" rx="30" ry="5" fill="none" stroke="#FAFAFA" strokeWidth="3" opacity="0.7" />
        </svg>
      </div>

      {/* clues */}
      {CLUES.map((c) => (
        <button
          key={c.id}
          onClick={() => tapClue(c.id)}
          aria-label={lang === "fa" ? "نشانه" : "clue"}
          className="absolute"
          style={{ left: c.l, top: c.t, width: c.w, touchAction: "manipulation", filter: isHint(c.id) ? "drop-shadow(0 0 10px #FFD154)" : found[c.id] ? "drop-shadow(0 0 6px rgba(255,209,84,.7))" : undefined, opacity: found[c.id] ? 0.92 : 1 }}
        >
          {c.id === "print" && <PawPrintSvg />}
          {c.id === "crown" && <StumpSvg crownTaken={revealed} />}
          {c.id === "shadow" && <BoulderSvg shadowFound={found.shadow} />}
          {found[c.id] && (
            <svg viewBox="0 0 20 20" className="absolute w-[24%]" style={{ right: "-4%", top: "-6%", animation: "star-pop .6s ease-out both" }} aria-hidden>
              <path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          )}
        </button>
      ))}

      {/* clue counter flowers */}
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 26 26" className="pointer-events-none absolute w-[6%]" style={{ left: `${34 + i * 8}%`, top: "44%" }} aria-hidden>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="13" cy="8" rx="3.4" ry="5" fill={found[CLUES[i].id] ? "#FFD154" : "#FAFAFA"} stroke="#3B2E5A" strokeWidth="1.6" transform={`rotate(${a} 13 13)`} />
          ))}
          <circle cx="13" cy="13" r="3.6" fill={found[CLUES[i].id] ? "#FF6B81" : "#DDD8EA"} stroke="#3B2E5A" strokeWidth="1.6" style={{ filter: found[CLUES[i].id] ? "drop-shadow(0 0 5px #FFD154)" : undefined }} />
        </svg>
      ))}

      {/* bush / lion */}
      {!revealed ? (
        <button onClick={tapBoss} aria-label={lang === "fa" ? "بوته" : "bush"} className="absolute" style={{ right: "2%", top: "34%", width: "42%", touchAction: "manipulation", filter: isHint("boss") ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>
          <BushSvg shaking={shaking} />
        </button>
      ) : (
        <button onClick={tapBoss} aria-label={lang === "fa" ? "شیر" : "lion"} className="absolute" style={{ right: "6%", top: "22%", width: "44%", touchAction: "manipulation", filter: isHint("boss") ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>
          <span style={{ display: "block", animation: "pop-in .5s ease-out both" }}>
            <LionSvg crown={crowned} happy={crowned} />
          </span>
        </button>
      )}

      {/* dotted clue lines on reveal */}
      {revealed &&
        CLUES.map((c, i) => (
          <svg key={c.id} className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <line x1={[20, 22, 74][i]} y1={[70, 34, 20][i]} x2={[64, 64, 66][i]} y2={[64, 62, 60][i]} stroke="#3B2E5A" strokeWidth="0.5" strokeDasharray="2 2" opacity="0.5" vectorEffect="non-scaling-stroke" />
          </svg>
        ))}

      {/* golden leaf confetti */}
      {crowned &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 18 14" className="pointer-events-none absolute z-30 w-[4%]" style={{ left: `${22 + i * 16}%`, top: "16%", animation: `confetti-fall 1.6s ${i * 0.16}s ease-in forwards` }} aria-hidden>
            <ellipse cx="9" cy="7" rx="7" ry="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
