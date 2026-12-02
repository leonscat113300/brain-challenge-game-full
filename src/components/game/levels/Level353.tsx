"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 353 — The Castle Code Lock. DOCX: «قفل قلعه با رمز جادویی      */
/* باز می‌شود.» / راه‌حل: «نمادهای ماه، خورشید و ستاره را مطابق ترتیب    */
/* روی کتاب جادو بچین.» (ترتیب) A cozy purple castle hall: at right a   */
/* big wooden gate door carries a brass lock plate with THREE vertical */
/* dials (sun / star / moon — deliberately wrong everywhere), and at    */
/* left an open spellbook on a stand shows the required order engraved  */
/* on its page: MOON → SUN → STAR. Tapping a dial cycles it             */
/* moon → sun → star → moon with a click + a little rotation pop.       */
/* When dial1=moon, dial2=sun, dial3=star the plate locks, the gate     */
/* rises (portcullis slide with transition) and golden light spills     */
/* out → win. Dials free-cycle, so there is NO mistake path (gentle);   */
/* tapping is simply frozen once the gate opens. Progress = correct     */
/* dials/3. hintPulse targets the spellbook. Differs from L350 (drag    */
/* medallions INTO slots with per-drop validation): here nothing is     */
/* dragged — dials are TAP-CYCLED in place until they match the book.   */
/* ------------------------------------------------------------------ */

type Sym = "moon" | "sun" | "star";

/* required order engraved on the spellbook page */
const ORDER: Sym[] = ["moon", "sun", "star"];
/* one full cycle per tap: moon → sun → star → moon */
const CYCLE: Sym[] = ["moon", "sun", "star"];
/* starting symbols: wrong at every position */
const START: Sym[] = ["sun", "star", "moon"];

const DIAL_X = 648;
const DIAL_YS = [195, 275, 355];
const DIAL_R = 30;

const SYM_NAME: Record<Sym, { fa: string; en: string }> = {
  moon: { fa: "ماه", en: "moon" },
  sun: { fa: "خورشید", en: "sun" },
  star: { fa: "ستاره", en: "star" },
};

/* decorative sparkles on the castle wall */
const SPARKLES: Array<{ l: string; t: string }> = [
  { l: "5%", t: "8%" },
  { l: "18%", t: "18%" },
  { l: "36%", t: "6%" },
  { l: "55%", t: "14%" },
  { l: "47%", t: "34%" },
  { l: "92%", t: "10%" },
];

