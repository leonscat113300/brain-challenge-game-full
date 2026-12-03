"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 587 — Flipped-Tile 180° Rotation Fix. DOCX (587):             */
/* «چهار قطعه یک تصویر را ساخته‌اند، اما یک قطعه برعکس است. آن را       */
/* پیدا کن.» solution: «قطعه‌ای را که خطوط و رنگ‌هایش با ادامهٔ تصویر   */
/* هماهنگ نیست انتخاب و ۱۸۰ درجه بچرخان.» Mechanic: Flipped-Tile 180°  */
/* Rotation Fix (easy).                                                */
/* SCENE: a framed 2×2 landscape puzzle on a gallery easel. Every tile */
/* has a cream sky band on TOP (with rays/clouds) and a green grass    */
/* band at the BOTTOM, plus continuous features: the sun (TR), a       */
/* butterfly (TL), a flower + ladybug (BL), a river stub and mushroom  */
/* (BR). The BOTTOM-RIGHT tile is rotated 180° — its grass band sits   */
/* at the top, the mushroom is upside-down and the river stub points   */
/* the wrong way, clearly breaking the picture. Tap the flipped tile   */
/* → it spins a satisfying 180° and locks in → win. Tap a correct      */
/* tile → wobble + toast «این قطعه سر جایش است!». hintPulse: the       */
/* flipped BR tile (l587-hint).                                        */
/* DIFFERS from L526/L529 fragment-fit drags and L528 shadow trio:     */
/* no dragging — spot the 180° rotation and tap to flip it back.       */
/* ------------------------------------------------------------------ */
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#7CB56B", "#FFD154", "#E8A8B8"];


const PLACE_TOAST = { fa: "این قطعه سر جایش است!", en: "This piece is in its right place!" };

