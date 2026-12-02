"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 512 — The Two Guards («دو نگهبان»). World 53 «تالار منطق»     */
/* (wine #6D1A36, soft #F4E6EB). Mountain fork (#EFE7D6): two paths    */
/* diverge from center bottom to a LEFT arch (180,200) and a RIGHT     */
/* arch (720,200) (rounded gateway svgs with perspective trapezoid     */
/* paths); two cute flat knight guards — left (300,290) truth-teller,  */
/* right (600,290) liar (w 14%, viewBox 140x170); a speech panel       */
/* top-center shows question buttons + answer bubble; a signpost       */
/* stands between the paths; a small hero starts at (450,392).         */
/* FIXED TRUTH MODEL (deterministic): safe path = RIGHT.               */
/* - Direct question «کدام مسیر امن است؟» → left guard (truth):        */
/*   «مسیر راست»، right guard (lie): «مسیر چپ».                        */
/* - Indirect question «اگر از نگهبان دیگر بپرسم…» → BOTH answer       */
/*   «او مسیر چپ را نشان می‌دهد»؛ after any indirect answer a golden   */
/*   insight badge appears and persists: «جوابِ این سؤال همیشه دروغ    */
/*   است؛ برعکسش را برو!».                                             */
/* INTERACTION: tap a guard → speech panel opens (sfx.click) with two  */
/* question pills; tap a question → 0.5s thinking dots on the guard →  */
/* answer pops in (sfx.pop). Panel closes on outside tap or guard      */
/* re-tap. Tap an arch → the hero walks along the path (0.9s): LEFT →  */
/* fluffy monster pops out (l512-pop), hero runs back, mistake «آن راه */
/* تله دارد!…»؛ RIGHT → gate opens, flowers pop along the path,        */
/* sfx.cheer, winSequence 800ms later. Asking is optional.             */
/* PROGRESS: onProgress(0.4) after the first answer.                   */
/* hintPulse: 1→glow both guards; 2→glow the question pills (guards    */
/* glow while the panel is closed); 3→strong glow right arch + badge.  */
/* QA PATH: tap right guard → indirect question → read answer → tap    */
/* right arch → win. Wrong-path QA: tap left arch first → monster +    */
/* mistake.                                                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const GUARDS = [
  { x: 300, y: 290, color: "#4E8D7C", dark: "#2F5F53" },
  { x: 600, y: 290, color: "#B0475F", dark: "#7E2E42" },
];
const ARCH_L = { x: 180, y: 200 };
const ARCH_R = { x: 720, y: 200 };
const START = { x: 450, y: 392 };
const FLOWERS = [
  [513, 392],
  [577, 358],
  [635, 328],
  [687, 300],
  [722, 278],
];

function starPath(cx: number, cy: number, r: number): string {
  const r2 = r * 0.42;
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r2;
    pts.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

function GuardArt({ color, dark }: { color: string; dark: string }) {
  return (
    <svg viewBox="0 0 140 170" className="block h-full w-full" aria-hidden>
      {/* plume */}
      <path d="M 70 20 Q 60 2 44 10 Q 56 16 58 30 Z" fill="#FFD154" stroke="#4A3A2C" strokeWidth="3" />
      {/* helmet */}
      <path d="M 34 62 Q 34 22 70 22 Q 106 22 106 62 L 106 74 L 34 74 Z" fill={color} stroke="#3A2430" strokeWidth="4.5" />
      {/* face opening */}
      <rect x="42" y="58" width="56" height="40" rx="14" fill="#F6D7BC" stroke="#3A2430" strokeWidth="4" />
      <circle cx="58" cy="74" r="4" fill="#3A2430" />
      <circle cx="82" cy="74" r="4" fill="#3A2430" />
      <path d="M 62 86 Q 70 91 78 86" stroke="#3A2430" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* body */}
      <path d="M 40 100 Q 70 88 100 100 L 104 152 Q 70 162 36 152 Z" fill={color} stroke="#3A2430" strokeWidth="4.5" />
      <rect x="44" y="128" width="52" height="9" rx="4.5" fill={dark} />
      <path d="M 70 100 L 70 128" stroke={dark} strokeWidth="3" />
      {/* shoulder pads */}
      <rect x="26" y="96" width="24" height="18" rx="8" fill={dark} stroke="#3A2430" strokeWidth="3.5" />
      <rect x="90" y="96" width="24" height="18" rx="8" fill={dark} stroke="#3A2430" strokeWidth="3.5" />
    </svg>
  );
}

function ArchArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 170 150" className="block h-full w-full" aria-hidden>
      <path d="M 25 146 L 25 60 Q 25 16 85 16 Q 145 16 145 60 L 145 146 Z" fill={open ? "#E0B45C" : "#8A7550"} stroke="#5C4636" strokeWidth="6" />
      <path d="M 45 146 L 45 72 Q 45 40 85 40 Q 125 40 125 72 L 125 146 Z" fill={open ? "#FFF6D0" : "#3A2E24"} stroke="#5C4636" strokeWidth="4" />
      {!open && (
        <>
          <path d="M 45 146 L 45 72 Q 45 40 85 40 L 85 146 Z" fill="#A9884F" stroke="#5C4636" strokeWidth="3" />
          <path d="M 85 146 L 85 40 Q 125 40 125 72 L 125 146 Z" fill="#A9884F" stroke="#5C4636" strokeWidth="3" />
          <circle cx="78" cy="92" r="3.5" fill="#5C4636" />
          <circle cx="92" cy="92" r="3.5" fill="#5C4636" />
        </>
      )}
      {open && <path d={starPath(85, 92, 14)} fill="#FFD154" stroke="#B98A1F" strokeWidth="2.5" strokeLinejoin="round" />}
      <rect x="55" y="0" width="60" height="16" rx="8" fill="#6D1A36" />
    </svg>
  );
}

function MonsterArt() {
  return (
    <svg viewBox="0 0 140 120" className="block h-full w-full" aria-hidden>
      <g fill="#9B6BB3" stroke="#5E3A78" strokeWidth="4.5">
        <circle cx="42" cy="40" r="15" />
        <circle cx="70" cy="30" r="16" />
        <circle cx="99" cy="40" r="15" />
        <circle cx="70" cy="68" r="40" />
      </g>
      <circle cx="56" cy="58" r="10" fill="#FFFDF6" stroke="#5E3A78" strokeWidth="3" />
      <circle cx="86" cy="58" r="10" fill="#FFFDF6" stroke="#5E3A78" strokeWidth="3" />
      <circle cx="58" cy="60" r="4" fill="#3A2430" />
      <circle cx="84" cy="60" r="4" fill="#3A2430" />
      <path d="M 52 80 Q 70 96 88 80 Q 70 88 52 80 Z" fill="#5E3A78" />
      <path d="M 60 82 L 63 87 L 66 82 Z" fill="#FFFDF6" />
      <path d="M 74 84 L 77 89 L 80 84 Z" fill="#FFFDF6" />
      <g stroke="#5E3A78" strokeWidth="4" strokeLinecap="round">
        <line x1="26" y1="76" x2="14" y2="70" />
        <line x1="114" y1="76" x2="126" y2="70" />
      </g>
    </svg>
  );
}

