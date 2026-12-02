"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 497 — The Key Across Times («کلید در دو زمان»). World 52:      */
/* «دروازهٔ نهایی» — one room split by a golden TIME RIFT: the sepia    */
/* past on the left (sad sepia hero, wall hook with an old key, old     */
/* rug) and the teal future on the right (hopeful hero with scarf,      */
/* pedestal with a dashed key slot). Drag the key across the rift and   */
/* place it in the future version's slot: the key turns gold, the slot  */
/* locks green and BOTH heroes cheer → win.                             */
/* Mechanic: Cross-Era Key Transfer (special).                          */
/* SCENE: split panel (left #7A6144 wallpaper dots / right #3E5B4E      */
/* circuit lines); rift zigzag x=450 with pulsing glow; hero (150,320)  */
/* w8%; hook (255,168); key (255,218) w9% (drag, sepia → gold); rug     */
/* (150,380) w16%; hero2 (700,320) w8%; pedestal (560,285) w10%; slot   */
/* (560,250) w6% dashed.                                                */
/* INTERACTION: drag key; drop with overElement(key,slot,34) →          */
/* landed=true: key snaps to (560,250) spring .55s, shimmer flash,      */
/* sfx.sparkle+chime, onProgress(.6), slot solid #66BB6A, heroes happy, */
/* winSequence after 900ms. Drop elsewhere → spring back + mistake      */
/* «کلید باید به زمان آینده برسد!». Tap future hero → «او منتظر کلید    */
/* است...»; tap rift → sfx.whoosh + «شکاف زمان را نمی‌توان لمس کرد!».   */
/* hintPulse: 1→glow key; 2→key + slot; 3→strong glow slot + rift       */
/* shimmer.                                                             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const HOOK = { x: 255, y: 168 };
const KEY = { x: 255, y: 218 };
const KEY_LANDED = { x: 560, y: 250 };
const SLOT = { x: 560, y: 250 };

/* cute hero with mood-driven face and arms */
function HeroArt({ body, face, dark, scarf, mood }: { body: string; face: string; dark: string; scarf?: boolean; mood: "sad" | "hope" | "happy" }) {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      {/* arms (up when cheering) */}
      {mood === "happy" ? (
        <>
          <path d="M 24 80 L 12 64" stroke={body} strokeWidth="8" strokeLinecap="round" />
          <path d="M 66 80 L 78 64" stroke={body} strokeWidth="8" strokeLinecap="round" />
          <circle cx="11" cy="62" r="5" fill={face} />
          <circle cx="79" cy="62" r="5" fill={face} />
        </>
      ) : (
        <>
          <path d="M 24 82 L 18 96" stroke={body} strokeWidth="8" strokeLinecap="round" />
          <path d="M 66 82 L 72 96" stroke={body} strokeWidth="8" strokeLinecap="round" />
          <circle cx="17" cy="97" r="5" fill={face} />
          <circle cx="73" cy="97" r="5" fill={face} />
        </>
      )}
      {/* body + feet */}
      <ellipse cx="45" cy="86" rx="25" ry="26" fill={body} />
      <ellipse cx="35" cy="113" rx="8" ry="4.5" fill={dark} />
      <ellipse cx="55" cy="113" rx="8" ry="4.5" fill={dark} />
      {scarf && <rect x="28" y="58" width="34" height="9" rx="4.5" fill="#7BE0AE" />}
      {/* head + face */}
      <circle cx="45" cy="36" r="22" fill={face} />
      {mood === "happy" ? (
        <g>
          <path d="M 32 34 Q 37 29 42 34" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" />
          <path d="M 48 34 Q 53 29 58 34" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" />
          <path d="M 34 44 Q 45 54 56 44" fill="none" stroke={dark} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ) : mood === "sad" ? (
        <g>
          <circle cx="37" cy="34" r="3" fill={dark} />
          <circle cx="53" cy="34" r="3" fill={dark} />
          <path d="M 36 49 Q 45 42 54 49" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="37" cy="33" r="3" fill={dark} />
          <circle cx="53" cy="33" r="3" fill={dark} />
          <path d="M 38 45 Q 45 50 52 45" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/* old key: ring head + shaft + two teeth (sepia or gold) */
function KeyArt({ gold }: { gold: boolean }) {
  const fill = gold ? "#FFD154" : "#C9B27E";
  const stroke = gold ? "#C9922A" : "#8A7550";
  return (
    <svg viewBox="0 0 70 110" className="block h-full w-full" aria-hidden>
      <path d="M 35 24 m -17 0 a 17 17 0 1 0 34 0 a 17 17 0 1 0 -34 0 M 35 24 m -8 0 a 8 8 0 1 1 16 0 a 8 8 0 1 1 -16 0" fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth="3" />
      <rect x="30" y="40" width="10" height="54" rx="4" fill={fill} stroke={stroke} strokeWidth="3" />
      <rect x="39" y="72" width="15" height="9" rx="3.5" fill={fill} stroke={stroke} strokeWidth="3" />
      <rect x="39" y="87" width="12" height="8" rx="3.5" fill={fill} stroke={stroke} strokeWidth="3" />
    </svg>
  );
}

/* wall hook */
function HookArt() {
  return (
    <svg viewBox="0 0 60 70" className="block h-full w-full" aria-hidden>
      <rect x="22" y="4" width="16" height="18" rx="4" fill="#6B5A3C" stroke="#4A3B2E" strokeWidth="3" />
      <circle cx="26" cy="9" r="1.6" fill="#4A3B2E" />
      <circle cx="34" cy="9" r="1.6" fill="#4A3B2E" />
      <path d="M 30 22 L 30 34 Q 30 48 44 48" fill="none" stroke="#8A7550" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* old sepia rug */
function RugArt() {
  return (
    <svg viewBox="0 0 200 70" className="block h-full w-full" aria-hidden>
      <ellipse cx="100" cy="35" rx="92" ry="26" fill="#8F7A5C" stroke="#6B5A3C" strokeWidth="5" />
      <ellipse cx="100" cy="35" rx="66" ry="16" fill="none" stroke="#A89272" strokeWidth="3" strokeDasharray="10 8" />
    </svg>
  );
}

/* future pedestal with key slot zone */
function PedestalArt() {
  return (
    <svg viewBox="0 0 110 140" className="block h-full w-full" aria-hidden>
      <rect x="15" y="122" width="80" height="14" rx="7" fill="#2E4A40" stroke="#22392F" strokeWidth="4" />
      <rect x="25" y="30" width="60" height="98" rx="12" fill="#35544A" stroke="#22392F" strokeWidth="5" />
      <rect x="15" y="16" width="80" height="20" rx="8" fill="#3E6154" stroke="#22392F" strokeWidth="5" />
      <line x1="34" y1="60" x2="76" y2="60" stroke="#22392F" strokeWidth="3" opacity="0.6" />
      <line x1="34" y1="80" x2="76" y2="80" stroke="#22392F" strokeWidth="3" opacity="0.6" />
    </svg>
  );
}

export default function Level497({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [landed, setLanded] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const keyRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* carry the key across the rift into the future slot */
  const keyDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate || landed) return;
    if (!d.everMoved) return;
    if (overElement(keyRef, slotRef, 34)) {
      setLanded(true);
      sfx.sparkle();
      sfx.chime();
      onProgress(0.6);
      timers.current.push(window.setTimeout(() => winSequence(), 900));
    } else {
      wrong({ fa: "کلید باید به زمان آینده برسد!", en: "The key must reach the future!" });
    }
  });

  function tapHero2() {
    if (winRef.current || solved || celebrate || landed) return;
    wrong({ fa: "او منتظر کلید است...", en: "They are waiting for the key..." });
  }

  function tapRift() {
    if (winRef.current || solved || celebrate) return;
    sfx.whoosh();
    wrong({ fa: "شکاف زمان را نمی‌توان لمس کرد!", en: "Do not touch the time rift!" });
  }

  const frozen = solved || celebrate;
  const heroesHappy = landed || frozen;
  const hlKey = (hintPulse === 1 || hintPulse === 2) && !frozen && !landed;
  const hlSlot = hintPulse === 2 && !frozen && !landed;
  const slotStrong = hintPulse >= 3 && !frozen && !landed;
  const riftAnim = hintPulse >= 3 && !frozen ? `l497-rift 2s ease-in-out infinite, l497-hint 1.1s ease-in-out ${hintPulse}` : "l497-rift 2s ease-in-out infinite";

  return (
    <Scene bg="#2E241C">
      <style>{`
        @keyframes l497-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l497-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(102,187,106,.5)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l497-shimmer { 0% { filter: brightness(1) drop-shadow(0 4px 6px rgba(0,0,0,.35)); } 30% { filter: brightness(1.8) drop-shadow(0 0 16px rgba(255,227,155,.9)); } 100% { filter: brightness(1) drop-shadow(0 4px 6px rgba(0,0,0,.35)); } }
        @keyframes l497-rift { 0%,100% { opacity: 1; } 50% { opacity: .7; } }
      `}</style>

      {/* scenery: one room split by the time rift */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <clipPath id="l497-room">
              <rect x="6" y="6" width="888" height="448" rx="30" />
            </clipPath>
          </defs>
          <g clipPath="url(#l497-room)">
            {/* sepia past wall / teal future wall */}
            <rect x="6" y="6" width="444" height="448" fill="#7A6144" />
            <rect x="450" y="6" width="444" height="448" fill="#3E5B4E" />
            {/* past wallpaper dots */}
            {Array.from({ length: 6 }).flatMap((_, r) =>
              Array.from({ length: 7 }).map((_, c) => (
                <circle key={`wd${r}-${c}`} cx={48 + c * 56} cy={52 + r * 56} r={4} fill="#8F7A5C" opacity="0.45" />
              ))
            )}
            {/* future circuit lines */}
            <path d="M 505 100 H 625 V 160 H 745" fill="none" stroke="#5E8574" strokeWidth="3" opacity="0.55" />
            <circle cx="745" cy="160" r="5" fill="#7BE0AE" opacity="0.55" />
            <path d="M 850 96 H 705 V 236 H 640" fill="none" stroke="#5E8574" strokeWidth="3" opacity="0.5" />
            <circle cx="640" cy="236" r="5" fill="#7BE0AE" opacity="0.5" />
            <path d="M 512 300 H 636 V 258" fill="none" stroke="#5E8574" strokeWidth="3" opacity="0.5" />
            <circle cx="636" cy="258" r="5" fill="#7BE0AE" opacity="0.5" />
            <rect x="770" y="300" width="14" height="14" rx="3" fill="none" stroke="#5E8574" strokeWidth="3" opacity="0.5" />
            {/* split floor band */}
            <rect x="6" y="368" width="444" height="86" fill="#6B5540" />
            <rect x="450" y="368" width="444" height="86" fill="#2F463C" />
            <line x1="6" y1="372" x2="444" y2="372" stroke="#8F7A5C" strokeWidth="4" opacity="0.8" />
            <line x1="450" y1="372" x2="894" y2="372" stroke="#4E6E5E" strokeWidth="4" opacity="0.8" />
            {/* time rift: soft glow + jagged zigzag */}
            <ellipse cx="450" cy="230" rx="30" ry="185" fill="#FFD154" opacity="0.10" />
            <polyline
              points="450,60 435,120 465,180 440,240 460,300 445,360 450,400"
              fill="none"
              stroke="#FFD154"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))", animation: riftAnim }}
            />
          </g>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="none" stroke="#2E241C" strokeWidth="7" />
        </svg>
      </div>

      {/* past hero (sad sepia) */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(150)}%`, top: `${pctY(320)}%`, width: "8%", minWidth: 56, aspectRatio: "90 / 120", transform: "translate(-50%, -50%)", zIndex: 12, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))" }}>
        <HeroArt body="#B9A284" face="#CFC5B4" dark="#5C5248" mood={heroesHappy ? "happy" : "sad"} />
      </div>

      {/* wall hook */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(HOOK.x)}%`, top: `${pctY(HOOK.y)}%`, width: "5%", minWidth: 40, aspectRatio: "60 / 70", transform: "translate(-50%, -50%)", zIndex: 11, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))" }}>
        <HookArt />
      </div>

      {/* old rug */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(150)}%`, top: `${pctY(380)}%`, width: "16%", minWidth: 120, aspectRatio: "200 / 70", transform: "translate(-50%, -50%)", zIndex: 8, opacity: 0.9 }}>
        <RugArt />
      </div>

      {/* pedestal + slot in the future room */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(560)}%`, top: `${pctY(285)}%`, width: "10%", minWidth: 76, aspectRatio: "110 / 140", transform: "translate(-50%, -50%)", zIndex: 14, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))" }}>
        <PedestalArt />
      </div>

      {/* key slot (dashed → solid green when landed) */}
      <div
        ref={(el) => {
          slotRef.current = el;
        }}
        role="img"
        aria-label={fa ? "جایگاه کلید روی پایه" : "key slot on pedestal"}
        style={{
          position: "absolute",
          left: `${pctX(SLOT.x)}%`,
          top: `${pctY(SLOT.y)}%`,
          width: "6%",
          minWidth: 50,
          aspectRatio: "70 / 44",
          transform: "translate(-50%, -50%)",
          zIndex: 15,
          borderRadius: 10,
          border: `3px ${landed ? "solid" : "dashed"} ${landed ? "#66BB6A" : "#BFE3D0"}`,
          background: landed ? "rgba(102,187,106,.16)" : "rgba(223,239,229,.08)",
          boxShadow: landed ? "0 0 12px rgba(102,187,106,.55)" : "none",
          transition: "border-color .5s ease, background .5s ease, box-shadow .5s ease",
          animation: slotStrong ? "l497-strong 1.1s ease-in-out infinite" : hlSlot ? `l497-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        {!landed && (
          <svg viewBox="0 0 70 44" className="block h-full w-full" aria-hidden style={{ opacity: 0.2 }}>
            <circle cx="26" cy="14" r="7" fill="none" stroke="#DFF0E5" strokeWidth="4" />
            <rect x="23" y="20" width="6" height="16" rx="2.5" fill="#DFF0E5" />
          </svg>
        )}
      </div>

      {/* future hero (hopeful, waiting) */}
      <div
        role="button"
        aria-label={fa ? "شخصیت آینده" : "future hero"}
        onClick={tapHero2}
        style={{
          position: "absolute",
          left: `${pctX(700)}%`,
          top: `${pctY(320)}%`,
          width: "8%",
          minWidth: 56,
          aspectRatio: "90 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          cursor: frozen || landed ? "default" : "pointer",
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
        }}
      >
        <HeroArt body="#35604B" face="#FFD9B0" dark="#3E2F26" scarf mood={heroesHappy ? "happy" : "hope"} />
      </div>

      {/* the time rift (tap → mistake) */}
      <div
        role="button"
        aria-label={fa ? "شکاف زمان" : "time rift"}
        onClick={tapRift}
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(60)}%`,
          height: `${pctY(400) - pctY(60)}%`,
          width: "7%",
          minWidth: 44,
          transform: "translateX(-50%)",
          zIndex: 15,
          cursor: frozen ? "default" : "pointer",
        }}
      />

      {/* the old key: hangs in the past, flies to the future slot */}
      <div
        ref={(el) => {
          keyRef.current = el;
        }}
        role="button"
        aria-label={fa ? (landed ? "کلید طلایی در جایگاه" : "کلید قدیمی") : landed ? "golden key in slot" : "old key"}
        {...(frozen || landed ? {} : keyDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(landed ? KEY_LANDED.x : KEY.x)}%`,
          top: `${pctY(landed ? KEY_LANDED.y : KEY.y)}%`,
          width: "9%",
          minWidth: 64,
          aspectRatio: "70 / 110",
          transform: landed ? "translate(-50%, -50%)" : `translate(calc(-50% + ${keyDrag.x}px), calc(-50% + ${keyDrag.y}px)) rotate(-6deg)`,
          zIndex: keyDrag.dragging ? 30 : 20,
          cursor: frozen || landed ? "default" : keyDrag.dragging ? "grabbing" : "grab",
          transition: keyDrag.dragging ? "none" : "left .55s cubic-bezier(.5,1.6,.4,1), top .55s cubic-bezier(.5,1.6,.4,1), transform .55s ease",
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))",
          animation: landed ? "l497-shimmer 1s ease .25s both" : hlKey ? `l497-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <KeyArt gold={landed || frozen} />
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DFC8]" style={{ textShadow: "0 1px 3px rgba(20,14,8,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کلید را از گذشته گرفتم و در اتاق آینده گذاشتم؛ هر دو خوشحال شدند."
              : "I took the key from the past and placed it in the future room; both heroes cheer."
            : fa
              ? "دو شخصیت در دو زمان متفاوت به یک کلید نیاز دارند."
              : "Two characters in two different times need the same key."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#2E241C", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کلید به آینده رسید!" : "The key reached the future!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#35604B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
