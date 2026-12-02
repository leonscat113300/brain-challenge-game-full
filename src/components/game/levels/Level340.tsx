"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 340 — The Frozen Planet. DOCX: کدام سیاره سردتر است؟ /        */
/* دمای نمایش‌داده‌شده کنار سیارات را مقایسه کن و کمترین را انتخاب کن. */
/* (مقایسه) Three ice-clouded planets hide their temperatures. Tap a   */
/* planet → a probe flies in and a thermometer readout pops up with    */
/* its value (teal −20°, pink −85°, orange −40°). After all three are  */
/* probed, answer mode unlocks: tap the COLDEST planet (pink, −85°)    */
/* → win. Tapping a planet before probing = probe; tapping an answer   */
/* before all probes = gentle mistake reminder; wrong final answer =   */
/* mistake + shake. Differs from L303 (diameter scan, direct observe)  */
/* and L310 (spot rings): two-phase data collection, then decide.      */
/* ------------------------------------------------------------------ */

type P = { id: string; x: number; y: number; r: number; body: string; dark: string; temp: number };

const PLANETS: P[] = [
  { id: "teal", x: 190, y: 220, r: 74, body: "#4DB6AC", dark: "#00796B", temp: -20 },
  { id: "pink", x: 470, y: 160, r: 62, body: "#F48FB1", dark: "#C24B78", temp: -85 },
  { id: "orange", x: 740, y: 250, r: 68, body: "#FFB74D", dark: "#C98820", temp: -40 },
];
const COLDEST = "pink";

