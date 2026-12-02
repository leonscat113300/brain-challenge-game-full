"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 343 — Gauge Zero Pick. DOCX: کدام کپسول اکسیژن خالی است؟ /    */
/* کپسولی را انتخاب کن که نشانگر فشار آن روی صفر است. (مشاهده) Three   */
/* oxygen capsules hang on the ship wall, each with a round pressure   */
/* dial whose needle is DIRECTLY visible: teal reads 100 (green zone), */
/* orange reads 60, purple (slightly deflated, wrinkled body) reads 0  */
/* in the red zone. Pure observation: kid reads the dials and taps the */
/* zero one → win. Tapping a full capsule = mistake with its reading   */
/* quoted + dial/capsule shake.                                        */
/* Differs from L340 (probe-then-answer two-phase) and L305 (rotate to */
/* face the sun): no probing, no rotation — the gauges are readable at */
/* a glance and the answer is the capsule whose needle sits on zero.   */
/* ------------------------------------------------------------------ */

type Cap = {
  id: string;
  x: number;
  y: number;
  body: string;
  dark: string;
  value: number; // gauge reading 0..100
  deflated?: boolean;
};

const CAPS: Cap[] = [
  { id: "teal", x: 180, y: 265, body: "#4DB6AC", dark: "#00796B", value: 100 },
  { id: "orange", x: 450, y: 265, body: "#FFB74D", dark: "#C98820", value: 60 },
  { id: "purple", x: 720, y: 265, body: "#AB47BC", dark: "#6A1B8A", value: 0, deflated: true },
];
const EMPTY = "purple";

/** gauge value → needle angle: 0 = far left, 100 = far right */
const ang = (v: number) => -90 + v * 1.8;

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

const CAP_LABELS = [
  { fa: "کپسول اکسیژن اول", en: "oxygen capsule one" },
  { fa: "کپسول اکسیژن دوم", en: "oxygen capsule two" },
  { fa: "کپسول اکسیژن سوم", en: "oxygen capsule three" },
];