function HeroArt() {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* cape */}
      <path d="M 32 58 Q 20 92 32 112 L 46 112 Q 38 88 44 62 Z" fill="#B0475F" stroke="#7E2E42" strokeWidth="3" />
      {/* legs */}
      <rect x="40" y="96" width="10" height="18" rx="5" fill="#4A3A2C" />
      <rect x="54" y="96" width="10" height="18" rx="5" fill="#4A3A2C" />
      {/* arms */}
      <rect x="24" y="64" width="9" height="24" rx="4.5" fill="#F6D7BC" stroke="#3A2430" strokeWidth="3" transform="rotate(12 28 64)" />
      <rect x="70" y="64" width="9" height="24" rx="4.5" fill="#F6D7BC" stroke="#3A2430" strokeWidth="3" transform="rotate(-12 74 64)" />
      {/* tunic */}
      <path d="M 32 62 Q 50 52 68 62 L 72 100 Q 50 108 28 100 Z" fill="#6D1A36" stroke="#4A1526" strokeWidth="4" />
      <rect x="30" y="88" width="44" height="9" rx="4.5" fill="#FFD154" stroke="#B98A1F" strokeWidth="2.5" />
      {/* head */}
      <circle cx="51" cy="38" r="22" fill="#F6D7BC" stroke="#3A2430" strokeWidth="4" />
      <path d="M 29 34 Q 30 12 51 12 Q 72 12 73 34 Q 62 24 51 26 Q 40 24 29 34 Z" fill="#4A3A2C" />
      <circle cx="44" cy="38" r="3" fill="#3A2430" />
      <circle cx="60" cy="38" r="3" fill="#3A2430" />
      <path d="M 45 48 Q 51 53 57 48" stroke="#3A2430" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function FlowerArt() {
  return (
    <svg viewBox="0 0 30 30" className="block h-full w-full" aria-hidden>
      <g fill="#F48FB1" stroke="#C25E8A" strokeWidth="1.5">
        <circle cx="15" cy="8" r="5" />
        <circle cx="8" cy="14" r="5" />
        <circle cx="22" cy="14" r="5" />
        <circle cx="11" cy="21" r="5" />
        <circle cx="19" cy="21" r="5" />
      </g>
      <circle cx="15" cy="15" r="4" fill="#FFD154" stroke="#B98A1F" strokeWidth="1.5" />
    </svg>
  );
}

