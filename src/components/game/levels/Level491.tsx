"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 491 — The Darkness Gate («دروازهٔ تاریکی»). A space gate is    */
/* hidden in a lit room (barely visible, opacity .14). Three ceiling   */
/* lamps are controlled by a three-rocker wall switch panel; every     */
/* switched-off lamp darkens the room (overlay +0.27), and with all    */
/* three off the room goes nearly black, the gate starts glowing cyan  */
/* and little sparkles gather around it.                               */
/* Mechanic: Lights-Out Gate Reveal (easy).                            */
/* SCENE: dusk-blue room (#1E2430); lamps at (230,95) (450,95)         */
/* (670,95) w11%; switch panel at (450,392); outlined arch gate at     */
/* (650,240) w16%; small waiting character at (300,330) w8%.           */
/* INTERACTION: tap a rocker to toggle its lamp (switches stay live,   */
/* lamps can be re-lit and the gate hides again). While dark, tapping  */
/* the gate iris-opens it: the character walks to the arch (~1.2s CSS  */
/* transition), fades through, badge «دروازه در تاریکی نمایان شد!» →   */
/* win sequence. Tapping the gate while lit or a lamp itself →         */
/* throttled mistakes.                                                 */
/* hintPulse: 1→gate area glows faintly; 2→switch panel glows;         */
/* 3→gate glow pulses strongly.                                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const LAMPS = [
  { x: 230, y: 95 },
  { x: 450, y: 95 },
  { x: 670, y: 95 },
];
const GATE = { x: 650, y: 240 };
const CHAR_HOME: [number, number] = [300, 330];
const CHAR_THROUGH: [number, number] = [650, 240];

/* hanging lamp: cord, shade, glowing bulb + soft light pool */
function LampArt({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 110 190" className="block h-full w-full" aria-hidden>
      <line x1="55" y1="0" x2="55" y2="78" stroke="#4A5A6E" strokeWidth="6" />
      <path d="M 27 108 L 55 74 L 83 108 Z" fill="#3E4C5E" stroke="#5E718A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 34 96 L 55 74" stroke="#7C90A8" strokeWidth="3" opacity="0.7" />
      <ellipse cx="55" cy="112" rx="26" ry="6" fill="#2E3A4A" />
      <circle cx="55" cy="124" r="14" fill={on ? "#FFD54F" : "#6B7280"} stroke={on ? "#E8A832" : "#4B5563"} strokeWidth="4" style={{ transition: "fill .4s ease, stroke .4s ease" }} />
      <ellipse cx="55" cy="150" rx="34" ry="14" fill="#FFD54F" opacity={on ? 0.22 : 0} style={{ transition: "opacity .4s ease" }} />
      <circle cx="50" cy="121" r="4" fill="#FFF7DA" opacity={on ? 0.9 : 0.25} style={{ transition: "opacity .4s ease" }} />
    </svg>
  );
}

/* the outlined space gate arch with an inner starfield */
function GateArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 140 240" className="block h-full w-full" aria-hidden>
      <path d="M 14 236 L 14 84 Q 70 16 126 84 L 126 236 Z" fill="#0E1622" stroke="#3E5A66" strokeWidth="6" />
      <path d="M 26 230 L 26 88 Q 70 30 114 88 L 114 230 Z" fill="#16202E" />
      {/* inner gate light */}
      <path d="M 26 230 L 26 88 Q 70 30 114 88 L 114 230 Z" fill="#7FE9DE" opacity={open ? 0.85 : 0.22} style={{ transition: "opacity .7s ease" }} />
      {/* tiny stars inside */}
      <g fill="#DFFCF8">
        {(
          [
            [48, 90],
            [66, 70],
            [86, 96],
            [58, 130],
            [92, 150],
            [44, 180],
            [78, 196],
          ] as [number, number][]
        ).map(([sx, sy], i) => (
          <circle key={`gst${i}`} cx={sx} cy={sy} r={2.6} opacity={open ? 1 : 0.55} style={{ animation: `l491-twinkle ${1.2 + (i % 3) * 0.4}s ease-in-out ${(i % 4) * 0.3}s infinite alternate` }} />
        ))}
      </g>
      {/* light rays once opened */}
      <g opacity={open ? 0.8 : 0} style={{ transition: "opacity .8s ease .2s" }} stroke="#EAFFFC" strokeWidth="4" strokeLinecap="round">
        <line x1="70" y1="120" x2="70" y2="60" />
        <line x1="52" y1="128" x2="34" y2="84" />
        <line x1="88" y1="128" x2="106" y2="84" />
      </g>
    </svg>
  );
}

