"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 325 — The Water World. DOCX: کدام سیاره آب دارد؟ / زمین را    */
/* انتخاب کن؛ سپس اقیانوس‌های آن را لمس کن. (مشاهده) Stage 1: five      */
/* planets; tap Earth (blue with green land). Wrong planet = mistake   */
/* shake. Stage 2: others dim, Earth enlarges and its three wavy       */
/* ocean patches shimmer; tap all three (splash + pop). Tapping the    */
/* green land patch instead = mistake. All oceans tapped → win.        */
/* Differs from L303 (diameter compare) and L310 (ring spotting): a    */
/* knowledge pick that unlocks a second tap-stage on the SAME object.  */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;

interface Planet {
  key: string;
  x: number;
  y: number;
  r: number;
  fill: string;
  name: { fa: string; en: string };
}

const PLANETS: Planet[] = [
  { key: "mercury", x: 175, y: 165, r: 40, fill: "#B0AEB6", name: { fa: "عطارد", en: "Mercury" } },
  { key: "venus", x: 400, y: 130, r: 46, fill: "#FFB74D", name: { fa: "زهره", en: "Venus" } },
  { key: "earth", x: 655, y: 215, r: 56, fill: "#4FA3D9", name: { fa: "زمین", en: "Earth" } },
  { key: "mars", x: 250, y: 395, r: 44, fill: "#E57350", name: { fa: "مریخ", en: "Mars" } },
  { key: "jupiter", x: 520, y: 425, r: 62, fill: "#E8C48F", name: { fa: "مشتری", en: "Jupiter" } },
];

const OCEANS = [
  { x: 638, y: 196, rx: 15 },
  { x: 672, y: 236, rx: 13 },
  { x: 632, y: 252, rx: 11 },
];

