"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 563 — Which Came First? («کدام اول شد؟»). DOCX (563):          */
/* «استاد چهار تصویر از یک اتفاق نشان می‌دهد؛ کدام تصویر قبل از بقیه    */
/* اتفاق افتاده است؟» — answer: the panel where the glass is still      */
/* WHOLE (لیوان سالم) happened BEFORE the others.                       */
/* Mechanic: Story-Panel First-Moment Pick (medium).                    */
/* SCENE: cozy kitchen — cream tiles, sunny window top-left, jar shelf  */
/* top-right; the master (round head, white beard, purple robe) waits   */
/* at the right with a speech bubble «کدام اول شد؟». Four wooden        */
/* framed panels in a 2×2 grid (P1 180,165 / P2 445,165 / P3 180,345 /  */
/* P4 445,345) show the same counter at four moments: P1 glass WHOLE    */
/* + sleeping cat (CORRECT), P2 glass tilted at the counter edge with   */
/* drops falling, P3 glass mid-fall with cracks + flying shards,        */
/* P4 shards piled on the floor beside a broom + sad puddle.            */
/* INTERACTION: tap a panel. Correct P1 → film replay: panels light up  */
/* in story order P1→P2→P3→P4 (gold ring + ۱..۴ number badge with       */
/* sfx.tick at 0/350/700/1050ms) then win() with extended timings       */
/* (chime 700, fanfare 1500, onSolved 2400 — onProgress(1) + unlock     */
/* stay first). Wrong panel → red flash + shake + mistake toast.        */
/* hintPulse: P1 frame glow (l563-hint).                                */
/* DIFFERS from L551 (statement-vs-scene door pick) and L553/561        */
/* (riddle taps): causal-order picture reasoning with a film replay.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const PANELS = [
  { x: 180, y: 165, fa: "بالا-چپ", en: "top-left" },
  { x: 445, y: 165, fa: "بالا-راست", en: "top-right" },
  { x: 180, y: 345, fa: "پایین-چپ", en: "bottom-left" },
  { x: 445, y: 345, fa: "پایین-راست", en: "bottom-right" },
];

/* one story panel: the same kitchen counter at moment m (0 = earliest) */
function PanelArt({ m }: { m: number }) {
  return (
    <svg viewBox="0 0 215 150" className="block h-full w-full" aria-hidden>
      <rect x="0" y="0" width="215" height="150" fill="#FDF7EC" />
      <path
        d="M 20 22 H 62 M 100 22 H 142 M 180 22 H 208 M 40 48 H 82 M 120 48 H 162 M 24 74 H 66"
        stroke="#F0E2CB"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {m <= 2 ? (
        <>
          <rect x="0" y="96" width={m === 0 ? 215 : 170} height="54" fill="#E7C39A" />
          <rect x="0" y="96" width={m === 0 ? 215 : 170} height="8" fill="#C98F5F" />
          {m > 0 && <rect x="170" y="96" width="16" height="54" fill="#D19A66" />}
        </>
      ) : (
        <>
          <rect x="0" y="0" width="70" height="108" fill="#E7C39A" />
          <rect x="0" y="0" width="70" height="8" fill="#C98F5F" />
          <rect x="0" y="108" width="215" height="42" fill="#EBD9BC" />
        </>
      )}

      {/* moment 1 — glass standing WHOLE and full, cat sleeping, all calm */}
      {m === 0 && (
        <>
          <rect x="65" y="56" width="26" height="40" rx="4" fill="#DFF1FB" fillOpacity="0.9" stroke="#6FA8CD" strokeWidth="3" />
          <rect x="68" y="74" width="20" height="19" rx="3" fill="#8FC7EA" />
          <ellipse cx="78" cy="74" rx="10" ry="2.6" fill="#B9DDF0" />
          <line x1="70" y1="62" x2="70" y2="72" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          <g stroke="#C68A4F" strokeWidth="3">
            <ellipse cx="158" cy="112" rx="27" ry="13" fill="#F2B279" />
            <path d="M 133 112 Q 123 104 132 96" fill="none" strokeLinecap="round" />
            <circle cx="183" cy="106" r="11" fill="#F2B279" />
            <path d="M 175 99 L 172 90 L 181 93 Z" fill="#F2B279" strokeLinejoin="round" />
            <path d="M 188 97 L 193 89 L 195 98 Z" fill="#F2B279" strokeLinejoin="round" />
            <path d="M 178 107 Q 181 110 184 107" fill="none" stroke="#8D5B2F" strokeWidth="2" strokeLinecap="round" />
            <path d="M 146 104 Q 150 108 146 112 M 156 102 Q 160 107 156 113" fill="none" stroke="#D89A5B" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </>
      )}

      {/* moment 2 — glass tilted at the counter edge, drops falling */}
      {m === 1 && (
        <>
          <g transform="translate(160 78) rotate(38)">
            <rect x="-13" y="-20" width="26" height="40" rx="4" fill="#DFF1FB" fillOpacity="0.9" stroke="#6FA8CD" strokeWidth="3" />
            <rect x="-10" y="0" width="20" height="17" rx="3" fill="#8FC7EA" />
          </g>
          <circle cx="178" cy="112" r="4" fill="#8FC7EA" stroke="#6FA8CD" strokeWidth="2" />
          <circle cx="188" cy="126" r="3.5" fill="#8FC7EA" stroke="#6FA8CD" strokeWidth="2" />
          <circle cx="196" cy="140" r="3" fill="#8FC7EA" stroke="#6FA8CD" strokeWidth="2" />
          <g stroke="#C68A4F" strokeWidth="3">
            <ellipse cx="104" cy="118" rx="17" ry="11" fill="#F2B279" />
            <circle cx="120" cy="106" r="10" fill="#F2B279" />
            <path d="M 112 99 L 108 91 L 117 94 Z" fill="#F2B279" strokeLinejoin="round" />
            <path d="M 124 98 L 129 91 L 130 99 Z" fill="#F2B279" strokeLinejoin="round" />
            <circle cx="117" cy="105" r="1.8" fill="#4A3421" stroke="none" />
            <circle cx="124" cy="105" r="1.8" fill="#4A3421" stroke="none" />
            <path d="M 90 122 Q 82 110 90 104" fill="none" strokeLinecap="round" />
          </g>
        </>
      )}

      {/* moment 3 — glass mid-fall with cracks and flying shards */}
      {m === 2 && (
        <>
          <path d="M 158 94 Q 170 82 186 80" fill="none" stroke="#B0C8D8" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
          <path d="M 150 104 Q 166 92 188 90" fill="none" stroke="#B0C8D8" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
          <g transform="translate(190 112) rotate(74)">
            <rect x="-13" y="-20" width="26" height="40" rx="4" fill="#DFF1FB" fillOpacity="0.9" stroke="#6FA8CD" strokeWidth="3" />
            <rect x="-10" y="-4" width="20" height="20" rx="3" fill="#8FC7EA" />
            <path d="M -6 -14 L 0 -6 L -5 2 M 6 -10 L 2 0" fill="none" stroke="#4A6E85" strokeWidth="2" strokeLinecap="round" />
          </g>
          <path d="M 148 84 L 156 90 L 146 94 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 166 66 L 174 74 L 163 76 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 198 62 L 206 68 L 196 72 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <g stroke="#C68A4F" strokeWidth="3">
            <ellipse cx="104" cy="118" rx="17" ry="11" fill="#F2B279" />
            <circle cx="120" cy="106" r="10" fill="#F2B279" />
            <path d="M 110 98 L 104 92 L 115 93 Z" fill="#F2B279" strokeLinejoin="round" />
            <path d="M 122 97 L 128 90 L 130 98 Z" fill="#F2B279" strokeLinejoin="round" />
            <circle cx="116" cy="105" r="3.4" fill="#FFFDF5" stroke="#8D5B2F" strokeWidth="1.5" />
            <circle cx="124" cy="105" r="3.4" fill="#FFFDF5" stroke="#8D5B2F" strokeWidth="1.5" />
            <circle cx="116" cy="105" r="1.4" fill="#4A3421" stroke="none" />
            <circle cx="124" cy="105" r="1.4" fill="#4A3421" stroke="none" />
          </g>
        </>
      )}

      {/* moment 4 — shards piled on the floor, broom, sad puddle */}
      {m === 3 && (
        <>
          <line x1="58" y1="30" x2="92" y2="118" stroke="#C68A4F" strokeWidth="5" strokeLinecap="round" />
          <path d="M 84 112 L 106 120 L 100 140 L 76 132 Z" fill="#E8B04B" stroke="#B07A2A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 88 122 L 92 134 M 94 124 L 98 136 M 82 120 L 86 132" stroke="#B07A2A" strokeWidth="2" strokeLinecap="round" />
          <path d="M 116 132 L 126 118 L 136 132 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 132 132 L 144 122 L 152 132 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 142 136 L 154 130 L 160 138 Z" fill="#CFE8F5" stroke="#7FB2D0" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="176" cy="136" rx="28" ry="8" fill="#A5CFE8" opacity="0.85" />
          <path d="M 166 133 Q 169 136 172 133 M 180 133 Q 183 136 186 133" fill="none" stroke="#5C86B8" strokeWidth="2" strokeLinecap="round" />
          <path d="M 170 141 Q 176 138 182 141" fill="none" stroke="#5C86B8" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level563({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [replay, setReplay] = useState(() => (solved ? 4 : 0));
  const [wrongTok, setWrongTok] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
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
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(window.setTimeout(() => onSolved(), 2400));
  }

  function pickPanel(i: number) {
    if (solved || celebrate) return;
    if (i === 0) {
      /* film replay: highlight the story order P1→P2→P3→P4, then win */
      sfx.tick();
      setReplay(1);
      timers.current.push(window.setTimeout(() => { setReplay(2); sfx.tick(); }, 350));
      timers.current.push(window.setTimeout(() => { setReplay(3); sfx.tick(); }, 700));
      timers.current.push(window.setTimeout(() => { setReplay(4); sfx.tick(); }, 1050));
      win();
    } else {
      setWrongTok((p) => ({ i, t: p.t + 1 }));
      timers.current.push(window.setTimeout(() => setWrongTok((p) => ({ i: -1, t: p.t })), 650));
      wrong({ fa: "این لحظه بعد از لیوان سالم است؛ نشانه‌های اولیه را پیدا کن!", en: "This moment happens AFTER the glass was whole — find the early signs!" });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#F3E2C8">
      <style>{`
        @keyframes l563-hint {
          0%,100% { box-shadow: 0 0 0 3px #7A4A21, 0 4px 0 rgba(122,74,33,.3), 0 0 3px rgba(255,209,84,.4); }
          50% { box-shadow: 0 0 0 3px #C9A227, 0 4px 0 rgba(122,74,33,.3), 0 0 14px #FFD154; }
        }
        @keyframes l563-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 45% { transform: translateX(6px); } 70% { transform: translateX(-4px); } }
      `}</style>

      {/* kitchen scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF6E9" stroke="#B87333" strokeWidth="7" />
          {/* tile grid */}
          {Array.from({ length: 9 }, (_, c) => 60 + c * 90).map((x) => (
            <line key={`tv${x}`} x1={x} y1="12" x2={x} y2="448" stroke="#F3E3C8" strokeWidth="2.5" />
          ))}
          {Array.from({ length: 5 }, (_, r) => 100 + r * 90).map((y) => (
            <line key={`th${y}`} x1="12" y1={y} x2="888" y2={y} stroke="#F3E3C8" strokeWidth="2.5" />
          ))}
          {/* window with sun top-left */}
          <rect x="56" y="24" width="152" height="76" rx="10" fill="#DFF0F7" stroke="#C9A227" strokeWidth="5" />
          <line x1="132" y1="24" x2="132" y2="100" stroke="#C9A227" strokeWidth="3.5" />
          <line x1="56" y1="62" x2="208" y2="62" stroke="#C9A227" strokeWidth="3.5" />
          <polygon points="70,42 120,42 190,118 120,118" fill="#FFE792" opacity="0.3" />
          <circle cx="96" cy="52" r="13" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            return (
              <line key={`wr${i}`} x1={96 + Math.cos(a) * 17} y1={52 + Math.sin(a) * 17} x2={96 + Math.cos(a) * 22} y2={52 + Math.sin(a) * 22} stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
            );
          })}
          {/* jar shelf top-right */}
          <rect x="636" y="52" width="226" height="10" rx="5" fill="#A9713B" stroke="#7A4A21" strokeWidth="3" />
          <rect x="652" y="62" width="8" height="16" fill="#7A4A21" />
          <rect x="838" y="62" width="8" height="16" fill="#7A4A21" />
          {[
            { x: 668, y: 34, w: 24, h: 18, c: "#EFD9A0" },
            { x: 716, y: 28, w: 28, h: 24, c: "#E4C9F9" },
            { x: 774, y: 36, w: 22, h: 16, c: "#D7EAD0" },
            { x: 816, y: 30, w: 26, h: 22, c: "#F5CDB8" },
          ].map((j) => (
            <g key={`jar${j.x}`}>
              <rect x={j.x} y={j.y} width={j.w} height={j.h} rx="5" fill={j.c} stroke="#B07A2A" strokeWidth="3" />
              <rect x={j.x + 3} y={j.y - 5} width={j.w - 6} height="7" rx="3" fill="#C98F5F" stroke="#B07A2A" strokeWidth="2.5" />
            </g>
          ))}
          {/* the master, right side */}
          <g>
            <path d="M 688 344 Q 688 300 720 294 Q 752 300 752 344 Z" fill="#9575CD" stroke="#6A4FA3" strokeWidth="4" strokeLinejoin="round" />
            <line x1="720" y1="302" x2="720" y2="344" stroke="#6A4FA3" strokeWidth="3" />
            <path d="M 692 314 Q 676 322 678 336" stroke="#6A4FA3" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M 748 314 Q 764 322 762 336" stroke="#6A4FA3" strokeWidth="7" fill="none" strokeLinecap="round" />
            <circle cx="720" cy="264" r="24" fill="#FFDCB8" stroke="#C68A4F" strokeWidth="4" />
            <path d="M 700 268 Q 698 298 720 302 Q 742 298 740 268 Q 730 280 720 280 Q 710 280 700 268 Z" fill="#FFFDF5" stroke="#C9C2B8" strokeWidth="3" strokeLinejoin="round" />
            <path d="M 698 252 Q 700 234 720 232 Q 740 234 742 252 Q 720 244 698 252 Z" fill="#7E57C2" stroke="#5B3FA0" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="712" cy="258" r="2.8" fill="#4A3421" />
            <circle cx="728" cy="258" r="2.8" fill="#4A3421" />
            <path d="M 705 250 Q 711 247 716 250 M 724 250 Q 729 247 735 250" stroke="#8D8478" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* speech bubble above the master */}
      <div className="absolute flex flex-col items-center" style={{ left: `${pctX(720)}%`, top: `${pctY(198)}%`, transform: "translate(-50%, -50%)", zIndex: 16 }}>
        <span className="rounded-2xl px-3 py-1.5 text-[13px] font-black" style={{ background: "#FFFDF5", border: "3px solid #6A4FA3", color: "#6A4FA3", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام اول شد؟" : "Which came first?"}
        </span>
        <svg viewBox="0 0 18 12" width="18" height="12" aria-hidden>
          <path d="M 1 0 L 17 0 L 9 11 Z" fill="#FFFDF5" stroke="#6A4FA3" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      </div>

      {/* four story panels */}
      {PANELS.map((p, i) => {
        const storyDone = replay > i;
        const bad = wrongTok.i === i;
        return (
          <button
            key={`pn${i}`}
            type="button"
            onClick={() => pickPanel(i)}
            disabled={frozen}
            aria-label={fa ? `تصویر ${p.fa}` : `${p.en} picture`}
            className="absolute block overflow-hidden rounded-[14px] p-0"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(p.y)}%`,
              width: "23%",
              height: "30%",
              transform: "translate(-50%, -50%)",
              border: `5px solid ${bad ? "#E57373" : storyDone ? "#FFD154" : "#A9713B"}`,
              boxShadow: bad
                ? "0 0 0 3px #C62828, 0 0 16px rgba(229,115,115,.85)"
                : storyDone
                  ? "0 0 0 3px #C9A227, 0 0 18px rgba(255,209,84,.85)"
                  : "0 0 0 3px #7A4A21, 0 4px 0 rgba(122,74,33,.3)",
              background: "#FDF7EC",
              zIndex: 18,
              cursor: frozen ? "default" : "pointer",
              animation: hl && i === 0 ? "l563-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <span key={`art${bad ? wrongTok.t : 0}`} className="block h-full w-full" style={bad ? { animation: "l563-shake .5s ease" } : undefined}>
              <PanelArt m={i} />
            </span>
            {storyDone && (
              <span
                className="absolute flex items-center justify-center rounded-full"
                style={{ left: 8, top: 8, width: 24, height: 24, background: "#FFD154", border: "2.5px solid #8C5A2B", color: "#6d4a10", fontSize: 13, fontWeight: 900, lineHeight: 1, animation: "pop-in .3s ease both" }}
              >
                {num(i + 1, "fa")}
              </span>
            )}
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption chip */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#8C5A2B]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ترتیب اتفاق: لیوان سالم، لِزیدن، سقوط، شکستن!"
              : "The order: whole glass, tipping, falling, broken!"
            : fa
              ? "چهار لحظه از یک اتفاق؛ اولی را پیدا کن"
              : "Four moments of one event; find the first"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#6d4a10", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "آفرین! لیوان سالم اول اتفاق افتاد." : "Yes! The whole glass happened first."}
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
