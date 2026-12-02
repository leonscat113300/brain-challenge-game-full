"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 346 — Antenna Aim. DOCX: سیگنال کمک از کدام سیاره می‌آید؟ /   */
/* آنتن را به سمت سیاره‌ای بچرخان که علامت موج رادیویی دارد.            */
/* (چرخاندن) A ground-station dish pivots at the bottom center; three  */
/* planets float in the upper sky (teal left, green right, pink top-   */
/* right). Only the PINK planet periodically emits expanding radio     */
/* wave rings (staggered radio-ping CSS animation, ~2.2s cycle). The   */
/* kid watches, then taps the wavy planet → the dish swings smoothly   */
/* (CSS transform transition) onto it, a golden dashed signal beam     */
/* connects and "SOS received" locks on → win. Tapping a silent planet */
/* = the dish swings there briefly with a mistake + shake, then        */
/* returns to neutral.                                                 */
/* Differs from L323 (dish angle is KNOWN — aim at Earth + transmit)   */
/* and L305 (tap a rotate button to face the sun): here the kid must   */
/* first OBSERVE which of 3 candidate sources is alive, then choose it.*/
/* ------------------------------------------------------------------ */

const PIV = { x: 450, y: 352 };
const NEUTRAL = -90; // dish pointing straight up

type Planet = {
  id: string;
  x: number;
  y: number;
  r: number;
  body: string;
  dark: string;
  wave: boolean;
  fa: string;
  en: string;
};

const PLANETS: Planet[] = [
  { id: "teal", x: 150, y: 158, r: 50, body: "#4DB6AC", dark: "#00796B", wave: false, fa: "سیارهٔ فیروزه‌ای", en: "teal planet" },
  { id: "green", x: 640, y: 212, r: 46, body: "#7FCB8F", dark: "#4E9A62", wave: false, fa: "سیارهٔ سبز", en: "green planet" },
  { id: "pink", x: 748, y: 98, r: 44, body: "#F48FB1", dark: "#C24B78", wave: true, fa: "سیارهٔ صورتی", en: "pink planet" },
];
const SOURCE = "pink";

