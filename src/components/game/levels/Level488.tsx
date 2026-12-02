"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 488 — Photos of Old («عکس‌های قدیمی»). A memory gallery wall   */
/* hangs three thick-framed sepia photos. All are tinted the same      */
/* sepia so colour gives nothing away — the trick is the CONTENT: the  */
/* past photo shows an oil lantern, rotary phone and film camera under */
/* a «۱۳۴۰» date tag, the FAKE trap shows modern gadgets (smartphone, */
/* LED bulb, drone) with the same old tag, and the present photo shows */
/* a digital clock, laptop and earbuds with a «۱۴۰۲» tag.              */
/* Mechanic: Sepia-Disguise Past Pick (medium).                        */
/* SCENE: dark gallery wall (#2B2118) with a wainscot line and two     */
/* little wall sconces; frames at (190,225) (450,225) (710,225),       */
/* w19%, tilt ±2deg.                                                   */
/* INTERACTION: tap the past frame → golden glow, an iris circle opens */
/* over it revealing a warm past tint, a tiny silhouette walks through */
/* and the badge «پنجرهٔ گذشته باز شد!» fires the win sequence. Tap the */
/* fake frame → mistake + frame shake; tap the present frame → mistake;*/
/* tap the bare wall → gentle compare hint.                            */
/* hintPulse: 1→all frames glow; 2→frames pulse stronger (look inside);*/
/* 3→the correct first frame glows strongly.                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const FRAMES: Array<{ x: number; tilt: number }> = [
  { x: 190, tilt: -2 },
  { x: 450, tilt: 2 },
  { x: 710, tilt: -2 },
];
const FOCUS = { x: 190, y: 225 };
const SEPIA = { paper: "#D9BC8F", deep: "#8A6B45", mid: "#B08D5E", ink: "#5C4326", glass: "#C9A876" };

/* ornate thick frame with sepia photo paper */
function FrameArt({ children }: { children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 172 238" className="block h-full w-full" aria-hidden>
      <rect x="4" y="4" width="164" height="230" rx="10" fill="#7A5230" stroke="#4E342E" strokeWidth="6" />
      <rect x="14" y="14" width="144" height="210" rx="6" fill="#957146" stroke="#4E342E" strokeWidth="3" />
      <rect x="22" y="22" width="128" height="194" rx="4" fill={SEPIA.paper} />
      {/* sepia vignette */}
      <rect x="22" y="22" width="128" height="194" rx="4" fill="none" stroke={SEPIA.mid} strokeWidth="6" opacity="0.45" />
      <rect x="30" y="30" width="112" height="178" rx="3" fill="none" stroke={SEPIA.mid} strokeWidth="2" opacity="0.5" />
      {children}
    </svg>
  );
}

/* small sepia sunburst corner decoration */
function Burst({ x, y }: { x: number; y: number }) {
  return (
    <g opacity="0.5">
      {[0, 45, 90, 135].map((a) => (
        <line key={a} x1={x} y1={y} x2={x + 8 * Math.cos((a * Math.PI) / 180)} y2={y + 8 * Math.sin((a * Math.PI) / 180)} stroke={SEPIA.mid} strokeWidth="2" strokeLinecap="round" />
      ))}
    </g>
  );
}

/* frame 1 items: oil lantern + rotary phone + film camera (all sepia) */
function PastItems() {
  return (
    <g>
      <Burst x={34} y={36} />
      {/* oil lantern */}
      <path d="M 76 30 Q 86 20 96 30" fill="none" stroke={SEPIA.deep} strokeWidth="4" strokeLinecap="round" />
      <path d="M 72 36 Q 86 24 100 36 Z" fill={SEPIA.mid} />
      <rect x="72" y="36" width="28" height="36" rx="5" fill={SEPIA.glass} stroke={SEPIA.deep} strokeWidth="3" />
      <ellipse cx="86" cy="56" rx="4.5" ry="7" fill={SEPIA.paper} stroke={SEPIA.ink} strokeWidth="2" />
      <rect x="68" y="72" width="36" height="9" rx="4" fill={SEPIA.deep} />
      {/* rotary telephone */}
      <path d="M 30 160 L 70 160 L 63 138 L 37 138 Z" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="3" />
      <rect x="26" y="128" width="48" height="12" rx="6" fill={SEPIA.deep} />
      <circle cx="50" cy="150" r="8.5" fill={SEPIA.paper} stroke={SEPIA.ink} strokeWidth="2" />
      <circle cx="50" cy="150" r="3" fill={SEPIA.ink} />
      {/* film camera */}
      <circle cx="106" cy="128" r="9" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="3" />
      <circle cx="128" cy="128" r="9" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="3" />
      <rect x="102" y="132" width="36" height="28" rx="5" fill={SEPIA.deep} />
      <circle cx="121" cy="146" r="6.5" fill={SEPIA.paper} stroke={SEPIA.ink} strokeWidth="2.5" />
      <rect x="138" y="140" width="8" height="8" rx="2" fill={SEPIA.mid} />
    </g>
  );
}

