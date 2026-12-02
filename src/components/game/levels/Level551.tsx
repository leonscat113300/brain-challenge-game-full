"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 551 — The Three Doors («سه در»). DOCX (551):                   */
/* «استاد معماها سه در نشان می‌دهد؛ فقط یکی به خروجی می‌رسد» — check    */
/* the writing on each door and pick the one whose sentence MATCHES    */
/* the environment signs.                                              */
/* Concrete evidence: door 1 carries a cobweb (so «I open every day!»  */
/* is a lie), door 2 carries a real heavy padlock (so «my lock is only */
/* decorative!» is a lie), door 3 has fresh footprints leading to it   */
/* (so «the exit is behind me; the footprints reach me» is TRUE).      */
/* Mechanic: Statement-Sign Consistency Pick (medium). Final Trial.    */
/* INTERACTION: tap a door — wrong doors get contradiction toasts,     */
/* the consistent door opens with light.                               */
/* WIN: light burst in door 3, banner + confetti. hintPulse: door 3.   */
/* DIFFERS from Mirror-Slide Hidden Door / Gate Reflection: pure        */
/* sentence-vs-evidence inference, no physical manipulation.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#827717", "#FFD154", "#C9A227", "#AFA02C"];

const DOORS = [
  {
    x: 200,
    plaque: { fa: "من هر روز باز می‌شوم!", en: "I open every day!" },
    lie: { fa: "تار عنکبوت خلافش را ثابت می‌کند؛ این در مدت‌ها بسته بوده!", en: "The cobweb proves otherwise — this door has been shut for ages!" },
  },
  {
    x: 450,
    plaque: { fa: "قفل من فقط تزئینی است!", en: "My lock is only decorative!" },
    lie: { fa: "این قفل خیلی واقعی و خیلی سنگین است!", en: "That lock is very real — and very heavy!" },
  },
  {
    x: 700,
    plaque: { fa: "خروجی پشت من است؛ ردپاها به من می‌رسند.", en: "The exit is behind me; the footprints reach me." },
  },
];

export default function Level551({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function pick(i: number) {
    if (solved || celebrate) return;
    if (i === 2) {
      sfx.pop();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => win(), 800));
    } else {
      const lie = DOORS[i].lie;
      if (lie) wrong(lie);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F4F1DC">
      <style>{`
        @keyframes l551-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l551-glow { 0%,100% { opacity: .55; } 50% { opacity: .95; } }
      `}</style>

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E7E2C8" stroke="#827717" strokeWidth="7" />
          {/* floor */}
          <rect x="6" y="318" width="888" height="136" rx="24" fill="#D9CFA6" />

          {DOORS.map((d, i) => {
            const x1 = d.x - 55;
            const x2 = d.x + 55;
            const open = i === 2 && celebrate;
            return (
              <g key={`d${i}`}>
                {/* frame */}
                <path d={`M ${x1} 318 L ${x1} 210 Q ${x1} 178 ${d.x - 30} 178 L ${d.x + 30} 178 Q ${x2} 178 ${x2} 210 L ${x2} 318 Z`} fill={open ? "#FFD154" : "#8D6E3F"} stroke="#5d4700" strokeWidth="6" />
                {/* inner panel */}
                <path d={`M ${x1 + 10} 318 L ${x1 + 10} 214 Q ${x1 + 10} 188 ${d.x - 22} 188 L ${d.x + 22} 188 Q ${x2 - 10} 188 ${x2 - 10} 214 L ${x2 - 10} 318 Z`} fill={open ? "#FFE792" : "#A5814F"} stroke="#5d4700" strokeWidth="3" style={open ? { animation: "l551-glow 1.2s ease-in-out infinite" } : undefined} />
                {/* panels lines */}
                {!open && (
                  <g stroke="#7A5F38" strokeWidth="3">
                    <line x1={d.x - 26} y1="196" x2={d.x - 26} y2="310" />
                    <line x1={d.x + 26} y1="196" x2={d.x + 26} y2="310" />
                  </g>
                )}
                {/* knob */}
                <circle cx={d.x + 34} cy="250" r="7" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />

                {/* door 1 cobweb */}
                {i === 0 && (
                  <g stroke="#EDE6D2" strokeWidth="2.5" fill="none">
                    <line x1={x1} y1="178" x2={x1 + 34} y2="212" />
                    <line x1={x1} y1="178" x2={x1 + 18} y2="226" />
                    <line x1={x1} y1="178" x2={x1 + 38} y2="192" />
                    <path d={`M ${x1 + 12} 190 Q ${x1 + 20} 196 ${x1 + 24} 206`} />
                    <path d={`M ${x1 + 22} 186 Q ${x1 + 28} 194 ${x1 + 30} 202`} />
                    <path d={`M ${x1 + 30} 182 Q ${x1 + 34} 186 ${x1 + 36} 190`} />
                    <circle cx={x1 + 26} cy="208" r="5" fill="#EDE6D2" stroke="none" />
                  </g>
                )}

                {/* door 2 padlock */}
                {i === 1 && (
                  <g>
                    <path d={`M ${d.x - 12} 262 v -14 q 0 -12 12 -12 q 12 0 12 12 v 14`} fill="none" stroke="#5d4700" strokeWidth="7" />
                    <rect x={d.x - 20} y="262" width="40" height="30" rx="8" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
                    <circle cx={d.x} cy="276" r="5" fill="#5d4700" />
                  </g>
                )}

                {/* door 3 light rays when open */}
                {open && (
                  <g stroke="#FFF3CD" strokeWidth="4" strokeLinecap="round" opacity="0.85">
                    <line x1={d.x} y1="220" x2={d.x} y2="300" />
                    <line x1={d.x - 18} y1="238" x2={d.x + 18} y2="282" />
                    <line x1={d.x + 18} y1="238" x2={d.x - 18} y2="282" />
                  </g>
                )}
              </g>
            );
          })}

          {/* footprints leading to door 3 */}
          {[
            [420, 396, -30], [470, 380, -12], [520, 366, 0], [570, 356, 8], [620, 350, 14], [662, 346, 18],
          ].map(([fx, fy, rot], i) => (
            <ellipse key={`fp${i}`} cx={fx} cy={fy} rx="8" ry="13" fill="#6B5A33" transform={`rotate(${rot} ${fx} ${fy})`} opacity={i % 2 ? 0.75 : 0.95} />
          ))}
        </svg>
      </div>

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(56)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "فقط دری را باز کن که حرفش با نشانه‌های محیط جور درمی‌آید!" : "Open only the door whose sentence matches the signs!"}
        </span>
      </div>

      {/* door tap zones */}
      {DOORS.map((d, i) => (
        <button
          key={`dz${i}`}
          type="button"
          onClick={() => pick(i)}
          disabled={frozen}
          aria-label={fa ? `در ${i + 1}` : `door ${i + 1}`}
          className="absolute block rounded-2xl border-0 bg-transparent p-0 transition-transform active:scale-105"
          style={{
            left: `${pctX(d.x)}%`,
            top: `${pctY(250)}%`,
            width: 76,
            height: 106,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
            animation: hl && i === 2 ? "l551-hint 1.1s ease-in-out infinite" : undefined,
          }}
        />
      ))}

      {/* plaques */}
      {DOORS.map((d, i) => (
        <div key={`pl${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(d.x)}%`, top: `${pctY(372)}%`, width: 106, transform: "translate(-50%, -50%)", zIndex: 18 }} role="status">
          <span className="block rounded-lg px-1 py-0.5 text-center text-[7px] font-black leading-[9px]" style={{ background: "#FFFDF5", border: "2px solid #827717", color: "#5a5233" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? d.plaque.fa : d.plaque.en}
          </span>
        </div>
      ))}

      {/* door numbers */}
      {DOORS.map((d, i) => (
        <div key={`dn${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(d.x)}%`, top: `${pctY(160)}%`, transform: "translate(-50%, -50%)", zIndex: 18 }} aria-hidden>
          <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black" style={{ background: "#827717", color: "#FFF7DE" }}>
            {i + 1}
          </span>
        </div>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "86%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "94.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6d5c00]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "درِ سوم حرفش با ردپاها جور بود؛ راه خروج پیدا شد!"
              : "Door 3 matched the footprints — the exit is found!"
            : fa
              ? "جملهٔ هر در را با تار عنکبوت، قفل و ردپاها بسنج."
              : "Check each sentence against web, lock and footprints."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راه خروج پیدا شد!" : "The exit is found!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