export default function Level512({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [panelGuard, setPanelGuard] = useState<number | null>(null);
  const [thinking, setThinking] = useState<number | null>(null);
  const [asked, setAsked] = useState<{ guard: number; q: "direct" | "indirect" } | null>(null);
  const [badge, setBadge] = useState(() => solved);
  const [heroAt, setHeroAt] = useState<{ x: number; y: number }>(() => (solved ? { x: 690, y: 262 } : START));
  const [walking, setWalking] = useState(false);
  const [monster, setMonster] = useState(false);
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [flowers, setFlowers] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const answeredRef = useRef(false);
  const frozen = solved || celebrate;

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

  function closePanel() {
    setPanelGuard(null);
    setAsked(null);
  }

  function openPanel(i: number) {
    if (frozen || walking) return;
    if (panelGuard === i) {
      closePanel();
      sfx.click();
      return;
    }
    setPanelGuard(i);
    setAsked(null);
    sfx.click();
  }

  function askGuard(guard: number, q: "direct" | "indirect") {
    if (frozen || walking || thinking !== null) return;
    setThinking(guard);
    sfx.click();
    timers.current.push(
      window.setTimeout(() => {
        setThinking(null);
        setAsked({ guard, q });
        sfx.pop();
        if (q === "indirect") setBadge(true);
        if (!answeredRef.current) {
          answeredRef.current = true;
          onProgress(0.4);
        }
      }, 500)
    );
  }

  function answerText(guard: number, q: "direct" | "indirect"): { fa: string; en: string } {
    if (q === "direct") {
      return guard === 0
        ? { fa: "مسیر راست امن است.", en: "The right path is safe." }
        : { fa: "مسیر چپ امن است.", en: "The left path is safe." };
    }
    return { fa: "او مسیر چپ را نشان می‌دهد.", en: "He would point to the left path." };
  }

  function tapArch(side: "left" | "right") {
    if (frozen || walking) return;
    closePanel();
    setWalking(true);
    sfx.click();
    const approach = side === "left" ? { x: 238, y: 262 } : { x: 662, y: 262 };
    setHeroAt(approach);
    timers.current.push(
      window.setTimeout(() => {
        if (side === "right") {
          setGateOpen(true);
          setFlowers(true);
          setWalking(false);
          sfx.cheer();
          timers.current.push(window.setTimeout(() => winSequence(), 800));
        } else {
          setMonster(true);
          sfx.boing();
          timers.current.push(
            window.setTimeout(() => {
              setMonster(false);
              setWalking(false);
              setHeroAt(START);
              wrong({ fa: "آن راه تله دارد! از جوابِ برعکس استفاده کن.", en: "That path has a trap! Use the opposite of the answer." });
            }, 950)
          );
        }
      }, 950)
    );
  }

  const hintGuard = (i: number): string | undefined => {
    if (frozen) return undefined;
    if (thinking === i) return "l512-think .5s ease";
    if (hintPulse === 1 || hintPulse === 2) return `l512-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  };
  const hintQuestion = (): string | undefined => {
    if (frozen || panelGuard === null) return undefined;
    if (hintPulse === 2) return `l512-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  };
  const hlArch = (side: "left" | "right"): string | undefined => {
    if (frozen) return undefined;
    if (hintPulse >= 3 && side === "right") return "l512-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  };

  return (
    <Scene bg="#EFE7D6">
      <style>{`
        @keyframes l512-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l512-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l512-dot { 0%,100% { opacity: .25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-4px); } }
        @keyframes l512-think { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 30% { transform: translate(-50%, -50%) rotate(-2deg); } 70% { transform: translate(-50%, -50%) rotate(2deg); } }
        @keyframes l512-pop { 0% { transform: translate(-50%, -50%) scale(0); } 70% { transform: translate(-50%, -50%) scale(1.18); } 100% { transform: translate(-50%, -50%) scale(1); } }
      `}</style>

      {/* scenery: mountain fork, sun, paths, signpost, bushes */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#EFE7D6" stroke="#8A7550" strokeWidth="7" />
          {/* distant peaks behind the arches */}
          <path d="M 60 250 L 180 60 L 300 250 Z" fill="#E3D2B8" stroke="#C9B48E" strokeWidth="5" strokeLinejoin="round" />
          <path d="M 600 250 L 720 60 L 840 250 Z" fill="#E3D2B8" stroke="#C9B48E" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="92" cy="66" r="22" fill="#FFD154" stroke="#E5A231" strokeWidth="4" />
          {/* ground band */}
          <rect x="6" y="416" width="888" height="38" fill="#E7DBC4" />
          {/* diverging paths */}
          <path d="M 430 452 L 470 452 L 732 268 L 676 268 Z" fill="#E3D2B8" stroke="#C9B48E" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 430 452 L 470 452 L 224 268 L 168 268 Z" fill="#E3D2B8" stroke="#C9B48E" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 450 446 L 704 272" stroke="#C9B48E" strokeWidth="3.5" strokeDasharray="10 10" fill="none" strokeLinecap="round" />
          <path d="M 450 446 L 196 272" stroke="#C9B48E" strokeWidth="3.5" strokeDasharray="10 10" fill="none" strokeLinecap="round" />
          {/* signpost */}
          <rect x="446" y="290" width="8" height="66" rx="4" fill="#8A6E4F" />
          <rect x="404" y="296" width="44" height="14" rx="6" fill="#C9B48E" stroke="#8A6E4F" strokeWidth="3" />
          <path d="M 404 296 L 394 303 L 404 310 Z" fill="#C9B48E" stroke="#8A6E4F" strokeWidth="3" strokeLinejoin="round" />
          <rect x="452" y="318" width="44" height="14" rx="6" fill="#C9B48E" stroke="#8A6E4F" strokeWidth="3" />
          <path d="M 496 318 L 506 325 L 496 332 Z" fill="#C9B48E" stroke="#8A6E4F" strokeWidth="3" strokeLinejoin="round" />
          {/* bushes */}
          <circle cx="70" cy="430" r="18" fill="#7CB56B" stroke="#5E9150" strokeWidth="4" />
          <circle cx="96" cy="438" r="12" fill="#7CB56B" stroke="#5E9150" strokeWidth="3.5" />
          <circle cx="830" cy="430" r="18" fill="#7CB56B" stroke="#5E9150" strokeWidth="4" />
          <circle cx="804" cy="438" r="12" fill="#7CB56B" stroke="#5E9150" strokeWidth="3.5" />
        </svg>
      </div>

      {/* the two arches (above the outside-tap closer so a tap walks right away) */}
      {(
        [
          { side: "left" as const, pos: ARCH_L, open: false, labelFa: "راه چپ", labelEn: "left path" },
          { side: "right" as const, pos: ARCH_R, open: gateOpen, labelFa: "راه راست", labelEn: "right path" },
        ]
      ).map((a) => (
        <div
          key={`arch${a.side}`}
          role="button"
          aria-label={fa ? a.labelFa : a.labelEn}
          onClick={() => tapArch(a.side)}
          className="absolute"
          style={{
            left: `${pctX(a.pos.x)}%`,
            top: `${pctY(a.pos.y)}%`,
            width: "17%",
            minWidth: 128,
            aspectRatio: "170 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 25,
            cursor: frozen || walking ? "default" : "pointer",
            animation: hlArch(a.side),
          }}
        >
          <ArchArt open={a.open} />
          <span className="absolute inset-x-0 text-center text-[11px] font-black text-[#6B573D]" style={{ bottom: -22, textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? a.labelFa : a.labelEn}
          </span>
        </div>
      ))}

      {/* monster popping from behind the left arch */}
      {monster && (
        <div className="absolute" style={{ left: `${pctX(180)}%`, top: `${pctY(148)}%`, width: "14%", minWidth: 100, aspectRatio: "140 / 120", transform: "translate(-50%, -50%)", zIndex: 24, animation: "l512-pop .45s ease both" }} aria-hidden>
          <MonsterArt />
        </div>
      )}

      {/* the two knight guards */}
      {GUARDS.map((g, i) => (
        <div
          key={`gd${i}`}
          role="button"
          aria-label={fa ? (i === 0 ? "نگهبان چپ" : "نگهبان راست") : i === 0 ? "left guard" : "right guard"}
          onClick={() => openPanel(i)}
          className="absolute"
          style={{
            left: `${pctX(g.x)}%`,
            top: `${pctY(g.y)}%`,
            width: "14%",
            minWidth: 104,
            aspectRatio: "140 / 170",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            cursor: frozen || walking ? "default" : "pointer",
            animation: hintGuard(i),
          }}
        >
          <GuardArt color={g.color} dark={g.dark} />
          {/* thinking dots */}
          {thinking === i && (
            <div className="absolute flex gap-1 rounded-full px-2.5 py-1" style={{ top: -34, left: "50%", transform: "translateX(-50%)", background: "#FFFDF6", border: "3px solid #6D1A36" }} aria-hidden>
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 rounded-full bg-[#6D1A36]" style={{ animation: `l512-dot .9s ease ${d * 0.18}s infinite` }} />
              ))}
            </div>
          )}
        </div>
      ))}

      {/* the walking hero */}
      <div className="absolute" style={{ left: `${pctX(heroAt.x)}%`, top: `${pctY(heroAt.y)}%`, width: "9%", minWidth: 66, aspectRatio: "100 / 120", transform: "translate(-50%, -50%)", zIndex: 22, transition: walking ? "left .9s ease-in-out, top .9s ease-in-out" : "left .55s ease, top .55s ease" }} aria-hidden>
        <HeroArt />
      </div>

      {/* flowers along the right path on the win */}
      {flowers &&
        FLOWERS.map(([fx, fy], k) => (
          <svg key={`fl${k}`} viewBox="0 0 30 30" className="pointer-events-none absolute w-[3.4%]" style={{ left: `${pctX(fx)}%`, top: `${pctY(fy)}%`, zIndex: 17, animation: `pop-in .4s ease ${(k * 0.09).toFixed(2)}s both` }} aria-hidden>
            <FlowerArt />
          </svg>
        ))}

      {/* speech panel + outside-tap closer */}
      {panelGuard !== null && (
        <>
          <div className="absolute inset-0" style={{ zIndex: 24, cursor: "pointer" }} onClick={closePanel} aria-hidden />
          <div
            role="dialog"
            aria-label={fa ? (panelGuard === 0 ? "گفت‌وگو با نگهبان چپ" : "گفت‌وگو با نگهبان راست") : panelGuard === 0 ? "talk to the left guard" : "talk to the right guard"}
            className="absolute"
            style={{ left: "50%", top: `${pctY(26)}%`, width: "54%", minWidth: 300, transform: "translateX(-50%)", zIndex: 32, background: "#FFFDF6", border: "4px solid #6D1A36", borderRadius: 22, padding: "10px 14px", boxShadow: "0 6px 0 rgba(74,21,38,.3)", animation: "pop-in .3s ease both" }}
          >
            <div className="mb-1.5 flex items-center gap-2">
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full" style={{ border: "3px solid #6D1A36", background: "#F4E6EB" }} aria-hidden>
                <GuardArt color={GUARDS[panelGuard].color} dark={GUARDS[panelGuard].dark} />
              </div>
              <span className="text-xs font-black text-[#4A1526]" dir={fa ? "rtl" : "ltr"}>
                {fa ? (panelGuard === 0 ? "نگهبان چپ" : "نگهبان راست") : panelGuard === 0 ? "Left guard" : "Right guard"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => askGuard(panelGuard, "direct")}
                disabled={thinking !== null}
                className="w-full rounded-full px-3 py-1.5 text-xs font-black"
                style={{ background: "#6D1A36", color: "#F4E6EB", border: "2px solid #4A1526", cursor: thinking !== null ? "default" : "pointer", animation: hintQuestion() }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "کدام مسیر امن است؟" : "Which path is safe?"}
              </button>
              <button
                type="button"
                onClick={() => askGuard(panelGuard, "indirect")}
                disabled={thinking !== null}
                className="w-full rounded-full px-3 py-1.5 text-xs font-black"
                style={{ background: "#6D1A36", color: "#F4E6EB", border: "2px solid #4A1526", cursor: thinking !== null ? "default" : "pointer", animation: hintQuestion() }}
                dir={fa ? "rtl" : "ltr"}
              >
                {fa ? "اگر از نگهبان دیگر بپرسم، کدام مسیر را نشان می‌دهد؟" : "If I ask the other guard, which path will he point to?"}
              </button>
            </div>
            {asked ? (
              <div className="mt-1.5 rounded-xl px-3 py-2" style={{ background: "#F4E6EB", border: `3px solid ${GUARDS[asked.guard].dark}` }} role="status">
                <span className="text-xs font-black text-[#4A1526]" dir={fa ? "rtl" : "ltr"}>
                  {`${fa ? "نگهبان می‌گوید: " : "The guard says: "}${fa ? answerText(asked.guard, asked.q).fa : answerText(asked.guard, asked.q).en}`}
                </span>
                <p className="mt-1 text-[10px] font-black text-[#8A5A6B]" dir={fa ? "rtl" : "ltr"}>
                  {fa ? "یکی حقیقت می‌گوید، یکی دروغ! کدام؟" : "One tells the truth, one lies! Which is it?"}
                </p>
              </div>
            ) : (
              <p className="mt-1.5 text-center text-[10px] font-black text-[#8A5A6B]" dir={fa ? "rtl" : "ltr"}>
                {fa ? "یکی حقیقت می‌گوید، یکی دروغ! کدام؟" : "One tells the truth, one lies! Which is it?"}
              </p>
            )}
          </div>
        </>
      )}

      {/* golden insight badge (after any indirect answer, persists) */}
      {badge && (
        <div
          role="status"
          className="absolute"
          style={{
            left: "72.5%",
            top: "8%",
            width: "25%",
            transform: "rotate(-3deg)",
            zIndex: 28,
            background: "#FFD154",
            border: "3px solid #B98A1F",
            borderRadius: 16,
            padding: "6px 10px",
            boxShadow: "0 0 14px rgba(255,209,84,.6)",
            animation: hintPulse >= 3 && !frozen ? "pop-in .35s ease both, l512-hintstrong 1.1s ease-in-out infinite" : "pop-in .35s ease both",
          }}
        >
          <span className="block text-center text-[10px] font-black leading-snug text-[#4A1526]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "جوابِ این سؤال همیشه دروغ است؛ برعکسش را برو!" : "This answer is always a lie; go the opposite way!"}
          </span>
        </div>
      )}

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
        <p className="text-center text-xs font-black text-[#6B573D]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "پرسیدم، برعکسِ جواب رفتم و به راه راست رسیدم!"
              : "I asked, went opposite to the answer, and reached the right path!"
            : fa
              ? "دو مسیر داریم؛ یکی همیشه حقیقت و دیگری همیشه دروغ می‌گوید. کدام را انتخاب می‌کنی؟"
              : "Two paths: one guard always tells the truth, the other always lies. Which do you pick?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A1526", border: "3px solid #6D1A36", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راه راست امن بود!" : "The right path was safe!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6D1A36" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
