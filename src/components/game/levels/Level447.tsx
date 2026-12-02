"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Statue's Head («سر مجسمه»). DOCX:                       */
/* «کلید مخفی داخل مجسمه است؛ سر مجسمه را بچرخان.» — twist the owl     */
/* statue's head half a turn to unlock the hidden compartment.         */
/* Mechanic: Head-Twist Compartment (easy).                            */
/* SCENE: museum room (frames, wooden floor); stone pedestal center    */
/* (450,340) with a small keyhole dot on its front; a cute flat owl    */
/* bust standing on it (450,288); the HEAD (450,236) is a separate     */
/* draggable layer; a seam line under the head hints at the hatch.     */
/* INTERACTION (drag-rotate): dragging the head horizontally rotates   */
/* it (accumulated dx * 0.6 deg, live transform, sfx.tick every 45°).  */
/* Releasing at ≥180° → sfx.unlock, head locks at 180°, the hatch lid  */
/* flips open (rotateX), a golden key rises from the compartment with  */
/* sparkles → onProgress(.5). Tapping the raised key → sfx.sparkle +   */
/* badge «کلید پیدا شد!» + confetti → onSolved ~1.9s. Releasing before */
/* 180° → sfx.boing + guidance toast «نیم‌دور بچرخان!» (NO onMistake).  */
/* WRONG PATH: tapping the keyhole before opening → rate-limited       */
/* mistake «اول سر مجسمه را بچرخان!».                                  */
/* hintPulse: the head pulses until opened, then the key pulses.       */
/* KEY LAYOUT: head (450,236) w 14%; body (450,288) w 24%; pedestal    */
/* (450,340) w 26%; keyhole (450,364); key rises to (450,204).         */
/* DIFFERS from L441 (linear mirror slide): rotational accumulation    */
/* with spring-back and a two-stage reveal (hatch → key).              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function KeyArt() {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="34" r="18" fill="none" stroke="#C9A227" strokeWidth="12" />
      <circle cx="50" cy="34" r="18" fill="none" stroke="#FFD154" strokeWidth="7" />
      <rect x="45" y="52" width="10" height="54" rx="5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <rect x="54" y="86" width="15" height="9" rx="4" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <rect x="54" y="97" width="11" height="9" rx="4" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
    </svg>
  );
}

export default function Level447({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [opened, setOpened] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const lastTickRef = useRef(0);
  const timers = useRef<number[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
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

  function guide(msg: { fa: string; en: string }) {
    /* guidance only — no onMistake on purpose */
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.boing();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
  }

  const drag = useDragMove((d, api) => {
    api.reset();
    if (frozen || opened) return;
    const total = d.x * 0.6;
    if (d.everMoved && total >= 180) {
      /* half a turn reached: lock the head and open the compartment */
      setOpened(true);
      sfx.unlock();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => sfx.sparkle(), 650));
      return;
    }
    if (d.everMoved && Math.abs(total) >= 14) {
      guide({ fa: "نیم‌دور بچرخان!", en: "Give it a half turn!" });
    }
  });

  /* settled rotation is 0 (or 180 once locked); live adds drag offset */
  const liveRot = opened ? 180 : drag.dragging ? Math.max(-90, Math.min(300, drag.x * 0.6)) : 0;

  /* tick sfx on every 45° crossing while twisting */
  useEffect(() => {
    if (!drag.dragging || opened) return;
    const zone = Math.floor(liveRot / 45);
    if (zone !== lastTickRef.current) {
      lastTickRef.current = zone;
      sfx.tick();
    }
  }, [liveRot, drag.dragging, opened]);

  function tapKeyhole() {
    if (frozen) return;
    if (opened) return;
    wrong({
      fa: "اول سر مجسمه را بچرخان!",
      en: "Turn the statue's head first!",
    });
  }

  function tapKey() {
    if (frozen || !opened) return;
    setCelebrate(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  const hlHead = hintPulse > 0 && !frozen && !opened;
  const hlKey = hintPulse > 0 && !frozen && opened && !celebrate;

  return (
    <Scene bg="#F2E8D8">
      <style>{`
        @keyframes l447-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l447-rise { 0% { transform: translateY(72px) scale(.5); opacity: 0; } 55% { opacity: 1; } 100% { transform: translateY(0) scale(1); opacity: 1; } }
        @keyframes l447-twinkle { 0%,100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.2); } }
      `}</style>

      {/* museum scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6EDDF" stroke="#D8C6A4" strokeWidth="7" />
          <rect x="14" y="372" width="872" height="74" rx="14" fill="#E3D3B6" stroke="#D3C09B" strokeWidth="4" />
          <line x1="14" y1="386" x2="886" y2="386" stroke="#D8C6A4" strokeWidth="3" />
          {/* wall frames */}
          <rect x="110" y="70" width="110" height="84" rx="10" fill="#C9A227" stroke="#A8871F" strokeWidth="4" />
          <rect x="122" y="82" width="86" height="60" rx="6" fill="#FFF8E1" />
          <circle cx="152" cy="108" r="14" fill="#E0A25C" />
          <path d="M 176 132 L 200 104" stroke="#7CB56B" strokeWidth="5" strokeLinecap="round" />
          <rect x="690" y="80" width="100" height="74" rx="10" fill="#C9A227" stroke="#A8871F" strokeWidth="4" />
          <rect x="702" y="92" width="76" height="50" rx="6" fill="#FFF8E1" />
          <path d="M 712 132 L 734 106 L 748 118 L 768 100" stroke="#E57373" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          {/* pedestal */}
          <rect x="330" y="292" width="240" height="30" rx="9" fill="#CBB894" stroke="#A98F63" strokeWidth="4.5" />
          <rect x="372" y="322" width="156" height="46" rx="7" fill="#D9C6A5" stroke="#A98F63" strokeWidth="4.5" />
          <rect x="348" y="368" width="204" height="26" rx="9" fill="#CBB894" stroke="#A98F63" strokeWidth="4.5" />
          {/* seam line under the head (compartment hint) */}
          <line x1="410" y1="262" x2="490" y2="262" stroke="#A98F63" strokeWidth="3.5" strokeDasharray="7 6" strokeLinecap="round" />
        </svg>
      </div>

      {/* dark compartment hole + flipping hatch lid */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(258)}%`, width: "9%", minWidth: 62, aspectRatio: "84 / 26", transform: "translate(-50%, -50%)", zIndex: 11 }} aria-hidden>
        <div className="absolute inset-0" style={{ background: "#3E3226", borderRadius: 8 }} />
        <div
          className="absolute inset-0"
          style={{
            background: "#C4AD85",
            border: "3px solid #A98F63",
            borderRadius: 8,
            transform: opened ? "perspective(300px) rotateX(-118deg)" : "rotateX(0deg)",
            transformOrigin: "top center",
            transition: "transform .7s cubic-bezier(.5,.1,.3,1) .15s",
          }}
        />
      </div>

      {/* owl body (static) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(288)}%`, width: "24%", minWidth: 170, aspectRatio: "200 / 150", transform: "translate(-50%, -50%)", zIndex: 12 }} aria-hidden>
        <svg viewBox="0 0 200 150" className="block h-full w-full">
          <ellipse cx="100" cy="146" rx="62" ry="7" fill="#C4AD85" opacity="0.6" />
          <rect x="70" y="130" width="20" height="14" rx="6" fill="#A98F63" />
          <rect x="110" y="130" width="20" height="14" rx="6" fill="#A98F63" />
          <rect x="52" y="42" width="96" height="100" rx="36" fill="#CBB894" stroke="#A98F63" strokeWidth="4.5" />
          <ellipse cx="100" cy="92" rx="34" ry="38" fill="#E2D2B0" />
          <path d="M 84 84 L 100 96 L 116 84" stroke="#C4AD85" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M 86 104 L 100 114 L 114 104" stroke="#C4AD85" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="52" cy="86" rx="12" ry="26" fill="#BFA97E" stroke="#A98F63" strokeWidth="3.5" />
          <ellipse cx="148" cy="86" rx="12" ry="26" fill="#BFA97E" stroke="#A98F63" strokeWidth="3.5" />
        </svg>
      </div>

      {/* draggable owl head (rotates) */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "سر مجسمه (بکش تا بچرخد)" : "statue head (drag to twist)"}
        {...(frozen || opened ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(450)}%`,
          top: `${pctY(236)}%`,
          width: "14%",
          minWidth: 96,
          aspectRatio: "130 / 115",
          transform: `translate(-50%, -50%) rotate(${liveRot}deg)`,
          zIndex: 16,
          cursor: frozen || opened ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "transform .5s cubic-bezier(.34,1.56,.64,1)",
          animation: hlHead ? `l447-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))",
        }}
      >
        <svg viewBox="0 0 130 115" className="block h-full w-full" aria-hidden>
          <path d="M 30 34 L 40 6 L 52 26 Z" fill="#D9C6A5" stroke="#A98F63" strokeWidth="4" />
          <path d="M 100 34 L 90 6 L 78 26 Z" fill="#D9C6A5" stroke="#A98F63" strokeWidth="4" />
          <circle cx="65" cy="62" r="47" fill="#D9C6A5" stroke="#A98F63" strokeWidth="4.5" />
          <circle cx="48" cy="56" r="16" fill="#FFFDF5" stroke="#A98F63" strokeWidth="3" />
          <circle cx="82" cy="56" r="16" fill="#FFFDF5" stroke="#A98F63" strokeWidth="3" />
          <circle cx="48" cy="56" r="6.5" fill="#4E342E" />
          <circle cx="82" cy="56" r="6.5" fill="#4E342E" />
          <path d="M 58 74 L 65 84 L 72 74 Z" fill="#E8A13C" stroke="#C98A2C" strokeWidth="2.5" />
          <path d="M 40 32 Q 65 22 90 32" stroke="#BFA97E" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* keyhole on the pedestal front */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(364)}%`, width: "3.4%", minWidth: 26, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 13 }}>
        <button
          type="button"
          aria-label={fa ? "سوراخ کلید" : "keyhole"}
          onClick={tapKeyhole}
          disabled={frozen}
          className="block h-full w-full border-0 bg-transparent p-0"
          style={{ cursor: frozen ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 26 26" className="block h-full w-full" aria-hidden>
            <circle cx="13" cy="10" r="6" fill="#6D4C41" />
            <path d="M 10 13 L 16 13 L 14 22 L 12 22 Z" fill="#6D4C41" />
          </svg>
        </button>
      </div>

      {/* the golden key rising from the compartment */}
      {opened && (
        <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(204)}%`, width: "11%", minWidth: 78, aspectRatio: "100 / 120", transform: "translate(-50%, -50%)", zIndex: 18 }}>
          <button
            type="button"
            aria-label={fa ? "کلید طلایی" : "golden key"}
            onClick={tapKey}
            disabled={frozen}
            className="block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer" }}
          >
            <div style={{ animation: "l447-rise .8s .35s ease-out both", filter: hlKey ? `l447-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
              <KeyArt />
            </div>
            {[0, 1, 2].map((s) => (
              <svg key={`tw${s}`} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ width: "22%", left: `${s === 0 ? -14 : s === 1 ? 88 : 46}%`, top: `${s === 1 ? -12 : s === 2 ? 82 : 30}%`, animation: `l447-twinkle 1s ${s * 0.3}s ease-in-out infinite` }} aria-hidden>
                <path d="M 10 1 L 12 8 L 19 10 L 12 12 L 10 19 L 8 12 L 1 10 L 8 8 Z" fill="#FFD154" />
              </svg>
            ))}
          </button>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "14%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E0A25C", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#8C5A10]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "20%", top: "92%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کلید داخل محفظهٔ سر مجسمه بود! 🗝️"
              : "The key was inside the head compartment! 🗝️"
            : opened
              ? fa
                ? "کلید بالا آمد؛ لمسش کن!"
                : "The key popped up; tap it!"
              : fa
                ? "کلید مخفی داخل مجسمه است؛ سر مجسمه را بچرخان."
                : "The hidden key is inside the statue; turn the statue's head."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "11%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کلید پیدا شد! 🗝️✨" : "The key is found! 🗝️✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