export default function Level343({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = (c: Cap) => {
    if (solved || doneRef.current || shakeId) return; // rate-limited: one action at a time
    if (c.id === EMPTY) {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      setPicked(c.id);
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
      return;
    }
    sfx.fail();
    onMistake({
      fa: `این کپسول پُر است؛ نشانگرش روی ${c.value} است!`,
      en: `This one is full; its gauge reads ${c.value}!`,
    });
    setShakeId(c.id);
    timers.current.push(setTimeout(() => setShakeId(null), 500));
  };

  const hlEmpty = hintPulse > 0 && !picked && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 55%,#0D1428 100%)">
      {/* twinkling stars */}
      {[
        { l: "7%", t: "4%" }, { l: "22%", t: "6%" }, { l: "38%", t: "3%" }, { l: "55%", t: "7%" },
        { l: "72%", t: "4%" }, { l: "88%", t: "7%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.75, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* ship wall panel */}
          <rect x="40" y="108" width="820" height="322" rx="26" fill="#131C33" stroke="#26343B" strokeWidth="6" />
          <rect x="58" y="126" width="784" height="286" rx="18" fill="#182344" stroke="#26343B" strokeWidth="3" opacity="0.85" />
          {[[70, 140], [830, 140], [70, 400], [830, 400], [450, 140], [450, 400]].map(([rx, ry], i) => (
            <circle key={i} cx={rx} cy={ry} r="5" fill="#37474F" />
          ))}
          {/* hanging rail */}
          <rect x="90" y="128" width="720" height="12" rx="6" fill="#37474F" stroke="#26343B" strokeWidth="3" />

          {CAPS.map((c) => {
            const isPicked = picked === c.id;
            const hl = (c.id === EMPTY && hlEmpty) || isPicked;
            return (
              <g key={c.id} transform={`translate(${c.x} ${c.y})`} style={{ animation: shakeId === c.id ? "shake-hard .45s ease-in-out" : undefined, filter: hl ? "drop-shadow(0 0 12px #FFD154)" : isPicked ? "drop-shadow(0 0 16px #A5D6A7)" : undefined }}>
                {/* hook over the rail */}
                <rect x="-7" y="-144" width="14" height="22" rx="5" fill="#78909C" stroke="#455A64" strokeWidth="4" />
                {/* valve */}
                <rect x="-16" y="-130" width="32" height="24" rx="7" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
                <rect x="-7" y="-136" width="14" height="8" rx="3" fill="#546E7A" />
                {/* tank body */}
                <rect x="-45" y="-108" width="90" height="220" rx="42" fill={c.body} stroke={c.dark} strokeWidth="6" />
                <rect x="-30" y="-88" width="12" height="64" rx="6" fill="#FFFFFF" opacity="0.28" />
                {/* wrinkles for the deflated capsule */}
                {c.deflated && (
                  <g fill="none" stroke={c.dark} strokeWidth="4" opacity="0.55" strokeLinecap="round">
                    <path d="M -34 44 q 17 9 34 0 q 17 -9 34 0" />
                    <path d="M -34 72 q 17 9 34 0 q 17 -9 34 0" />
                    <path d="M -30 100 q 15 -10 30 0 q 15 10 30 0" />
                  </g>
                )}
                {/* pressure dial */}
                <g transform="translate(0 -20)">
                  <circle r="31" fill="#F4F6FA" stroke="#37474F" strokeWidth="4" />
                  {/* red (empty) zone at the 0 end, green (full) zone at the 100 end */}
                  <path d="M -22 0 A 22 22 0 0 1 -19.6 -10" fill="none" stroke="#EF5350" strokeWidth="6" strokeLinecap="round" />
                  <path d="M 19.6 -10 A 22 22 0 0 1 22 0" fill="none" stroke="#7FCB8F" strokeWidth="6" strokeLinecap="round" />
                  {[-90, 0, 90].map((t) => (
                    <line key={t} x1={24 * Math.sin((t * Math.PI) / 180)} y1={-24 * Math.cos((t * Math.PI) / 180)} x2={28 * Math.sin((t * Math.PI) / 180)} y2={-28 * Math.cos((t * Math.PI) / 180)} stroke="#607D8B" strokeWidth="3" strokeLinecap="round" />
                  ))}
                  <text x="-30" y="15" textAnchor="middle" fontSize="10" fontWeight="900" fill="#455A64">0</text>
                  <text x="30" y="15" textAnchor="middle" fontSize="10" fontWeight="900" fill="#455A64">100</text>
                  <text x="0" y="-27" textAnchor="middle" fontSize="10" fontWeight="900" fill="#455A64">50</text>
                  {/* needle */}
                  <g transform={`rotate(${ang(c.value)})`}>
                    <line x1="0" y1="4" x2="0" y2="-19" stroke="#EF5350" strokeWidth="4.5" strokeLinecap="round" />
                  </g>
                  <circle r="4.5" fill="#37474F" />
                </g>
                {/* win ring around the empty dial */}
                {isPicked && (
                  <g transform="translate(0 -20)" style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "center" }}>
                    <circle r="38" fill="none" stroke="#7FCB8F" strokeWidth="6" />
                    <path d="M -8 2 L -2 9 L 10 -6" fill="none" stroke="#3E8E44" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* tap targets over the capsules */}
      {CAPS.map((c, i) => (
        <button
          key={c.id}
          onClick={() => tap(c)}
          disabled={!!picked || solved}
          className="absolute rounded-[28px]"
          style={{
            left: `${pctX(c.x)}%`,
            top: `${pctY(c.y)}%`,
            width: `${(150 / 900) * 96}%`,
            aspectRatio: "150 / 240",
            transform: "translate(-50%,-50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? CAP_LABELS[i].fa : CAP_LABELS[i].en}
        />
      ))}

      {/* answer chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#2A3A55", color: "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? "نشانگرها را بخوان: کدام روی صفر است؟" : "Read the gauges: which one reads zero?"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "کپسول بنفش خالی بود؛ نشانگرش روی صفر بود!" : "The purple capsule was empty; its gauge read zero!"
            : fa ? "کدام کپسول اکسیژن خالی است؟ نشانگرهای فشار را بخوان!" : "Which oxygen capsule is empty? Read the pressure gauges!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "کپسول خالی پیدا شد! 🫧" : "Empty capsule found! 🫧"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DB6AC", "#FFD154", "#AB47BC", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
