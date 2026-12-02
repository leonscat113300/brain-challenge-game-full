"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 570 — Two Doors, One Truth («دو در و یک حقیقت»). DOCX (570):    */
/* دو در؛ یکی آزادی و یکی دام. نوشته‌ها: «این در امن است» و              */
/* «در دیگر امن نیست». فقط یکی از نوشته‌ها درست است → درِ نوشته‌دارِ      */
/* «این در امن است» امن است.                                            */
/* Mechanic: One-Truth Door Choice (hard).                              */
/* SCENE: stone corridor (#D8CFC4 blocks, tiled floor); two big arched  */
/* wooden doors (centers x≈300/600, 180×240) with planks + iron hinges; */
/* cream sign plaques hang from a beam above each door; master between  */
/* the doors; a flickering torch decorates the wall.                    */
/* INTERACTION: tap a door → it swings open (perspective rotateY,       */
/* 600ms, sfx.whoosh). Door A floods warm golden light with a garden    */
/* path, flowers and a butterfly → win. Door B reveals a dark pit with  */
/* cactus and spikes, then slams shut after 900ms with a shake → wrong. */
/* hintPulse: door A (l570-hint).                                       */
/* DIFFERS from L551 (three doors vs environment clues) and L560 (drag  */
/* keys on truth-lie pairs): a self-referential one-true-sign choice    */
/* with a peek-open reveal animation.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const DOOR_Y = 110;
const DOOR_W = 180;
const DOOR_H = 240;
const TRAP = { fa: "دام بود! فقط یکی از نوشته‌ها درست است.", en: "A trap! Only one of the signs is true." };

function DoorPanelSvg({ mirror }: { mirror: boolean }) {
  return (
    <svg viewBox="0 0 180 240" width="100%" height="100%" preserveAspectRatio="none" aria-hidden>
      <rect x="0" y="0" width="180" height="240" fill="#A9743C" />
      {[36, 72, 108, 144].map((x) => (
        <line key={`pl${x}`} x1={x} y1="0" x2={x} y2="240" stroke="#8C5A2B" strokeWidth="3" />
      ))}
      <line x1="0" y1="60" x2="180" y2="60" stroke="#8C5A2B" strokeWidth="4" />
      <line x1="0" y1="176" x2="180" y2="176" stroke="#8C5A2B" strokeWidth="4" />
      {mirror ? (
        <>
          <rect x="148" y="56" width="26" height="14" rx="4" fill="#78909C" stroke="#5E6E7E" strokeWidth="3" />
          <rect x="148" y="168" width="26" height="14" rx="4" fill="#78909C" stroke="#5E6E7E" strokeWidth="3" />
          <rect x="22" y="102" width="14" height="10" rx="3" fill="#5E6E7E" />
          <circle cx="29" cy="124" r="12" fill="none" stroke="#5E6E7E" strokeWidth="5" />
        </>
      ) : (
        <>
          <rect x="6" y="56" width="26" height="14" rx="4" fill="#78909C" stroke="#5E6E7E" strokeWidth="3" />
          <rect x="6" y="168" width="26" height="14" rx="4" fill="#78909C" stroke="#5E6E7E" strokeWidth="3" />
          <rect x="144" y="102" width="14" height="10" rx="3" fill="#5E6E7E" />
          <circle cx="151" cy="124" r="12" fill="none" stroke="#5E6E7E" strokeWidth="5" />
        </>
      )}
    </svg>
  );
}

export default function Level570({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [opened, setOpened] = useState<"A" | "B" | null>(() => (solved ? "A" : null));
  const [slamTick, setSlamTick] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function tapDoor(d: "A" | "B") {
    if (solved || celebrate || opened !== null) return;
    sfx.whoosh();
    setOpened(d);
    if (d === "A") {
      timers.current.push(window.setTimeout(() => win(), 850));
    } else {
      timers.current.push(
        window.setTimeout(() => {
          setOpened((o) => (o === "B" ? null : o));
          setSlamTick((t) => t + 1);
          wrong(TRAP);
        }, 900)
      );
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  function interior(id: "A" | "B") {
    if (id === "A") {
      return (
        <span className="absolute inset-0 block" style={{ background: "radial-gradient(circle at 50% 42%, #FFF6CF, #FFD154 55%, #EDA93C)" }}>
          <svg viewBox="0 0 180 240" width="100%" height="100%" preserveAspectRatio="none" aria-hidden>
            <path d="M0,150 Q90,132 180,150 L180,240 L0,240 Z" fill="#C9E29B" />
            <path d="M62,240 Q90,180 96,150" stroke="#E8D9A0" strokeWidth="16" fill="none" strokeLinecap="round" />
            {[42, 90, 138].map((x, i) => (
              <g key={`gf${i}`}>
                <line x1={x} y1="200" x2={x} y2="182" stroke="#7CB342" strokeWidth="4" strokeLinecap="round" />
                <circle cx={x} cy="176" r="8" fill={["#E57373", "#BA68C8", "#FFB74D"][i]} stroke="#8C5A2B" strokeWidth="2.5" />
                <circle cx={x} cy="176" r="3" fill="#FFF3CD" />
              </g>
            ))}
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l570-flut 2.2s ease-in-out infinite" }}>
              <ellipse cx="86" cy="108" rx="9" ry="5" fill="#BA68C8" transform="rotate(-24 86 108)" />
              <ellipse cx="104" cy="108" rx="9" ry="5" fill="#BA68C8" transform="rotate(24 104 108)" />
              <rect x="93" y="100" width="4" height="16" rx="2" fill="#6B4A2B" />
            </g>
          </svg>
        </span>
      );
    }
    return (
      <span className="absolute inset-0 block" style={{ background: "#221408" }}>
        <svg viewBox="0 0 180 240" width="100%" height="100%" preserveAspectRatio="none" aria-hidden>
          <ellipse cx="90" cy="188" rx="62" ry="36" fill="#0E0803" stroke="#3A2413" strokeWidth="4" />
          <ellipse cx="90" cy="192" rx="40" ry="22" fill="#070401" />
          {[46, 68, 90, 112, 134].map((x) => (
            <path key={`sp${x}`} d={`M${x - 7},232 L${x},218 L${x + 7},232 Z`} fill="#8FA3AB" stroke="#5E6E7E" strokeWidth="2" />
          ))}
          <rect x="128" y="128" width="16" height="52" rx="8" fill="#7CB342" stroke="#558B2F" strokeWidth="3" />
          <rect x="112" y="140" width="12" height="24" rx="6" fill="#7CB342" stroke="#558B2F" strokeWidth="3" />
          <rect x="140" y="132" width="12" height="20" rx="6" fill="#7CB342" stroke="#558B2F" strokeWidth="3" />
        </svg>
      </span>
    );
  }

  function doorButton(id: "A" | "B") {
    const cx = id === "A" ? 300 : 600;
    const isOpen = opened === id;
    const mirror = id === "B";
    return (
      <button
        type="button"
        key={`door${id}-${id === "B" ? slamTick : 0}`}
        onClick={() => tapDoor(id)}
        disabled={frozen || opened !== null}
        aria-label={fa ? (id === "A" ? "درِّ اول" : "درِّ دوم") : id === "A" ? "Door one" : "Door two"}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(cx - DOOR_W / 2)}%`,
          top: `${pctY(DOOR_Y)}%`,
          width: "19.2%",
          height: "42.8%",
          borderRadius: "88px 88px 10px 10px",
          outline: "4px solid #9C8F7E",
          zIndex: 18,
          cursor: frozen || opened !== null ? "default" : "pointer",
          animation: hl && id === "A" ? "l570-hint 1.1s ease-in-out infinite" : id === "B" && slamTick > 0 ? "l570-shake .45s ease" : undefined,
        }}
      >
        <span className="absolute inset-0 block overflow-hidden" style={{ borderRadius: "86px 86px 8px 8px" }}>
          {interior(id)}
          <span
            className="absolute inset-0 block"
            style={{
              transformOrigin: mirror ? "right center" : "left center",
              transition: "transform .6s ease",
              transform: isOpen ? `perspective(700px) rotateY(${mirror ? "74deg" : "-74deg"})` : "perspective(700px) rotateY(0deg)",
              boxShadow: "0 0 12px rgba(0,0,0,.35)",
            }}
          >
            <DoorPanelSvg mirror={mirror} />
          </span>
        </span>
      </button>
    );
  }

  return (
    <Scene bg="#C9BEB0">
      <style>{`
        @keyframes l570-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l570-shake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-7px); } 40%,80% { transform: translateX(7px); } }
        @keyframes l570-flame { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.18) scaleX(1.08); } }
        @keyframes l570-light { 0% { opacity: 0; transform: translate(-50%, -50%) scale(.4); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1.15); } }
        @keyframes l570-flut { 0%,100% { transform: translate(0, 0) rotate(0deg); } 50% { transform: translate(14px, -8px) rotate(14deg); } }
      `}</style>

      {/* stone corridor scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#D8CFC4" stroke="#B87333" strokeWidth="7" />
          {/* stone block joints */}
          {Array.from({ length: 8 }, (_, r) => 12 + r * 42).map((y) => (
            <line key={`hj${y}`} x1="12" y1={y} x2="888" y2={y} stroke="#BFB2A2" strokeWidth="3" />
          ))}
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 10 }, (_, c) => 56 + c * 88 + (r % 2) * 44)
              .filter((x) => x < 888)
              .map((x) => <line key={`vj${r}-${x}`} x1={x} y1={12 + r * 42} x2={x} y2={12 + r * 42 + 42} stroke="#BFB2A2" strokeWidth="3" />)
          )}
          {/* floor */}
          <rect x="12" y="350" width="876" height="104" rx="20" fill="#C4B6A6" />
          <line x1="12" y1="386" x2="888" y2="386" stroke="#A8988A" strokeWidth="3" />
          <line x1="12" y1="418" x2="888" y2="418" stroke="#A8988A" strokeWidth="3" />
          {[150, 420, 690].map((x) => (
            <line key={`ft${x}`} x1={x} y1="350" x2={x - 24} y2="454" stroke="#A8988A" strokeWidth="3" />
          ))}
          {/* sign beam + ropes */}
          <rect x="196" y="48" width="508" height="10" rx="5" fill="#A9743C" stroke="#8C5A2B" strokeWidth="3" />
          <line x1="300" y1="58" x2="300" y2="72" stroke="#6B4A2B" strokeWidth="3" />
          <line x1="600" y1="58" x2="600" y2="72" stroke="#6B4A2B" strokeWidth="3" />
          {/* wall torch */}
          <circle cx="130" cy="184" r="17" fill="rgba(255,183,77,.35)" />
          <rect x="123" y="192" width="14" height="20" rx="4" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="2.5" />
          <path d="M130,164 C139,174 141,184 130,191 C119,184 121,174 130,164 Z" fill="#FFB74D" stroke="#E8935C" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l570-flame 1.1s ease-in-out infinite" }} />
          {/* master between the doors */}
          <rect x="437" y="318" width="26" height="34" rx="10" fill="#B87333" stroke="#8C5A2B" strokeWidth="3" />
          <circle cx="450" cy="308" r="12" fill="#F5C99B" stroke="#8C5A2B" strokeWidth="3" />
          <ellipse cx="450" cy="299" rx="10" ry="6" fill="#8C5A2B" />
          <circle cx="446" cy="308" r="1.6" fill="#6B4A2B" />
          <circle cx="454" cy="308" r="1.6" fill="#6B4A2B" />
          <path d="M446,313 q4,3 8,0" stroke="#6B4A2B" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* master bubble */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(26)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF8E1", border: "2.5px solid #B87333", color: "#6B4A2B" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "فقط یکی از نوشته‌ها درست است!" : "Only one of the signs is true!"}
        </span>
      </div>

      {/* sign plaques */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(86)}%`, transform: "translate(-50%, -50%)", zIndex: 16 }} role="status">
        <span className="block rounded-xl px-2 py-1 text-center text-[11px] font-black leading-tight" style={{ background: "#FFF3CD", border: "3px solid #8C5A2B", color: "#6B4A2B", maxWidth: 168, boxShadow: "0 2px 0 #8C5A2B" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "این در امن است" : "This door is safe"}
        </span>
      </div>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(600)}%`, top: `${pctY(86)}%`, transform: "translate(-50%, -50%)", zIndex: 16 }} role="status">
        <span className="block rounded-xl px-2 py-1 text-center text-[11px] font-black leading-tight" style={{ background: "#FFF3CD", border: "3px solid #8C5A2B", color: "#6B4A2B", maxWidth: 168, boxShadow: "0 2px 0 #8C5A2B" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "در دیگر امن نیست" : "The other door is not safe"}
        </span>
      </div>

      {/* the two doors */}
      {doorButton("A")}
      {doorButton("B")}

      {/* golden light flood from door A */}
      {opened === "A" && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(300)}%`,
            top: `${pctY(230)}%`,
            transform: "translate(-50%, -50%)",
            width: 320,
            height: 380,
            borderRadius: 999,
            background: "radial-gradient(closest-side, rgba(255,220,120,.75), rgba(255,220,120,0))",
            zIndex: 24,
            animation: "l570-light .9s ease both",
          }}
        />
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "58%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4A38]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "نوشتهٔ راست‌گو تنها راه امن بود!"
              : "The truthful sign was the only safe way!"
            : fa
              ? "دقت کن: فقط یکی از این دو نوشته راست می‌گوید."
              : "Look carefully: only one of these signs tells the truth."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "درِ امن بود!" : "It was the safe door!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