/* small waiting character */
function CharArt() {
  return (
    <svg viewBox="0 0 100 130" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="34" r="24" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="4" />
      <path d="M 34 20 Q 50 8 66 20 Q 58 14 50 15 Q 42 14 34 20 Z" fill="#8F5A2E" />
      <circle cx="42" cy="34" r="4" fill="#4E342E" />
      <circle cx="58" cy="34" r="4" fill="#4E342E" />
      <path d="M 43 44 Q 50 49 57 44" fill="none" stroke="#4E342E" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="34" y="62" width="32" height="36" rx="14" fill="#90CAF9" stroke="#5E8AC2" strokeWidth="3.5" />
      <path d="M 34 72 L 22 86 M 66 72 L 78 86" stroke="#FFE3C2" strokeWidth="8" strokeLinecap="round" />
      <rect x="38" y="96" width="10" height="22" rx="4" fill="#5C4033" />
      <rect x="52" y="96" width="10" height="22" rx="4" fill="#5C4033" />
      <rect x="33" y="116" width="17" height="9" rx="4" fill="#3E2723" />
      <rect x="50" y="116" width="17" height="9" rx="4" fill="#3E2723" />
    </svg>
  );
}

/* sparkle star for around the gate */
function Sparkle({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <svg viewBox="0 0 16 16" className="absolute" style={{ left: `${x}%`, top: `${y}%`, width: "14%", aspectRatio: "1 / 1", animation: `l491-twinkle ${1 + (d % 3) * 0.35}s ease-in-out ${d * 0.22}s infinite alternate` }} aria-hidden>
      <path d="M 8 1 L 9.6 6.4 L 15 8 L 9.6 9.6 L 8 15 L 6.4 9.6 L 1 8 L 6.4 6.4 Z" fill="#AFFCF2" />
    </svg>
  );
}

