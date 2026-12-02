"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 499 — Running Backward («بازگشت به عقب»). World 52            */
/* «دروازهٔ نهایی»: time flows backward in a dusty rose room. On        */
/* mount (fresh run) three cute objects — owl, alarm clock, star —     */
/* leave their ghost home slots one by one (owl 900ms, clock 1700ms,   */
/* star 2500ms), then the undo phase unlocks at 3100ms. The player     */
/* must restore them in REVERSE order (star → clock → owl): tapping    */
/* the expected object sends it home (.5s spring), turns its slot      */
/* green and plays sfx.chime; wrong order shakes + mistake; after the  */
/* third restore a reverse-spin dashed ring shimmers, sfx.whoosh and   */
/* winSequence fires 700ms later.                                      */
/* Mechanic: Reverse-Order Undo Restore (special).                     */
/* SCENE: bg #3A2C2C; home slots (220,205)(450,195)(680,210) w13% with */
/* faint silhouettes; objects move owl→(320,330), clock→(540,345),     */
/* star→(700,120); wall shelf, rug and framed picture decorate.        */
/* hintPulse: 1→glow all moved-and-not-returned objects; 2→strong glow */
/* the last moved (star); 3→strong glow ONLY the next expected object. */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

type ObjKey = "owl" | "clock" | "star";
const MOVE_ORDER: ObjKey[] = ["owl", "clock", "star"];
const HOME_POS: Record<ObjKey, { x: number; y: number }> = {
  owl: { x: 220, y: 205 },
  clock: { x: 450, y: 195 },
  star: { x: 680, y: 210 },
};
const MOVED_POS: Record<ObjKey, { x: number; y: number }> = {
  owl: { x: 320, y: 330 },
  clock: { x: 540, y: 345 },
  star: { x: 700, y: 120 },
};
const OBJ_LABEL: Record<ObjKey, { fa: string; en: string }> = {
  owl: { fa: "جغد کوچک", en: "little owl" },
  clock: { fa: "ساعت کوکی", en: "alarm clock" },
  star: { fa: "ستارهٔ طلایی", en: "golden star" },
};
const SLOT_LABEL: Record<ObjKey, { fa: string; en: string }> = {
  owl: { fa: "جایگاه جغد", en: "owl slot" },
  clock: { fa: "جایگاه ساعت", en: "clock slot" },
  star: { fa: "جایگاه ستاره", en: "star slot" },
};

/* cute flat owl: round body, big eyes, beak */
function OwlArt() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      {/* ear tufts */}
      <path d="M 30 26 L 38 8 L 46 24 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 90 26 L 82 8 L 74 24 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="60" cy="66" rx="42" ry="46" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
      {/* belly */}
      <ellipse cx="60" cy="78" rx="26" ry="28" fill="#D7CCC8" />
      {/* eyes */}
      <circle cx="44" cy="48" r="14" fill="#FFF8E1" stroke="#5D4037" strokeWidth="4" />
      <circle cx="76" cy="48" r="14" fill="#FFF8E1" stroke="#5D4037" strokeWidth="4" />
      <circle cx="46" cy="50" r="5.5" fill="#3A2B20" />
      <circle cx="74" cy="50" r="5.5" fill="#3A2B20" />
      {/* beak */}
      <path d="M 54 62 L 66 62 L 60 72 Z" fill="#FFB74D" stroke="#C98850" strokeWidth="2.5" strokeLinejoin="round" />
      {/* wings */}
      <path d="M 20 62 Q 10 84 24 98" fill="none" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
      <path d="M 100 62 Q 110 84 96 98" fill="none" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
      {/* feet */}
      <path d="M 48 110 L 48 115 M 42 115 L 54 115" stroke="#FFB74D" strokeWidth="4" strokeLinecap="round" />
      <path d="M 72 110 L 72 115 M 66 115 L 78 115" stroke="#FFB74D" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/* cute flat alarm clock: face, hands, small bells */
function ClockArt() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      {/* bells */}
      <circle cx="32" cy="24" r="12" fill="#C9A227" stroke="#8F6F1D" strokeWidth="4" />
      <circle cx="88" cy="24" r="12" fill="#C9A227" stroke="#8F6F1D" strokeWidth="4" />
      {/* legs */}
      <path d="M 28 102 L 20 112" stroke="#8F6F1D" strokeWidth="6" strokeLinecap="round" />
      <path d="M 92 102 L 100 112" stroke="#8F6F1D" strokeWidth="6" strokeLinecap="round" />
      {/* face */}
      <circle cx="60" cy="64" r="40" fill="#FFF3DC" stroke="#C9A227" strokeWidth="7" />
      {/* ticks */}
      <circle cx="60" cy="36" r="2.5" fill="#8F6F1D" />
      <circle cx="60" cy="92" r="2.5" fill="#8F6F1D" />
      <circle cx="32" cy="64" r="2.5" fill="#8F6F1D" />
      <circle cx="88" cy="64" r="2.5" fill="#8F6F1D" />
      {/* hands */}
      <line x1="60" y1="64" x2="60" y2="46" stroke="#4E342E" strokeWidth="5" strokeLinecap="round" />
      <line x1="60" y1="64" x2="74" y2="72" stroke="#C25E5E" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="60" cy="64" r="4" fill="#4E342E" />
    </svg>
  );
}

