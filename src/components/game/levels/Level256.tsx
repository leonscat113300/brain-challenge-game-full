"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 256 — The Crowded Bus. DOCX: اتوبوس بیش از حد شلوغ است /       */
/* مسافران را به ترتیب مقصد از اتوبوس پیاده کن تا صندلی خالی شود.       */
/* (مرتب‌سازی) The route board shows the stop order: hospital → school  */
/* → park. Three passengers sit in the bus, each holding a destination  */
/* ticket (icon). Tap the passenger matching the NEXT stop to let them  */
/* walk out the door; wrong order = teaching mistake (ticket wiggles).  */
/* When the bus is empty it drives off happy → win. Differs from        */
/* L208 (recipe pour order) and L252 (position sorting): order comes    */
/* from a route board + tickets.                                        */
/* ------------------------------------------------------------------ */

type Stop = "hospital" | "school" | "park";
const STOPS: Stop[] = ["hospital", "school", "park"];
/** seat index → passenger destination (deliberately shuffled) */
const SEATS: Stop[] = ["park", "hospital", "school"];

const STOP_FA: Record<Stop, string> = { hospital: "بیمارستان", school: "مدرسه", park: "پارک" };
const STOP_EN: Record<Stop, string> = { hospital: "hospital", school: "school", park: "park" };