export default function Level491({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [lampsOff, setLampsOff] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [charPos, setCharPos] = useState<[number, number]>(() => (solved ? [...CHAR_THROUGH] : [...CHAR_HOME]));
  const [charGone, setCharGone] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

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

  const offCount = lampsOff.filter(Boolean).length;
  const fullDark = offCount === 3;

  function toggleLamp(k: number) {
    if (solved || celebrate || winRef.current) return;
    sfx.click();
    setLampsOff((v) => v.map((x, i) => (i === k ? !x : x)));
  }

  function tapGate() {
    if (solved || celebrate || winRef.current) return;
    if (fullDark && !gateOpen) {
      sfx.whoosh();
      setGateOpen(true);
      setCharPos([...CHAR_THROUGH]);
      timers.current.push(
        window.setTimeout(() => {
          setCharGone(true);
        }, 1250),
      );
      winSequence();
      return;
    }
    wrong({ fa: "دروازه در نور پیدا نیست؛ چراغ‌ها را خاموش کن!", en: "The gate hides in the light; turn the lamps off!" });
  }

  function tapLamp() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "کلیدها پایین دیوارند!", en: "The switches are on the bottom wall!" });
  }

  const frozen = solved || celebrate;
  const darkAlpha = fullDark ? 0.84 : 0.27 * offCount;
  const hlGateFaint = hintPulse === 1 && !frozen;
  const hlPanel = hintPulse === 2 && !frozen;
  const hlGateStrong = hintPulse >= 3 && !frozen;
  const gateAnim = fullDark ? ["l491-gateGlow 1.8s ease-in-out infinite", hlGateFaint ? `l491-hint 1.1s ease-in-out ${hintPulse}` : "", hlGateStrong ? "l491-gateStrong 1s ease-in-out infinite" : ""].filter(Boolean).join(", ") : hlGateFaint ? `l491-hint 1.1s ease-in-out ${hintPulse}` : hlGateStrong ? "l491-gateStrong 1s ease-in-out infinite" : undefined;

  return (
    <Scene bg="#1E2430">
      <style>{`
        @keyframes l491-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l491-gateGlow { 0%,100% { filter: drop-shadow(0 0 6px rgba(127,233,222,.55)); } 50% { filter: drop-shadow(0 0 16px #7FE9DE); } }
        @keyframes l491-gateStrong { 0%,100% { filter: drop-shadow(0 0 8px rgba(127,233,222,.7)); } 50% { filter: drop-shadow(0 0 22px #7FE9DE); } }
        @keyframes l491-twinkle { 0% { opacity: .15; } 100% { opacity: .95; } }
        @keyframes l491-walkbob { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
        @keyframes l491-ring { 0% { transform: translate(-50%,-50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%,-50%) scale(2.6); opacity: 0; } }
      `}</style>

      {/* room scenery: panels, floor line, faint posters */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#1E2430" stroke="#2E3A4A" strokeWidth="7" />
          <path d="M 60 6 L 60 448 M 230 6 L 230 448 M 400 6 L 400 448 M 570 6 L 570 448 M 740 6 L 740 448" stroke="#26303E" strokeWidth="3" opacity="0.6" />
          <rect x="6" y="356" width="888" height="10" fill="#2A3444" />
          <rect x="90" y="210" width="86" height="60" rx="8" fill="#242E3C" stroke="#2E3A4A" strokeWidth="4" />
          <path d="M 100 262 L 122 232 L 136 248 L 152 226 L 166 262 Z" fill="#314052" opacity="0.8" />
          <rect x="120" y="70" width="70" height="52" rx="8" fill="#242E3C" stroke="#2E3A4A" strokeWidth="4" />
          <circle cx="155" cy="96" r="16" fill="none" stroke="#314052" strokeWidth="5" />
          <path d="M 155 96 L 155 86 M 155 96 L 163 100" stroke="#314052" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* three hanging lamps (tapping them is a mistake) */}
      {LAMPS.map((lp, i) => (
        <div
          key={`lp${i}`}
          role="button"
          aria-label={fa ? `چراغ آویز ${num(i + 1)}${lampsOff[i] ? "، خاموش" : "، روشن"}` : `hanging lamp ${num(i + 1)}${lampsOff[i] ? ", off" : ", on"}`}
          onClick={tapLamp}
          className="absolute"
          style={{
            left: `${pctX(lp.x)}%`,
            top: `${pctY(lp.y)}%`,
            width: "11%",
            minWidth: 78,
            aspectRatio: "110 / 190",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            cursor: frozen ? "default" : "pointer",
            filter: !lampsOff[i] ? "drop-shadow(0 0 14px rgba(255,213,84,.75))" : "none",
            transition: "filter .4s ease",
          }}
        >
          <LampArt on={!lampsOff[i]} />
        </div>
      ))}

      {/* room darkening overlay */}
      <div className="pointer-events-none absolute" aria-hidden style={{ left: 0, right: 0, top: 0, bottom: 0, background: "#0A0F1C", opacity: darkAlpha, transition: "opacity .55s ease", zIndex: 30 }} />

      {/* the space gate (above the darkness so it can glow in the dark) */}
      <div
        role="button"
        aria-label={fa ? "دروازهٔ فضایی" : "space gate"}
        onClick={tapGate}
        className="absolute"
        style={{
          left: `${pctX(GATE.x)}%`,
          top: `${pctY(GATE.y)}%`,
          width: "16%",
          minWidth: 112,
          aspectRatio: "140 / 240",
          transform: "translate(-50%, -50%)",
          zIndex: 34,
          cursor: frozen ? "default" : "pointer",
          opacity: fullDark ? 1 : 0.14,
          transition: "opacity .6s ease",
          animation: gateAnim,
        }}
      >
        <GateArt open={gateOpen} />
        {/* sparkles gather around the gate in the dark */}
        {fullDark && !gateOpen && (
          <>
            <Sparkle x={-14} y={12} d={0} />
            <Sparkle x={104} y={20} d={1} />
            <Sparkle x={-10} y={62} d={2} />
            <Sparkle x={108} y={70} d={3} />
            <Sparkle x={40} y={-8} d={4} />
            <Sparkle x={92} y={108} d={5} />
          </>
        )}
        {gateOpen && <div className="pointer-events-none absolute" aria-hidden style={{ left: "50%", top: "48%", width: "120%", aspectRatio: "1 / 1", border: "4px solid #AFFCF2", borderRadius: "50%", transform: "translate(-50%, -50%)", animation: "l491-ring 1s ease-out forwards" }} />}
      </div>

      {/* waiting character (walks through the gate once it opens) */}
      <div
        role="img"
        aria-label={fa ? "شخصیت منتظر" : "waiting character"}
        className="absolute"
        style={{
          left: `${pctX(charPos[0])}%`,
          top: `${pctY(charPos[1])}%`,
          width: "8%",
          minWidth: 58,
          aspectRatio: "100 / 130",
          transform: "translate(-50%, -50%)",
          zIndex: 33,
          opacity: charGone ? 0 : 1,
          transition: "left 1.2s ease-in-out, top 1.2s ease-in-out, opacity .55s ease .55s",
          filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: gateOpen && !charGone ? "l491-walkbob .45s ease-in-out infinite" : undefined }}>
          <CharArt />
        </div>
      </div>

      {/* wall switch panel with three chunky rockers */}
      <div
        role="group"
        aria-label={fa ? "پنل کلیدهای دیوار" : "wall switch panel"}
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(392)}%`,
          width: "26%",
          minWidth: 190,
          transform: "translate(-50%, -50%)",
          zIndex: 36,
          background: "#2A3342",
          border: "4px solid #4A5A6E",
          borderRadius: 20,
          display: "flex",
          justifyContent: "center",
          gap: "10%",
          padding: "2.2% 3%",
          boxShadow: "0 3px 8px rgba(0,0,0,.4)",
          animation: hlPanel ? `l491-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        {lampsOff.map((off, k) => (
          <div
            key={`sw${k}`}
            role="button"
            aria-label={fa ? `کلید چراغ ${num(k + 1)}${off ? "، خاموش" : "، روشن"}` : `lamp switch ${num(k + 1)}${off ? ", off" : ", on"}`}
            aria-pressed={!off}
            onClick={() => toggleLamp(k)}
            style={{
              width: "17%",
              minWidth: 26,
              aspectRatio: "30 / 56",
              background: "#1B222E",
              border: "3px solid #4A5A6E",
              borderRadius: 10,
              position: "relative",
              cursor: frozen ? "default" : "pointer",
              touchAction: "none",
            }}
          >
            {/* rocker lever: up = on, down = off */}
            <div
              style={{
                position: "absolute",
                left: "12%",
                width: "76%",
                height: "44%",
                top: off ? "52%" : "4%",
                borderRadius: 7,
                background: off ? "#8B93A5" : "linear-gradient(180deg,#FFE291,#FFD154)",
                border: `3px solid ${off ? "#5E6674" : "#E8A832"}`,
                boxShadow: off ? "none" : "0 0 10px rgba(255,209,84,.8)",
                transition: "top .18s ease, background .25s ease, box-shadow .25s ease",
              }}
            />
            <div aria-hidden style={{ position: "absolute", left: "24%", top: off ? "10%" : "54%", width: "52%", height: "3px", background: "#4A5A6E", borderRadius: 2, transition: "top .18s ease" }} />
          </div>
        ))}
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
        <p className="text-center text-xs font-black text-[#AFC3DB]" style={{ textShadow: "0 1px 3px rgba(6,10,20,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "چراغ‌ها را خاموش کردم؛ دروازه در تاریکی درخشید و شخصیت از آن گذشت."
              : "I switched the lamps off; the gate glowed in the darkness and the character passed through."
            : fa
              ? "دروازه فضایی فقط در تاریکی دیده می‌شود."
              : "The space gate is visible only in darkness."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازه در تاریکی نمایان شد!" : "The gate appeared in the dark!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