/* cute flat golden star with a face */
function StarArt() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      <path d="M 60 10 L 74 44 L 112 48 L 84 72 L 92 108 L 60 88 L 28 108 L 36 72 L 8 48 L 46 44 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="5" strokeLinejoin="round" />
      {/* face */}
      <circle cx="50" cy="60" r="3.6" fill="#4E342E" />
      <circle cx="70" cy="60" r="3.6" fill="#4E342E" />
      <path d="M 50 70 Q 60 78 70 70" fill="none" stroke="#4E342E" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="41" cy="67" r="3" fill="#F48FB1" opacity="0.75" />
      <circle cx="79" cy="67" r="3" fill="#F48FB1" opacity="0.75" />
    </svg>
  );
}

/* faint home-slot silhouettes */
function OwlSil() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      <ellipse cx="60" cy="66" rx="42" ry="46" fill="#FFFFFF" />
      <circle cx="44" cy="48" r="12" fill="#FFFFFF" />
      <circle cx="76" cy="48" r="12" fill="#FFFFFF" />
    </svg>
  );
}
function ClockSil() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      <circle cx="60" cy="64" r="40" fill="#FFFFFF" />
    </svg>
  );
}
function StarSil() {
  return (
    <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
      <path d="M 60 10 L 74 44 L 112 48 L 84 72 L 92 108 L 60 88 L 28 108 L 36 72 L 8 48 L 46 44 Z" fill="#FFFFFF" />
    </svg>
  );
}

const OBJ_ART: Record<ObjKey, React.ComponentType> = { owl: OwlArt, clock: ClockArt, star: StarArt };
const SIL_ART: Record<ObjKey, React.ComponentType> = { owl: OwlSil, clock: ClockSil, star: StarSil };

