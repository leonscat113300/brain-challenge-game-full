"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 337 — The Cosmic Liar. DOCX: کدام موجود فضایی دروغ می‌گوید؟ / */
/* گفته‌های سه موجود را با نشانه‌های روی نمایشگر مقایسه کن؛ تنها       */
/* موجودی که با داده‌ها تناقض دارد دروغ می‌گوید. (استنتاج) A data      */
/* screen shows recorded facts with icons: STAR = RED, MOONS = 3,     */
/* SOUND = PING (a wavy line). Three cute aliens each make a claim in */
/* a speech bubble. Alien 1: "The star is red" (true). Alien 2:       */
/* "There are three moons" (true). Alien 3: "The sound is a GONG"     */
/* (contradicts the PING data → the liar). Tap the liar → reveal      */
/* animation, win. Tap a truthful alien = mistake + shake.            */
/* Differs from all prior logic levels (L26 toggle pair, L326 pole    */
/* flip, L309 direction logic): claims must be cross-checked against  */
/* on-screen evidence records.                                        */
/* ------------------------------------------------------------------ */

type AlienDef = {
  id: number;
  x: number;
  body: string; dark: string;
  horns: "antenna" | "spikes" | "curl";
  claim: { fa: string; en: string };
  liar: boolean;
  icon: "star" | "moons" | "sound";
};

const ALIENS: AlienDef[] = [
  { id: 1, x: 180, body: "#7FCB8F", dark: "#3E8E52", horns: "antenna", claim: { fa: "ستاره قرمز است!", en: "The star is red!" }, liar: false, icon: "star" },
  { id: 2, x: 450, body: "#FFB74D", dark: "#C98820", horns: "spikes", claim: { fa: "سه قمر می‌بینم!", en: "I see three moons!" }, liar: false, icon: "moons" },
  { id: 3, x: 720, body: "#CE93D8", dark: "#8E44AD", horns: "curl", claim: { fa: "صدای ثبت‌شده گونگ است!", en: "The recorded sound is a GONG!" }, liar: true, icon: "sound" },
];

