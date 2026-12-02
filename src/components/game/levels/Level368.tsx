"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 368 — The Golden Fruit. DOCX: «درخت جادویی سه میوهٔ متفاوت     */
/* دارد؛ میوهٔ طلایی را پیدا کن.» / راه‌حل: «برگ‌های درخت را کنار بزن    */
/* تا میوهٔ طلایی دیده شود.» (Hidden Object) Enchanted castle garden    */
/* at dusk: a big magic tree (three rounded canopy clusters, trunk     */
/* with a cute bark face) carries three fruits, each one covered by a  */
/* leaf-cluster tap button — cluster 1 hides a RED apple, cluster 2    */
/* an ORANGE, cluster 3 the GOLDEN fruit (pulsing shimmer + tiny       */
/* sparkles). Stage 1: tapping a cluster makes it flutter away         */
/* (translate + fade), revealing the fruit beneath (pop sfx, progress  */
/* n/4). Stage 2: every revealed fruit is tappable — the red apple /   */
/* orange wobbles with a gray "sour" puff = rate-limited mistake       */
/* («این میوهٔ طلایی نیست...»); tapping the GOLDEN fruit makes it glow, */
/* detach and arc down into the woven basket at the trunk base         */
/* (basket jumps, bark face smiles, golden sparkle rain) → win.        */
/* hintPulse highlights the remaining leaf clusters, then the golden   */
/* fruit. Differs from L361 (hidden light shards): a two-stage reveal  */
/* then pick-the-right-fruit choice.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

type FruitId = "apple" | "orange" | "gold";

const FRUITS: { id: FruitId; x: number; y: number; fa: string; en: string; dx: number; dy: number; rot: number }[] = [
  { id: "apple", x: 330, y: 232, fa: "سیب سرخ", en: "red apple", dx: -112, dy: -86, rot: -26 },
  { id: "orange", x: 588, y: 238, fa: "پرتقال", en: "orange fruit", dx: 4, dy: -106, rot: 8 },
  { id: "gold", x: 460, y: 200, fa: "میوهٔ طلایی", en: "golden fruit", dx: 114, dy: -82, rot: 28 },
];

const AMBIENT = [
  { x: 180, y: 120 },
  { x: 260, y: 60 },
  { x: 640, y: 70 },
  { x: 760, y: 140 },
  { x: 120, y: 250 },
  { x: 700, y: 250 },
  { x: 420, y: 40 },
  { x: 850, y: 320 },
];

export default function Level368({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState<boolean[]>([false, false, false]);
  const [glow, setGlow] = useState(false);
  const [fly, setFly] = useState(false);
  const [landed, setLanded] = useState(false);
  const [happy, setHappy] = useState(false);
  const [rain, setRain] = useState(false);
  const [wobble, setWobble] = useState<FruitId | null>(null);
  const [puff, setPuff] = useState<{ id: FruitId; t: number } | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const revealed = open.filter(Boolean).length;
  const hlCluster = (i: number) => hintPulse > 0 && !open[i] && !done && !solved;
  const hlGold = hintPulse > 0 && open[2] && !done && !solved && !fly;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    setGlow(true);
    sfx.sparkle();
    timers.current.push(
      setTimeout(() => {
        setFly(true);
        sfx.pop();
      }, 260)
    );
    timers.current.push(
      setTimeout(() => {
        setLanded(true);
        setHappy(true);
        setRain(true);
        sfx.pop();
      }, 1200)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1320));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1560));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1860)
    );
  }

  function tapCluster(i: number) {
    if (solved || doneRef.current || open[i]) return;
    const n = revealed + 1;
    setOpen((o) => {
      const c = [...o];
      c[i] = true;
      return c;
    });
    sfx.pop();
    onProgress(n / 4);
  }

  function tapFruit(id: FruitId) {
    if (solved || doneRef.current) return;
    if (id !== "gold") {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      setWobble(id);
      setPuff({ id, t: Date.now() });
      timers.current.push(setTimeout(() => setWobble(null), 560));
      onMistake({
        fa: "این میوهٔ طلایی نیست؛ فقط میوهٔ درخشان طلایی را انتخاب کن!",
        en: "That's not the golden fruit; only the shimmering golden one!",
      });
      return;
    }
    winSeq();
  }

  const puffTarget = puff ? FRUITS.find((f) => f.id === puff.id) : null;

  return (
    <Scene bg="linear-gradient(180deg,#22381F 0%,#35592F 52%,#4E7A44 100%)">
      {/* ambient fireflies */}
      {AMBIENT.map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.2%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.35}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <circle cx="6" cy="6" r="4" fill="#FFE9A8" />
        </svg>
      ))}

      {/* garden scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="l368-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE082" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFE082" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* castle towers on the horizon */}
          <g fill="#2C4830">
            <rect x="34" y="80" width="92" height="310" />
            <rect x="22" y="52" width="116" height="30" />
            <rect x="22" y="36" width="20" height="18" />
            <rect x="58" y="36" width="20" height="18" />
            <rect x="94" y="36" width="20" height="18" />
            <rect x="70" y="130" width="22" height="34" rx="10" fill="#1E3524" />
            <rect x="774" y="96" width="92" height="294" />
            <rect x="762" y="68" width="116" height="30" />
            <rect x="762" y="52" width="20" height="18" />
            <rect x="798" y="52" width="20" height="18" />
            <rect x="834" y="52" width="20" height="18" />
            <rect x="808" y="146" width="22" height="34" rx="10" fill="#1E3524" />
          </g>
          {/* distant treeline */}
          <g fill="#33583A">
            <ellipse cx="180" cy="368" rx="70" ry="26" />
            <ellipse cx="300" cy="374" rx="60" ry="22" />
            <ellipse cx="700" cy="372" rx="66" ry="24" />
            <ellipse cx="820" cy="376" rx="58" ry="22" />
          </g>
          {/* ground */}
          <rect x="0" y="384" width="900" height="76" fill="#3F6B3C" />
          <rect x="0" y="384" width="900" height="8" fill="#356036" />
          <g stroke="#356036" strokeWidth="4" strokeLinecap="round">
            <path d="M 120 430 q 4 -12 8 0 M 128 430 q 4 -10 8 0" fill="none" />
            <path d="M 250 444 q 4 -12 8 0 M 258 444 q 4 -10 8 0" fill="none" />
            <path d="M 660 438 q 4 -12 8 0 M 668 438 q 4 -10 8 0" fill="none" />
            <path d="M 800 446 q 4 -12 8 0 M 808 446 q 4 -10 8 0" fill="none" />
          </g>

          {/* magic tree: trunk, branches, bark face */}
          <path d="M 424 404 Q 418 300 428 196 L 474 196 Q 484 300 478 404 Q 451 414 424 404 Z" fill="#795548" stroke="#5D4037" strokeWidth="5" />
          <path d="M 430 214 Q 398 192 372 170" stroke="#5D4037" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M 470 218 Q 506 192 542 172" stroke="#5D4037" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M 436 250 q 10 8 20 2" stroke="#5D4037" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
          {happy ? (
            <g stroke="#3E2723" strokeWidth="4" fill="none" strokeLinecap="round">
              <path d="M 432 280 Q 440 272 448 280" />
              <path d="M 456 280 Q 464 272 472 280" />
              <path d="M 438 296 Q 452 314 468 294" strokeWidth="5" />
            </g>
          ) : (
            <g>
              <circle cx="440" cy="280" r="6" fill="#3E2723" />
              <circle cx="464" cy="280" r="6" fill="#3E2723" />
              <circle cx="442" cy="278" r="2" fill="#FFFFFF" opacity="0.8" />
              <circle cx="466" cy="278" r="2" fill="#FFFFFF" opacity="0.8" />
              <path d="M 442 296 Q 452 304 464 295" stroke="#3E2723" strokeWidth="4" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* three canopy clusters */}
          <g>
            <ellipse cx="330" cy="150" rx="102" ry="74" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <ellipse cx="304" cy="128" rx="42" ry="24" fill="#43A047" opacity="0.75" />
            <ellipse cx="462" cy="110" rx="106" ry="78" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <ellipse cx="440" cy="88" rx="44" ry="26" fill="#43A047" opacity="0.75" />
            <ellipse cx="592" cy="154" rx="96" ry="70" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
            <ellipse cx="570" cy="132" rx="40" ry="22" fill="#43A047" opacity="0.75" />
          </g>

          {/* red apple */}
          <g transform="translate(330 232)">
            <g style={{ animation: wobble === "apple" ? "bob .16s 3" : undefined }}>
              <AppleArt />
            </g>
          </g>
          {/* orange */}
          <g transform="translate(588 238)">
            <g style={{ animation: wobble === "orange" ? "bob .16s 3" : undefined }}>
              <OrangeArt />
            </g>
          </g>
          {/* golden fruit — glows, then arcs down into the basket */}
          <g transform="translate(460 200)">
            <path d="M -34 -30 l 2.4 6 6 0.8 -4.4 4.2 1.2 6 -5.2 -3 -5.2 3 1.2 -6 -4.4 -4.2 6 -0.8 Z" fill="#FFE9A8" style={{ animation: "breathe 1.5s ease-in-out infinite" }} />
            <path d="M 26 8 l 2 5 5 0.7 -3.6 3.5 1 5 -4.6 -2.6 -4.6 2.6 1 -5 -3.6 -3.5 5 -0.7 Z" fill="#FFE9A8" style={{ animation: "breathe 1.8s .4s ease-in-out infinite" }} />
            <g style={{ transform: fly ? "translateX(80px)" : "translateX(0px)", transition: fly ? "transform .95s cubic-bezier(.25,.75,.4,1)" : "transform .3s ease" }}>
              <g style={{ transform: fly ? "translateY(184px)" : "translateY(0px)", transition: fly ? "transform .95s cubic-bezier(.55,0,.85,.5)" : "transform .3s ease" }}>
                <g style={{ animation: "breathe 1.9s ease-in-out infinite" }}>
                  <g style={{ transformBox: "fill-box", transformOrigin: "center", transform: glow ? "scale(1.3)" : "scale(1)", transition: "transform .35s ease", filter: hlGold || glow ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 6px rgba(255,209,84,.55))" }}>
                    <GoldFruitArt />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* woven basket at the trunk base (fruit lands behind its rim) */}
          <g style={{ animation: landed ? "bob .5s ease-in-out 2" : undefined }}>
            <ellipse cx="540" cy="424" rx="44" ry="8" fill="#356036" opacity="0.6" />
            <path d="M 506 380 L 513 418 Q 540 430 567 418 L 574 380 Z" fill="#A1703C" stroke="#6D4C41" strokeWidth="4" />
            <path d="M 512 394 Q 540 402 568 394 M 515 408 Q 540 415 565 408" stroke="#6D4C41" strokeWidth="3" fill="none" opacity="0.7" />
            <ellipse cx="540" cy="380" rx="35" ry="9" fill="#8A6D3B" stroke="#6D4C41" strokeWidth="4" />
          </g>
        </svg>
      </div>

      {/* fruit tap buttons (active once their leaf cluster is brushed away) */}
      {FRUITS.map((f, i) => (
        <button
          key={f.id}
          type="button"
          aria-label={fa ? f.fa : f.en}
          disabled={solved || done}
          onClick={() => tapFruit(f.id)}
          className="absolute rounded-full border-none bg-transparent p-0"
          style={{
            left: `${pctX(f.x)}%`,
            top: `${pctY(f.y)}%`,
            width: "10%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 15,
            pointerEvents: open[i] && !fly ? "auto" : "none",
            cursor: "pointer",
          }}
        />
      ))}

      {/* leaf clusters covering the fruits (stage 1) */}
      {FRUITS.map((f, i) => (
        <button
          key={f.id}
          type="button"
          aria-label={fa ? "خوشهٔ برگ" : "leaf cluster"}
          disabled={solved || done || open[i]}
          onClick={() => tapCluster(i)}
          className="absolute border-none bg-transparent p-0"
          style={{
            left: `${pctX(f.x)}%`,
            top: `${pctY(f.y) - 3}%`,
            width: "13.5%",
            zIndex: 20,
            opacity: open[i] ? 0 : 1,
            pointerEvents: open[i] ? ("none" as const) : ("auto" as const),
            cursor: open[i] ? "default" : "pointer",
            filter: hlCluster(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            transform: open[i]
              ? `translate(-50%, -50%) translate(${f.dx}px, ${f.dy}px) rotate(${f.rot}deg)`
              : "translate(-50%, -50%)",
            transition: `transform .6s cubic-bezier(.3,.8,.4,1) ${i * 0.05}s, opacity .6s ease ${i * 0.05}s`,
          }}
        >
          <svg viewBox="0 0 130 104" className="block w-full" style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,.25))" }} aria-hidden>
            <LeafClusterArt />
          </svg>
        </button>
      ))}

      {/* gray "sour" puff on a wrong fruit */}
      {puff && puffTarget && (
        <div key={puff.t} className="pointer-events-none absolute" style={{ left: `${pctX(puffTarget.x)}%`, top: `${pctY(puffTarget.y)}%`, width: "9%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 25 }}>
          {[0, 1, 2].map((k) => (
            <svg key={k} viewBox="0 0 20 20" className="absolute" style={{ left: `${8 + k * 30}%`, top: `${8 + (k % 2) * 34}%`, width: "36%", animation: `float-up .65s ${k * 0.08}s ease-out both` }} aria-hidden>
              <circle cx="10" cy="10" r="8" fill="#9E9E9E" opacity="0.75" />
            </svg>
          ))}
        </div>
      )}

      {/* golden sparkle rain on win */}
      {rain &&
        [30, 38, 46, 54, 62, 70].map((lf, i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3%]" style={{ left: `${lf}%`, top: "8%", animation: `confetti-fall ${1.1 + (i % 3) * 0.25}s ${i * 0.09}s ease-in forwards` }} aria-hidden>
            <path d="M8 0 L10 6 L16 6 L11 10 L13 16 L8 12 L3 16 L5 10 L0 6 L6 6 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#EAF2DF]" style={CAPTION_STYLE}>
          {done
            ? fa ? "میوهٔ طلایی پیدا شد! ✨🍎" : "The golden fruit is found! ✨🍎"
            : revealed === 0
              ? fa ? "برگ‌های درخت را کنار بزن تا میوهٔ طلایی دیده شود!" : "Brush the leaves aside to reveal the fruits!"
              : revealed === 1
                ? fa ? "یک میوه نمایان شد! برگ‌های باقی‌مانده را هم کنار بزن." : "One fruit revealed! Brush the rest of the leaves too."
                : revealed === 2
                  ? fa ? "فقط یک خوشهٔ برگ مانده است!" : "Only one leaf cluster is left!"
                  : fa ? "حالا فقط میوهٔ درخشانِ طلایی را انتخاب کن!" : "Now pick only the shimmering golden fruit!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#33502A", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "میوهٔ طلایی چیده شد! ✨" : "Golden fruit picked! ✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FB8C00", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function LeafArt({ fill = "#43A047" }: { fill?: string }) {
  return (
    <g>
      <path d="M 0 -28 Q 20 -16 17 6 Q 10 24 0 28 Q -10 24 -17 6 Q -20 -16 0 -28 Z" fill={fill} stroke="#1B5E20" strokeWidth="4" />
      <path d="M 0 -20 L 0 20" stroke="#1B5E20" strokeWidth="3" opacity="0.55" />
    </g>
  );
}

function LeafClusterArt() {
  return (
    <g transform="translate(65 52)">
      <g transform="translate(-40 -14) rotate(-42) scale(0.82)"><LeafArt fill="#2E7D32" /></g>
      <g transform="translate(40 -16) rotate(42) scale(0.82)"><LeafArt fill="#2E7D32" /></g>
      <g transform="translate(-28 22) rotate(-16) scale(0.72)"><LeafArt fill="#66BB6A" /></g>
      <g transform="translate(30 22) rotate(20) scale(0.72)"><LeafArt fill="#66BB6A" /></g>
      <g transform="scale(1.18)"><LeafArt fill="#43A047" /></g>
    </g>
  );
}

function AppleArt() {
  return (
    <g>
      <path d="M 0 -16 Q 3 -26 8 -32" stroke="#5D4037" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="14" cy="-24" rx="9" ry="5" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" transform="rotate(-24 14 -24)" />
      <path d="M 0 -18 Q 20 -22 22 0 Q 22 20 0 22 Q -22 20 -22 0 Q -20 -22 0 -18 Z" fill="#EF5350" stroke="#B34A42" strokeWidth="4" />
      <circle cx="-9" cy="-7" r="3.4" fill="#FFFFFF" opacity="0.5" />
      <circle cx="-6" cy="2" r="2.6" fill="#4E342E" />
      <circle cx="6" cy="2" r="2.6" fill="#4E342E" />
      <path d="M -3 9 q 3 3.5 6 0" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function OrangeArt() {
  return (
    <g>
      <path d="M -10 -20 Q 0 -30 10 -20" stroke="#4E342E" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <ellipse cx="-8" cy="-25" rx="8" ry="4.5" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3" transform="rotate(-18 -8 -25)" />
      <circle cx="0" cy="2" r="21" fill="#FB8C00" stroke="#E65100" strokeWidth="4" />
      <circle cx="-8" cy="-6" r="2.4" fill="#FFE0B2" opacity="0.6" />
      <circle cx="8" cy="-9" r="2" fill="#FFE0B2" opacity="0.6" />
      <circle cx="11" cy="4" r="2.2" fill="#FFE0B2" opacity="0.6" />
      <circle cx="-6" cy="2" r="2.6" fill="#4E342E" />
      <circle cx="6" cy="2" r="2.6" fill="#4E342E" />
      <path d="M -3 9 q 3 3.5 6 0" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function GoldFruitArt() {
  return (
    <g>
      <path d="M 0 -16 Q 3 -26 8 -32" stroke="#8A6D3B" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="14" cy="-24" rx="9" ry="5" fill="#7FCB8F" stroke="#2E7D32" strokeWidth="3" transform="rotate(-24 14 -24)" />
      <path d="M 0 -18 Q 20 -22 22 0 Q 22 20 0 22 Q -22 20 -22 0 Q -20 -22 0 -18 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4.5" />
      <path d="M -11 -9 Q -2 -15 7 -9" stroke="#FFF6D0" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
      <circle cx="-6" cy="2" r="2.6" fill="#8A6D3B" />
      <circle cx="6" cy="2" r="2.6" fill="#8A6D3B" />
      <path d="M -3 9 q 3 3.5 6 0" stroke="#8A6D3B" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  );
}