export default function Level499({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [moved, setMoved] = useState<Record<ObjKey, boolean>>(() => ({ owl: false, clock: false, star: false }));
  const [returned, setReturned] = useState<ObjKey[]>(() => (solved ? ["owl", "clock", "star"] : []));
  const [ready, setReady] = useState(() => solved);
  const [rewinding, setRewinding] = useState(false);
  const [shaking, setShaking] = useState<ObjKey | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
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

  /* forward animation: owl, then clock, then star leave home — once */
  useEffect(() => {
    if (solved || celebrate) return;
    timers.current.push(
      window.setTimeout(() => {
        setMoved((m) => ({ ...m, owl: true }));
        sfx.pop();
      }, 900),
    );
    timers.current.push(
      window.setTimeout(() => {
        setMoved((m) => ({ ...m, clock: true }));
        sfx.pop();
      }, 1700),
    );
    timers.current.push(
      window.setTimeout(() => {
        setMoved((m) => ({ ...m, star: true }));
        sfx.pop();
      }, 2500),
    );
    timers.current.push(
      window.setTimeout(() => setReady(true), 3100),
    );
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

  /* required restore order: reverse of the forward moves */
  const expectedNext: ObjKey | undefined = returned.length < MOVE_ORDER.length ? MOVE_ORDER[MOVE_ORDER.length - 1 - returned.length] : undefined;

  function tapObject(key: ObjKey) {
    if (winRef.current || solved || celebrate) return;
    if (!ready) {
      wrong({ fa: "اول ببین چه اتفاقی افتاده!", en: "First watch what happened!" });
      return;
    }
    if (!moved[key] || returned.includes(key)) {
      wrong({ fa: "این قبلاً سر جایش رفته است!", en: "This one is already home!" });
      return;
    }
    if (key !== expectedNext) {
      setShaking(key);
      timers.current.push(window.setTimeout(() => setShaking(null), 520));
      wrong({ fa: "اول باید آخرین شیء جابه‌جاشده برگردد!", en: "The last moved object must return first!" });
      return;
    }
    const rc = returned.length + 1;
    setReturned((r) => [...r, key]);
    sfx.chime();
    onProgress(Math.min(rc / 3, 0.95));
    if (rc === MOVE_ORDER.length) {
      /* rewind shimmer, then win */
      setRewinding(true);
      sfx.whoosh();
      timers.current.push(window.setTimeout(() => winSequence(), 700));
    }
  }

  function hintAnim(key: ObjKey): string | undefined {
    if (frozen) return undefined;
    if (hintPulse >= 3) return key === expectedNext ? "l499-hintstrong 1.1s ease-in-out infinite" : undefined;
    if (hintPulse === 2) return key === "star" && !returned.includes("star") ? "l499-hintstrong 1.1s ease-in-out infinite" : undefined;
    if (hintPulse === 1) return moved[key] && !returned.includes(key) ? `l499-hint 1.1s ease-in-out ${hintPulse}` : undefined;
    return undefined;
  }

  return (
    <Scene bg="#3A2C2C">
      <style>{`
        @keyframes l499-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l499-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l499-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-7px) rotate(-4deg); } 75% { transform: translateX(7px) rotate(4deg); } }
        @keyframes l499-rewind { 0% { transform: rotate(0deg); opacity: .85; } 100% { transform: rotate(-360deg); opacity: 0; } }
      `}</style>

      {/* scenery: dusty rose room with shelf, rug and framed picture */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2C2C" stroke="#5A403C" strokeWidth="7" />
          {/* wall shelf */}
          <rect x="60" y="88" width="780" height="10" rx="5" fill="#5A403C" />
          <rect x="100" y="98" width="12" height="26" rx="4" fill="#4A3330" />
          <rect x="788" y="98" width="12" height="26" rx="4" fill="#4A3330" />
          {/* rug */}
          <ellipse cx="450" cy="408" rx="240" ry="34" fill="#6B4744" opacity="0.85" />
          <ellipse cx="450" cy="408" rx="180" ry="24" fill="none" stroke="#8A5F58" strokeWidth="4" strokeDasharray="14 10" opacity="0.8" />
          {/* framed picture */}
          <rect x="770" y="112" width="76" height="58" rx="8" fill="#8A5F58" stroke="#5A403C" strokeWidth="5" />
          <rect x="780" y="122" width="56" height="38" rx="4" fill="#C9A227" opacity="0.35" />
          <path d="M 782 154 L 798 134 L 810 146 L 822 132 L 834 154 Z" fill="#E3B8B0" opacity="0.4" />
        </svg>
      </div>

      {/* three ghost home slots with faint silhouettes */}
      {MOVE_ORDER.map((key) => {
        const home = returned.includes(key);
        const Sil = SIL_ART[key];
        return (
          <div
            key={`slot${key}`}
            role="img"
            aria-label={fa ? SLOT_LABEL[key].fa : SLOT_LABEL[key].en}
            style={{
              position: "absolute",
              left: `${pctX(HOME_POS[key].x)}%`,
              top: `${pctY(HOME_POS[key].y)}%`,
              width: "13%",
              minWidth: 100,
              aspectRatio: "120 / 120",
              transform: "translate(-50%, -50%)",
              zIndex: 12,
              borderRadius: 22,
              border: home ? "3px solid #66BB6A" : "3px dashed rgba(255,255,255,.35)",
              background: home ? "rgba(102,187,106,.12)" : "rgba(255,255,255,.05)",
              boxShadow: home ? "0 0 12px rgba(102,187,106,.55)" : "none",
              transition: "border-color .5s ease, background .5s ease, box-shadow .5s ease",
            }}
          >
            <div className="absolute inset-0" style={{ opacity: 0.18 }}>
              <Sil />
            </div>
          </div>
        );
      })}

      {/* the three objects: they leave home on mount, return on reverse-order taps */}
      {MOVE_ORDER.map((key) => {
        const isOut = moved[key] && !returned.includes(key);
        const pos = isOut ? MOVED_POS[key] : HOME_POS[key];
        const Art = OBJ_ART[key];
        return (
          <div
            key={key}
            role="button"
            aria-label={fa ? OBJ_LABEL[key].fa : OBJ_LABEL[key].en}
            onClick={() => tapObject(key)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "13%",
              minWidth: 100,
              aspectRatio: "120 / 120",
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              cursor: frozen ? "default" : "pointer",
              transition: returned.includes(key)
                ? "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1)"
                : "left .6s ease, top .6s ease",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))",
              animation: hintAnim(key),
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: shaking === key ? "l499-shake .5s ease" : undefined }}>
              <Art />
            </div>
          </div>
        );
      })}

      {/* rewind shimmer: reverse-spin dashed rings fading out */}
      {rewinding && (
        <div className="pointer-events-none absolute inset-0" style={{ zIndex: 32 }} aria-hidden>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <circle
              cx="450"
              cy="225"
              r="115"
              fill="none"
              stroke="#E3B8B0"
              strokeWidth="6"
              strokeDasharray="16 12"
              strokeLinecap="round"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l499-rewind 1.1s ease-out forwards" }}
            />
            <circle
              cx="450"
              cy="225"
              r="70"
              fill="none"
              stroke="#E3B8B0"
              strokeWidth="4"
              strokeDasharray="10 10"
              opacity="0.7"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l499-rewind 1.1s .1s ease-out forwards" }}
            />
          </svg>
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
        <p className="text-center text-xs font-black text-[#DDB9AE]" style={{ textShadow: "0 1px 3px rgba(16,8,8,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "اشیا را به‌ترتیب معکوس سر جایشان گذاشتم و زمان به عقب چرخید."
              : "I restored everything in reverse order and time spun backward."
            : fa
              ? "زمان به عقب حرکت می‌کند؛ تصویر را به حالت اولیه برگردان."
              : "Time flows backward; restore the picture to its initial state."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #7A4A44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زمان به عقب رفت!" : "Time ran backward!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#7A4A44" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