const angleTo = (p: Planet) => (Math.atan2(p.y - PIV.y, p.x - PIV.x) * 180) / Math.PI;
const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level346({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dishRot, setDishRot] = useState(NEUTRAL);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const swingRef = useRef(false);
  const wrongCountRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const win = (p: Planet) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLockedId(p.id);
    setDishRot(angleTo(p));
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const tap = (p: Planet) => {
    if (solved || doneRef.current || swingRef.current) return; // rate-limited while the dish is busy
    if (p.id === SOURCE) {
      win(p);
      return;
    }
    // silent planet: swing there briefly, then return to neutral
    sfx.fail();
    onMistake({
      fa: "این‌جا سیگنالی نیست؛ به موج‌ها گوش کن!",
      en: "No signal here; watch the waves!",
    });
    setShakeId(p.id);
    timers.current.push(setTimeout(() => setShakeId(null), 500));
    swingRef.current = true;
    setDishRot(angleTo(p));
    wrongCountRef.current += 1;
    if (wrongCountRef.current <= 2) onProgress(wrongCountRef.current === 1 ? 0.35 : 0.7);
    timers.current.push(
      setTimeout(() => {
        setDishRot(NEUTRAL);
        swingRef.current = false;
      }, 900)
    );
  };

  const locked = lockedId === SOURCE;
  const hlSource = hintPulse > 0 && !locked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      <style>{`@keyframes radio-ping { 0% { transform: scale(.42); opacity: .95; } 100% { transform: scale(1.8); opacity: 0; } }`}</style>

      {/* twinkling stars */}
      {[
        { l: "6%", t: "34%" }, { l: "16%", t: "6%" }, { l: "34%", t: "10%" }, { l: "52%", t: "5%" },
        { l: "66%", t: "12%" }, { l: "86%", t: "30%" }, { l: "28%", t: "26%" }, { l: "94%", t: "55%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* planets */}
          {PLANETS.map((p) => {
            const isSource = p.id === SOURCE;
            const hl = (isSource && hlSource) || lockedId === p.id;
            return (
              <g key={p.id} transform={`translate(${p.x} ${p.y})`} style={{ animation: shakeId === p.id ? "shake-hard .45s ease-in-out" : undefined, filter: hl ? "drop-shadow(0 0 14px #FFD154)" : lockedId === p.id ? "drop-shadow(0 0 16px #A5D6A7)" : undefined }}>
                {/* radio pings — only the source planet waves */}
                {isSource &&
                  [0, 1, 2].map((i) => (
                    <circle
                      key={i}
                      r="34"
                      fill="none"
                      stroke="#F8BBD0"
                      strokeWidth="4"
                      style={{ transformBox: "fill-box", transformOrigin: "center", animation: `radio-ping 2.2s ${i * 0.73}s ease-out infinite` }}
                    />
                  ))}
                <circle r={p.r} fill={p.body} stroke={p.dark} strokeWidth="6" />
                <path d={`M ${-p.r * 0.6} ${-p.r * 0.45} q ${p.r * 0.5} -${p.r * 0.3} ${p.r} -${p.r * 0.05}`} fill="none" stroke={p.dark} strokeWidth="5" opacity="0.5" strokeLinecap="round" />
                <circle cx={-p.r * 0.3} cy={-p.r * 0.1} r="7" fill="#26343B" />
                <circle cx={p.r * 0.3} cy={-p.r * 0.1} r="7" fill="#26343B" />
                <circle cx={-p.r * 0.3 + 2.4} cy={-p.r * 0.1 - 2.4} r="2.4" fill="#fff" />
                <circle cx={p.r * 0.3 + 2.4} cy={-p.r * 0.1 - 2.4} r="2.4" fill="#fff" />
                <path d={`M ${-p.r * 0.16} ${p.r * 0.25} q ${p.r * 0.16} ${p.r * 0.18} ${p.r * 0.32} 0`} fill="none" stroke="#26343B" strokeWidth="5" strokeLinecap="round" />
              </g>
            );
          })}

          {/* lock-on reticle around the source when locked */}
          {locked && (
            <g transform={`translate(${PLANETS[2].x} ${PLANETS[2].y})`}>
              <circle r="58" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" style={{ animation: "spin 7s linear infinite", transformBox: "fill-box", transformOrigin: "center" }} />
            </g>
          )}

          {/* golden signal beam dish → source planet */}
          {locked && (
            <g>
              <line x1={PIV.x} y1={PIV.y} x2={PLANETS[2].x} y2={PLANETS[2].y} stroke="#FFD154" strokeWidth="5" strokeDasharray="12 10" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))" }} />
              <circle cx={PIV.x + (PLANETS[2].x - PIV.x) * 0.35} cy={PIV.y + (PLANETS[2].y - PIV.y) * 0.35} r="6" fill="#FFE28A" style={{ animation: "breathe .9s ease-in-out infinite" }} />
              <circle cx={PIV.x + (PLANETS[2].x - PIV.x) * 0.65} cy={PIV.y + (PLANETS[2].y - PIV.y) * 0.65} r="6" fill="#FFE28A" style={{ animation: "breathe .9s .3s ease-in-out infinite" }} />
            </g>
          )}

          {/* ground station: platform + pole */}
          <rect x="372" y="414" width="156" height="34" rx="12" fill="#455A66" stroke="#26343B" strokeWidth="5" />
          <rect x="443" y="356" width="16" height="60" fill="#546E7A" stroke="#37474F" strokeWidth="4" />

          {/* rotating dish (art points RIGHT at 0°; invisible rect keeps the bbox symmetric on the pivot) */}
          <g
            style={{
              transform: `rotate(${Math.round(dishRot)}deg)`,
              transformBox: "fill-box",
              transformOrigin: "center",
              transition: "transform .6s cubic-bezier(.34,1.2,.64,1)",
            }}
          >
            <rect x="-70" y="-70" width="140" height="140" fill="none" />
            <rect x="-30" y="-14" width="18" height="28" rx="6" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
            <path d="M -8 -38 A 40 40 0 0 1 -8 38 L 12 0 Z" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="5" />
            <line x1="0" y1="0" x2="30" y2="0" stroke="#90A4AE" strokeWidth="5" strokeLinecap="round" />
            <circle cx="34" cy="0" r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          </g>
          <circle cx={PIV.x} cy={PIV.y} r="12" fill="#37474F" stroke="#FFD154" strokeWidth="4" />
        </svg>
      </div>

      {/* tap targets over the planets */}
      {PLANETS.map((p) => (
        <button
          key={p.id}
          onClick={() => tap(p)}
          disabled={solved || !!lockedId}
          className="absolute rounded-full"
          style={{
            left: `${pctX(p.x)}%`,
            top: `${pctY(p.y)}%`,
            width: `${(p.r * 2 / 900) * 96}%`,
            aspectRatio: "1 / 1",
            transform: "translate(-50%,-50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? p.fa : p.en}
        />
      ))}

      {/* SOS lock-on chip near the source planet */}
      {locked && (
        <div className="pointer-events-none absolute z-30 w-fit px-3 py-1" style={{ left: "66%", top: "24%", background: "#F48FB1", color: "#4A1E30", border: "3px solid #C24B78", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black">{fa ? "SOS دریافت شد! 🆘" : "SOS received! 🆘"}</span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "4.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "آنتن به سیارهٔ صورتی قفل شد؛ کمک در راه است!" : "The dish locked onto the pink planet; help is coming!"
            : locked
              ? fa ? "سیگنال در حال دریافت است..." : "Receiving the signal..."
              : fa ? "سیگنال کمک از کدام سیاره می‌آید؟ به موج‌ها گوش کن!" : "Which planet is the help signal coming from? Watch the waves!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "تماس گرفتی! 📡" : "Contact made! 📡"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#FFD154", "#4DB6AC", "#FFE28A"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
