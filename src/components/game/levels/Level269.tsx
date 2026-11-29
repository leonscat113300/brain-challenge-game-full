"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 269 — The Safe Bike Lane. DOCX: کدام مسیر دوچرخه‌سواری         */
/* امن‌تر است؟ / مسیر مشخص‌شده با خط دوچرخه را انتخاب کن که از           */
/* خیابان خودروها جداست. (مشاهده) Three routes leave the house on the   */
/* left: TOP — sidewalk with a round red "no bicycles" sign; MIDDLE —   */
/* shares the gray car road (cars driving on it); BOTTOM — a green      */
/* hedge-separated bike lane with a white bike line (correct). Tapping  */
/* the correct lane → the cyclist rides along it happily → win.         */
/* Wrong taps = mistake explaining why it is unsafe. Differs from       */
/* L262 (metro trace) & L265 (windows): route-safety comparison with    */
/* sign semantics.                                                      */
/* ------------------------------------------------------------------ */

export default function Level269({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<"top" | "mid" | "bot" | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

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

  const pick = (r: "top" | "mid" | "bot") => {
    if (solved || doneRef.current || picked) return;
    if (r === "bot") {
      setPicked("bot");
      sfx.whoosh();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.chime(), 900));
      timers.current.push(setTimeout(finish, 1900));
    } else {
      sfx.fail();
      onMistake(
        r === "top"
          ? {
              fa: "علامت قرمز یعنی این مسیر برای دوچرخه ممنوع است!",
              en: "The red sign means bikes are forbidden on this path!",
            }
          : {
              fa: "این مسیر همان خیابان خودروهاست؛ جدای از آن نیست!",
              en: "That is the car road itself — not separated from it!",
            }
      );
    }
  };

  const riding = picked === "bot" && !done;

  return (
    <Scene bg="linear-gradient(180deg,#E8F5E9 0%,#D5EBD8 58%,#C8E0CC 100%)">
      {/* house at left */}
      <div className="absolute" style={{ left: "2%", top: "38%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 130 120" className="block w-full">
          <rect x="14" y="44" width="102" height="70" rx="8" fill="#FFB74D" stroke="#8D5B00" strokeWidth="4.5" />
          <path d="M6 48 L65 8 L124 48 Z" fill="#E57373" stroke="#B74D4D" strokeWidth="4.5" />
          <rect x="54" y="74" width="24" height="40" rx="4" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          <rect x="26" y="58" width="18" height="18" rx="3" fill="#FFF8E1" stroke="#8D5B00" strokeWidth="3" />
          <rect x="88" y="58" width="18" height="18" rx="3" fill="#FFF8E1" stroke="#8D5B00" strokeWidth="3" />
        </svg>
      </div>

      {/* map area with three routes */}
      <div className="absolute" style={{ left: "24%", top: "4%", width: "74%", height: "92%" }} aria-hidden>
        <svg viewBox="0 0 380 300" className="block h-full w-full">
          {/* TOP sidewalk route with no-bikes sign */}
          <path d="M8 60 C110 30 250 34 372 54" fill="none" stroke="#CFD8DC" strokeWidth="26" strokeLinecap="round" />
          <path d="M8 60 C110 30 250 34 372 54" fill="none" stroke="#ECEFF1" strokeWidth="16" strokeLinecap="round" />
          <circle cx="130" cy="38" r="17" fill="#FFF" stroke="#C62828" strokeWidth="5" />
          <g transform="rotate(0 130 38)">
            <circle cx="130" cy="38" r="6" fill="none" stroke="#C62828" strokeWidth="2.5" />
            <circle cx="130" cy="38" r="2" fill="#C62828" />
          </g>
          <line x1="119" y1="27" x2="141" y2="49" stroke="#C62828" strokeWidth="4" />

          {/* MIDDLE car road */}
          <path d="M8 150 C120 130 240 168 372 150" fill="none" stroke="#78909C" strokeWidth="34" strokeLinecap="round" />
          <path d="M8 150 C120 130 240 168 372 150" fill="none" stroke="#FFF" strokeWidth="4" strokeDasharray="12 10" />
          {/* cars on the middle road */}
          <g>
            <rect x="120" y="122" width="34" height="18" rx="6" fill="#E53935" stroke="#B71C1C" strokeWidth="2.5" />
            <rect x="126" y="112" width="20" height="12" rx="4" fill="#EF9A9A" stroke="#B71C1C" strokeWidth="2" />
            <circle cx="128" cy="142" r="5" fill="#37474F" />
            <circle cx="148" cy="142" r="5" fill="#37474F" />
            <rect x="236" y="158" width="34" height="18" rx="6" fill="#5C6BC0" stroke="#283593" strokeWidth="2.5" />
            <rect x="242" y="148" width="20" height="12" rx="4" fill="#9FA8DA" stroke="#283593" strokeWidth="2" />
            <circle cx="244" cy="178" r="5" fill="#37474F" />
            <circle cx="264" cy="178" r="5" fill="#37474F" />
          </g>

          {/* BOTTOM bike lane: hedge + separated lane with bike line */}
          <path d="M8 236 C120 262 250 252 372 236" fill="none" stroke="#66BB6A" strokeWidth="40" strokeLinecap="round" />
          <path d="M8 236 C120 262 250 252 372 236" fill="none" stroke="#81C784" strokeWidth="30" strokeLinecap="round" />
          <path d="M8 236 C120 262 250 252 372 236" fill="none" stroke="#FFF" strokeWidth="5" strokeDasharray="14 12" />
          {/* hedge blobs */}
          {[40, 90, 140, 190, 240, 290, 340].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 === 0 ? 208 : 214} r="13" fill="#2E7D32" stroke="#1B5E20" strokeWidth="3" />
          ))}
          {/* destination park sign */}
          <rect x="340" y="196" width="30" height="26" rx="5" fill="#4CAF50" stroke="#1B5E20" strokeWidth="3" />
          <text x="355" y="215" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFF">P</text>
        </svg>

        {/* tap zones */}
        <button
          onClick={() => pick("top")}
          disabled={solved || done || picked !== null}
          aria-label={fa ? "مسیر بالایی" : "top path"}
          className="absolute cursor-pointer"
          style={{ left: "0%", top: "4%", width: "100%", height: "24%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved && picked === null ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
        <button
          onClick={() => pick("mid")}
          disabled={solved || done || picked !== null}
          aria-label={fa ? "مسیر وسط" : "middle road"}
          className="absolute cursor-pointer"
          style={{ left: "0%", top: "38%", width: "100%", height: "24%", background: "transparent", border: "none" }}
        />
        <button
          onClick={() => pick("bot")}
          disabled={solved || done || picked !== null}
          aria-label={fa ? "مسیر دوچرخه" : "bike lane"}
          className="absolute cursor-pointer"
          style={{ left: "0%", top: "70%", width: "100%", height: "26%", background: "transparent", border: "none", filter: hintPulse > 0 && !solved && picked === null ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* cyclist rides the bottom lane after picking */}
      <div className="pointer-events-none absolute" style={{ left: "4%", top: "70%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 110 90" className="block w-full" style={{ transform: riding || done ? "translateX(430%) scale(1.08)" : "translateX(0)", transition: "transform 1.8s ease-in-out" }}>
          <circle cx="26" cy="64" r="18" fill="none" stroke="#37474F" strokeWidth="5" />
          <circle cx="26" cy="64" r="18" fill="none" stroke="#90A4AE" strokeWidth="2" strokeDasharray="3 6" />
          <circle cx="84" cy="64" r="18" fill="none" stroke="#37474F" strokeWidth="5" />
          <circle cx="84" cy="64" r="18" fill="none" stroke="#90A4AE" strokeWidth="2" strokeDasharray="3 6" />
          <path d="M26 64 L48 42 L84 64 L62 64 Z" fill="none" stroke="#E91E63" strokeWidth="5" strokeLinecap="round" />
          <circle cx="52" cy="16" r="11" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M43 12 a11 11 0 0 1 18 -2" fill="#D84315" stroke="#3B2E5A" strokeWidth="2.5" />
          <circle cx="49" cy="16" r="1.6" fill="#3B2E5A" />
          <circle cx="56" cy="16" r="1.6" fill="#3B2E5A" />
          <path d={riding || done ? "M46 22 q6 6 12 0" : "M47 23 q5 3 10 0"} stroke="#3B2E5A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <rect x="44" y="27" width="17" height="18" rx="7" fill="#26A69A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M50 44 l-4 18 M58 44 l2 18" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33691E]">
          {done
            ? fa
              ? "مسیر امن انتخاب شد!"
              : "The safe lane chosen!"
            : riding
              ? fa
                ? "دوچرخه‌سوار در مسیر امن می‌راند!"
                : "The cyclist rides the safe lane!"
              : fa
                ? "مسیر جداشده از خیابان خودروها را پیدا کن."
                : "Find the lane separated from the car road."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E7D32", color: "#fff", border: "3px solid #1B5E20", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مسیر امن!" : "Safe ride!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#66BB6A", "#FFD54F", "#4DD0E1", "#F06292"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
