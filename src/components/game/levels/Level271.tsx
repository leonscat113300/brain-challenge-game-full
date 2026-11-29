"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 271 — The Postman's Letters. DOCX: پستچی نامه‌ها را اشتباه     */
/* توزیع کرده است / نامه‌ها را بر اساس شمارهٔ خانه به صندوق‌های درست     */
/* بکش. (تطبیق) Three envelopes (numbers ۴, ۹, ۱۵) sit shuffled on the  */
/* postman's tray; three houses right side carry mailboxes numbered    */
/* ۴, ۹, ۱۵. Drag each letter onto the mailbox with the same number —  */
/* it slides in with a flag pop. All three delivered → the postman     */
/* waves and the letters' flags pop → win. Wrong mailbox = mistake.    */
/* Differs from L260 (single letter to house 12): a full 3x3 number    */
/* matching board.                                                     */
/* ------------------------------------------------------------------ */

type Num = "4" | "9" | "15";
const toFa = (n: Num) => (n === "4" ? "۴" : n === "9" ? "۹" : "۱۵");
const HOUSES: Array<{ num: Num; left: string; top: string; roof: string; wall: string }> = [
  { num: "9", left: "36%", top: "10%", roof: "#EF5350", wall: "#FFF3C4" },
  { num: "15", left: "66%", top: "26%", roof: "#66BB6A", wall: "#E1F5FE" },
  { num: "4", left: "38%", top: "48%", roof: "#FFB74D", wall: "#F1F8E9" },
];