export default function Level325({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [stage, setStage] = useState<1 | 2>(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [tapped, setTapped] = useState<number[]>([]);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const shake = (key: string, msg: { fa: string; en: string }) => {
    sfx.fail();
    onMistake(msg);
    setShakeKey(key);
    timers.current.push(setTimeout(() => setShakeKey(null), 480));
  };

  const pick = (p: Planet) => {
    if (solved || doneRef.current || stage === 2) return;
    if (p.key === "earth") {
      sfx.pop();
      setPicked("earth");
      setStage(2);
      onProgress(0.45);
    } else {
      shake(p.key, { fa: `${p.name.fa} آب مایع ندارد!`, en: `${p.name.en} has no liquid water!` });
    }
  };

  const tapOcean = (i: number) => {
    if (solved || doneRef.current) return;
    if (tapped.includes(i)) return;
    sfx.pop();
    const next = [...tapped, i];
    setTapped(next);
    onProgress(0.45 + (next.length / 3) * 0.5);
    if (next.length === 3 && !doneRef.current) {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 300));
      timers.current.push(setTimeout(() => sfx.fanfare(), 850));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1500)
      );
    }
  };

  /* single tap router for the whole planet group — reliable hit-testing */
  const planetTap = (p: Planet, e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    if (stage === 1) {
      pick(p);
      return;
    }
    if (p.key !== "earth") return;
    const field = (e.currentTarget as HTMLElement).closest("div");
    const rect = field?.getBoundingClientRect();
    if (!rect) return;
    const vx = ((e.clientX - rect.left) / rect.width) * VW;
    const vy = ((e.clientY - rect.top) / rect.height) * VH;
    // compensate the stage-2 zoom (scale 1.14 around planet centre)
    const ux = earth0.x + (vx - earth0.x) / 1.14;
    const uy = earth0.y + (vy - earth0.y) / 1.14;
    for (let i = 0; i < OCEANS.length; i++) {
      if (!tapped.includes(i) && Math.hypot(ux - OCEANS[i].x, uy - OCEANS[i].y) < OCEANS[i].rx + 16) {
        tapOcean(i);
        return;
      }
    }
    if (Math.hypot(ux - 668, uy - 202) < 22) {
      shake("earth", { fa: "این خشکی است؛ آب‌ها را لمس کن!", en: "That's land; touch the water!" });
    }
  };

  const hl = hintPulse > 0 && !solved && !done;
  const earth0 = PLANETS[2];

  return (
    <Scene bg="linear-gradient(180deg,#0B1024 0%,#1B2440 60%,#131A30 100%)">
      {/* stars */}
      {[
        { l: "4%", t: "7%" }, { l: "18%", t: "12%" }, { l: "33%", t: "5%" }, { l: "55%", t: "8%" },
        { l: "75%", t: "5%" }, { l: "90%", t: "12%" }, { l: "12%", t: "80%" }, { l: "86%", t: "82%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "3%", bottom: "12%" }}>
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* planets */}
          {PLANETS.map((p) => {
            const dim = stage === 2 && p.key !== "earth";
            return (
              <g
                key={p.key}
                onPointerDown={(e) => planetTap(p, e)}
                style={{
                  cursor: stage === 1 ? "pointer" : "default",
                  animation: shakeKey === p.key ? "shake-hard .45s ease-in-out" : undefined,
                  filter: p.key === "earth" && hl && stage === 1 ? "drop-shadow(0 0 14px #FFD154)" : undefined,
                  opacity: dim ? 0.3 : 1,
                  transform: p.key === "earth" && stage === 2 ? "scale(1.14)" : "scale(1)",
                  transition: "opacity .4s, transform .4s",
                  transformOrigin: `${p.x}px ${p.y}px`,
                }}
              >
                {p.key === "jupiter" && (
                  <>
                    <path d={`M ${p.x - p.r} ${p.y - 14} q 30 10 ${p.r * 2} 0`} fill="none" stroke="#C89A5B" strokeWidth="9" />
                    <path d={`M ${p.x - p.r} ${p.y + 14} q 30 10 ${p.r * 2} 0`} fill="none" stroke="#C89A5B" strokeWidth="7" />
                    <path d={`M ${p.x - p.r + 8} ${p.y - 34} q 26 8 ${p.r * 2 - 16} 0`} fill="none" stroke="#D8A96B" strokeWidth="6" />
                  </>
                )}
                {p.key === "mars" && <circle cx={p.x + 10} cy={p.y - 10} r="9" fill="#C04B2C" />}
                {p.key === "venus" && <path d={`M ${p.x - 22} ${p.y - 10} q 16 -12 34 2`} fill="none" stroke="#E89B3D" strokeWidth="7" />}
                {p.key === "mercury" && <circle cx={p.x - 8} cy={p.y + 6} r="7" fill="#8E8C95" />}
                <circle cx={p.x} cy={p.y} r={p.r} fill={p.fill} stroke={p.key === "earth" ? "#2E6E8E" : "#37474F"} strokeWidth="6" />
                {p.key === "earth" && (
                  <>
                    {/* land */}
                    <g style={{ pointerEvents: "none" }}>
                      <path d="M 668 202 m -18 0 a 18 14 0 1 0 36 0 a 18 14 0 1 0 -36 0" fill="#7FCB8F" stroke="#4E9E60" strokeWidth="3" />
                    </g>
                    {/* oceans */}
                    {OCEANS.map((o, i) => (
                      <g key={i} style={{ pointerEvents: "none", filter: hl && stage === 2 && !tapped.includes(i) ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>
                        <ellipse cx={o.x} cy={o.y} rx={o.rx} ry={o.rx * 0.62} fill="#2E86B5" opacity={stage === 2 && !tapped.includes(i) ? 1 : 0.85} style={{ animation: stage === 2 && !tapped.includes(i) ? "breathe 1.1s ease-in-out infinite" : undefined }} />
                        <path d={`M ${o.x - o.rx + 3} ${o.y} q ${o.rx * 0.5} -4 ${o.rx - 6} 0`} fill="none" stroke="#B3E5FC" strokeWidth="3" strokeLinecap="round" />
                        {tapped.includes(i) && <path d={`M ${o.x - 6} ${o.y - 16} q 6 -8 12 0`} fill="none" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" />}
                      </g>
                    ))}
                    {/* cute face */}
                    <circle cx={648} cy={230} r="5" fill="#14324A" />
                    <circle cx={676} cy={230} r="5" fill="#14324A" />
                    <path d="M 652 244 q 10 8 20 0" fill="none" stroke="#14324A" strokeWidth="4" strokeLinecap="round" />
                  </>
                )}
              </g>
            );
          })}

          {/* stage badges */}
          {stage === 1 && (
            <g>
              <text x={VW / 2} y="60" textAnchor="middle" fontSize="26" fontWeight="900" fill="#FFF3D6" style={{ direction: fa ? "rtl" : "ltr" }}>
                {fa ? "کدام سیاره آب دارد؟" : "Which planet has water?"}
              </text>
            </g>
          )}
          {stage === 2 && !done && (
            <g>
              <text x={VW / 2} y="60" textAnchor="middle" fontSize="24" fontWeight="900" fill="#A5D6A7" style={{ direction: fa ? "rtl" : "ltr" }}>
                {fa ? `اقیانوس‌ها: ${tapped.length}/3` : `Oceans: ${tapped.length}/3`}
              </text>
            </g>
          )}

          {/* splashes on tap */}
          {tapped.map((i) => (
            <g key={`sp-${i}`} style={{ animation: "star-pop .5s ease both" }}>
              {[0, 1, 2].map((k) => (
                <circle key={k} cx={OCEANS[i].x + (k - 1) * 16} cy={OCEANS[i].y - 20} r="4" fill="#B3E5FC" />
              ))}
            </g>
          ))}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "اقیانوس‌های زمین پیدا شدند!" : "Earth's oceans found!"
            : stage === 1
              ? fa ? "سیارهٔ آبی با خشکی سبز را انتخاب کن." : "Tap the blue planet with green land."
              : fa ? "روی سه اقیانوس موج‌دار بزن." : "Tap all three shimmering oceans."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "سیارهٔ آب‌دار: زمین!" : "The water world: Earth!"}</span>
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