export default function Level340({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [probed, setProbed] = useState<Record<string, boolean>>({});
  const [probeAnim, setProbeAnim] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const allProbed = Object.keys(probed).length === 3;

  const tap = (p: P) => {
    if (solved || doneRef.current) return;
    if (!probed[p.id]) {
      // send probe
      sfx.whoosh();
      setProbeAnim(p.id);
      timers.current.push(
        setTimeout(() => {
          setProbeAnim(null);
          setProbed((s) => ({ ...s, [p.id]: true }));
          sfx.pop();
          onProgress(0.2 + 0.27 * (Object.keys({ ...probed, [p.id]: true }).length));
        }, 650)
      );
      return;
    }
    if (!allProbed) {
      sfx.fail();
      onMistake({
        fa: "اول همهٔ سیاره‌ها را کاوشگر کن، بعد جواب بده!",
        en: "Probe all the planets first, then answer!",
      });
      setShakeId(p.id);
      timers.current.push(setTimeout(() => setShakeId(null), 500));
      return;
    }
    // answer phase
    if (p.id === COLDEST) {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      setPicked(p.id);
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: `${p.temp}° سردترین نیست؛ مقایسهٔ اعداد را دوباره ببین!`,
        en: `${p.temp}° isn't the coldest; recheck the numbers!`,
      });
      setShakeId(p.id);
      timers.current.push(setTimeout(() => setShakeId(null), 500));
    }
  };

  const hlPink = hintPulse > 0 && allProbed && !picked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      {/* stars */}
      {[{ l: "6%", t: "8%" }, { l: "24%", t: "12%" }, { l: "44%", t: "5%" }, { l: "60%", t: "16%" }, { l: "80%", t: "8%" }, { l: "93%", t: "14%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {PLANETS.map((p) => {
            const isProbed = !!probed[p.id];
            const isRight = picked === p.id;
            const hl = (p.id === COLDEST && hlPink) || isRight;
            return (
              <g key={p.id} transform={`translate(${p.x} ${p.y})`} style={{ animation: shakeId === p.id ? "shake-hard .45s ease-in-out" : undefined, filter: hl ? "drop-shadow(0 0 16px #FFD154)" : isRight ? "drop-shadow(0 0 18px #A5D6A7)" : undefined }}>
                {/* body */}
                <circle r={p.r} fill={p.body} stroke={p.dark} strokeWidth="6" />
                <path d={`M ${-p.r * 0.6} ${-p.r * 0.45} q ${p.r * 0.5} -${p.r * 0.3} ${p.r} -${p.r * 0.05}`} fill="none" stroke={p.dark} strokeWidth="6" opacity="0.5" strokeLinecap="round" />
                {/* cute face */}
                <circle cx={-p.r * 0.3} cy={-p.r * 0.1} r="7" fill="#26343B" />
                <circle cx={p.r * 0.3} cy={-p.r * 0.1} r="7" fill="#26343B" />
                <circle cx={-p.r * 0.3 + 2.4} cy={-p.r * 0.1 - 2.4} r="2.4" fill="#fff" />
                <circle cx={p.r * 0.3 + 2.4} cy={-p.r * 0.1 - 2.4} r="2.4" fill="#fff" />
                <path d={`M ${-p.r * 0.16} ${p.r * 0.25} q ${p.r * 0.16} ${p.r * 0.18} ${p.r * 0.32} 0`} fill="none" stroke="#26343B" strokeWidth="5" strokeLinecap="round" />
                {/* cloud cover before probe */}
                {!isProbed && (
                  <g opacity="0.92">
                    <ellipse cx="-16" cy="-26" rx="34" ry="20" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
                    <ellipse cx="22" cy="-8" rx="30" ry="18" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
                    <ellipse cx="-6" cy="16" rx="28" ry="16" fill="#E3F2FD" stroke="#90A4AE" strokeWidth="3" />
                    <text x="0" y="-38" textAnchor="middle" fontSize="24" fontWeight="900" fill="#37474F">؟</text>
                  </g>
                )}
                {/* thermometer readout when probed */}
                {isProbed && (
                  <g transform={`translate(${p.r * 0.72} ${-p.r * 0.72})`} style={{ animation: "pop-in .35s ease both" }}>
                    <rect x="-34" y="-30" width="76" height="60" rx="12" fill="#F4F6FA" stroke={p.dark} strokeWidth="4" />
                    {/* mini thermometer */}
                    <line x1="-18" y1="-14" x2="-18" y2="16" stroke="#B0BEC5" strokeWidth="7" strokeLinecap="round" />
                    <circle cx="-18" cy="18" r="7" fill="#EF5350" />
                    <line x1="-18" y1={p.temp < -60 ? -8 : p.temp < -30 ? 0 : 8} x2="-18" y2="16" stroke="#EF5350" strokeWidth="5" strokeLinecap="round" />
                    <text x="26" y="7" textAnchor="middle" fontSize="21" fontWeight="900" fill={p.temp < -60 ? "#1E6AC9" : "#37474F"}>{p.temp}°</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* flying probe animation */}
          {probeAnim && PLANETS.filter((p) => p.id === probeAnim).map((p) => (
            <g key={`probe-${p.id}`} style={{ animation: "pop-in .3s ease both" }}>
              <line x1={p.x - 150} y1={p.y - 150} x2={p.x} y2={p.y} stroke="#FFD154" strokeWidth="4" strokeDasharray="8 8" strokeLinecap="round" />
              <circle cx={p.x} cy={p.y} r="14" fill="#FFD154" stroke="#C9A227" strokeWidth="4" style={{ animation: "breathe .8s ease-in-out infinite" }} />
              <path d={`M ${p.x - 6} ${p.y - 16} l 6 -10 l 6 10`} fill="#EF5350" />
            </g>
          ))}
        </svg>
      </div>

      {/* tap targets */}
      {PLANETS.map((p) => (
        <button
          key={p.id}
          onClick={() => tap(p)}
          disabled={!!picked || solved}
          className="absolute rounded-full"
          style={{
            left: `${(p.x / 900) * 96 + 2}%`,
            top: `${(p.y / 460) * 82 + 2}%`,
            width: `${(p.r * 2 / 900) * 96}%`,
            aspectRatio: "1/1",
            transform: "translate(-50%,-50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? `سیاره ${p.id}` : `${p.id} planet`}
        />
      ))}

      {/* answer hint chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: allProbed ? "#7FCB8F" : "#2A3A55", color: allProbed ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa
            ? allProbed ? "حالا سردترین سیاره را انتخاب کن!" : `کاوشگرها: ${Object.keys(probed).length}/3`
            : allProbed ? "Now pick the coldest planet!" : `Probes: ${Object.keys(probed).length}/3`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "سیارهٔ صورتی با ۸۵− درجه سردترین بود!" : "The pink planet at −85° was the coldest!"
            : fa ? "روی هر سیاره بزن تا کاوشگر دما را بفرستد." : "Tap each planet to send a temperature probe."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "سردترین پیدا شد! ❄️" : "Coldest found! ❄️"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#4DB6AC", "#F48FB1", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