export default function Level353({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dials, setDials] = useState<Array<Sym>>(START);
  const [spin, setSpin] = useState<{ i: number; t: number }>({ i: -1, t: 0 });
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const correct = dials.filter((s, k) => s === ORDER[k]).length;
  const allCorrect = correct === 3;
  const hlBook = hintPulse > 0 && !allCorrect && !open && !done && !solved;

  const tapDial = (i: number) => {
    if (solved || doneRef.current || open || allCorrect) return;
    sfx.click();
    const next = [...dials];
    next[i] = CYCLE[(CYCLE.indexOf(next[i]) + 1) % CYCLE.length];
    setDials(next);
    setSpin((s) => ({ i, t: s.t + 1 }));
    const cnt = next.filter((s, k) => s === ORDER[k]).length;
    /* progress only ever moves forward, even if a tap un-matches another dial */
    if (cnt > correct) onProgress(cnt / 3);
    if (cnt === 3) {
      doneRef.current = true;
      setOpen(true); /* gate rises + golden light spills out */
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#3B2A55 0%,#5A3E7E 60%,#6B4E9B 100%)">
      {/* floating magic sparkles */}
      {SPARKLES.map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.75, animation: `breathe ${1.2 + (i % 3) * 0.35}s ${i * 0.22}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="l353Gold" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#FFF7DB" />
              <stop offset="55%" stopColor="#FFD154" />
              <stop offset="100%" stopColor="#F9A825" stopOpacity="0.25" />
            </radialGradient>
          </defs>

          {/* castle stone wall */}
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <g key={r} opacity="0.1">
              {[0, 1, 2, 3, 4, 5, 6].map((c) => (
                <rect key={c} x={((r % 2) * 70 + c * 140 - 70) % 900} y={20 + r * 76} width="128" height="64" rx="12" fill="#FFFFFF" />
              ))}
            </g>
          ))}

          {/* a hanging banner with a gold star */}
          <g transform="translate(452 40)">
            <path d="M -34 0 L 34 0 L 34 96 L 0 74 L -34 96 Z" fill="#7E57C2" stroke="#4A3660" strokeWidth="5" />
            <path d="M0 26 L5 40 L20 41 L8.5 50.5 L12.5 65 L0 57 L-12.5 65 L-8.5 50.5 L-20 41 L-5 40 Z" fill="#FFD154" />
          </g>

          {/* ---------------- spellbook on its wooden stand ---------------- */}
          <g style={{ filter: hlBook ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            {/* stand */}
            <rect x="128" y="398" width="214" height="18" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
            <rect x="150" y="416" width="20" height="30" rx="6" fill="#795548" stroke="#5D4037" strokeWidth="5" />
            <rect x="300" y="416" width="20" height="30" rx="6" fill="#795548" stroke="#5D4037" strokeWidth="5" />
            {/* leather cover */}
            <rect x="112" y="238" width="246" height="140" rx="16" fill="#A1443F" stroke="#6D2A28" strokeWidth="6" />
            {/* open pages */}
            <path d="M 235 260 Q 180 246 136 258 L 136 356 Q 180 344 235 356 Z" fill="#FFF7E8" stroke="#C9B37E" strokeWidth="4" />
            <path d="M 235 260 Q 290 246 334 258 L 334 356 Q 290 344 235 356 Z" fill="#FDF2D8" stroke="#C9B37E" strokeWidth="4" />
            <line x1="235" y1="260" x2="235" y2="356" stroke="#C9B37E" strokeWidth="4" />
            {/* scribbled recipe lines on the left page */}
            <g stroke="#C9B37E" strokeWidth="4" strokeLinecap="round" opacity="0.85">
              <line x1="156" y1="278" x2="216" y2="274" />
              <line x1="156" y1="292" x2="210" y2="289" />
              <line x1="156" y1="306" x2="214" y2="304" />
              <line x1="156" y1="320" x2="200" y2="319" />
            </g>
            {/* the engraved order: MOON → SUN → STAR (the answer key) */}
            {ORDER.map((k, i) => (
              <g key={k} transform={`translate(${172 + i * 64} 300)`}>
                <g transform="translate(0 2.5)" opacity="0.6">{engraveSym(k, "#B7A6DC")}</g>
                {engraveSym(k, "#4A3660")}
              </g>
            ))}
            {/* tiny runes under the row */}
            <g stroke="#B7A6DC" strokeWidth="3" strokeLinecap="round" opacity="0.8">
              <line x1="166" y1="332" x2="176" y2="332" />
              <line x1="230" y1="332" x2="240" y2="332" />
              <line x1="294" y1="332" x2="304" y2="332" />
            </g>
          </g>

          {/* ---------------- stone arch around the gate ---------------- */}
          <path d="M 578 445 L 578 216 Q 578 120 710 120 Q 842 120 842 216 L 842 445 Z" fill="#5A4A7A" stroke="#3B2A55" strokeWidth="6" />
          <path d="M 594 445 L 594 224 Q 594 136 710 136 Q 826 136 826 224 L 826 445 Z" fill="#3B2A55" />

          {/* ---------------- golden light behind the gate (revealed when open) ---------------- */}
          {open && (
            <g>
              <ellipse cx="710" cy="320" rx="118" ry="150" fill="url(#l353Gold)" style={{ animation: "pop-in .6s ease both", transformBox: "fill-box", transformOrigin: "center" }} />
              {[
                "M 660 440 L 700 150 L 716 440 Z",
                "M 726 440 L 748 190 L 776 440 Z",
                "M 596 440 L 636 220 L 672 440 Z",
              ].map((d, i) => (
                <path key={i} d={d} fill="#FFF3C4" opacity="0.5" style={{ animation: `pop-in .5s ${0.1 + i * 0.12}s ease both`, transformBox: "fill-box", transformOrigin: "center" }} />
              ))}
              {[
                [640, 230],
                [780, 250],
                [712, 170],
                [660, 350],
                [776, 370],
              ].map(([x, y], i) => (
                <g key={`sp-${i}`} transform={`translate(${x} ${y})`}>
                  <path d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="#FFE082" style={{ animation: `star-pop .5s ${i * 0.12}s ease both`, transformBox: "fill-box", transformOrigin: "center" }} />
                </g>
              ))}
            </g>
          )}

          {/* ---------------- the gate door (rises like a portcullis when open) ---------------- */}
          <g style={{ transform: open ? "translate(0px, -430px)" : "translate(0px, 0px)", transition: "transform 1.1s cubic-bezier(.55,0,.35,1)" }}>
            {/* wooden planks */}
            <rect x="610" y="152" width="200" height="293" rx="14" fill="#9C6B4B" stroke="#6D4C33" strokeWidth="6" />
            {[652, 694, 736, 778].map((x) => (
              <line key={x} x1={x} y1="156" x2={x} y2="441" stroke="#7E543A" strokeWidth="4" />
            ))}
            {/* iron bands */}
            <rect x="604" y="196" width="212" height="18" rx="9" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
            <rect x="604" y="382" width="212" height="18" rx="9" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
            {/* ring handle */}
            <circle cx="782" cy="300" r="14" fill="none" stroke="#FFD154" strokeWidth="6" />
            {/* brass lock plate with three vertical dials */}
            <rect x="616" y="160" width="72" height="240" rx="16" fill="#E8C15A" stroke="#C9A227" strokeWidth="6" />
            <circle cx="626" cy="172" r="3" fill="#A98B2D" />
            <circle cx="678" cy="172" r="3" fill="#A98B2D" />
            <circle cx="626" cy="388" r="3" fill="#A98B2D" />
            <circle cx="678" cy="388" r="3" fill="#A98B2D" />
            {DIAL_YS.map((cy, i) => {
              const sym = dials[i];
              const matched = sym === ORDER[i];
              return (
                <g key={i} transform={`translate(${DIAL_X} ${cy})`}>
                  {/* pointer notch above each dial */}
                  <path d="M 0 -40 L 6 -30 L -6 -30 Z" fill="#A98B2D" />
                  {matched && (
                    <circle r={DIAL_R + 9} fill="none" stroke="#7FCB8F" strokeWidth="4.5" opacity="0.9" style={{ animation: "pop-in .3s ease both", transformBox: "fill-box", transformOrigin: "center" }} />
                  )}
                  <circle r={DIAL_R + 6} fill="#C9A227" />
                  {/* rotation pop on tap: keyed remount retriggers the spin */}
                  <g
                    key={`dial-${i}-${spin.i === i ? spin.t : "idle"}`}
                    style={{ animation: spin.i === i && spin.t > 0 ? "spin .45s ease" : undefined, transformBox: "fill-box", transformOrigin: "center" }}
                  >
                    <circle r={DIAL_R} fill="#FFF3C4" stroke="#C9A227" strokeWidth="4" />
                    <SymArt kind={sym} />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* dial tap targets */}
      {DIAL_YS.map((cy, i) => (
        <button
          key={i}
          type="button"
          onClick={() => tapDial(i)}
          disabled={solved || done || open || allCorrect}
          className="absolute rounded-full"
          style={{
            left: `${(DIAL_X / 900) * 96 + 2}%`,
            top: `${(cy / 460) * 82 + 2}%`,
            width: `${((DIAL_R + 10) * 2 / 900) * 96}%`,
            minWidth: 44,
            aspectRatio: "1 / 1",
            transform: "translate(-50%,-50%)",
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: solved || done || open || allCorrect ? "default" : "pointer",
          }}
          aria-label={fa ? `صفحهٔ گردان ${i + 1}؛ در حال حاضر ${SYM_NAME[dials[i]].fa}` : `Dial ${i + 1}; currently ${SYM_NAME[dials[i]].en}`}
        />
      ))}

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: allCorrect ? "#7FCB8F" : "#3B2A55", color: allCorrect ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? `نمادهای درست: ${correct}/3` : `Correct symbols: ${correct}/3`}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "قفل با رمز جادویی باز شد!" : "The magic code opened the lock!"
            : fa ? "به ترتیب نمادهای روی کتاب جادو نگاه کن و هر صفحهٔ گردان را بزن." : "Look at the symbol order on the magic book and tap each dial."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "دروازهٔ قلعه باز شد! 🏰" : "The castle gate is open! 🏰"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B39DDB", "#4DD0E1", "#F48FB1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* colored dial symbol, centered at (0,0) */
function SymArt({ kind }: { kind: Sym }) {
  if (kind === "sun") {
    return (
      <g>
        <circle r="12" fill="#FFB74D" stroke="#C98820" strokeWidth="3" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="0" y1="-15" x2="0" y2="-21" stroke="#C98820" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${a})`} />
        ))}
      </g>
    );
  }
  if (kind === "moon") {
    return <path d="M 6 -13 A 14 14 0 1 0 6 13 A 10.5 10.5 0 1 1 6 -13 Z" fill="#90A4AE" stroke="#607D8B" strokeWidth="3" />;
  }
  return <path d="M0 -15 L4.4 -4.9 L15 -4.3 L7.1 3.2 L9.9 13.7 L0 8.1 L-9.9 13.7 L-7.1 3.2 L-15 -4.3 L-4.4 -4.9 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />;
}

/* engraved (ink-pressed) symbol for the book page, centered at (0,0) */
function engraveSym(kind: Sym, ink: string) {
  if (kind === "sun") {
    return (
      <g fill={ink}>
        <circle r="10" />
        <path d="M0 -17 L3.6 -9 L-3.6 -9 Z" />
        <path d="M0 17 L3.6 9 L-3.6 9 Z" />
        <path d="M-17 0 L-9 -3.6 L-9 3.6 Z" />
        <path d="M17 0 L9 -3.6 L9 3.6 Z" />
      </g>
    );
  }
  if (kind === "moon") {
    return <path d="M 5 -12 A 13 13 0 1 0 5 12 A 9.5 9.5 0 1 1 5 -12 Z" fill={ink} />;
  }
  return <path d="M0 -14 L4.1 -4.6 L14 -4 L6.6 3 L9.2 12.8 L0 7.6 L-9.2 12.8 L-6.6 3 L-14 -4 L-4.1 -4.6 Z" fill={ink} />;
}