export default function Level337({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [caught, setCaught] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = (a: AlienDef) => {
    if (solved || doneRef.current) return;
    if (a.liar) {
      doneRef.current = true;
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.fail(), 250));
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
      setCaught(a.id);
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1400)
      );
    } else {
      sfx.fail();
      onMistake({
        fa: "حرفش با داده‌های نمایشگر می‌خواند؛ او راست می‌گوید!",
        en: "Their claim matches the display data; they're telling the truth!",
      });
      setShakeId(a.id);
      timers.current.push(setTimeout(() => setShakeId(null), 500));
    }
  };

  const hlLiar = hintPulse > 0 && !caught && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#141026 0%,#241B44 55%,#171129 100%)">
      {/* stars */}
      {[{ l: "6%", t: "34%" }, { l: "30%", t: "30%" }, { l: "55%", t: "36%" }, { l: "80%", t: "32%" }, { l: "92%", t: "44%" }, { l: "4%", t: "46%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.2%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* data display */}
      <div className="absolute" style={{ left: "7%", right: "7%", top: "4%", height: "34%" }}>
        <svg viewBox="0 0 800 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="8" y="6" width="784" height="168" rx="22" fill="#0D2416" stroke="#7FCB8F" strokeWidth="6" />
          <rect x="24" y="22" width="752" height="136" rx="14" fill="#0A1B10" />
          <text x="400" y="46" textAnchor="middle" fontSize="22" fontWeight="900" fill="#9CE0AF">
            {fa ? "داده‌های ثبت‌شدهٔ مأموریت" : "RECORDED MISSION DATA"}
          </text>
        </svg>
        {/* fact chips */}
        <div className="absolute inset-x-[6%] bottom-[10%] flex justify-around" aria-hidden>
          {/* fact 1: star red */}
          <div className="flex items-center gap-2 rounded-xl" style={{ background: "#10281A", border: "2px solid #3E8E52", padding: "4px 10px" }}>
            <svg viewBox="0 0 24 24" width={26} height={26}><circle cx="12" cy="12" r="9" fill="#EF5350" stroke="#B23832" strokeWidth="2" /><path d="M7 10 q5 -5 10 0" fill="none" stroke="#B23832" strokeWidth="2" /></svg>
            <span className="text-xs font-black" style={{ color: "#DFF3E1" }}>{fa ? "ستاره: قرمز" : "STAR: RED"}</span>
          </div>
          {/* fact 2: three moons */}
          <div className="flex items-center gap-2 rounded-xl" style={{ background: "#10281A", border: "2px solid #3E8E52", padding: "4px 10px" }}>
            <svg viewBox="0 0 40 24" width={34} height={22}>
              <circle cx="8" cy="14" r="5" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="2" />
              <circle cx="20" cy="10" r="5" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="2" />
              <circle cx="32" cy="14" r="5" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="2" />
            </svg>
            <span className="text-xs font-black" style={{ color: "#DFF3E1" }}>{fa ? "قمرها: ۳" : "MOONS: 3"}</span>
          </div>
          {/* fact 3: ping sound */}
          <div className="flex items-center gap-2 rounded-xl" style={{ background: "#10281A", border: "2px solid #3E8E52", padding: "4px 10px" }}>
            <svg viewBox="0 0 44 24" width={34} height={22}>
              <path d="M2 12 h6 M12 4 v16 M17 8 v8 M22 2 v20 M27 8 v8 M32 4 v16 M42 12 h-6" stroke="#FFD154" strokeWidth="3" strokeLinecap="round" fill="none" />
            </svg>
            <span className="text-xs font-black" style={{ color: "#DFF3E1" }}>{fa ? "صدا: پینگ" : "SOUND: PING"}</span>
          </div>
        </div>
      </div>

      {/* aliens + bubbles */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "42%", bottom: "12%" }}>
        <svg viewBox="0 0 900 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {ALIENS.map((a) => {
            const isCaught = caught === a.id;
            const hl = a.liar && hlLiar;
            return (
              <g key={a.id} transform={`translate(${a.x} 200)`} style={{ animation: shakeId === a.id ? "shake-hard .45s ease-in-out" : undefined, filter: isCaught ? "drop-shadow(0 0 16px #EF5350)" : hl ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
                {/* speech bubble */}
                <g transform="translate(0 -118)">
                  <rect x="-105" y="-64" width="210" height="76" rx="14" fill="#F4F1FF" stroke={a.dark} strokeWidth="4" />
                  <path d="M -10 12 L 0 28 L 12 12 Z" fill="#F4F1FF" stroke={a.dark} strokeWidth="4" strokeLinejoin="round" />
                  <foreignObject x="-98" y="-60" width="196" height="70">
                    <div xmlns="http://www.w3.org/1999/xhtml" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", direction: fa ? "rtl" : "ltr" }}>
                      <span style={{ fontSize: 13, fontWeight: 900, color: "#3A2E5C", textAlign: "center", lineHeight: 1.25 }}>{a.claim[fa ? "fa" : "en"]}</span>
                    </div>
                  </foreignObject>
                </g>
                {/* body */}
                <path d="M -34 0 q -6 -52 34 -52 q 40 0 34 52 q -2 14 -34 14 q -32 0 -34 -14 Z" fill={a.body} stroke={a.dark} strokeWidth="5" />
                {/* horns */}
                {a.horns === "antenna" && (
                  <g>
                    <line x1="-12" y1="-50" x2="-20" y2="-72" stroke={a.dark} strokeWidth="5" strokeLinecap="round" />
                    <circle cx="-22" cy="-76" r="7" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
                  </g>
                )}
                {a.horns === "spikes" && (
                  <g>
                    <path d="M -14 -48 L -8 -64 L -2 -48 Z" fill={a.dark} />
                    <path d="M 2 -50 L 8 -68 L 14 -50 Z" fill={a.dark} />
                  </g>
                )}
                {a.horns === "curl" && (
                  <path d="M 8 -50 q 18 -20 4 -34 q -10 -8 -14 2" fill="none" stroke={a.dark} strokeWidth="6" strokeLinecap="round" />
                )}
                {/* eyes */}
                {caught === a.id ? (
                  <g>
                    <path d="M -20 -26 l 12 10 M -8 -26 l -12 10" stroke="#4A2040" strokeWidth="5" strokeLinecap="round" />
                    <path d="M 8 -26 l 12 10 M 20 -26 l -12 10" stroke="#4A2040" strokeWidth="5" strokeLinecap="round" />
                  </g>
                ) : (
                  <g>
                    <circle cx="-13" cy="-22" r="8" fill="#fff" stroke={a.dark} strokeWidth="3" />
                    <circle cx="13" cy="-22" r="8" fill="#fff" stroke={a.dark} strokeWidth="3" />
                    <circle cx="-13" cy="-20" r="3.4" fill="#26343B" />
                    <circle cx="13" cy="-20" r="3.4" fill="#26343B" />
                  </g>
                )}
                <path d="M -10 -6 q 10 8 20 0" fill="none" stroke="#4A2040" strokeWidth="4" strokeLinecap="round" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* tap targets over aliens */}
      {ALIENS.map((a) => (
        <button
          key={a.id}
          onClick={() => tap(a)}
          disabled={!!caught || solved}
          className="absolute rounded-full"
          style={{ left: `${(a.x / 900) * 96 + 2}%`, top: "62%", width: "16%", aspectRatio: "1/1", transform: "translate(-50%,-30%)", background: "transparent", cursor: "pointer" }}
          aria-label={fa ? `گفتهٔ موجود ${a.id}` : `Alien ${a.id} claim`}
        />
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "موجود بنفش دروغ می‌گفت؛ داده‌ها او را لو دادند!" : "The purple alien lied; the data gave it away!"
            : fa ? "حرف هر موجود را با داده‌های نمایشگر مقایسه کن." : "Cross-check every claim against the display data."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "دروغگو پیدا شد! 🕵️" : "Liar caught! 🕵️"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#7FCB8F", "#CE93D8", "#FFB74D"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
