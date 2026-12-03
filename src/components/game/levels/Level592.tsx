"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 592 — Door-Triple Code Match. DOCX (592):                     */
/* «پنج در وجود دارد و هرکدام یک نشانه دارند؛ فقط یکی با ترتیب رمز روی */
/* کاغذ هماهنگ است.» solution: «نمادهای درها را با رمز روی کاغذ مقایسه */
/* کن و در درست را باز کن.» Mechanic: Door-Triple Code Match (easy).   */
/* SCENE: a castle corridor with FIVE pastel arched doors. Each door   */
/* wears a small plaque showing a row of THREE symbols (star / moon / */
/* leaf). A parchment pinned at the top shows the gateway code         */
/* [★ ☾ ❧] with an explicit «از چپ به راست بخوان» reading note, so the */
/* order is unambiguous in both languages. Only door 4's triple matches*/
/* the parchment exactly; the others swap, repeat or reverse symbols.  */
/* Tap the matching door → it swings open with golden light + star     */
/* burst → win. Tap a wrong door → it rattles + a lock pops + toast    */
/* «این در با رمز هماهنگ نیست!». hintPulse: the correct door.          */
/* DIFFERS from L565 key-drag sign matching, L564 wall-glyph sequence  */
/* lock and L541 statement-sign pick: pure visual triple comparison.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E0A62B", "#FFD154", "#2FA898"];

type Sym = "star" | "moon" | "leaf";
const CODE: Sym[] = ["star", "moon", "leaf"];

const DOORS: Array<{ x: number; color: string; dark: string; syms: Sym[] }> = [
  { x: 130, color: "#F2C4D0", dark: "#B06A7E", syms: ["moon", "star", "leaf"] },
  { x: 290, color: "#FFB84D", dark: "#C97B1D", syms: ["star", "leaf", "leaf"] },
  { x: 450, color: "#A5CF8E", dark: "#4A6B3A", syms: ["leaf", "moon", "star"] },
  { x: 610, color: "#9575CD", dark: "#4A2C6D", syms: ["star", "moon", "leaf"] }, // CORRECT
  { x: 770, color: "#7FD8CF", dark: "#2FA898", syms: ["star", "moon", "star"] },
];
const CORRECT_IDX = 3;

const LOCK_TOAST = { fa: "این در با رمز هماهنگ نیست!", en: "This door doesn't match the code!" };

function SymIcon({ s, size = 30 }: { s: Sym; size?: number }) {
  if (s === "star") {
    return (
      <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
        <path d="M15,2 L17.9,10 L26.5,10.5 L19.8,15.6 L22,23.8 L15,19.2 L8,23.8 L10.2,15.6 L3.5,10.5 L12.1,10 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (s === "moon") {
    return (
      <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
        <path d="M20,3 a12.5,12.5 0 1 0 7,22.5 a15,15 0 0 1 -7,-22.5" fill="#9575CD" stroke="#4A2C6D" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="22" cy="8" r="1.6" fill="#FFD154" />
        <circle cx="25" cy="13" r="1.2" fill="#FFD154" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden>
      <path d="M6,24 C6,10 16,6 26,6 C22,18 18,20 10,21 C14,15 18,12 22,10" fill="none" stroke="#43AA8B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6,24 C10,22 16,19 22,10 C18,12 14,15 10,21" fill="#7FD8CF" opacity="0.65" />
    </svg>
  );
}

export default function Level592({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [lockPop, setLockPop] = useState<number | null>(null);
  const everTappedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }, idx: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setWrongIdx(idx);
    setLockPop(idx);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setWrongIdx(null);
      setLockPop(null);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapDoor(i: number) {
    if (solved || celebrate || openIdx !== null) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (i === CORRECT_IDX) {
      sfx.whoosh();
      setOpenIdx(i);
      timers.current.push(window.setTimeout(() => win(), 950));
    } else {
      wrong(LOCK_TOAST, i);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#33291F">
      <style>{`
        @keyframes l592-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l592-rattle { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @keyframes l592-lock { 0% { transform: scale(0) rotate(-20deg); } 70% { transform: scale(1.25) rotate(8deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes l592-swing { 0% { transform: perspective(700px) rotateY(0deg); } 100% { transform: perspective(700px) rotateY(-78deg); } }
        @keyframes l592-glow { 0%,100% { opacity: .4; } 50% { opacity: 1; } }
        @keyframes l592-paper { 0%,100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
        @keyframes l592-spark { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .9; transform: scale(1.3); } }
      `}</style>

      {/* corridor backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#4E3B33" stroke="#8E3B46" strokeWidth="7" />
          {/* stone blocks */}
          {Array.from({ length: 3 }, (_, r) =>
            Array.from({ length: 7 }, (_, c) => (
              <rect key={`st${r}-${c}`} x={30 + c * 122 + (r % 2 ? 30 : 0)} y={36 + r * 26} width="112" height="20" rx="5" fill="#5D493F" opacity="0.55" />
            ))
          )}
          {/* floor */}
          <rect x="20" y="392" width="860" height="52" rx="10" fill="#6B431F" />
          <rect x="20" y="392" width="860" height="8" rx="4" fill="#8C5A2B" />
          {/* torch sconces */}
          {[90, 810].map((x) => (
            <g key={`tc${x}`}>
              <rect x={x - 5} y="150" width="10" height="34" rx="4" fill="#8C5A2B" />
              <ellipse cx={x} cy="140" rx="12" ry="18" fill="#FFB84D" opacity="0.9" style={{ animation: "l592-glow 1.4s ease-in-out infinite" }} />
              <ellipse cx={x} cy="144" rx="6" ry="10" fill="#FFD154" style={{ animation: "l592-glow 1.1s .2s ease-in-out infinite" }} />
            </g>
          ))}
          {/* light spill from opened door */}
          {openIdx !== null && (
            <g>
              <ellipse cx={DOORS[openIdx].x} cy="380" rx="90" ry="24" fill="#FFD154" opacity="0.45" style={{ animation: "l592-glow 1.2s ease-in-out infinite" }} />
            </g>
          )}
        </svg>
      </div>

      {/* parchment with the code */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(74)}%`, transform: "translate(-50%, -50%)", zIndex: 26 }}>
        <div className="rounded-xl px-3 py-2 text-center" style={{ background: "#FFF8E1", border: "3px solid #C9A227", boxShadow: "0 3px 0 rgba(0,0,0,.3)", animation: "l592-paper 3s ease-in-out infinite", minWidth: 210 }} dir={fa ? "rtl" : "ltr"}>
          <div className="text-[11px] font-black" style={{ color: "#6d5200" }}>
            {fa ? "رمز دروازه" : "Gateway code"}
          </div>
          <div className="mt-1 flex items-center justify-center gap-2" dir="ltr">
            {CODE.map((s, k) => (
              <React.Fragment key={`cd${k}`}>
                {k > 0 && <span className="text-xs font-black" style={{ color: "#C9A227" }}>·</span>}
                <SymIcon s={s} size={30} />
              </React.Fragment>
            ))}
          </div>
          <div className="mt-0.5 text-[9px] font-black" style={{ color: "#A9713B" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "← از چپ به راست بخوان" : "read left to right →"}
          </div>
        </div>
      </div>

      {/* the five doors */}
      {DOORS.map((d, i) => {
        const opened = openIdx === i;
        const rattling = wrongIdx === i;
        return (
          <div key={`dr${i}`} className="absolute" style={{ left: `${pctX(d.x)}%`, top: `${pctY(392)}%`, width: "15%", height: "48%", transform: "translate(-50%, -100%)", zIndex: 22 }}>
            {/* doorway behind */}
            <div className="absolute inset-0 rounded-t-[60px]" style={{ background: opened ? "#FFD154" : "#2E241C", border: "4px solid #3E2E26", overflow: "hidden" }}>
              {opened && (
                <div className="absolute inset-0 flex items-center justify-center" style={{ animation: "l592-glow 1s ease-in-out infinite" }} aria-hidden>
                  <svg viewBox="0 0 30 30" width="46" height="46">
                    <path d="M15,2 L17.9,10 L26.5,10.5 L19.8,15.6 L22,23.8 L15,19.2 L8,23.8 L10.2,15.6 L3.5,10.5 L12.1,10 Z" fill="#FFFDF5" />
                  </svg>
                </div>
              )}
            </div>
            {/* door leaf */}
            <button
              type="button"
              onClick={() => tapDoor(i)}
              disabled={frozen || opened}
              aria-label={fa ? `در ${num(i + 1, "fa")}` : `door ${num(i + 1, "en")}`}
              className="absolute inset-0 block rounded-t-[60px] border-0 p-0"
              style={{
                background: d.color,
                borderTop: `5px solid ${d.dark}`,
                borderLeft: `5px solid ${d.dark}`,
                borderRight: `5px solid ${d.dark}`,
                borderBottom: "none",
                cursor: frozen || opened ? "default" : "pointer",
                transformOrigin: "left center",
                animation: opened ? "l592-swing .9s ease-in both" : rattling ? "l592-rattle .5s ease both" : undefined,
                boxShadow: hl && i === CORRECT_IDX ? "0 0 22px #FFD154" : "0 3px 0 rgba(0,0,0,.3)",
                outline: hl && i === CORRECT_IDX ? "4px dashed #FFD154" : undefined,
                outlineOffset: 4,
              }}
            >
              {/* panels */}
              <span className="absolute" style={{ left: "18%", right: "18%", top: "42%", bottom: "8%", border: `3px solid ${d.dark}66`, borderRadius: 12 }} aria-hidden />
              {/* knob */}
              <span className="absolute" style={{ right: "12%", top: "58%", width: 12, height: 12, borderRadius: 999, background: "#E0A62B", border: "2px solid #C9A227" }} aria-hidden />
              {/* symbol plaque */}
              <span className="absolute flex items-center justify-center gap-0.5 rounded-lg" style={{ left: "12%", right: "12%", top: "9%", height: "26%", background: "#FFF8E1", border: `2.5px solid ${d.dark}`, padding: "0 2px" }} dir="ltr">
                {d.syms.map((s, k) => (
                  <SymIcon key={`ps${k}`} s={s} size={22} />
                ))}
              </span>
            </button>
            {/* lock pop on wrong */}
            {lockPop === i && (
              <div className="pointer-events-none absolute" style={{ top: -20, left: "50%", marginLeft: -16, zIndex: 5, animation: "l592-lock .45s ease both" }} aria-hidden>
                <svg viewBox="0 0 32 32" width="32" height="32">
                  <rect x="6" y="14" width="20" height="15" rx="4" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="2.5" />
                  <path d="M10,14 v-4 a6,6 0 0 1 12,0 v4" fill="none" stroke="#5E3A1C" strokeWidth="3" />
                  <circle cx="16" cy="21" r="3" fill="#E0A62B" />
                </svg>
              </div>
            )}
            {/* door number */}
            <div className="pointer-events-none absolute flex justify-center" style={{ left: 0, right: 0, bottom: -8, zIndex: 6 }} aria-hidden>
              <span className="rounded-full px-1.5 text-[10px] font-black" style={{ background: "rgba(255,248,225,.9)", border: "2px solid #C9A227", color: "#6d5200" }}>
                {num(i + 1, fa ? "fa" : "en")}
              </span>
            </div>
          </div>
        );
      })}

      {/* sparkles when open */}
      {openIdx !== null &&
        [0, 1, 2].map((k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: `${55 + k * 5}%`, top: `${20 + k * 9}%`, width: "2.8%", zIndex: 30, animation: `l592-spark .9s ${k * 0.15}s ease-in-out infinite` }} aria-hidden>
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "در درست با رمز پوستی هماهنگ بود و باز شد!"
              : "The right door matched the parchment code and opened!"
            : fa
              ? `نشانه‌های روی هر ${num(5, fa ? "fa" : "en")} در را با ترتیب رمز روی پوستان مقایسه کن.`
              : `Compare the signs on each of the ${num(5, fa ? "fa" : "en")} doors with the code order on the parchment.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "در هماهنگ با رمز باز شد!" : "The code-matching door opened!"}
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
