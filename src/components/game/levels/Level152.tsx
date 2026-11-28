"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 152 — What's the Answer? 2 + 3 × 2. Teacher Owl wrote the    */
/* equation on the chalkboard; tap the right number on the keypad.    */
/* Multiplication first: 3 × 2 = 6, then 2 + 6 = 8. Pressing 8 plays  */
/* the step-by-step reveal; 5 (the classic left-to-right trap) gets   */
/* its own teaching message. DOCX: عدد ۸ را وارد کن؛ ابتدا ضرب انجام  */
/* می‌شود.                                                            */
/* Layout: flex column (owl + board row, spacer, keypad) so nothing   */
/* overlaps on short scenes.                                          */
/* ------------------------------------------------------------------ */

const FA = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function OwlSvg({ wob }: { wob: boolean }) {
  return (
    <svg viewBox="0 0 110 120" className="block h-full w-full" aria-hidden style={{ animation: wob ? "wobble .5s ease-in-out" : undefined }}>
      <ellipse cx="55" cy="112" rx="34" ry="5" fill="#3B2E5A" opacity="0.12" />
      <ellipse cx="55" cy="66" rx="36" ry="42" fill="#A97142" stroke="#3B2E5A" strokeWidth="4.4" />
      <ellipse cx="22" cy="66" rx="12" ry="24" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="88" cy="66" rx="12" ry="24" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="55" cy="80" rx="20" ry="22" fill="#E3C79A" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="40" cy="48" r="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="70" cy="48" r="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M53 48 L57 48" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="40" cy="48" r="5" fill="#3B2E5A" />
      <circle cx="70" cy="48" r="5" fill="#3B2E5A" />
      <path d="M44 68 Q50 72 56 68" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M50 72 L60 72 L55 80 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M88 92 L104 44" stroke="#8C5A2B" strokeWidth="5" strokeLinecap="round" />
      <circle cx="104" cy="42" r="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M44 108 L44 114 M66 108 L66 114" stroke="#FF9F45" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export default function Level152({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [boardShake, setBoardShake] = useState(false);
  const [owlWob, setOwlWob] = useState(false);
  const [checkMark, setCheckMark] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const digitLabel = (n: number) => (lang === "fa" ? FA[n] : String(n));

  const press = useCallback(
    (n: number) => {
      if (solved || doneRef.current) return;
      if (n === 8) {
        doneRef.current = true;
        onProgress(1);
        sfx.sparkle();
        setPhase(1);
        timers.current.push(setTimeout(() => { sfx.pop(); setPhase(2); }, 1100));
        timers.current.push(setTimeout(() => { setCheckMark(true); sfx.cheer(); }, 1800));
        timers.current.push(setTimeout(() => { sfx.fanfare(); onSolved(); }, 2500));
        return;
      }
      sfx.fail();
      setBoardShake(true);
      setWrong(n);
      timers.current.push(setTimeout(() => setBoardShake(false), 480));
      timers.current.push(setTimeout(() => setWrong(null), 1600));
      onMistake(
        n === 5
          ? { fa: "اول ضرب را انجام بده: ۳ × ۲!", en: "Multiplication first: 3 × 2!" }
          : { fa: "دوباره فکر کن؛ ضرب اول انجام می‌شود!", en: "Think again; multiplication goes first!" }
      );
    },
    [solved, onMistake, onProgress, onSolved]
  );

  // equation display per phase
  const eqParts = () => {
    if (lang === "fa") {
      if (phase === 0) return [["۲", false], ["+", false], ["۳", false], ["×", false], ["۲", false], ["=", false], ["؟", true]] as Array<[string, boolean]>;
      if (phase === 1) return [["۲", false], ["+", false], ["۳ × ۲", true], ["=", false], ["؟", true]] as Array<[string, boolean]>;
      return [["۲", false], ["+", false], ["۶", true], ["=", false], ["۸", true]] as Array<[string, boolean]>;
    }
    if (phase === 0) return [["2", false], ["+", false], ["3", false], ["×", false], ["2", false], ["=", false], ["?", true]] as Array<[string, boolean]>;
    if (phase === 1) return [["2", false], ["+", false], ["3 × 2", true], ["=", false], ["?", true]] as Array<[string, boolean]>;
    return [["2", false], ["+", false], ["6", true], ["=", false], ["8", true]] as Array<[string, boolean]>;
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FFE9C8 62%,#F6D7B8 100%)">
      {/* classroom poster (decor, bottom-left) */}
      <svg viewBox="0 0 80 100" className="pointer-events-none absolute w-[13%]" style={{ left: "2.5%", bottom: "4%" }} aria-hidden>
        <rect x="6" y="6" width="68" height="88" rx="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
        <path d="M16 26 L26 26 M16 40 L26 40 M16 54 L26 54 M16 68 L26 68" stroke="#FF6B81" strokeWidth="4" strokeLinecap="round" />
        <path d="M32 26 L60 26 M32 40 L54 40 M32 54 L60 54 M32 68 L48 68" stroke="#8B84A3" strokeWidth="3.4" strokeLinecap="round" />
      </svg>

      {/* flexible column: (owl + board) / spacer / keypad */}
      <div className="absolute inset-0 flex flex-col" style={{ padding: "2.5% 3% 2.5%" }}>
        {/* top row */}
        <div className="flex" style={{ gap: "6px", flex: "0 0 auto", alignItems: "stretch" }}>
          <button
            onClick={() => { if (solved || doneRef.current) return; sfx.click(); setOwlWob(true); timers.current.push(setTimeout(() => setOwlWob(false), 520)); onMistake({ fa: "به علامت ضرب نگاه کن!", en: "Look at the multiplication sign!" }); }}
            aria-label={lang === "fa" ? "جغد معلم" : "teacher owl"}
            className="shrink-0"
            style={{ width: "19%", touchAction: "manipulation", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 8px #FFD154)" : undefined }}
          >
            <OwlSvg wob={owlWob} />
          </button>

          {/* chalkboard */}
          <div className="min-w-0 flex-1" style={{ filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined, animation: boardShake ? "shake-hard .45s ease-in-out" : undefined }}>
            <div style={{ background: "#8C5A2B", border: "4px solid #3B2E5A", borderRadius: 14, padding: "4px" }}>
              <div className="relative" style={{ background: "#2E5D4B", border: "3px solid #3B2E5A", borderRadius: 9, padding: "8px 4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                {eqParts().map(([t, hot], i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: hot ? "clamp(14px,4vw,26px)" : "clamp(12px,3.6vw,23px)",
                      fontWeight: 900,
                      color: hot ? (phase === 2 ? "#9FE3B0" : "#FFD154") : "#FAFAFA",
                      background: hot && phase === 1 ? "rgba(255,209,84,.18)" : undefined,
                      borderRadius: 10,
                      padding: hot ? "0 8px" : undefined,
                      transform: hot && phase === 1 ? "scale(1.08)" : undefined,
                      transition: "all .4s ease",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t}
                  </span>
                ))}
                {wrong === 5 && (
                  <svg className="absolute" viewBox="0 0 100 40" style={{ left: "10%", top: "8%", width: "44%", height: "76%" }} aria-hidden>
                    <path d="M4 8 L4 32 L58 32 L58 8" fill="none" stroke="#E85D8A" strokeWidth="5" strokeLinecap="round" />
                  </svg>
                )}
              </div>
            </div>
            {/* chalk tray */}
            <svg viewBox="0 0 200 12" className="block w-full" aria-hidden style={{ maxHeight: 10 }}>
              <rect x="30" y="2" width="140" height="8" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
            </svg>
          </div>
        </div>

        {/* spacer */}
        <div style={{ flex: 1 }} />

        {/* keypad */}
        <div className="grid" style={{ marginLeft: "21%", gridTemplateColumns: "repeat(6,1fr)", gap: "4px", flex: "0 0 auto", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 8px #FFD154)" : undefined }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
            <button
              key={n}
              onClick={() => press(n)}
              aria-label={lang === "fa" ? `عدد ${FA[n]}` : `digit ${n}`}
              className="cursor-pointer font-black"
              style={{
                background: "#FAFAFA",
                border: "3px solid #3B2E5A",
                borderRadius: 10,
                boxShadow: "0 3px 0 rgba(59,46,90,.35)",
                fontSize: "clamp(12px,3.8vw,22px)",
                color: "#3B2E5A",
                padding: "2px 0",
                touchAction: "manipulation",
                transition: "transform .08s ease",
              }}
            >
              {digitLabel(n)}
            </button>
          ))}
          <button
            onClick={() => { sfx.click(); }}
            aria-label={lang === "fa" ? "پاک‌کن" : "clear"}
            className="cursor-pointer"
            style={{ background: "#FFD154", border: "3px solid #3B2E5A", borderRadius: 10, boxShadow: "0 3px 0 rgba(59,46,90,.35)", fontSize: "clamp(12px,3.4vw,19px)", color: "#3B2E5A", padding: "2px 0", touchAction: "manipulation" }}
          >
            ↺
          </button>
        </div>
      </div>

      {/* chalk check mark */}
      {checkMark && (
        <svg viewBox="0 0 60 60" className="pointer-events-none absolute z-30 w-[12%]" style={{ right: "12%", top: "10%", animation: "star-pop .6s ease-out both" }} aria-hidden>
          <path d="M10 32 L24 46 L50 12" fill="none" stroke="#9FE3B0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}

      {/* confetti */}
      {phase === 2 &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.4%]" style={{ left: `${18 + i * 18}%`, top: "28%", animation: `confetti-fall 1.6s ${i * 0.16}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
