"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 211 — The Right Ratio. DOCX: محلول سبز باید به رنگ بنفش       */
/* تبدیل شود / ترکیب رنگ. A beaker holds green solution; the guide     */
/* card requires exactly 2 red drops + 1 blue drop. Tapping a dropper  */
/* sends a falling drop into the beaker. Wrong totals (any other       */
/* combination once 3 drops are in) wash the beaker back to green      */
/* with a mistake. Correct ratio → swirl → purple → win.               */
/* ------------------------------------------------------------------ */

const NEED = { red: 2, blue: 1 };

export default function Level211({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drops, setDrops] = useState<{ red: number; blue: number }>({ red: 0, blue: 0 });
  const [falling, setFalling] = useState<"red" | "blue" | null>(null);
  const [purple, setPurple] = useState(false);
  const [done, setDone] = useState(false);
  const [wash, setWash] = useState(false);
  const doneRef = useRef(false);
  const busyRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const liquidColor = purple ? "#7E57C2" : "#66BB6A";

  const dropsRef = useRef({ red: 0, blue: 0 });
  const addDrop = (color: "red" | "blue") => {
    if (solved || doneRef.current || busyRef.current || purple) return;
    busyRef.current = true;
    setFalling(color);
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        setFalling(null);
        const next = { ...dropsRef.current, [color]: dropsRef.current[color] + 1 };
        dropsRef.current = next;
        setDrops(next);
        const total = next.red + next.blue;
        if (next.red === NEED.red && next.blue === NEED.blue) {
          doneRef.current = true;
          setPurple(true);
          sfx.unlock();
          onProgress(0.85);
          timers.current.push(setTimeout(() => sfx.sparkle(), 700));
          timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 2000)
          );
        } else if (total >= 3) {
          // wrong combination — wash back to green
          sfx.fail();
          setWash(true);
          onMistake({
            fa: `این نسبت بنفش نمی‌شود! راهنما بگوید ${num(NEED.red, lang)} قرمز و ${num(NEED.blue, lang)} آبی.`,
            en: "That ratio is not purple! The guide says 2 red and 1 blue.",
          });
          timers.current.push(
            setTimeout(() => {
              setWash(false);
              setDrops({ red: 0, blue: 0 });
              dropsRef.current = { red: 0, blue: 0 };
            }, 950)
          );
        } else {
          sfx.chime();
          onProgress(total / 4);
        }
        busyRef.current = false;
      }, 620)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#DCEDE9 100%)">
      {/* guide card */}
      <div className="absolute" style={{ left: "5%", top: "6%", width: "36%" }} aria-hidden>
        <svg viewBox="0 0 190 120" className="block w-full">
          <rect x="4" y="4" width="182" height="112" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
          <text x="95" y="26" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
            {fa ? "راهنمای آزمایش" : "experiment guide"}
          </text>
          {[0, 1].map((i) => (
            <g key={`r${i}`}>
              <path d={`M46 ${46 + i * 22} l0 12 M40 ${52 + i * 22} l12 0 M42 ${48 + i * 22} l8 8 M50 ${48 + i * 22} l-8 8`} stroke="#EF5350" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          ))}
          <text x="66" y="58" fontSize="12" fontWeight="900" fill="#3B2E5A">
            {`× ${num(2, lang)} ${fa ? "قرمز" : "red"}`}
          </text>
          <path d="M46 92 l0 12 M40 98 l12 0 M42 94 l8 8 M50 94 l-8 8" stroke="#42A5F5" strokeWidth="2.6" strokeLinecap="round" />
          <text x="66" y="102" fontSize="12" fontWeight="900" fill="#3B2E5A">
            {`× ${num(1, lang)} ${fa ? "آبی" : "blue"}`}
          </text>
          {/* tally of drops used so far */}
          <g>
            {[0, 1].map((i) => (
              <circle key={`rt${i}`} cx={146 + i * 16} cy={50} r="6" fill={drops.red > i ? "#EF5350" : "#E0E0E0"} stroke="#3B2E5A" strokeWidth="2.2" />
            ))}
            <circle cx={146} cy={94} r="6" fill={drops.blue > 0 ? "#42A5F5" : "#E0E0E0"} stroke="#3B2E5A" strokeWidth="2.2" />
          </g>
        </svg>
      </div>

      {/* the big beaker */}
      <div className="absolute" style={{ right: "20%", bottom: "8%", width: "30%" }} aria-hidden>
        <svg viewBox="0 0 140 150" className="block w-full">
          {/* falling drop */}
          {falling && (
            <path d="M70 -6 q7 10 0 18 q-7 -8 0 -18 Z" fill={falling === "red" ? "#EF5350" : "#42A5F5"} stroke="#3B2E5A" strokeWidth="2.2" style={{ animation: "drop-fall .6s ease-in both" }} />
          )}
          {/* liquid */}
          <path d="M34 84 h72 q-2 34 -36 34 q-34 0 -36 -34 Z" fill={liquidColor} stroke="#3B2E5A" strokeWidth="2.8" style={{ transition: "fill .6s ease", opacity: wash ? 0.25 : 1 }} />
          {/* beaker body */}
          <path d="M30 24 v60 q0 42 40 42 q40 0 40 -42 v-60" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="24" y="16" width="92" height="12" rx="6" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.8" />
          {[42, 60, 78].map((y) => (
            <line key={y} x1="36" y1={y} x2="48" y2={y} stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
          ))}
          {/* swirl when turning purple */}
          {purple && (
            <path d="M50 96 q20 -10 40 0 q-20 10 -40 0 Z" fill="#FFF8F0" opacity="0.55" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          )}
          {wash && (
            <path d="M40 60 q30 16 60 0" stroke="#4DD0E1" strokeWidth="6" fill="none" strokeLinecap="round" style={{ animation: "breathe .8s ease-in-out infinite" }} />
          )}
          {wash && (
            <text x="70" y="110" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
              {fa ? "شسته شد!" : "washed!"}
            </text>
          )}
        </svg>
        {purple && (
          <span className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-black text-[#7E57C2]" style={{ border: "2.5px solid #3B2E5A", top: "42%", whiteSpace: "nowrap", animation: "star-pop .5s ease both" }} aria-hidden>
            {fa ? "بنفش!" : "purple!"}
          </span>
        )}
      </div>

      {/* droppers */}
      {(["red", "blue"] as const).map((c, i) => (
        <button
          key={c}
          onClick={() => addDrop(c)}
          disabled={solved || done || purple}
          aria-label={fa ? `قطره‌چن ${c === "red" ? "قرمز" : "آبی"}` : `${c} dropper`}
          className="absolute block cursor-pointer"
          style={{
            left: `${30 + i * 44}%`,
            top: "8%",
            width: "16%",
            animation: "bob 2.6s ease-in-out infinite",
            animationDelay: `${i * 0.3}s`,
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 70 90" className="block w-full" aria-hidden>
            {/* squeeze bulb */}
            <ellipse cx="35" cy="12" rx="16" ry="11" fill={c === "red" ? "#EF9A9A" : "#90CAF9"} stroke="#3B2E5A" strokeWidth="3" />
            {/* tube */}
            <rect x="29" y="22" width="12" height="52" rx="6" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="3" />
            {/* liquid inside */}
            <rect x="32" y={c === "red" ? 30 : 48} width="6" height="24" rx="3" fill={c === "red" ? "#EF5350" : "#42A5F5"} />
            {/* tip */}
            <path d="M29 74 L35 88 L41 74 Z" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
          </svg>
        </button>
      ))}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#E4D6C8" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "محلول بنفش شد!" : "It turned purple!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
