"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 407 — The Escape Route («مسیر فرار»). DOCX:                    */
/* «دزد از کدام راه فرار کرده است؟» — «رد گل روی زمین را دنبال کن تا    */
/* به در پشتی برسی.»                                                   */
/* Mechanic: Paint Trail Ordered Follow (medium). Museum hallway with  */
/* a honey wooden floor: TOP-LEFT front door (120,150, brown, closed), */
/* TOP-RIGHT back door (780,150) slightly AJAR with a dark gap +       */
/* «خروج»/"EXIT" sign (780,46). Along the wall: three small paintings  */
/* (280,118) (450,102) (618,124) (decor). A zigzag trail of 4 red      */
/* paint splashes crosses the floor: START (450,380) bigger with a     */
/* tiny brush icon → (600,330) → (680,400) → (770,350) ending near the */
/* back door.                                                          */
/* INTERACTION: tap the splashes STRICTLY in order 1→2→3→4: a correct  */
/* tap turns the splash gold with a ring + sfx.pop + onProgress(n/4);  */
/* a wrong tap → rate-limited sfx.fail + shake + onMistake «اول از     */
/* شروعِ رد دنبال کن!». After all 4, the BACK door glows (light spills */
/* from the gap); tapping it early → «اول ردِ رنگ را تا آخر دنبال      */
/* کن!», tapping it last → the door swings open (rotateY), sparkle →   */
/* chime → fanfare → onSolved ~2s. hintPulse → keyed gold glow on the  */
/* start splash, then on the next expected splash, then on the door.   */
/* KEY SVG COORDS: front door (120,150), back door (780,150), EXIT     */
/* sign (780,46), splashes (450,380) (600,330) (680,400) (770,350).    */
/* DIFFERS from L402 (footprint match): ORDERED sequence tap ending in */
/* a door-open action.                                                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const SPLASHES = [
  { x: 450, y: 380, big: true },
  { x: 600, y: 330, big: false },
  { x: 680, y: 400, big: false },
  { x: 770, y: 350, big: false },
];
const CONFETTI_COLORS = ["#E53935", "#FFD154", "#7CB56B", "#F48FB1"];
const SPARKS = [
  { x: 745, y: 100, d: 0 },
  { x: 818, y: 108, d: 0.12 },
  { x: 750, y: 210, d: 0.24 },
  { x: 820, y: 200, d: 0.36 },
];

function SplashArt({ gold, big }: { gold: boolean; big: boolean }) {
  const fill = gold ? "#FFD154" : "#E53935";
  const stroke = gold ? "#C9A227" : "#C62828";
  return (
    <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
      <ellipse cx="40" cy="70" rx="7" ry="9" fill={fill} />
      <circle cx="21" cy="32" r="9" fill={fill} />
      <circle cx="58" cy="27" r="8" fill={fill} />
      <circle cx="52" cy="57" r="9" fill={fill} />
      <circle cx="26" cy="55" r="8" fill={fill} />
      <circle cx="40" cy="40" r="24" fill={fill} stroke={stroke} strokeWidth="3" />
      <circle cx="32" cy="32" r="6" fill="#FFFFFF" opacity="0.35" />
      {big && (
        <g transform="rotate(-30 58 16)">
          <rect x="54" y="2" width="7" height="16" rx="3" fill="#8D6E63" stroke="#5D4037" strokeWidth="2" />
          <rect x="53" y="17" width="9" height="6" rx="2" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          <path d="M 54 23 L 61 23 L 57.5 33 Z" fill="#E53935" stroke="#C62828" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

export default function Level407({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [nextIdx, setNextIdx] = useState(0);
  const [activated, setActivated] = useState<boolean[]>([false, false, false, false]);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  function tapSplash(i: number) {
    if (solved || doneRef.current) return;
    if (i === nextIdx) {
      sfx.pop();
      const n = nextIdx + 1;
      setNextIdx(n);
      setActivated((prev) => {
        const nx = [...prev];
        nx[i] = true;
        return nx;
      });
      onProgress(n / 4);
      return;
    }
    /* wrong order — the trail must be followed from its start */
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(setTimeout(() => setShakeIdx(null), 600));
    onMistake({ fa: "اول از شروعِ رد دنبال کن!", en: "Follow the trail from its start!" });
  }

  function tapDoor() {
    if (solved || doneRef.current) return;
    if (nextIdx < 4) {
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({ fa: "اول ردِ رنگ را تا آخر دنبال کن!", en: "First follow the paint trail to the end!" });
      return;
    }
    doneRef.current = true;
    setDoorOpen(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 400));
    timers.current.push(setTimeout(() => sfx.chime(), 800));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2000)
    );
  }

  const trailDone = nextIdx === 4;
  const hlSplashIdx = hintPulse > 0 && !trailDone && !done && !solved ? Math.min(nextIdx, 3) : -1;
  const hlDoor = hintPulse > 0 && trailDone && !done && !solved;

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l407-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l407-pop { 0% { transform: scale(.6); } 55% { transform: scale(1.18); } 100% { transform: scale(1); } }
        @keyframes l407-shake { 0%,100% { transform: translate(0,0); } 20% { transform: translate(-6px,2px); } 40% { transform: translate(6px,-2px); } 60% { transform: translate(-5px,-2px); } 80% { transform: translate(5px,2px); } }
        @keyframes l407-spark { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* museum hallway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="5" />
          <rect x="25" y="228" width="850" height="14" fill="#E8D5B5" />
          {/* wooden floor */}
          <rect x="25" y="242" width="850" height="193" rx="24" fill="#D9A96C" />
          {[90, 210, 330, 450, 570, 690, 810].map((x) => (
            <line key={x} x1={x} y1="248" x2={x} y2="430" stroke="#C9975B" strokeWidth="3" />
          ))}
          <line x1="25" y1="320" x2="875" y2="320" stroke="#CBA96E" strokeWidth="3" opacity="0.7" />
          <line x1="25" y1="390" x2="875" y2="390" stroke="#CBA96E" strokeWidth="3" opacity="0.7" />
          {/* front door (decor, closed) */}
          <rect x="72" y="60" width="96" height="182" rx="10" fill="#6D4C41" stroke="#5D4037" strokeWidth="4" />
          <rect x="80" y="68" width="80" height="166" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="92" y="80" width="56" height="48" rx="8" fill="#CFE6F5" stroke="#5D4037" strokeWidth="3" />
          <line x1="92" y1="104" x2="148" y2="104" stroke="#5D4037" strokeWidth="3" />
          <rect x="94" y="140" width="52" height="78" rx="6" fill="#A98274" />
          <circle cx="152" cy="152" r="5" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          <ellipse cx="120" cy="248" rx="42" ry="8" fill="#C9A26B" opacity="0.8" />
          {/* back door frame + ajar gap + light */}
          <rect x="728" y="60" width="96" height="182" rx="10" fill="#6D4C41" stroke="#5D4037" strokeWidth="4" />
          <polygon points="798,70 816,70 816,234 798,234" fill="#3E2A20" />
          <polygon
            points="798,70 816,70 816,234 798,234"
            fill="#FFE082"
            opacity={doorOpen ? 0.95 : trailDone ? 0.5 : 0.18}
            style={{ transition: "opacity .5s" }}
          />
          {trailDone && <polygon points="798,234 816,234 848,300 766,300" fill="#FFE082" opacity="0.35" />}
          {doorOpen && <polygon points="798,234 816,234 864,330 750,330" fill="#FFE082" opacity="0.4" />}
          {/* wall paintings (decor) */}
          <g>
            <rect x="248" y="86" width="64" height="72" rx="6" fill="#C9A227" stroke="#8D6E63" strokeWidth="3" />
            <rect x="256" y="94" width="48" height="56" rx="4" fill="#FFF8E1" />
            <circle cx="280" cy="114" r="10" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
            <circle cx="276" cy="112" r="1.6" fill="#4E342E" />
            <circle cx="284" cy="112" r="1.6" fill="#4E342E" />
            <path d="M 277 118 Q 280 120 283 118" stroke="#4E342E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M 270 150 Q 280 130 290 150 Z" fill="#E57373" />
          </g>
          <g>
            <rect x="414" y="80" width="72" height="54" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
            <rect x="422" y="88" width="56" height="38" rx="4" fill="#FFF8E1" />
            <circle cx="434" cy="98" r="7" fill="#FFD54F" />
            <path d="M 422 126 Q 436 108 450 122 Q 464 132 478 120 L 478 126 Z" fill="#7CB56B" />
          </g>
          <g>
            <rect x="586" y="90" width="64" height="68" rx="6" fill="#C9A227" stroke="#8D6E63" strokeWidth="3" />
            <rect x="594" y="98" width="48" height="52" rx="4" fill="#FFF8E1" />
            <circle cx="610" cy="116" r="9" fill="#F48FB1" />
            <rect x="620" y="122" width="14" height="14" rx="3" fill="#7CB56B" />
            <path d="M 598 138 L 610 128 L 622 138 Z" fill="#81C784" />
          </g>
          {/* soft shadows under the splashes */}
          {SPLASHES.map((p, i) => (
            <ellipse key={`ss${i}`} cx={p.x} cy={p.y + 30} rx="26" ry="7" fill="rgba(93,64,55,.13)" />
          ))}
        </svg>
      </div>

      {/* EXIT sign above the back door */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(780)}%`, top: `${pctY(46)}%`, width: "9%", minWidth: 70, transform: "translate(-50%, -50%)", zIndex: 16 }} aria-hidden>
        <div
          style={{
            background: "#2E7D32",
            border: "3px solid #1B5E20",
            borderRadius: 8,
            padding: "3px 0",
            textAlign: "center",
            animation: hlDoor ? `l407-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <span className="text-[11px] font-black text-white" style={{ letterSpacing: 3 }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "خروج" : "EXIT"}
          </span>
        </div>
      </div>

      {/* the paint splashes — tap strictly in order */}
      {SPLASHES.map((p, i) => (
        <div
          key={`spl${i}`}
          className="absolute"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: p.big ? "11%" : "9.5%", minWidth: p.big ? 66 : 56, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 15 }}
        >
          <button
            type="button"
            aria-label={fa ? `لکهٔ رنگ ${["اول", "دوم", "سوم", "چهارم"][i]}` : `paint splash ${i + 1}`}
            onClick={() => tapSplash(i)}
            disabled={solved || done}
            className="relative block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer", animation: shakeIdx === i ? "l407-shake .55s ease both" : undefined }}
          >
            <div
              className="relative h-full w-full"
              style={{ animation: activated[i] ? "l407-pop .4s ease both" : undefined }}
            >
              {activated[i] && (
                <div
                  className="pointer-events-none absolute"
                  style={{ inset: -7, border: "4px solid #FFD154", borderRadius: 999, background: "rgba(255,209,84,.2)", filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))" }}
                  aria-hidden
                />
              )}
              <div
                style={{
                  animation: hlSplashIdx === i ? `l407-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                  borderRadius: 999,
                  filter: "drop-shadow(0 3px 4px rgba(0,0,0,.22))",
                }}
              >
                <SplashArt gold={activated[i]} big={p.big} />
              </div>
            </div>
          </button>
        </div>
      ))}

      {/* the back door panel — swings open after the trail is followed */}
      <div className="absolute" style={{ left: `${pctX(769)}%`, top: `${pctY(152)}%`, width: "6.6%", minWidth: 54, height: "29.5%", minHeight: 110, transform: "translate(-50%, -50%)", perspective: 600, zIndex: 18 }}>
        <button
          type="button"
          aria-label={fa ? "در پشتی" : "the back door"}
          onClick={tapDoor}
          disabled={solved || done}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer", pointerEvents: solved || done ? "none" : "auto" }}
        >
          <div
            className="relative h-full w-full"
            style={{
              transformOrigin: "left center",
              transform: doorOpen ? "rotateY(-102deg)" : "rotateY(0deg)",
              transition: "transform 1s cubic-bezier(.4,0,.2,1)",
              animation: hlDoor ? `l407-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <div className="relative h-full w-full" style={{ background: "#A98274", border: "4px solid #5D4037", borderRadius: 8, boxShadow: "0 3px 8px rgba(0,0,0,.25)" }}>
              <div style={{ position: "absolute", left: "14%", top: "8%", width: "56%", height: "34%", border: "3px solid #8D6E63", borderRadius: 6, background: "#B99384" }} />
              <div style={{ position: "absolute", left: "14%", top: "50%", width: "56%", height: "38%", border: "3px solid #8D6E63", borderRadius: 6, background: "#B99384" }} />
              <div style={{ position: "absolute", right: "8%", top: "44%", width: 10, height: 10, background: "#FFD154", border: "2px solid #C9A227", borderRadius: 999 }} />
            </div>
          </div>
        </button>
      </div>

      {/* sparkles around the opened door */}
      {done &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l407-spark 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "دزد از در پشتی فرار کرده بود!"
              : "The thief had escaped through the back door!"
            : trailDone
              ? fa
                ? "همهٔ رد پیدا شد! حالا در پشتی را باز کن"
                : "The whole trail is found! Now open the back door"
              : fa
                ? "ردِ رنگ را از شروع دنبال کن و بعد در پشتی را باز کن"
                : "Follow the paint trail from its start, then open the back door"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دزد از در پشتی فرار کرد! 🚪✨" : "The thief escaped through the back door! 🚪✨"}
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