/** One tile art, viewBox 0 0 200 200 — sky top / grass bottom. */
function tileArt(kind: "tl" | "tr" | "bl" | "br"): React.ReactNode {
  const sky = "#FFF3D6";
  const grass = "#7CB56B";
  return (
    <g>
      {/* sky + grass base shared by all tiles */}
      <rect x="0" y="0" width="200" height="112" fill={sky} />
      <rect x="0" y="112" width="200" height="88" fill={grass} />
      <path d="M0,112 L200,112" stroke="#4A6B3A" strokeWidth="5" />
      {[16, 48, 80, 112, 144, 176].map((x) => (
        <path key={`gb${x}`} d={`M${x},124 L${x + 5},110 L${x + 10},124`} fill="none" stroke="#4A6B3A" strokeWidth="3" strokeLinecap="round" />
      ))}

      {kind === "tl" && (
        <g>
          {/* cloud + butterfly */}
          <ellipse cx="60" cy="46" rx="42" ry="20" fill="#FFFDF5" stroke="#D8CBAF" strokeWidth="3" />
          <ellipse cx="96" cy="56" rx="30" ry="15" fill="#FFFDF5" stroke="#D8CBAF" strokeWidth="3" />
          <g transform="translate(140,80)">
            <path d="M0,0 C-10,-14 -26,-10 -24,2 C-23,10 -10,11 0,7 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="2.5" />
            <path d="M0,0 C10,-14 26,-10 24,2 C23,10 10,11 0,7 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="2.5" />
            <ellipse cx="0" cy="6" rx="3.5" ry="11" fill="#8C5A2B" />
          </g>
        </g>
      )}
      {kind === "tr" && (
        <g>
          {/* sun in the corner */}
          <circle cx="150" cy="46" r="30" fill="#FFD154" stroke="#E0A62B" strokeWidth="4" />
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k * Math.PI) / 4;
            const x1 = 150 + 36 * Math.cos(a);
            const y1 = 46 + 36 * Math.sin(a);
            const x2 = 150 + 46 * Math.cos(a);
            const y2 = 46 + 46 * Math.sin(a);
            return <line key={`ray${k}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E0A62B" strokeWidth="4" strokeLinecap="round" />;
          })}
          <circle cx="142" cy="40" r="4" fill="#3E2A1E" />
          <circle cx="158" cy="40" r="4" fill="#3E2A1E" />
          <path d="M142,52 Q150,58 158,52" fill="none" stroke="#C97B1D" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === "bl" && (
        <g>
          {/* river crossing left→right + flower + ladybug */}
          <path d="M0,150 Q60,138 120,150 T200,146" fill="none" stroke="#7FD8CF" strokeWidth="18" strokeLinecap="round" />
          <path d="M0,150 Q60,138 120,150 T200,146" fill="none" stroke="#B7ECE6" strokeWidth="6" strokeLinecap="round" strokeDasharray="10 14" />
          <g transform="translate(96,86)">
            <line x1="0" y1="0" x2="0" y2="30" stroke="#3E8E5A" strokeWidth="6" strokeLinecap="round" />
            <path d="M0,-6 C-14,-20 -30,-10 -22,2 C-16,10 -6,6 0,-6 Z" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
            <path d="M0,-6 C14,-20 30,-10 22,2 C16,10 6,6 0,-6 Z" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
            <circle cx="0" cy="-8" r="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          </g>
          <g transform="translate(150,150)">
            <ellipse cx="0" cy="0" rx="13" ry="9" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="#C62828" strokeWidth="2" />
            <circle cx="-4" cy="-3" r="2" fill="#3E2A1E" />
            <circle cx="5" cy="2" r="2" fill="#3E2A1E" />
          </g>
        </g>
      )}
      {kind === "br" && (
        <g>
          {/* river stub entering from the LEFT edge + mushroom */}
          <path d="M0,150 Q40,142 78,150" fill="none" stroke="#7FD8CF" strokeWidth="18" strokeLinecap="round" />
          <path d="M0,150 Q40,142 78,150" fill="none" stroke="#B7ECE6" strokeWidth="6" strokeLinecap="round" strokeDasharray="8 12" />
          <g transform="translate(130,132)">
            <path d="M-26,0 C-26,-22 26,-22 26,0 Z" fill="#E57373" stroke="#C62828" strokeWidth="3" />
            <circle cx="-10" cy="-9" r="5" fill="#FFFDF5" />
            <circle cx="8" cy="-12" r="4" fill="#FFFDF5" />
            <rect x="-8" y="0" width="16" height="22" rx="5" fill="#FFF3D6" stroke="#C97B1D" strokeWidth="3" />
          </g>
          <circle cx="52" cy="176" r="4" fill="#4A6B3A" />
          <circle cx="176" cy="170" r="4" fill="#4A6B3A" />
        </g>
      )}
    </g>
  );
}

export default function Level587({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [fixed, setFixed] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everTappedRef = useRef(false);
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
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function tapTile(i: number) {
    if (solved || celebrate || fixed) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (i === 3) {
      sfx.whoosh();
      setFixed(true);
      timers.current.push(window.setTimeout(() => win(), 950));
    } else {
      setWrongIdx(i);
      timers.current.push(window.setTimeout(() => setWrongIdx(null), 700));
      wrong(PLACE_TOAST);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen && !fixed;

  const tiles = [
    { kind: "tl" as const, rot: 0 },
    { kind: "tr" as const, rot: 0 },
    { kind: "bl" as const, rot: 0 },
    { kind: "br" as const, rot: 180 },
  ];

  return (
    <Scene bg="#4E3B33">
      <style>{`
        @keyframes l587-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l587-wobble { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-3.5deg); } 75% { transform: rotate(3.5deg); } }
        @keyframes l587-spark { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .9; transform: scale(1.25); } }
        @keyframes l587-glow { 0%,100% { opacity: .3; } 50% { opacity: .75; } }
        @keyframes l587-star { 0% { transform: scale(0) rotate(-30deg); } 70% { transform: scale(1.3) rotate(15deg); } 100% { transform: scale(1) rotate(0deg); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#5D493F" stroke="#8E3B46" strokeWidth="7" />
          {/* easel legs */}
          <path d="M300,440 L360,300" stroke="#3E2E26" strokeWidth="14" strokeLinecap="round" />
          <path d="M600,440 L540,300" stroke="#3E2E26" strokeWidth="14" strokeLinecap="round" />
          <path d="M450,430 L450,290" stroke="#3E2E26" strokeWidth="12" strokeLinecap="round" />
          {/* glow behind board when fixed */}
          {fixed && <rect x="255" y="45" width="390" height="390" rx="26" fill="#FFD154" opacity="0.2" style={{ animation: "l587-glow 1.2s ease-in-out infinite" }} />}
        </svg>
      </div>

      {/* puzzle frame + the 4 tiles (square board that adapts to portrait cards) */}
      <div
        className="absolute"
        style={{
          left: "23%",
          top: "12%",
          width: "54%",
          aspectRatio: "1 / 1",
          background: "#8C5A2B",
          border: "6px solid #E0A62B",
          boxShadow: "0 6px 0 rgba(0,0,0,.3), inset 0 0 0 8px #6B431F",
          borderRadius: 22,
          padding: "3.5%",
          zIndex: 14,
        }}
      >
        {fixed && <div className="pointer-events-none absolute inset-0 rounded-3xl" style={{ background: "#FFD154", opacity: 0.18, animation: "l587-glow 1.2s ease-in-out infinite" }} aria-hidden />}
        <div className="grid h-full w-full grid-cols-2 gap-1.5" dir="ltr">
          {tiles.map((t, i) => {
            const isFlipped = i === 3;
            const rot = isFlipped ? (fixed ? 360 : 180) : 0;
            return (
              <button
                key={t.kind}
                type="button"
                onClick={() => tapTile(i)}
                disabled={frozen || (fixed && !isFlipped)}
                aria-label={fa ? `قطعهٔ ${num(i + 1, "fa")}` : `piece ${num(i + 1, "en")}`}
                className="relative block border-0 bg-transparent p-0"
                style={{
                  transform: `rotate(${rot}deg)`,
                  transition: "transform .85s cubic-bezier(.4,1.4,.6,1)",
                  cursor: frozen ? "default" : "pointer",
                  animation: wrongIdx === i ? "l587-wobble .55s ease both" : undefined,
                  borderRadius: 10,
                  outline: hl && isFlipped ? "4px dashed #FFD154" : undefined,
                  outlineOffset: 3,
                }}
              >
                <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ display: "block", border: "3px solid #FFFDF5", borderRadius: 8, background: "#FFF3D6" }} aria-hidden>
                  {tileArt(t.kind)}
                </svg>
                {fixed && isFlipped && (
                  <span className="absolute" style={{ top: -14, left: "50%", marginLeft: -14, animation: "l587-star .55s ease both" }} aria-hidden>
                    <svg viewBox="0 0 28 28" width="28" height="28">
                      <path d="M14,1 L17.2,9.2 L26,9.6 L19.2,15.2 L21.4,23.6 L14,19 L6.6,23.6 L8.8,15.2 L2,9.6 L10.8,9.2 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* sparkles on frame when fixed */}
      {fixed &&
        [0, 1, 2, 3].map((k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: `${20 + k * 18}%`, top: k % 2 ? "6%" : "12%", width: "2.6%", zIndex: 30, animation: `l587-spark 1.1s ${k * 0.18}s ease-in-out infinite` }} aria-hidden>
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "64%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "قطعهٔ برعکس چرخید و تابلو دوباره کامل شد!"
              : "The flipped piece turned around — the picture is complete!"
            : fa
              ? `از ${num(4, fa ? "fa" : "en")} قطعه، یکی ۱۸۰ درجه برعکس کوبیده شده؛ آسمان و چمن و جوی را دنبال کن تا پیدایش کنی.`
              : `One of the ${num(4, fa ? "fa" : "en")} pieces is rotated 180 degrees; follow the sky, grass and stream to spot it.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قطعهٔ برعکس پیدا و چرخانده شد!" : "Flipped piece found and rotated back!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
