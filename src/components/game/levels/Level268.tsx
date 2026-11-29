"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 268 — Before the Rain. DOCX: فروشگاه باید قبل از باران بسته    */
/* شود / سایبان را جمع کن، اجناس بیرون را داخل ببر و در را ببند.        */
/* (چندمرحله‌ای) Three STRICTLY ordered steps: (1) tap the striped      */
/* awning → it folds up; (2) drag each of the two outside items (a      */
/* crate and a plant stand) into the doorway → they slide inside;       */
/* (3) tap the door → it closes and the rain finally starts while the   */
/* shop stays dry → win. Wrong order = mistake (e.g. closing before     */
/* items are in). Differs from L257 (shutter unlock+pull — opening):    */
/* this is a closing ritual with three different interaction types.     */
/* ------------------------------------------------------------------ */

export default function Level268({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [awnFolded, setAwnFolded] = useState(false);
  const [inItems, setInItems] = useState<Array<"crate" | "stand">>([]);
  const [doorClosed, setDoorClosed] = useState(false);
  const [raining, setRaining] = useState(false);
  const [done, setDone] = useState(false);
  const crateRef = useRef<HTMLDivElement | null>(null);
  const standRef = useRef<HTMLDivElement | null>(null);
  const doorRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const allIn = inItems.length === 2;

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

  const foldAwning = () => {
    if (solved || doneRef.current || awnFolded) return;
    setAwnFolded(true);
    sfx.click();
    onProgress(0.3);
    timers.current.push(setTimeout(() => sfx.whoosh(), 200));
  };

  const bringIn = (id: "crate" | "stand", ok: boolean, el: HTMLDivElement | null) => {
    if (doneRef.current || inItems.includes(id) || doorClosed) return;
    if (!ok) {
      sfx.tick();
      onMistake({
        fa: "جعبه را بکش و داخل چارچوب در مغازه رها کن!",
        en: "Drag the item into the shop doorway and release!",
      });
      return;
    }
    const next = [...inItems, id];
    setInItems(next);
    sfx.pop();
    onProgress(0.3 + next.length * 0.2);
    if (next.length === 2) {
      timers.current.push(setTimeout(() => sfx.chime(), 350));
    }
  };

  const crateDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    if (crateRef.current && doorRef.current && overElement(crateRef, doorRef, 24)) {
      bringIn("crate", true, crateRef.current);
      return;
    }
    bringIn("crate", false, crateRef.current);
  });
  const standDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    if (standRef.current && doorRef.current && overElement(standRef, doorRef, 24)) {
      bringIn("stand", true, standRef.current);
      return;
    }
    bringIn("stand", false, standRef.current);
  });

  const closeDoor = () => {
    if (solved || doneRef.current || doorClosed) return;
    if (!allIn) {
      sfx.fail();
      onMistake({
        fa: "هنوز اجناس بیرون مانده؛ اول همه را داخل ببر!",
        en: "Some items are still outside; bring them in first!",
      });
      return;
    }
    setDoorClosed(true);
    sfx.unlock();
    onProgress(0.9);
    timers.current.push(
      setTimeout(() => {
        setRaining(true);
        sfx.whoosh();
        timers.current.push(setTimeout(() => sfx.chime(), 700));
        timers.current.push(setTimeout(finish, 1900));
      }, 800)
    );
  };

  const tapCrate = () => {
    if (solved || doneRef.current || doorClosed || inItems.includes("crate")) return;
    if (!awnFolded) {
      sfx.fail();
      onMistake({
        fa: "اول سایبان را جمع کن تا خیس نشود!",
        en: "Fold the awning first so it doesn't get wet!",
      });
      return;
    }
    sfx.fail();
    onMistake({
      fa: "جعبه را نکش و رها کن داخل مغازه!",
      en: "Drag the crate and drop it inside the shop!",
    });
  };
  const tapStand = () => {
    if (solved || doneRef.current || doorClosed || inItems.includes("stand")) return;
    if (!awnFolded) {
      sfx.fail();
      onMistake({
        fa: "اول سایبان را جمع کن تا خیس نشود!",
        en: "Fold the awning first so it doesn't get wet!",
      });
      return;
    }
    sfx.fail();
    onMistake({
      fa: "گلدان‌ها را بکش و داخل مغازه رها کن!",
      en: "Drag the plant stand inside the shop!",
    });
  };

  const highlightAwning = hintPulse > 0 && !solved && !awnFolded;
  const highlightItems = hintPulse > 0 && !solved && awnFolded && !allIn;
  const highlightDoor = hintPulse > 0 && !solved && allIn && !doorClosed;

  return (
    <Scene bg={raining || done ? "linear-gradient(180deg,#78909C 0%,#8FA0AC 60%,#A8B6BF 100%)" : "linear-gradient(180deg,#B3C6D6 0%,#C7D6E2 55%,#D9CFC0 100%)"}>
      {/* rain cloud */}
      <div className="pointer-events-none absolute" style={{ left: "34%", top: "3%", width: "34%" }} aria-hidden>
        <svg viewBox="0 0 160 70" className="block w-full" style={{ animation: "bob 3s ease-in-out infinite" }}>
          <circle cx="50" cy="42" r="24" fill="#78909C" stroke="#455A64" strokeWidth="4" />
          <circle cx="84" cy="34" r="28" fill="#8FA0AC" stroke="#455A64" strokeWidth="4" />
          <circle cx="116" cy="44" r="21" fill="#78909C" stroke="#455A64" strokeWidth="4" />
          {(raining || done) &&
            [22, 48, 74, 100, 126].map((x, i) => (
              <line key={x} x1={x} y1="58" x2={x - 4} y2="72" stroke="#B3E5FC" strokeWidth="3.5" strokeLinecap="round" style={{ animation: `confetti-fall ${0.7 + (i % 3) * 0.15}s ${i * 0.12}s linear infinite` }} />
            ))}
        </svg>
      </div>

      {/* shop facade */}
      <div className="absolute" style={{ left: "22%", top: "22%", width: "62%" }} aria-hidden>
        <svg viewBox="0 0 300 300" className="block w-full">
          {/* walls */}
          <rect x="8" y="40" width="284" height="260" rx="10" fill="#EF9A9A" stroke="#B74D4D" strokeWidth="5" />
          {/* awning: folded vs open */}
          {!awnFolded ? (
            <g>
              <path d="M8 78 L8 44 L292 44 L292 78 L262 62 L226 78 L190 62 L154 78 L118 62 L82 78 L46 62 L8 78 Z" fill="#43A047" stroke="#2E7D32" strokeWidth="4" />
              <path d="M46 62 L46 44 M82 78 L82 44 M118 62 L118 44 M154 78 L154 44 M190 62 L190 44 M226 78 L226 44 M262 62 L262 44" stroke="#2E7D32" strokeWidth="2.5" />
            </g>
          ) : (
            <g style={{ transition: "all .4s ease" }}>
              <rect x="8" y="40" width="284" height="20" rx="6" fill="#2E7D32" stroke="#1B5E20" strokeWidth="3.5" />
            </g>
          )}
          {/* shop window */}
          <rect x="30" y="110" width="106" height="96" rx="8" fill="#FFF8E1" stroke="#6D4C41" strokeWidth="4.5" />
          <line x1="83" y1="110" x2="83" y2="206" stroke="#6D4C41" strokeWidth="3.5" />
          <text x="83" y="162" textAnchor="middle" fontSize="30" fill="#8D6E63">🛒</text>
          {/* door */}
          <rect x={doorClosed ? "170" : "164"} y="118" width={doorClosed ? "88" : "100"} height="182" rx="8" fill={doorClosed ? "#8D6E63" : "#FFF8E1"} stroke="#6D4C41" strokeWidth="4.5" style={{ transition: "all .4s ease" }} />
          {doorClosed ? (
            <circle cx="238" cy="212" r="6" fill="#FFD54F" stroke="#6D4C41" strokeWidth="2.5" />
          ) : (
            <text x="214" y="216" textAnchor="middle" fontSize="26" fill="#6D4C41" opacity="0.65">▾</text>
          )}
          {/* items shown inside after storing */}
          {inItems.includes("crate") && doorClosed && <rect x="40" y="228" width="46" height="34" rx="4" fill="#FFB74D" stroke="#8D5B00" strokeWidth="3" />}
          {inItems.includes("stand") && doorClosed && (
            <g>
              <rect x="96" y="236" width="30" height="26" rx="4" fill="#4DB6AC" stroke="#00695C" strokeWidth="3" />
              <path d="M111 236 q-1 -9 -6 -12 M111 236 q1 -9 6 -12" fill="none" stroke="#43A047" strokeWidth="2.5" />
            </g>
          )}
        </svg>
        {/* doorway drop zone */}
        <div ref={doorRef} className="absolute" style={{ left: "54%", top: "36%", width: "36%", height: "60%" }} aria-hidden />
        {/* awning tap zone */}
        <button
          onClick={foldAwning}
          disabled={solved || done || awnFolded}
          aria-label={fa ? "سایبان" : "awning"}
          className="absolute cursor-pointer"
          style={{ left: "0%", top: "8%", width: "100%", height: "16%", background: "transparent", border: "none", filter: highlightAwning ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
        {/* door tap zone */}
        <button
          onClick={closeDoor}
          disabled={solved || done || doorClosed}
          aria-label={fa ? "در مغازه" : "shop door"}
          className="absolute cursor-pointer"
          style={{ left: "54%", top: "36%", width: "36%", height: "62%", background: "transparent", border: "none", filter: highlightDoor ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* outside items */}
      {!inItems.includes("crate") && (
        <div
          ref={crateRef}
          {...crateDrag.bind}
          onClick={tapCrate}
          aria-label={fa ? "جعبه" : "crate"}
          className="absolute cursor-grab"
          style={{ left: "10%", top: "62%", width: "15%", transform: `translate(${crateDrag.x}px, ${crateDrag.y}px)`, touchAction: "none", filter: highlightItems ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 70 60" className="block w-full">
            <rect x="4" y="8" width="62" height="48" rx="5" fill="#FFB74D" stroke="#8D5B00" strokeWidth="4" />
            <line x1="4" y1="32" x2="66" y2="32" stroke="#8D5B00" strokeWidth="3" />
            <line x1="35" y1="8" x2="35" y2="56" stroke="#8D5B00" strokeWidth="3" />
          </svg>
        </div>
      )}
      {!inItems.includes("stand") && (
        <div
          ref={standRef}
          {...standDrag.bind}
          onClick={tapStand}
          aria-label={fa ? "گلدان‌ها" : "plant stand"}
          className="absolute cursor-grab"
          style={{ left: "8%", top: "84%", width: "14%", transform: `translate(${standDrag.x}px, ${standDrag.y}px)`, touchAction: "none", filter: highlightItems ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 70 66" className="block w-full">
            <rect x="10" y="30" width="50" height="30" rx="5" fill="#4DB6AC" stroke="#00695C" strokeWidth="4" />
            <path d="M24 30 q-2 -14 -10 -18 M24 30 q2 -14 10 -18 M35 30 q0 -16 0 -22 M46 30 q2 -14 10 -18" fill="none" stroke="#43A047" strokeWidth="4" strokeLinecap="round" />
            <circle cx="14" cy="10" r="5" fill="#F06292" stroke="#AD3B66" strokeWidth="2" />
            <circle cx="46" cy="10" r="5" fill="#FFD54F" stroke="#B98A00" strokeWidth="2" />
          </svg>
        </div>
      )}

      {/* step tracker */}
      <div className="absolute flex items-center gap-1.5" style={{ left: "6%", top: "6%" }} aria-hidden>
        {[
          { ok: awnFolded, icon: "⌂" },
          { ok: allIn, icon: "📦" },
          { ok: doorClosed, icon: "🚪" },
        ].map((s, i) => (
          <div
            key={i}
            className="flex items-center justify-center"
            style={{
              width: 26,
              height: 26,
              borderRadius: 999,
              background: s.ok ? "#7CFFB2" : "#E0E0E0",
              border: `3px solid ${s.ok ? "#1B5E20" : "#9E9E9E"}`,
              fontSize: 13,
            }}
          >
            {s.ok ? "✓" : s.icon}
          </div>
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#37474F]">
          {done
            ? fa
              ? "مغازه امن شد؛ باران بی‌خطر است!"
              : "The shop is safe — the rain can't touch it!"
            : raining
              ? fa
                ? "باران شروع شد؛ همه‌چیز امن است!"
                : "Rain starts — everything is safe!"
              : doorClosed
                ? fa
                  ? "در بسته شد!"
                  : "The door is closed!"
                : allIn
                  ? fa
                    ? "حالا در مغازه را ببند."
                    : "Now close the shop door."
                  : awnFolded
                    ? fa
                      ? "اجناس بیرون را داخل مغازه ببر."
                      : "Bring the outside items into the shop."
                    : fa
                      ? "اول سایبان را جمع کن."
                      : "First fold the awning."}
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
            <span className="text-sm font-black">{fa ? "قبل از باران بسته شد!" : "Closed before the rain!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#43A047", "#FFD54F", "#4DB6AC", "#EF9A9A"][i]} stroke="#1B5E20" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
