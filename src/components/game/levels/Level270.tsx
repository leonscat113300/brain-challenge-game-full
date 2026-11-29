"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 270 — The Broken Wire. DOCX: چراغ عابر پیاده خراب شده است /    */
/* سیم قطع‌شده را وصل کن و دکمهٔ عبور را فشار بده. (ترکیب اشیا)          */
/* A crossing pole holds a pedestrian light (red ✋) and a button box.  */
/* Its cable is cut: TWO loose ends (red-tagged, yellow-tagged) dangle  */
/* and spark. Drag each end onto its matching-color terminal on the     */
/* control box — sparks stop per splice. When BOTH are connected, tap   */
/* the crossing button: the light flips to the green walk icon and the  */
/* pedestrian crosses → win. Wrong terminal = mistake; pressing the     */
/* button early = mistake. Differs from L261 (single plug + master      */
/* switch): dual color-coded wire splices feeding the same circuit.     */
/* ------------------------------------------------------------------ */

type EndId = "red" | "yellow";

export default function Level270({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [spliced, setSpliced] = useState<EndId[]>([]);
  const [green, setGreen] = useState(false);
  const [walking, setWalking] = useState(false);
  const [done, setDone] = useState(false);
  const endRefs = useRef<Partial<Record<EndId, HTMLDivElement | null>>>({});
  const termRefs = useRef<Partial<Record<EndId, HTMLDivElement | null>>>({});
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const both = spliced.length === 2;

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

  const splice = (id: EndId, ok: boolean) => {
    if (doneRef.current || spliced.includes(id) || green) return;
    if (!ok) {
      sfx.tick();
      onMistake({
        fa: "هر سر سیم را روی ترمینالِ هم‌رنگ خودش رها کن!",
        en: "Drop each wire end onto its matching-color terminal!",
      });
      return;
    }
    const next = [...spliced, id];
    setSpliced(next);
    sfx.click();
    onProgress(0.25 + next.length * 0.27);
    timers.current.push(setTimeout(() => sfx.sparkle(), 220));
    if (next.length === 2) {
      timers.current.push(setTimeout(() => sfx.chime(), 450));
    }
  };

  const redDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!endRefs.current.red && !!termRefs.current.red && overElement(endRefs.current.red!, termRefs.current.red!, 20);
    splice("red", ok);
  });
  const yellowDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!endRefs.current.yellow && !!termRefs.current.yellow && overElement(endRefs.current.yellow!, termRefs.current.yellow!, 20);
    splice("yellow", ok);
  });
  const dragFor = (id: EndId) => (id === "red" ? redDrag : yellowDrag);

  const pressButton = () => {
    if (solved || doneRef.current || green) return;
    if (!both) {
      sfx.fail();
      onMistake({
        fa: spliced.length === 0
          ? "سیم‌ها هنوز قطع‌اند؛ اول هر دو سر را وصل کن!"
          : "یک سر سیم هنوز باز است!",
        en: spliced.length === 0
          ? "The wires are still cut; connect both ends first!"
          : "One wire end is still loose!",
      });
      return;
    }
    setGreen(true);
    sfx.unlock();
    onProgress(0.9);
    timers.current.push(
      setTimeout(() => {
        setWalking(true);
        sfx.whoosh();
        timers.current.push(setTimeout(() => sfx.chime(), 900));
        timers.current.push(setTimeout(finish, 2000));
      }, 700)
    );
  };

  const highlightEnds = hintPulse > 0 && !solved && !both;
  const highlightButton = hintPulse > 0 && !solved && both && !green;

  return (
    <Scene bg="linear-gradient(180deg,#FFE0B2 0%,#FFD9A0 58%,#E0C9A6 100%)">
      {/* road + zebra stripes */}
      <div className="absolute inset-x-0" style={{ bottom: 0, height: "26%" }} aria-hidden>
        <svg viewBox="0 0 400 70" className="block h-full w-full" preserveAspectRatio="none">
          <rect x="0" y="0" width="400" height="70" fill="#546E7A" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={10 + i * 56} y="22" width="30" height="26" rx="3" fill="#ECEFF1" opacity="0.9" />
          ))}
        </svg>
      </div>

      {/* pedestrian walking after green */}
      {walking && (
        <div className="pointer-events-none absolute" style={{ left: "8%", top: "58%", width: "12%" }} aria-hidden>
          <svg viewBox="0 0 60 90" className="block w-full" style={{ transform: done ? "translateX(600%)" : "translateX(120%)", transition: "transform 1.8s ease-in-out" }}>
            <circle cx="30" cy="16" r="11" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M21 12 a11 11 0 0 1 18 -1" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="2.5" />
            <circle cx="27" cy="16" r="1.6" fill="#3B2E5A" />
            <circle cx="34" cy="16" r="1.6" fill="#3B2E5A" />
            <rect x="21" y="28" width="18" height="24" rx="8" fill="#FFB300" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M24 52 l-4 24 M37 52 l3 24 M22 34 l-9 8 M39 34 l9 8" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* crossing pole with pedestrian light + button */}
      <div className="absolute" style={{ right: "6%", top: "12%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 140 300" className="block w-full">
          {/* pole */}
          <rect x="58" y="60" width="16" height="220" rx="7" fill="#546E7A" stroke="#263238" strokeWidth="4" />
          <rect x="44" y="272" width="44" height="16" rx="6" fill="#455A64" stroke="#263238" strokeWidth="3.5" />
          {/* pedestrian light */}
          <rect x="34" y="20" width="64" height="64" rx="10" fill="#37474F" stroke="#263238" strokeWidth="4.5" />
          {green || done ? (
            <g style={{ animation: "breathe 1.4s ease-in-out infinite" }}>
              <circle cx="66" cy="52" r="22" fill="#66BB6A" opacity="0.35" />
              <circle cx="66" cy="52" r="14" fill="#7CFFB2" stroke="#1B5E20" strokeWidth="3" />
              <path d="M58 52 l6 6 10 -11" fill="none" stroke="#1B5E20" strokeWidth="4" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <circle cx="66" cy="52" r="14" fill="#E57373" stroke="#B71C1C" strokeWidth="3" />
              <path d="M60 44 v6 M72 44 v6 M58 58 q8 5 16 0" fill="none" stroke="#7A1F1F" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="58" y1="40" x2="60" y2="49" stroke="#7A1F1F" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="74" y1="40" x2="72" y2="49" stroke="#7A1F1F" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          )}
          {/* crossing button box */}
          <rect x="34" y="100" width="64" height="46" rx="9" fill="#FFB300" stroke="#8D5B00" strokeWidth="4" />
          <circle cx="66" cy="123" r="15" fill="#FFF3C4" stroke="#8D5B00" strokeWidth="3.5" />
        </svg>
        {/* button tap zone */}
        <button
          onClick={pressButton}
          disabled={solved || done || green}
          aria-label={fa ? "دکمهٔ عبور" : "crossing button"}
          className="absolute cursor-pointer"
          style={{ left: "20%", top: "32%", width: "56%", height: "18%", background: "transparent", border: "none", filter: highlightButton ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* control box with two color-coded terminals */}
      <div className="absolute" style={{ right: "34%", top: "44%", width: "20%" }} aria-hidden>
        <svg viewBox="0 0 120 110" className="block w-full">
          <rect x="6" y="6" width="108" height="98" rx="10" fill="#455A64" stroke="#263238" strokeWidth="4.5" />
          <text x="60" y="28" textAnchor="middle" fontSize="13" fontWeight="900" fill="#CFD8DC">BOX</text>
          {/* red terminal */}
          <rect x="18" y="40" width="34" height="44" rx="8" fill={spliced.includes("red") || green || done ? "#C62828" : "#37474F"} stroke="#263238" strokeWidth="3.5" />
          <circle cx="35" cy="62" r="9" fill={spliced.includes("red") || green || done ? "#E57373" : "#546E7A"} stroke="#263238" strokeWidth="2.5" />
          {/* yellow terminal */}
          <rect x="68" y="40" width="34" height="44" rx="8" fill={spliced.includes("yellow") || green || done ? "#F9A825" : "#37474F"} stroke="#263238" strokeWidth="3.5" />
          <circle cx="85" cy="62" r="9" fill={spliced.includes("yellow") || green || done ? "#FFF176" : "#546E7A"} stroke="#263238" strokeWidth="2.5" />
        </svg>
        {/* terminal drop targets */}
        <div ref={(el) => { termRefs.current.red = el; }} className="absolute" style={{ left: "8%", top: "30%", width: "36%", height: "50%" }} aria-hidden />
        <div ref={(el) => { termRefs.current.yellow = el; }} className="absolute" style={{ left: "55%", top: "30%", width: "36%", height: "50%" }} aria-hidden />
      </div>

      {/* loose wire ends */}
      {!spliced.includes("red") && (
        <div
          ref={(el) => { endRefs.current.red = el; }}
          {...redDrag.bind}
          aria-label={fa ? "سر سیم قرمز" : "red wire end"}
          className="absolute cursor-grab"
          style={{ left: "30%", top: "62%", width: "9%", transform: `translate(${redDrag.x}px, ${redDrag.y}px)`, touchAction: "none", filter: highlightEnds ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 44 60" className="block w-full">
            <path d="M22 4 q-10 22 -6 44" fill="none" stroke="#B0BEC5" strokeWidth="5" strokeLinecap="round" />
            <circle cx="16" cy="52" r="8" fill="#E57373" stroke="#B71C1C" strokeWidth="3" />
            <path d="M10 44 l4 -4 M22 44 l-4 -4 M12 58 l4 4" stroke="#FFE082" strokeWidth="2.5" style={{ animation: "breathe 0.8s ease-in-out infinite" }} />
          </svg>
        </div>
      )}
      {!spliced.includes("yellow") && (
        <div
          ref={(el) => { endRefs.current.yellow = el; }}
          {...yellowDrag.bind}
          aria-label={fa ? "سر سیم زرد" : "yellow wire end"}
          className="absolute cursor-grab"
          style={{ left: "44%", top: "74%", width: "9%", transform: `translate(${yellowDrag.x}px, ${yellowDrag.y}px)`, touchAction: "none", filter: highlightEnds ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 44 60" className="block w-full">
            <path d="M22 4 q10 22 6 44" fill="none" stroke="#B0BEC5" strokeWidth="5" strokeLinecap="round" />
            <circle cx="28" cy="52" r="8" fill="#FFF176" stroke="#B98A00" strokeWidth="3" />
            <path d="M22 44 l4 -4 M34 44 l-4 -4 M24 58 l4 4" stroke="#FFE082" strokeWidth="2.5" style={{ animation: "breathe 0.9s ease-in-out infinite" }} />
          </svg>
        </div>
      )}

      {/* connected cable drawing */}
      {(spliced.includes("red") || green || done) && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M215 433 C192 468 168 492 151 512" fill="none" stroke="#B0BEC5" strokeWidth="5" />
          <circle cx="151" cy="512" r="7" fill="#E57373" stroke="#B71C1C" strokeWidth="2.5" />
        </svg>
      )}
      {(spliced.includes("yellow") || green || done) && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M251 433 C242 500 224 555 205 590" fill="none" stroke="#B0BEC5" strokeWidth="5" />
          <circle cx="205" cy="590" r="7" fill="#FFF176" stroke="#B98A00" strokeWidth="2.5" />
        </svg>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]">
          {done
            ? fa
              ? "چراغ سبز شد؛ عابر پیاده گذشت!"
              : "Green light — the pedestrian crossed!"
            : walking
              ? fa
                ? "عابر خیابان را می‌گذرد..."
                : "The pedestrian is crossing..."
              : green
                ? fa
                  ? "چراغ سبز شد!"
                  : "The light turned green!"
                : both
                  ? fa
                    ? "حالا دکمهٔ عبور را فشار بده."
                    : "Now press the crossing button."
                  : fa
                    ? "هر سر سیم را به ترمینال هم‌رنگش بکش."
                    : "Drag each wire end onto its matching terminal."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#43A047", color: "#fff", border: "3px solid #1B5E20", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چراغ عابر ترمیم شد!" : "Crossing fixed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#FFD54F", "#FFF176", "#4DB6AC"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
