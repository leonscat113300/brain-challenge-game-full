"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 244 — The Time Machine Piece. DOCX: یک قطعه از ماشین زمان      */
/* گم شده است / قطعه را زیر میز کار پیدا کن و در مرکز دستگاه قرار بده. */
/* (Hidden Object) Two phases: (1) tap the shut drawer under the work   */
/* table — it slides open revealing the glinting gear piece; (2) drag   */
/* the piece into the machine's center socket — the portal ring spins   */
/* up and the machine wakes. Wrong drops snap back; tapping the machine */
/* before finding the piece is a mistake.                               */
/* Differs from L209/L232 hidden-object levels: drawer reveal + drag    */
/* into a socket finale.                                                */
/* ------------------------------------------------------------------ */

export default function Level244({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [seated, setSeated] = useState(false);
  const [done, setDone] = useState(false);
  const pieceRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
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
      }, 1800)
    );
  };

  const seatPiece = () => {
    setSeated(true);
    sfx.pop();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.chime(), 350));
    timers.current.push(setTimeout(finish, 1400));
  };

  const drag = useDragMove((d, api) => {
    if (doneRef.current || seated) return;
    if (d.everMoved && overElement(pieceRef, socketRef, 14)) {
      api.reset();
      seatPiece();
      return;
    }
    api.reset();
    if (d.everMoved) {
      sfx.tick();
      onMistake({
        fa: "قطعه را در سوراخ وسط ماشین زمان بگذار!",
        en: "Fit the piece into the machine's center socket!",
      });
    }
  });

  const openDrawer = () => {
    if (drawerOpen || seated || doneRef.current) return;
    setDrawerOpen(true);
    sfx.whoosh();
    onProgress(0.4);
    timers.current.push(setTimeout(() => sfx.sparkle(), 300));
  };

  const tapMachine = () => {
    if (solved || doneRef.current || seated) return;
    sfx.fail();
    onMistake({
      fa: "ماشین بدون قطعه‌اش روشن نمی‌شود؛ اول قطعه را پیدا کن!",
      en: "The machine won't start without its missing piece — find it first!",
    });
  };

  const highlightDrawer = hintPulse > 0 && !solved && !drawerOpen && !seated;
  const highlightPiece = hintPulse > 0 && !solved && drawerOpen && !seated;
  const highlightSocket = highlightPiece;

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#DCCFEA 100%)">
      {/* work table with drawer (left) */}
      <div className="absolute" style={{ left: "4%", top: "34%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 240 190" className="block w-full">
          {/* table top */}
          <rect x="6" y="40" width="228" height="18" rx="8" fill="#A1887F" stroke="#3B2E5A" strokeWidth="4.5" />
          {/* legs */}
          <rect x="18" y="58" width="16" height="118" rx="6" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="206" y="58" width="16" height="118" rx="6" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="4" />
          {/* drawer cavity */}
          <rect x="52" y="66" width="130" height="52" rx="10" fill="#4A3B52" stroke="#3B2E5A" strokeWidth="4" />
          {/* gear piece inside (revealed when open) */}
          {drawerOpen && !seated && (
            <g style={{ filter: "drop-shadow(0 0 6px #FFD154)" }}>
              <circle cx="117" cy="92" r="17" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <rect key={a} x="114" y="68" width="6" height="10" rx="2" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="2.5" transform={`rotate(${a} 117 92)`} />
              ))}
              <circle cx="117" cy="92" r="6" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3" />
            </g>
          )}
          {/* drawer front slides left when open */}
          <g style={{ transform: drawerOpen ? "translateX(-84px)" : "translateX(0)", transition: "transform .45s ease" }}>
            <rect x="52" y="66" width="130" height="52" rx="10" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="4.5" />
            <rect x="98" y="86" width="38" height="12" rx="6" fill="#D7CCC8" stroke="#3B2E5A" strokeWidth="3.5" />
          </g>
          {/* drawer handle target */}
        </svg>
        {!drawerOpen && !seated && (
          <button
            onClick={openDrawer}
            disabled={solved || done}
            aria-label={fa ? "باز کردن کشو" : "open drawer"}
            className="absolute cursor-pointer rounded-2xl"
            style={{ left: "22%", top: "32%", width: "56%", height: "30%", background: "transparent", border: "none", filter: highlightDrawer ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          />
        )}
      </div>

      {/* draggable gear piece (after drawer open, before seated) */}
      {drawerOpen && !seated && (
        <div
          ref={pieceRef}
          {...drag.bind}
          onClick={() => {
            if (!drag.everMoved) {
              sfx.tick();
              onMistake({
                fa: "قطعه را بکش و در سوراخ وسط دستگاه بگذار.",
                en: "Drag the piece and fit it into the machine's center socket.",
              });
            }
          }}
          aria-label={fa ? "قطعهٔ چرخ‌دنده" : "gear piece"}
          className="absolute cursor-grab"
          style={{ left: "19%", top: "52%", width: "9%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightPiece ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-full">
            <circle cx="30" cy="30" r="18" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <rect key={a} x="26.5" y="4" width="7" height="11" rx="2.5" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="3" transform={`rotate(${a} 30 30)`} />
            ))}
            <circle cx="30" cy="30" r="7" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3.5" />
          </svg>
        </div>
      )}

      {/* time machine (right) */}
      <div className="absolute" style={{ left: "56%", top: "14%", width: "40%" }} aria-hidden>
        <svg viewBox="0 0 240 260" className="block w-full">
          {/* base */}
          <rect x="30" y="216" width="180" height="30" rx="12" fill="#9575CD" stroke="#3B2E5A" strokeWidth="5" />
          {/* frame pillars */}
          <rect x="38" y="30" width="26" height="196" rx="12" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="5" />
          <rect x="176" y="30" width="26" height="196" rx="12" fill="#7E57C2" stroke="#3B2E5A" strokeWidth="5" />
          {/* top arc */}
          <path d="M51 44 a69 46 0 0 1 138 0" fill="none" stroke="#7E57C2" strokeWidth="22" strokeLinecap="round" />
          <path d="M51 44 a69 46 0 0 1 138 0" fill="none" stroke="#3B2E5A" strokeWidth="26" strokeLinecap="round" opacity="0.25" />
          {/* portal ring */}
          <circle cx="120" cy="108" r="62" fill="#EDE7F6" stroke={seated || done ? "#7CFFB2" : "#B39DDB"} strokeWidth="10" style={{ transformOrigin: "120px 108px", animation: seated || done ? "spin 2.4s linear infinite" : undefined }} />
          <circle cx="120" cy="108" r="62" fill="none" stroke={seated || done ? "#7CFFB2" : "#D1C4E9"} strokeWidth="4" strokeDasharray="10 12" />
          {/* power lights */}
          {[78, 120, 162].map((x, i) => (
            <circle key={x} cx={x} cy={228 - 0} r="6" fill={seated || done ? "#7CFFB2" : "#5E5470"} stroke="#3B2E5A" strokeWidth="2.5" style={{ animation: seated || done ? `breathe 1s ${i * 0.15}s ease-in-out infinite` : undefined }} />
          ))}
        </svg>
        {/* center socket */}
        <div ref={socketRef} className="absolute" style={{ left: "37%", top: "26%", width: "26%", height: "34%" }} aria-hidden>
          <svg viewBox="0 0 70 80" className="block h-full w-full">
            <circle cx="35" cy="40" r="30" fill={seated || done ? "#C8F7DC" : "#4A3B52"} stroke="#3B2E5A" strokeWidth="4" strokeDasharray={seated || done ? undefined : "9 7"} />
            {seated || done ? (
              <g style={{ transformOrigin: "35px 40px", animation: "spin 3s linear infinite" }}>
                <circle cx="35" cy="40" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                  <rect key={a} x="31.8" y="18" width="6.4" height="9" rx="2" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="2.4" transform={`rotate(${a} 35 40)`} />
                ))}
                <circle cx="35" cy="40" r="5.5" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="2.6" />
              </g>
            ) : (
              <circle cx="35" cy="40" r="12" fill="none" stroke="#B39DDB" strokeWidth="3" opacity="0.8" />
            )}
          </svg>
        </div>
        {/* machine tap target (mistake when no piece yet) */}
        {!seated && !done && (
          <button
            onClick={tapMachine}
            disabled={solved || drawerOpen}
            aria-label={fa ? "ماشین زمان" : "time machine"}
            className="absolute cursor-pointer"
            style={{ left: 0, top: 0, width: "100%", height: "100%", background: "transparent", border: "none", filter: highlightSocket ? "drop-shadow(0 0 14px #7CFFB2)" : undefined }}
          />
        )}
      </div>

      {/* status caption */}
      <div className="absolute" style={{ left: "14%", bottom: "3%", width: "72%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A3B52]">
          {!drawerOpen
            ? fa
              ? "قطعه گم شده است؛ زیر میز کار را جستجو کن!"
              : "The piece is missing; search under the work table!"
            : !seated
              ? fa
                ? "قطعه را بکش و در مرکز ماشین زمان جا بزن."
                : "Drag the piece into the time machine's center."
              : fa
                ? "ماشین زمان روشن شد!"
                : "The time machine is alive!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#B39DDB", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دروازهٔ زمان باز شد!" : "The time portal is open!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B39DDB", "#7CFFB2", "#FF8A65"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