function StopIcon({ kind, size = 22 }: { kind: Stop; size?: number }) {
  const s = size;
  if (kind === "hospital") {
    return (
      <svg viewBox="0 0 28 28" width={s} height={s} aria-hidden>
        <rect x="1" y="1" width="26" height="26" rx="6" fill="#E8F5E9" stroke="#2E7D32" strokeWidth="2.6" />
        <rect x="11" y="6" width="6" height="16" fill="#EF5350" />
        <rect x="6" y="11" width="16" height="6" fill="#EF5350" />
      </svg>
    );
  }
  if (kind === "school") {
    return (
      <svg viewBox="0 0 30 28" width={s + 2} height={s} aria-hidden>
        <rect x="1" y="10" width="28" height="16" rx="4" fill="#FFF3DC" stroke="#B8860B" strokeWidth="2.6" />
        <path d="M1 10 L15 2 L29 10" fill="none" stroke="#B8860B" strokeWidth="2.6" />
        <rect x="12" y="16" width="6" height="10" fill="#8D6E63" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" width={s} height={s} aria-hidden>
      <circle cx="14" cy="16" r="9" fill="#A5D6A7" stroke="#2E7D32" strokeWidth="2.6" />
      <rect x="12" y="2" width="4" height="10" rx="2" fill="#795548" />
      <rect x="2" y="24" width="24" height="3" rx="1.5" fill="#795548" />
    </svg>
  );
}

export default function Level256({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [offIdx, setOffIdx] = useState<Array<number>>([]); // seat indices already off
  const [leavingIdx, setLeavingIdx] = useState<number | null>(null);
  const [driveOff, setDriveOff] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  const nextStop = STOPS[offIdx.length];
  const allOff = offIdx.length >= STOPS.length;

  const tapPassenger = (seat: number) => () => {
    if (solved || doneRef.current || allOff || leavingIdx !== null) return;
    if (SEATS[seat] === nextStop) {
      setLeavingIdx(seat);
      sfx.whoosh();
      onProgress(0.25 + (offIdx.length + 1) * 0.2);
      timers.current.push(
        setTimeout(() => {
          setOffIdx((list) => [...list, seat]);
          setLeavingIdx(null);
          sfx.pop();
          if (offIdx.length + 1 >= STOPS.length) {
            timers.current.push(
              setTimeout(() => {
                setDriveOff(true);
                sfx.chime();
              }, 500)
            );
            timers.current.push(setTimeout(finish, 1900));
          }
        }, 900)
      );
      return;
    }
    sfx.fail();
    onMistake({
      fa: `بلیت او ${STOP_FA[SEATS[seat]]} است؛ اول مسافرِ ایستگاه ${STOP_FA[nextStop]} پیاده می‌شود!`,
      en: `His ticket says ${STOP_EN[SEATS[seat]]}; the ${STOP_EN[nextStop]} passenger gets off first!`,
    });
  };

  const highlightSeat = hintPulse > 0 && !solved && !done && !allOff ? SEATS.findIndex((s) => s === nextStop) : -1;

  return (
    <Scene bg="linear-gradient(180deg,#E8F5E9 0%,#D7EAD8 100%)">
      {/* route board */}
      <div className="absolute" style={{ left: "20%", top: "6%", width: "60%" }} aria-hidden>
        <svg viewBox="0 0 240 70" className="block w-full">
          <rect x="4" y="4" width="232" height="62" rx="14" fill="#37474F" stroke="#263238" strokeWidth="4" />
          {STOPS.map((s, i) => {
            const x = 46 + i * 76;
            return (
              <g key={s}>
                <circle cx={x} cy="26" r="16" fill={i < offIdx.length ? "#7CFFB2" : "#546E7A"} stroke="#263238" strokeWidth="3" />
                <text x={x} y="32" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFF">
                  {fa ? ["۱", "۲", "۳"][i] : i + 1}
                </text>
                <g transform={`translate(${x - 11} 46)`}>
                  <StopIcon kind={s} size={22} />
                </g>
                <text x={x} y="30" textAnchor="middle" fontSize="0" fill="none">
                  {STOP_EN[s]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* bus */}
      <div className="absolute" style={{ left: "8%", top: "30%", width: "84%", transform: driveOff ? undefined : undefined }} aria-hidden>
        <svg viewBox="0 0 420 160" className="block w-full" style={{ transform: driveOff ? "translateX(120%)" : "translateX(0)", transition: "transform 1.3s ease-in-out", animation: driveOff ? undefined : "breathe 2.2s ease-in-out infinite" }}>
          {/* bus body */}
          <rect x="6" y="10" width="408" height="110" rx="20" fill="#FFB74D" stroke="#263238" strokeWidth="5" />
          <rect x="6" y="70" width="408" height="14" fill="#FFA726" opacity="0.6" />
          {/* door (right side) */}
          <rect x="362" y="26" width="40" height="86" rx="8" fill="#E0F7FA" stroke="#263238" strokeWidth="4" />
          <line x1="382" y1="26" x2="382" y2="112" stroke="#263238" strokeWidth="3" />
          {/* windows + passengers */}
          {SEATS.map((dest, i) => {
            const x = 34 + i * 104;
            const gone = offIdx.includes(i);
            const leaving = leavingIdx === i;
            return (
              <g key={i}>
                <rect x={x} y="26" width="86" height="52" rx="10" fill={gone ? "#CFD8DC" : "#FFF3DC"} stroke="#263238" strokeWidth="4" opacity={gone ? 0.5 : 1} />
                {!gone && (
                  <g transform={`translate(${x + 6} 32)`}>
                    <g style={leaving ? { transform: `translateX(${322 - x}px)`, transition: "transform .8s ease-in", opacity: 0.4 } : undefined}>
                      {/* passenger */}
                      <circle cx="14" cy="12" r="10" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
                      <rect x="4" y="22" width="20" height="20" rx="7" fill={["#7E57C2", "#4DB6AC", "#EF5350"][i]} stroke="#3B2E5A" strokeWidth="3" />
                      {/* ticket */}
                      <rect x="30" y="8" width="42" height="34" rx="6" fill="#FFF" stroke="#3B2E5A" strokeWidth="2.5" />
                      <g transform="translate(36 14)">
                        <StopIcon kind={dest} size={20} />
                      </g>
                    </g>
                  </g>
                )}
              </g>
            );
          })}
          {/* wheels */}
          <circle cx="90" cy="128" r="20" fill="#37474F" stroke="#263238" strokeWidth="4" />
          <circle cx="330" cy="128" r="20" fill="#37474F" stroke="#263238" strokeWidth="4" />
          {/* face on bus front */}
          <circle cx="412" cy="60" r="0" fill="none" />
        </svg>

        {/* passenger tap zones */}
        {SEATS.map((_, i) => {
          const x = 34 + i * 104;
          return (
            <button
              key={i}
              onClick={tapPassenger(i)}
              disabled={solved || done || offIdx.includes(i) || leavingIdx !== null}
              aria-label={fa ? `مسافر ${i + 1}` : `passenger ${i + 1}`}
              className="absolute cursor-pointer rounded-xl"
              style={{
                left: `${((x + 4) / 420) * 100}%`,
                top: `${(26 / 160) * 100}%`,
                width: `${(78 / 420) * 100}%`,
                height: `${(54 / 160) * 100}%`,
                background: "transparent",
                border: "none",
                filter: highlightSeat === i ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            />
          );
        })}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33691E]">
          {allOff
            ? fa
              ? "همه پیاده شدند؛ اتوبوس سبک شد!"
              : "Everyone off — the bus is light again!"
            : fa
              ? `اول مسافرِ ایستگاه «${STOP_FA[nextStop]}» را لمس کن.`
              : `Tap the ${STOP_EN[nextStop]} passenger first.`}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFB74D", color: "#3B2E5A", border: "3px solid #E65100", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ترتیب ایستگاه‌ها درست بود!" : "Perfect stop order!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFB74D", "#7CFFB2", "#4DB6AC", "#EF5350"][i]} stroke="#E65100" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
