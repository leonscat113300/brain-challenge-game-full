"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 331 — The Moon's Shadow. DOCX: کدام سایه متعلق به ماه است؟ /  */
/* سایه‌ای را انتخاب کن که شکل کروی و لبه‌های نورانی دارد. (تطبیق)      */
/* Three silhouettes drift slowly in zero-G (independent CSS drift     */
/* loops): a lumpy asteroid, a tailed comet, and a perfect sphere with */
/* a soft glowing rim — the moon's shadow. Tapping a decoy = mistake   */
/* shake; tapping the glowing sphere → it flares into the real cute    */
/* moon (craters + face) → win.                                        */
/* Differs from L230 (static robot shadow pick) and L319 (light-       */
/* direction shadow trio): the shadows are MOVING with drift physics   */
/* and the answer is defined by shape + glow criteria, not a match.    */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;

export default function Level331({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (key: "asteroid" | "comet" | "moon") => {
    if (solved || doneRef.current) return;
    if (key === "moon") {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1600)
      );
    } else {
      sfx.fail();
      onMistake(
        key === "asteroid"
          ? { fa: "سنگ‌فضایی ناهموار است؛ شکل کروی را پیدا کن!", en: "That asteroid is lumpy; find the sphere!" }
          : { fa: "دنباله‌ها مال دنباله‌دار است؛ نه ماه!", en: "That tail belongs to a comet, not the moon!" }
      );
      setShakeKey(key);
      timers.current.push(setTimeout(() => setShakeKey(null), 480));
    }
  };

  useEffect(() => {
    if (solved && !doneRef.current) onProgress(0.5);
  }, [solved]);

  const hl = hintPulse > 0 && !solved && !done;

  return (
    <Scene bg="linear-gradient(180deg,#0A0E20 0%,#181F3A 55%,#101527 100%)">
      {/* stars */}
      {[
        { l: "4%", t: "8%" }, { l: "16%", t: "5%" }, { l: "30%", t: "10%" }, { l: "52%", t: "6%" },
        { l: "68%", t: "11%" }, { l: "84%", t: "5%" }, { l: "92%", t: "18%" }, { l: "8%", t: "78%" },
        { l: "40%", t: "84%" }, { l: "74%", t: "80%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", opacity: 0.75, animation: `breathe ${1.1 + (i % 4) * 0.25}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "3%", bottom: "12%" }}>
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* drifting asteroid shadow */}
          <g
            onPointerDown={() => pick("asteroid")}
            style={{
              cursor: "pointer",
              animation: "drift-a 7s ease-in-out infinite alternate",
              transformOrigin: "190px 250px",
              filter: hl ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            <g style={{ animation: shakeKey === "asteroid" ? "shake-hard .45s ease-in-out" : undefined }}>
              <path d="M 140 250 Q 132 206 172 190 Q 216 176 244 206 Q 268 232 240 268 Q 204 296 170 282 Q 142 272 140 250 Z" fill="#262A33" stroke="#3C414D" strokeWidth="4" />
              <circle cx="184" cy="228" r="9" fill="#171A20" />
              <circle cx="220" cy="256" r="7" fill="#171A20" />
              <text x="190" y="322" textAnchor="middle" fontSize="16" fontWeight="900" fill="#8A93A5">{fa ? "؟" : "?"}</text>
            </g>
          </g>

          {/* drifting comet shadow */}
          <g
            onPointerDown={() => pick("comet")}
            style={{
              cursor: "pointer",
              animation: "drift-b 8s ease-in-out infinite alternate",
              transformOrigin: "500px 180px",
              filter: hl ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            <g style={{ animation: shakeKey === "comet" ? "shake-hard .45s ease-in-out" : undefined }}>
              <path d="M 430 210 L 340 150 L 420 190 Z" fill="#1E222C" opacity="0.9" />
              <path d="M 436 196 L 360 128 L 426 184 Z" fill="#262A33" opacity="0.9" />
              <circle cx="480" cy="185" r="38" fill="#20242E" stroke="#3C414D" strokeWidth="4" />
              <circle cx="468" cy="176" r="7" fill="#14171D" />
              <text x="480" y="258" textAnchor="middle" fontSize="16" fontWeight="900" fill="#8A93A5">{fa ? "؟" : "?"}</text>
            </g>
          </g>

          {/* the moon's shadow — sphere with glowing rim */}
          <g
            onPointerDown={() => pick("moon")}
            style={{
              cursor: "pointer",
              animation: "drift-c 6.5s ease-in-out infinite alternate",
              transformOrigin: "720px 330px",
              filter: done ? "drop-shadow(0 0 18px #FFD154)" : hl ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 12px rgba(232,234,240,.8))",
            }}
          >
            {!done ? (
              <g>
                <circle cx="720" cy="330" r="56" fill="#20242E" stroke="#E8EAF0" strokeWidth="5" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
                <circle cx="720" cy="330" r="66" fill="none" stroke="#E8EAF0" strokeWidth="2.5" opacity="0.4" />
                <text x="720" y="430" textAnchor="middle" fontSize="16" fontWeight="900" fill="#8A93A5">{fa ? "؟" : "?"}</text>
              </g>
            ) : (
              /* the real cute moon revealed */
              <g style={{ animation: "star-pop .55s ease both" }}>
                <circle cx="720" cy="330" r="62" fill="#E8EAF0" stroke="#B0BEC5" strokeWidth="5" />
                <circle cx="700" cy="312" r="10" fill="#C5CAD3" />
                <circle cx="740" cy="348" r="8" fill="#C5CAD3" />
                <circle cx="726" cy="322" r="5" fill="#C5CAD3" />
                <circle cx="704" cy="326" r="5" fill="#4A3660" />
                <circle cx="736" cy="326" r="5" fill="#4A3660" />
                <path d="M 708 344 q 12 10 24 0" fill="none" stroke="#4A3660" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* ambient planet far away */}
          <g opacity="0.5">
            <circle cx="90" cy="470" r="26" fill="#7E57C2" stroke="#5E3F9E" strokeWidth="4" />
            <circle cx="84" cy="464" r="5" fill="#B39DDB" />
          </g>
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سایهٔ ماه درخشید!" : "The moon's shadow shines!"
            : fa ? "سایهٔ گِرد با لبهٔ نورانی را پیدا کن." : "Find the round shadow with the glowing rim."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "ماه پیدا شد!" : "Moon spotted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
