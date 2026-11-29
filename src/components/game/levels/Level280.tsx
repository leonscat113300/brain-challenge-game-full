"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 280 — The New Ice Cream. DOCX: کودک بستنی‌اش را روی زمین        */
/* انداخته؛ کمکش کن / بستنی جدید را از فروشگاه بگیر و به کودک بده.      */
/* (چندمرحله‌ای) Phase 1: tap the kiosk freezer window → the vendor     */
/* slides a fresh cone onto the counter ledge. Phase 2: drag that      */
/* cone to the sad child → the child brightens up, jumps with joy      */
/* → win. Tapping the child first = mistake (the fallen cone is        */
/* dirty). Dropping the cone off-target = silent snap back.            */
/* Differs from L268 (multi-step closing: fold, carry, shut) — here a  */
/* purchase tap feeds a gift drag to a character.                      */
/* ------------------------------------------------------------------ */

export default function Level280({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [gotCone, setGotCone] = useState(false);
  const [happy, setHappy] = useState(false);
  const [done, setDone] = useState(false);
  const coneRef = useRef<HTMLDivElement | null>(null);
  const childRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const dragCone = useDragMove((d, api) => {
    if (!gotCone || happy || doneRef.current) return;
    if (overElement(coneRef, childRef, 36)) {
      api.reset();
      setHappy(true);
      sfx.cheer();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.chime(), 700));
      timers.current.push(setTimeout(finish, 1700));
    } else {
      api.reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapFreezer = () => {
    if (solved || doneRef.current || gotCone || happy || done) return;
    setGotCone(true);
    sfx.unlock();
    onProgress(0.5);
    timers.current.push(setTimeout(() => sfx.pop(), 350));
  };

  const tapChild = () => {
    if (solved || doneRef.current || happy || done) return;
    if (!gotCone) {
      sfx.fail();
      onMistake({
        fa: "بستنی‌اش روی زمین کثیف شده؛ اول بستنی تازه بگیر.",
        en: "The fallen cone is dirty; first get a fresh one.",
      });
    }
  };

  const hlFreezer = hintPulse > 0 && !solved && !gotCone;
  const hlCone = hintPulse > 0 && !solved && gotCone && !happy;

  return (
    <Scene bg="linear-gradient(180deg,#FFE7C4 0%,#FFF5E0 48%,#D7CBA9 100%)">
      {/* pavement */}
      <div className="absolute inset-x-0 bottom-0 h-[20%]" style={{ background: "#B7A98C", borderTop: "6px solid #8C7B5A" }} aria-hidden>
        {[16, 42, 68].map((x) => (
          <div key={x} className="absolute top-0 h-full" style={{ left: `${x}%`, borderLeft: "4px solid rgba(140,123,90,.4)" }} />
        ))}
      </div>

      {/* ice cream kiosk */}
      <div className="absolute" style={{ left: "62%", top: "12%", width: "34%" }} aria-hidden>
        <svg viewBox="0 0 190 220" className="block w-full">
          {/* roof awning */}
          <polygon points="6,44 95,8 184,44 184,58 6,58" fill="#EC407A" stroke="#96405D" strokeWidth="5" />
          {[22, 52, 82, 112, 142, 172].map((x) => (
            <line key={x} x1={x} y1="52" x2={x + 14} y2="20" stroke="#96405D" strokeWidth="4" opacity="0.5" />
          ))}
          {/* kiosk body */}
          <rect x="14" y="56" width="162" height="150" rx="10" fill="#FFF3D6" stroke="#96405D" strokeWidth="5" />
          {/* cone sign */}
          <polygon points="95,86 110,120 80,120" fill="#E8A25C" stroke="#8C5A2B" strokeWidth="3.5" />
          <circle cx="95" cy="80" r="10" fill="#F4933F" stroke="#8C5A2B" strokeWidth="3" />
          {/* freezer window (tap target visual) */}
          <rect x="30" y="132" width="130" height="56" rx="10" fill={gotCone ? "#B2EBDF" : "#DCF7F8"} stroke="#2FA898" strokeWidth="4.5" />
          <line x1="95" y1="132" x2="95" y2="188" stroke="#2FA898" strokeWidth="3" opacity="0.6" />
          {/* vendor */}
          <circle cx="66" cy="150" r="11" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="2.5" />
          <rect x="56" y="161" width="20" height="18" rx="7" fill="#2FA898" stroke="#3B2E5A" strokeWidth="2.5" />
          {/* counter ledge */}
          <rect x="30" y="188" width="130" height="10" rx="4" fill="#E8A25C" stroke="#8C5A2B" strokeWidth="3" />
          {/* snowflake stickers */}
          <text x="130" y="152" fontSize="16" fill="#2FA898">❄</text>
          <text x="146" y="172" fontSize="12" fill="#2FA898">❄</text>
        </svg>
        {/* freezer tap zone */}
        <button
          onClick={tapFreezer}
          disabled={solved || done || gotCone}
          aria-label={fa ? "ویترین بستنی‌فروشی" : "ice cream freezer"}
          className="absolute cursor-pointer"
          style={{ left: "14%", top: "56%", width: "70%", height: "30%", background: "transparent", border: "none", filter: hlFreezer ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* child (tap before cone = mistake) */}
      <div
        ref={childRef}
        role="button"
        aria-label={fa ? "کودک" : "the child"}
        onClick={tapChild}
        className="absolute cursor-pointer"
        style={{ left: "10%", top: "40%", width: "22%" }}
      >
        <svg viewBox="0 0 110 150" className="block w-full" style={{ animation: happy ? "bob .7s ease-in-out 3" : undefined }}>
          {/* head */}
          <circle cx="55" cy="38" r="20" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          {/* hair */}
          <path d="M35 30 q20 -18 40 0 q-6 -14 -20 -14 q-14 0 -20 14" fill="#5D3A17" />
          {happy ? (
            <>
              <path d="M44 36 q5 -6 10 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M58 36 q5 -6 10 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M46 46 q9 9 18 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="48" cy="38" r="2.8" fill="#3B2E5A" />
              <circle cx="62" cy="38" r="2.8" fill="#3B2E5A" />
              <path d="M47 48 q8 -7 16 0" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              {/* tear */}
              <circle cx="45" cy="46" r="3" fill="#7EC8E3" />
            </>
          )}
          {/* body */}
          <rect x="38" y="58" width="34" height="42" rx="12" fill={happy ? "#EC407A" : "#7E57C2"} stroke="#3B2E5A" strokeWidth="3.5" />
          {/* arm holding cone when happy */}
          {happy && (
            <g>
              <path d="M72 66 l16 12" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
              <polygon points="92,72 98,88 86,88" fill="#E8A25C" stroke="#8C5A2B" strokeWidth="2.5" />
              <circle cx="92" cy="70" r="6.5" fill="#F4933F" stroke="#8C5A2B" strokeWidth="2.5" />
            </g>
          )}
          {/* legs */}
          <path d="M46 100 l-4 30 M64 100 l4 30" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>

      {/* fallen dirty cone + puddle at child's feet */}
      {!happy && (
        <div className="absolute" style={{ left: "26%", top: "78%", width: "10%" }} aria-hidden>
          <svg viewBox="0 0 60 60" className="block w-full">
            <ellipse cx="26" cy="48" rx="22" ry="7" fill="#C9B896" opacity="0.8" />
            <polygon points="30,18 40,42 22,44" fill="#C9A876" stroke="#8C7B5A" strokeWidth="2.5" />
            <circle cx="30" cy="14" r="7" fill="#B0BEC5" stroke="#78909C" strokeWidth="2.5" />
            <path d="M14 50 q12 4 24 0" stroke="#9C8A66" strokeWidth="2.5" fill="none" />
          </svg>
        </div>
      )}

      {/* fresh cone from the kiosk (draggable) */}
      {gotCone && !happy && (
        <div
          ref={coneRef}
          {...dragCone.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "66%",
            top: "58%",
            width: "12%",
            touchAction: "none",
            transform: `translate(${dragCone.x}px, ${dragCone.y}px)`,
            filter: hlCone ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 60 84" className="block w-full">
            <circle cx="30" cy="18" r="12" fill="#F4933F" stroke="#8C5A2B" strokeWidth="3" />
            <circle cx="26" cy="13" r="4" fill="#FFE082" />
            <polygon points="30,26 44,66 16,66" fill="#E8A25C" stroke="#8C5A2B" strokeWidth="3" />
            <path d="M22 38 l16 4 M24 48 l12 3" stroke="#8C5A2B" strokeWidth="2" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "کودک خوشحال شد!"
              : "The child is happy!"
            : happy
              ? ""
              : gotCone
                ? fa
                  ? "بستنی تازه را به کودک بده."
                  : "Give the fresh cone to the child."
                : fa
                  ? "روی ویترین بستنی‌فروشی بزن تا بستنی تازه بگیری."
                  : "Tap the freezer window to get a fresh cone."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#EC407A", color: "#fff", border: "3px solid #96405D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "نجات بستنی!" : "Cone saved!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EC407A", "#FFD54F", "#9CCC65", "#2FA898"][i]} stroke="#96405D" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