/* frame 2 items: smartphone + LED bulb + drone (modern, but sepia tinted) */
function FakeItems() {
  return (
    <g>
      <Burst x={34} y={36} />
      {/* smartphone */}
      <rect x="34" y="122" width="26" height="44" rx="7" fill={SEPIA.deep} stroke={SEPIA.ink} strokeWidth="3" />
      <rect x="38" y="130" width="18" height="26" rx="2" fill={SEPIA.glass} />
      <circle cx="47" cy="161" r="2.5" fill={SEPIA.paper} />
      {/* LED bulb */}
      <circle cx="86" cy="134" r="12" fill={SEPIA.glass} stroke={SEPIA.deep} strokeWidth="3" />
      <path d="M 80 146 L 80 154 L 92 154 L 92 146" fill={SEPIA.deep} />
      <rect x="79" y="154" width="14" height="5" rx="2" fill={SEPIA.mid} />
      {[200, 250, 290, 340].map((a) => (
        <line key={a} x1={86 + 16 * Math.cos((a * Math.PI) / 180)} y1={134 + 16 * Math.sin((a * Math.PI) / 180)} x2={86 + 22 * Math.cos((a * Math.PI) / 180)} y2={134 + 22 * Math.sin((a * Math.PI) / 180)} stroke={SEPIA.mid} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      {/* mini drone */}
      <rect x="106" y="132" width="22" height="12" rx="5" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="3" />
      <line x1="108" y1="132" x2="100" y2="122" stroke={SEPIA.deep} strokeWidth="3" strokeLinecap="round" />
      <line x1="126" y1="132" x2="134" y2="122" stroke={SEPIA.deep} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="100" cy="120" rx="10" ry="3" fill={SEPIA.deep} />
      <ellipse cx="134" cy="120" rx="10" ry="3" fill={SEPIA.deep} />
      <circle cx="117" cy="147" r="4" fill={SEPIA.glass} stroke={SEPIA.ink} strokeWidth="2" />
    </g>
  );
}

/* frame 3 items: digital wall clock + laptop + earbuds (present day, sepia) */
function NowItems() {
  return (
    <g>
      <Burst x={34} y={36} />
      {/* digital wall clock */}
      <rect x="28" y="118" width="42" height="26" rx="5" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="3" />
      <rect x="34" y="124" width="30" height="14" rx="2" fill={SEPIA.ink} />
      <g fill={SEPIA.glass}>
        <rect x="37" y="128" width="5" height="2.5" rx="1" />
        <rect x="37" y="132" width="5" height="2.5" rx="1" />
        <rect x="44" y="128" width="5" height="2.5" rx="1" />
        <rect x="44" y="132" width="5" height="2.5" rx="1" />
        <rect x="53" y="128" width="8" height="2.5" rx="1" />
        <rect x="53" y="132" width="8" height="2.5" rx="1" />
      </g>
      {/* laptop */}
      <rect x="88" y="118" width="34" height="24" rx="3" fill={SEPIA.deep} stroke={SEPIA.ink} strokeWidth="2.5" />
      <rect x="92" y="122" width="26" height="16" rx="1.5" fill={SEPIA.glass} />
      <path d="M 84 146 L 126 146 L 130 152 L 80 152 Z" fill={SEPIA.mid} />
      {/* wireless earbuds + case */}
      <rect x="124" y="120" width="18" height="16" rx="5" fill={SEPIA.mid} stroke={SEPIA.deep} strokeWidth="2.5" />
      <path d="M 128 138 Q 126 152 130 156" fill="none" stroke={SEPIA.deep} strokeWidth="5" strokeLinecap="round" />
      <path d="M 138 138 Q 140 152 136 156" fill="none" stroke={SEPIA.deep} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/* tiny dark silhouette walker for the iris portal */
function SilhouetteArt() {
  return (
    <svg viewBox="0 0 60 110" className="block h-full w-full" aria-hidden>
      <circle cx="30" cy="20" r="12" fill="#3A2B1C" />
      <path d="M 18 44 Q 30 34 42 44 L 40 74 L 20 74 Z" fill="#3A2B1C" />
      <path d="M 24 74 L 22 100 M 36 74 L 38 100" stroke="#3A2B1C" strokeWidth="7" strokeLinecap="round" />
      <path d="M 20 48 L 12 62 M 40 48 L 48 62" stroke="#3A2B1C" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export default function Level488({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [pastOpen, setPastOpen] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shaking, setShaking] = useState<number | null>(null);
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

  function pickFrame(i: number) {
    if (solved || celebrate || winRef.current) return;
    if (i === 0) {
      sfx.whoosh();
      sfx.pop();
      setPastOpen(true);
      timers.current.push(window.setTimeout(() => winSequence(), 1200));
      return;
    }
    if (i === 1) {
      setShaking(1);
      timers.current.push(window.setTimeout(() => setShaking(null), 520));
      wrong({ fa: "اشیای مدرن در عکس قدیمی؟ این جعلی است!", en: "Modern gadgets in an old photo? It's fake!" });
      return;
    }
    wrong({ fa: "این عکس مالِ الان است، نه گذشته!", en: "This photo belongs to now, not the past!" });
  }

  function tapWall() {
    if (solved || celebrate || winRef.current) return;
    wrong({ fa: "عکس‌ها را با دقت مقایسه کن!", en: "Compare the photos carefully!" });
  }

  const frozen = solved || celebrate;
  const frameAnim = (i: number): string | undefined => {
    if (frozen) return undefined;
    if (pastOpen && i === 0) return "l488-glow 1.4s ease-in-out infinite";
    if (shaking === i) return "l488-shake .48s ease";
    if (hintPulse >= 3 && i === 0) return `l488-glow 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 2) return `l488-hint2 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse === 1) return `l488-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  };
  const frameContents = [PastItems, FakeItems, NowItems];
  const frameTags = [1340, 1340, 1402];

  return (
    <Scene bg="#2B2118">
      <style>{`
        @keyframes l488-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l488-hint2 { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.55)); transform: translate(-50%,-50%) rotate(var(--tilt)) scale(1); } 50% { filter: drop-shadow(0 0 16px #FFD154); transform: translate(-50%,-50%) rotate(var(--tilt)) scale(1.035); } }
        @keyframes l488-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.7)); } 50% { filter: drop-shadow(0 0 18px #FFD154); } }
        @keyframes l488-shake { 0%,100% { transform: translate(-50%,-50%) rotate(var(--tilt)); } 20% { transform: translate(calc(-50% - 7px),-50%) rotate(calc(var(--tilt) - 3deg)); } 45% { transform: translate(calc(-50% + 7px),-50%) rotate(calc(var(--tilt) + 3deg)); } 70% { transform: translate(calc(-50% - 4px),-50%) rotate(var(--tilt)); } }
        @keyframes l488-iris { 0% { transform: scale(0); opacity: 0; } 55% { transform: scale(1.14); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l488-walk { 0% { transform: translateX(-24px) scale(.9); opacity: 0; } 18% { opacity: 1; } 82% { opacity: 1; } 100% { transform: translateX(150px) scale(.62); opacity: 0; } }
        @keyframes l488-sconce { 0%,100% { opacity: .8; } 50% { opacity: 1; } }
      `}</style>

      {/* gallery wall scenery: base, wainscot line, sconces, hanging rail */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2B2118" stroke="#4E3A26" strokeWidth="7" />
          {/* subtle plank texture */}
          <path d="M 60 6 L 60 448 M 200 6 L 200 448 M 340 6 L 340 448 M 480 6 L 480 448 M 620 6 L 620 448 M 760 6 L 760 448" stroke="#332619" strokeWidth="3" opacity="0.5" />
          {/* wainscot line */}
          <rect x="6" y="342" width="888" height="12" fill="#3E2E1C" />
          <rect x="6" y="342" width="888" height="4" fill="#5A4426" />
          {/* hanging rail */}
          <path d="M 120 40 L 780 40" stroke="#5A4426" strokeWidth="6" strokeLinecap="round" />
          {/* two little wall sconces with warm flames */}
          {[
            [92, 150],
            [808, 150],
          ].map(([cx, cy], i) => (
            <g key={`sc${i}`}>
              <path d={`M ${cx - 12} ${cy + 26} L ${cx + 12} ${cy + 26} L ${cx + 7} ${cy + 10} L ${cx - 7} ${cy + 10} Z`} fill="#6B4E2E" stroke="#4E342E" strokeWidth="3" />
              <ellipse cx={cx} cy={cy - 2} rx="7" ry="10" fill="#FFD154" opacity="0.9" style={{ animation: `l488-sconce ${1.4 + i * 0.3}s ease-in-out infinite` }} />
              <ellipse cx={cx} cy={cy} rx="3" ry="5" fill="#FFF3D6" />
            </g>
          ))}
        </svg>
      </div>

      {/* bare-wall click layer (sits below the frames) */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "دیوار گالری" : "gallery wall"}
        onClick={tapWall}
        style={{ left: "2%", right: "2%", top: "2%", bottom: "2%", zIndex: 1, cursor: frozen ? "default" : "pointer" }}
      />

      {/* the three thick-framed sepia photos */}
      {FRAMES.map((f, i) => {
        const Items = frameContents[i];
        return (
          <div
            key={`fr${i}`}
            role="button"
            aria-label={fa ? `قاب عکس ${num(i + 1)}` : `photo frame ${num(i + 1)}`}
            onClick={() => pickFrame(i)}
            className="absolute"
            style={{
              left: `${pctX(f.x)}%`,
              top: `${pctY(225)}%`,
              width: "19%",
              minWidth: 118,
              aspectRatio: "172 / 238",
              ["--tilt" as string]: `${f.tilt}deg`,
              transform: `translate(-50%, -50%) rotate(${f.tilt}deg)`,
              zIndex: 10,
              cursor: frozen ? "default" : "pointer",
              animation: frameAnim(i),
              filter: pastOpen && i === 0 ? "drop-shadow(0 0 14px rgba(255,209,84,.8))" : "drop-shadow(0 6px 8px rgba(0,0,0,.4))",
              transition: "filter .6s ease",
            }}
          >
            <FrameArt>
              <Items />
              {/* date tag pinned under the items */}
              <g>
                <rect x="56" y="184" width="60" height="20" rx="10" fill={SEPIA.deep} stroke={SEPIA.ink} strokeWidth="2" />
                <text x="86" y="199" textAnchor="middle" fontSize="13" fontWeight="700" fill={SEPIA.paper} style={{ fontFamily: "inherit", direction: "rtl" }}>
                  {num(frameTags[i])}
                </text>
              </g>
            </FrameArt>
          </div>
        );
      })}

      {/* iris window opening over the past frame with a walking silhouette */}
      {pastOpen && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(FOCUS.x)}%`, top: `${pctY(FOCUS.y)}%`, width: "27%", minWidth: 200, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 22 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              background: "radial-gradient(circle at 46% 40%, #FFEFC8 0%, #F7D794 55%, #D9A45B 100%)",
              border: "6px solid #FFD154",
              boxShadow: "0 0 26px rgba(255,209,84,.85), inset 0 0 22px rgba(122,82,48,.4)",
              animation: "l488-iris 1s ease-out both",
            }}
          />
          {/* warm horizon + little house inside the past */}
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden style={{ borderRadius: "50%", animation: "l488-iris 1s ease-out both" }}>
            <circle cx="100" cy="100" r="96" fill="none" />
            <path d="M 8 150 Q 60 118 100 132 Q 150 148 192 128 L 192 192 L 8 192 Z" fill="#C98F4E" opacity="0.55" />
            <rect x="118" y="96" width="40" height="34" rx="4" fill="#A8713A" opacity="0.75" />
            <path d="M 112 98 L 138 76 L 164 98 Z" fill="#8A5A2E" opacity="0.8" />
            <rect x="130" y="110" width="10" height="12" rx="2" fill="#FFE9B8" opacity="0.9" />
            <circle cx="52" cy="66" r="16" fill="#FFF3D6" opacity="0.85" />
          </svg>
          <div style={{ position: "absolute", left: "22%", top: "52%", width: "18%", aspectRatio: "60 / 110", animation: "l488-walk 2.4s ease-in-out .5s forwards", opacity: 0 }}>
            <SilhouetteArt />
          </div>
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
        <p className="text-center text-xs font-black text-[#E8C99A]" style={{ textShadow: "0 1px 3px rgba(15,8,2,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "عکسی را انتخاب کردم که اشیای قدیمی‌اش با نشان زمان هم‌خوان بود؛ پنجرهٔ گذشته باز شد."
              : "I chose the photo whose old items matched its time marker; the window to the past opened."
            : fa
              ? "کدام تصویر مربوط به گذشته است؟"
              : "Which picture belongs to the past?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پنجرهٔ گذشته باز شد!" : "The window to the past opened!"}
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