export default function Level271({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [delivered, setDelivered] = useState<Num[]>([]);
  const [waving, setWaving] = useState(false);
  const [done, setDone] = useState(false);
  const letterRefs = useRef<Partial<Record<Num, HTMLDivElement | null>>>({});
  const boxRefs = useRef<Partial<Record<Num, HTMLDivElement | null>>>({});
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const all = delivered.length === 3;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  };

  const deliver = (n: Num, ok: boolean) => {
    if (doneRef.current || delivered.includes(n)) return;
    if (!ok) {
      sfx.tick();
      onMistake({
        fa: "این صندوق شمارهٔ دیگری دارد؛ نامه را به صندوق هم‌شماره بکش!",
        en: "That mailbox has a different number; match the letter to its own box!",
      });
      return;
    }
    const next = [...delivered, n];
    setDelivered(next);
    sfx.pop();
    onProgress(next.length / 3 * 0.85);
    if (next.length === 3) {
      timers.current.push(
        setTimeout(() => {
          setWaving(true);
          sfx.whoosh();
          timers.current.push(setTimeout(() => sfx.chime(), 700));
          timers.current.push(setTimeout(finish, 1800));
        }, 450)
      );
    }
  };

  /* three separate drag hooks (fixed order) */
  const drag4 = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!letterRefs.current["4"] && !!boxRefs.current["4"] && overElement(letterRefs.current["4"]!, boxRefs.current["4"]!, 22);
    deliver("4", ok);
  });
  const drag9 = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!letterRefs.current["9"] && !!boxRefs.current["9"] && overElement(letterRefs.current["9"]!, boxRefs.current["9"]!, 22);
    deliver("9", ok);
  });
  const drag15 = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!letterRefs.current["15"] && !!boxRefs.current["15"] && overElement(letterRefs.current["15"]!, boxRefs.current["15"]!, 22);
    deliver("15", ok);
  });
  const dragFor = (n: Num) => (n === "4" ? drag4 : n === "9" ? drag9 : drag15);

  const remaining: Num[] = (["4", "9", "15"] as Num[]).filter((n) => !delivered.includes(n));
  const highlightAll = hintPulse > 0 && !solved && !all;

  /* shuffled tray positions */
  const trayPos: Record<Num, { left: string; top: string; rot: number }> = {
    "15": { left: "2%", top: "16%", rot: -8 },
    "4": { left: "9%", top: "36%", rot: 6 },
    "9": { left: "3%", top: "58%", rot: -4 },
  };

  return (
    <Scene bg="linear-gradient(180deg,#E3F2FD 0%,#E6EEE3 55%,#D7E3C8 100%)">
      {/* sun */}
      <div className="pointer-events-none absolute" style={{ left: "8%", top: "4%" }} aria-hidden>
        <div className="rounded-full" style={{ width: 34, height: 34, background: "#FFE082", border: "3px solid #FFB300", animation: "breathe 3s ease-in-out infinite" }} />
      </div>

      {/* postman */}
      <div className="absolute" style={{ left: "0%", top: "66%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 120 190" className="block w-full">
          <circle cx="58" cy="34" r="22" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M40 30 a22 22 0 0 1 36 -8 q-14 -6 -26 0 q-8 4 -10 8 Z" fill="#455A64" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="51" cy="34" r="2" fill="#3B2E5A" />
          <circle cx="66" cy="34" r="2" fill="#3B2E5A" />
          <path d={all || done ? "M50 44 q8 7 16 0" : "M51 45 q7 4 14 0"} stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <rect x="38" y="56" width="40" height="48" rx="12" fill="#29B6F6" stroke="#3B2E5A" strokeWidth="3.5" />
          {/* mail bag */}
          <path d="M36 66 q-16 10 -12 40 q2 14 14 14" fill="none" stroke="#8D6E63" strokeWidth="6" strokeLinecap="round" />
          {waving || done ? (
            <path d="M40 64 q-18 -10 -20 -28" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" style={{ animation: "bob 1s ease-in-out infinite" }} />
          ) : (
            <path d="M40 64 q-12 6 -12 18" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
          )}
          <path d="M76 64 q10 6 8 20" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
          <path d="M48 104 l-4 46 M68 104 l4 46" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>

      {/* houses with mailboxes */}
      {HOUSES.map((h) => {
        const isDelivered = delivered.includes(h.num) || done;
        return (
          <div key={h.num} className="absolute" style={{ left: h.left, top: h.top, width: "26%" }} aria-hidden>
            <svg viewBox="0 0 150 170" className="block w-full">
              <rect x="10" y="52" width="130" height="112" rx="8" fill={h.wall} stroke="#5D4037" strokeWidth="4.5" />
              <path d="M2 56 L75 8 L148 56 Z" fill={h.roof} stroke="#4E342E" strokeWidth="4.5" />
              <rect x="26" y="76" width="26" height="26" rx="4" fill="#FFF" stroke="#5D4037" strokeWidth="3" />
              <rect x="98" y="76" width="26" height="26" rx="4" fill="#FFF" stroke="#5D4037" strokeWidth="3" />
              <rect x="62" y="108" width="26" height="56" rx="5" fill="#8D6E63" stroke="#4E342E" strokeWidth="3.5" />
              {/* house number plate on the door */}
              <circle cx="75" cy="126" r="10" fill="#FFF" stroke="#4E342E" strokeWidth="2.5" />
              <text x="75" y="130" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4E342E">{fa ? toFa(h.num) : h.num}</text>
              {/* mailbox on a post */}
              <rect x="112" y="150" width="8" height="18" fill="#6D4C41" />
              <rect x="96" y="128" width="40" height="24" rx="7" fill={isDelivered ? "#7CB342" : "#78909C"} stroke="#37474F" strokeWidth="3.5" />
              {/* flag pops when delivered */}
              <path d="M132 128 l0 -14 l10 4 l-10 4" fill={isDelivered ? "#E53935" : "#B0BEC5"} stroke="#37474F" strokeWidth="2.5" style={{ transform: isDelivered ? "rotate(0deg)" : "rotate(-40deg)", transformOrigin: "132px 128px", transition: "transform .35s ease" }} />
              <text x="116" y="145" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFF">{fa ? toFa(h.num) : h.num}</text>
            </svg>
            {/* mailbox drop zone */}
            <div ref={(el) => { boxRefs.current[h.num] = el; }} className="absolute" style={{ left: "58%", top: "72%", width: "40%", height: "26%" }} aria-hidden />
          </div>
        );
      })}

      {/* letters on the tray */}
      {remaining.map((n) => {
        const drag = dragFor(n);
        const p = trayPos[n];
        return (
          <div
            key={n}
            ref={(el) => {
              letterRefs.current[n] = el;
            }}
            {...drag.bind}
            aria-label={fa ? `نامهٔ شمارهٔ ${toFa(n)}` : `letter number ${n}`}
            className="absolute cursor-grab"
            style={{ left: p.left, top: p.top, width: "13%", transform: `translate(${drag.x}px, ${drag.y}px) rotate(${p.rot}deg)`, touchAction: "none", filter: highlightAll ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 76 54" className="block w-full">
              <rect x="2" y="6" width="72" height="46" rx="6" fill="#FFF" stroke="#37474F" strokeWidth="3.5" />
              <path d="M2 10 L38 32 L74 10" fill="none" stroke="#37474F" strokeWidth="3" />
              <circle cx="38" cy="40" r="11" fill="#FFB300" stroke="#8D5B00" strokeWidth="2.5" />
              <text x="38" y="44.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#4E342E">{fa ? toFa(n) : n}</text>
            </svg>
          </div>
        );
      })}

      {/* delivered letters indicator */}
      <div className="absolute flex gap-1.5" style={{ right: "6%", top: "6%" }} aria-hidden>
        {(["4", "9", "15"] as Num[]).map((n) => (
          <div
            key={n}
            className="flex items-center justify-center text-xs font-black"
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              background: delivered.includes(n) || done ? "#7CFFB2" : "#E0E0E0",
              border: `3px solid ${delivered.includes(n) || done ? "#1B5E20" : "#9E9E9E"}`,
              color: "#33691E",
            }}
          >
            {delivered.includes(n) || done ? "✓" : fa ? toFa(n) : n}
          </div>
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33691E]">
          {done
            ? fa
              ? "همهٔ نامه‌ها به خانهٔ خودشان رسید!"
              : "Every letter reached its own house!"
            : waving
              ? fa
                ? "پستچی خوشحال است!"
                : "The postman is happy!"
              : all
                ? fa
                  ? "توزیع کامل شد!"
                  : "All delivered!"
                : fa
                  ? "هر نامه را به صندوق هم‌شماره‌اش بکش."
                  : "Drag each letter to the mailbox with the same number."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#29B6F6", color: "#fff", border: "3px solid #0277BD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "توزیع درست!" : "Sorted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFB300", "#FFD54F", "#7CFFB2", "#4DD0E1"][i]} stroke="#0277BD" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
