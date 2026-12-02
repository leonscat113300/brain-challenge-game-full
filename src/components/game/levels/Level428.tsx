"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 428 — The Mirror Message («پیام روی آینه»). DOCX:             */
/* «مجرم پیامی روی آینه گذاشته؛ آینه را بچرخان تا نوشته خوانا شود.» /   */
/* "The criminal left a message on the mirror; rotate it until the     */
/* writing is readable." Solution: at the right angle the mirror made  */
/* the message «ساعت ۹، پشت دروازه» / "9:00, behind the gate" readable.*/
/* Mechanic: Handle Drag Mirror Rotation (hard). Bathroom vanity:      */
/* subtle tiles, gold-framed OVAL mirror (ellipse 400,175 rx148 ry112, */
/* glass #DCE9E8 + clipped shine lines) over a sink shelf + cabinet;   */
/* the lipstick message floats on the glass, always mirrored/rotated.  */
/* A round HANDLE knob below (400,392) is dragged horizontally via     */
/* useDragMove: dx/2.2 → angle, clamped -90..90 (start -45). An ANGLE  */
/* METER on the right wall (740,165) shows needle + fa/en digits.      */
/* Readability rule: |angle-45| ≤ 10 → text snaps upright, deep pink   */
/* #AD1457 + soft glow (sfx.tick + caption cue once); otherwise        */
/* rotate(angle-45deg) scaleX(-1). Tap the message when readable →     */
/* pop + hearts, onProgress(1), sparkle→chime→fanfare→onSolved ~1.3s.  */
/* Tap it unreadable → rate-limited mistake. Tap the glass → tiny tick */
/* only. onProgress(0.4) when angle first enters |a-45| ≤ 25.          */
/* hintPulse: knob pulses until readable, then the message pulses.     */
/* KEY SVG COORDS: mirror (400,175) rx148 ry112; shelf y300; knob      */
/* (400,392); meter dial (740,165) r54; meter number (740,242).        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#C9A227", "#4DB6AC"];
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const KNOB = { x: 400, y: 392 };
const METER = { x: 740, y: 165 };
const HEARTS = [
  { x: 316, y: 116, d: 0 },
  { x: 472, y: 104, d: 0.15 },
  { x: 512, y: 216, d: 0.3 },
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const fmtAngle = (a: number, fa: boolean) => {
  const r = Math.round(a);
  const mag = fa ? toFa(Math.abs(r)) : String(Math.abs(r));
  return r < 0 ? `−${mag}` : mag;
};

export default function Level428({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angle, setAngle] = useState(-45);
  const [picked, setPicked] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeMsg, setShakeMsg] = useState(false);
  const [blinkK, setBlinkK] = useState(0);
  const [dragStartAngle, setDragStartAngle] = useState(-45);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const announcedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const drag = useDragMove((d, api) => {
    api.reset();
    setAngle(Math.min(90, Math.max(-90, dragStartAngle + d.x / 2.2)));
  });

  function grabKnob(e: React.PointerEvent) {
    if (solved || doneRef.current) return;
    drag.reset();
    setDragStartAngle(angle);
    drag.bind.onPointerDown(e);
  }

  /* live angle while dragging; settled value otherwise */
  const liveAngle = drag.dragging ? Math.min(90, Math.max(-90, dragStartAngle + drag.x / 2.2)) : angle;
  const readable = Math.abs(liveAngle - 45) <= 10;

  useEffect(() => {
    if (readable && !announcedRef.current) {
      announcedRef.current = true;
      sfx.tick();
    }
    if (!progRef.current && Math.abs(liveAngle - 45) <= 25) {
      progRef.current = true;
      onProgress(0.4);
    }
  }, [liveAngle, readable, onProgress]);

  function tapMessage() {
    if (solved || doneRef.current) return;
    if (!readable) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1400) return;
      lastWrongRef.current = now;
      sfx.fail();
      setShakeMsg(true);
      timers.current.push(window.setTimeout(() => setShakeMsg(false), 700));
      onMistake({
        fa: "هنوز وارونه است؛ دستگیره را بکش تا زاویهٔ ~۴۵ برسد.",
        en: "Still unreadable; drag the handle to about 45 degrees.",
      });
      return;
    }
    doneRef.current = true;
    setPicked(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  }

  function tapGlass() {
    if (solved || doneRef.current) return;
    sfx.tick();
    setBlinkK((v) => v + 1);
  }

  const hlKnob = hintPulse > 0 && !readable && !done && !solved;
  const hlMsg = hintPulse > 0 && readable && !picked && !done && !solved;
  const msgTransform = readable ? "rotate(0deg)" : `rotate(${liveAngle - 45}deg) scaleX(-1)`;

  return (
    <Scene bg="#E7E3DA">
      <style>{`
        @keyframes l428-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l428-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(173,20,87,.3)); } 50% { filter: drop-shadow(0 0 12px #AD1457); } }
        @keyframes l428-blink { 0%,100% { opacity: 1; } 50% { opacity: .2; } }
        @keyframes l428-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
        @keyframes l428-pop { 0% { transform: scale(1); } 45% { transform: scale(1.3); } 100% { transform: scale(1.12); } }
        @keyframes l428-heart { 0% { transform: translate(-50%,-50%) scale(.3); opacity: 0; } 35% { transform: translate(-50%,-70%) scale(1.15); opacity: 1; } 100% { transform: translate(-50%,-130%) scale(.9); opacity: 0; } }
      `}</style>

      {/* bathroom scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#EFEAE1" stroke="#CFC5B4" strokeWidth="5" />
          {/* subtle wall tiles */}
          {[95, 165, 235].map((y) => (
            <line key={`ty${y}`} x1="30" y1={y} x2="870" y2={y} stroke="#DFD6C6" strokeWidth="2.5" />
          ))}
          {[170, 310, 450, 590, 730].map((x) => (
            <line key={`tx${x}`} x1={x} y1="30" x2={x} y2="300" stroke="#DFD6C6" strokeWidth="2.5" />
          ))}
          {/* floor band */}
          <rect x="25" y="398" width="850" height="37" fill="#E0D5C2" />
          <line x1="25" y1="398" x2="875" y2="398" stroke="#C9BBA4" strokeWidth="4" />
          {/* toothbrush cup decor */}
          <rect x="608" y="330" width="34" height="42" rx="8" fill="#BFD3D1" stroke="#9FBDBB" strokeWidth="3" />
          <line x1="620" y1="316" x2="618" y2="334" stroke="#7EA8D8" strokeWidth="6" strokeLinecap="round" />
          <line x1="632" y1="312" x2="632" y2="334" stroke="#F48FB1" strokeWidth="6" strokeLinecap="round" />
          {/* oval mirror: gold frame + glass */}
          <ellipse cx="400" cy="175" rx="150" ry="114" fill="#C9A227" stroke="#A9871D" strokeWidth="5" />
          <ellipse cx="400" cy="175" rx="134" ry="98" fill="#DCE9E8" stroke="#B8D0CE" strokeWidth="3" />
          <clipPath id="l428-glass">
            <ellipse cx="400" cy="175" rx="134" ry="98" />
          </clipPath>
          <g clipPath="url(#l428-glass)">
            <line x1="338" y1="86" x2="430" y2="258" stroke="#FFFFFF" strokeWidth="14" opacity="0.35" />
            <line x1="392" y1="78" x2="470" y2="240" stroke="#FFFFFF" strokeWidth="7" opacity="0.3" />
            <circle cx="330" cy="120" r="9" fill="#FFFFFF" opacity="0.4" />
          </g>
          {/* sink shelf + cabinet */}
          <rect x="285" y="300" width="230" height="16" rx="8" fill="#D9CFC0" stroke="#B8AE9E" strokeWidth="3" />
          <ellipse cx="400" cy="300" rx="64" ry="10" fill="#BFD3D1" stroke="#9FBDBB" strokeWidth="3" />
          <rect x="392" y="282" width="14" height="12" rx="4" fill="#C9C2B4" />
          <path d="M 406 286 Q 422 286 420 296" stroke="#C9C2B4" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="300" y="316" width="200" height="54" rx="10" fill="#E3D9C8" stroke="#C9BBA4" strokeWidth="3" />
          <line x1="400" y1="320" x2="400" y2="366" stroke="#C9BBA4" strokeWidth="3" />
          <circle cx="372" cy="343" r="4" fill="#B8A88E" />
          <circle cx="428" cy="343" r="4" fill="#B8A88E" />
          <ellipse cx="338" cy="296" rx="14" ry="5" fill="#F48FB1" opacity="0.85" />
          {/* knob mounting plate */}
          <rect x="384" y="372" width="32" height="8" rx="3" fill="#B8A88E" />
          {/* angle meter dial */}
          <circle cx={METER.x} cy={METER.y} r="54" fill="#FBF8F1" stroke="#C9B48A" strokeWidth="5" />
          {[-90, -45, 0, 45, 90].map((a) => {
            const rad = (a * Math.PI) / 180;
            const x1 = METER.x + 40 * Math.sin(rad);
            const y1 = METER.y - 40 * Math.cos(rad);
            const x2 = METER.x + 48 * Math.sin(rad);
            const y2 = METER.y - 48 * Math.cos(rad);
            const is45 = a === 45;
            return <line key={`tk${a}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={is45 ? "#C9A227" : "#8D8064"} strokeWidth={is45 ? 5 : 3} strokeLinecap="round" />;
          })}
          <circle cx={METER.x} cy={METER.y} r="5" fill="#37474F" />
          <text x={METER.x} y="96" textAnchor="middle" fill="#8D8064" fontSize="12" fontWeight={800}>
            {fa ? "زاویهٔ آینه" : "mirror angle"}
          </text>
          <circle cx="822" cy="330" r="16" fill="#7CB56B" opacity="0.9" />
          <path d="M 814 334 Q 822 320 830 334" stroke="#4E9455" strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="812" y="334" width="20" height="20" rx="4" fill="#C98A54" stroke="#A96F3E" strokeWidth="2.5" />
        </svg>
      </div>

      {/* angle meter needle (HTML so rotation stays circular) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(METER.x)}%`, top: `${pctY(METER.y)}%`, width: "7%", minWidth: 52, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 5, height: "44%", borderRadius: 3, background: "#E57373", transform: `translateX(-50%) rotate(${liveAngle}deg)`, transformOrigin: "50% 100%", transition: drag.dragging ? "none" : "transform .4s ease" }} />
      </div>
      {/* meter number */}
      <div className="absolute" style={{ left: `${pctX(METER.x)}%`, top: `${pctY(242)}%`, transform: "translate(-50%, -50%)", zIndex: 10 }} aria-hidden>
        <span className="block rounded-lg px-2 py-0.5 text-center text-[13px] font-black text-[#37474F]" style={{ background: "#FBF8F1", border: "2.5px solid #C9B48A", minWidth: 56 }} dir="ltr">
          {fmtAngle(liveAngle, fa)}
        </span>
      </div>

      {/* mirror glass tap (no penalty) */}
      <button
        type="button"
        aria-label={fa ? "شیشهٔ آینه" : "mirror glass"}
        onClick={tapGlass}
        disabled={solved || done}
        className="absolute rounded-[50%] border-none bg-transparent p-0"
        style={{ left: `${pctX(400)}%`, top: `${pctY(175)}%`, width: "30%", height: "38%", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer" }}
      >
        <div className="h-full w-full" style={{ animation: blinkK > 0 ? `l428-blink .45s ease-in-out ${blinkK}` : undefined }} />
      </button>

      {/* the lipstick message (tap target) */}
      <button
        type="button"
        aria-label={fa ? "نوشتهٔ روی آینه" : "message on the mirror"}
        onClick={tapMessage}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(400)}%`, top: `${pctY(172)}%`, width: "27%", minWidth: 150, height: "17%", transform: "translate(-50%, -50%)", zIndex: 14, cursor: solved || done ? "default" : "pointer" }}
      >
        <span className="block h-full w-full" style={{ animation: shakeMsg ? "l428-shake .55s ease both" : hlMsg ? `l428-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <span
            className="block whitespace-nowrap text-center font-black leading-tight"
            style={{
              transform: msgTransform,
              transition: "transform .3s ease, color .3s ease",
              fontSize: fa ? 16 : 15,
              color: readable ? "#AD1457" : "#B3547E",
              opacity: readable ? 1 : 0.55,
              animation: picked ? "l428-pop .5s ease-in-out both" : readable ? "l428-glow 1.4s ease-in-out infinite" : undefined,
              display: "block",
            }}
            dir={fa ? "rtl" : "ltr"}
          >
            {fa ? "ساعت ۹، پشت دروازه" : "9:00, behind the gate"}
          </span>
        </span>
      </button>

      {/* hearts on win */}
      {picked &&
        HEARTS.map((h, k) => (
          <svg key={`ht${k}`} viewBox="0 0 24 22" className="pointer-events-none absolute z-20 w-[3%] min-w-[20px]" style={{ left: `${pctX(h.x)}%`, top: `${pctY(h.y)}%`, animation: `l428-heart 1.1s ${h.d}s ease both` }} aria-hidden>
            <path d="M 12 20 C 4 14 1 9 3 5 C 5 1 10 1 12 5 C 14 1 19 1 21 5 C 23 9 20 14 12 20 Z" fill="#F48FB1" stroke="#C2547E" strokeWidth="1.6" />
          </svg>
        ))}

      {/* draggable rotation knob */}
      <button
        type="button"
        aria-label={fa ? "دستگیرهٔ چرخش آینه" : "mirror rotation handle"}
        {...(solved || done ? {} : drag.bind)}
        onPointerDown={grabKnob}
        disabled={solved || done}
        className="absolute aspect-square border-none bg-transparent p-0"
        style={{ left: `${pctX(KNOB.x)}%`, top: `${pctY(KNOB.y)}%`, width: "10%", minWidth: 62, transform: "translate(-50%, -50%)", zIndex: 16, touchAction: "none", cursor: drag.dragging ? "grabbing" : solved || done ? "default" : "grab" }}
      >
        <div className="h-full w-full" style={{ animation: hlKnob ? `l428-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
            <circle cx="32" cy="32" r="28" fill="#E8E2D6" stroke="#8D8064" strokeWidth="4" />
            <circle cx="32" cy="32" r="18" fill="#D9CFC0" />
            <line x1="32" y1="8" x2="32" y2="20" stroke="#C2547E" strokeWidth="6" strokeLinecap="round" style={{ transform: `rotate(${liveAngle}deg)`, transformOrigin: "32px 32px" }} />
            <circle cx="32" cy="32" r="5" fill="#8D8064" />
          </svg>
        </div>
      </button>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "پیام آشکار شد: ساعت ۹، پشت دروازه! 🪞✨"
              : "The message reads: 9:00, behind the gate! 🪞✨"
            : picked
              ? fa
                ? "آفرین! نوشتهٔ آینه خوانا شد."
                : "Great! The mirror message is readable now."
              : readable
                ? fa
                  ? "نوشته خوانا شد! روی آن ضربه بزن."
                  : "Readable! Tap the message."
                : fa
                  ? "دستگیرهٔ زیر آینه را بکش تا نوشتهٔ وارونه خوانا شود."
                  : "Drag the handle below the mirror until the mirrored note becomes readable."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5D4037", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پیام روی آینه خوانا شد! 🪞✨" : "The mirror message is readable! 🪞✨"}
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
