"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 555 — The Sum of Fifteen («جمع پانزده»). DOCX (555):           */
/* «یک عدد مخفی سه‌رقمی داریم؛ مجموع ارقام ۱۵ و رقم وسط دو برابر رقم    */
/* اول است.» solution: «عدد ۳۶۶ را وارد کن.» (3+6+6=15, 6=2×3, 6=6).    */
/* Mechanic: Digit-Wheel Constraint Solve (medium).                     */
/* SCENE: a mystical vault arch (runes, keystone) in the center; three  */
/* HTML digit wheels (▲/▼ steppers, 0-9 cycle) mounted on the door;     */
/* three constraint lamp chips below; a big «باز کن!» confirm button.   */
/* INTERACTION: wheels update the 3 lamps live (sum=15, middle=2×first, */
/* 2nd=3rd); each newly satisfied lamp raises onProgress (0.3/0.6/0.85, */
/* max reached). All green ⇒ vault arch pulses gold + caption changes;  */
/* confirm with digits 366 ⇒ doors swing open → win. Wrong confirm ⇒    */
/* gentle mistake. hintPulse: the ▲ button of the first wrong wheel.    */
/* DIFFERS from L544 Constraint-Lamp Keypad: wheels + a third equality  */
/* lamp instead of a keypad, and a vault-door open animation.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];

const WHEELS_X = [350, 450, 550];
const RUNES: Array<[number, number]> = [
  [329, 190],
  [329, 225],
  [571, 190],
  [571, 225],
];

function lampsOf(d: number[]): boolean[] {
  /* d[0]>0 guard keeps the all-zero start state from trivially lighting lamps 2-3 */
  return [d[0] + d[1] + d[2] === 15, d[0] > 0 && d[1] === 2 * d[0], d[0] > 0 && d[1] === d[2]];
}

export default function Level555({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [digits, setDigits] = useState<number[]>(() => (solved ? [3, 6, 6] : [0, 0, 0]));
  const [vaultOpen, setVaultOpen] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const lastProgRef = useRef(0);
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

  function step(i: number, dir: 1 | -1) {
    if (solved || celebrate) return;
    sfx.tick();
    const nd = [...digits];
    nd[i] = (nd[i] + dir + 10) % 10;
    setDigits(nd);
    const l = lampsOf(nd);
    const p = Math.max(l[0] ? 0.3 : 0, l[1] ? 0.6 : 0, l[2] ? 0.85 : 0);
    if (p > lastProgRef.current) {
      lastProgRef.current = p;
      onProgress(p);
    }
  }

  function confirmOpen() {
    if (solved || celebrate) return;
    const isKey = digits[0] === 3 && digits[1] === 6 && digits[2] === 6;
    if (isKey) {
      setVaultOpen(true);
      sfx.pop();
      win();
    } else if (lampsOf(digits).every(Boolean)) {
      /* defensive branch: lamps green but not the unique secret number */
      wrong({ fa: "چراغ‌ها سبزند ولی این عدد مخفی نیست؛ دوباره نگاه کن!", en: "The lamps are green, yet this is not the secret number — look again!" });
    } else {
      wrong({ fa: "قیدها را نگاه کن؛ چراغ‌های قرمز هنوز روشن‌اند!", en: "Check the constraints — some lamps are still red!" });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const lamps = lampsOf(digits);
  const allGreen = lamps.every(Boolean);
  const hintIdx = frozen ? -1 : digits[0] !== 3 ? 0 : digits[1] !== 6 ? 1 : digits[2] !== 6 ? 2 : -1;

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l555-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l555-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
      `}</style>

      {/* vault scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          <rect x="12" y="12" width="876" height="288" rx="24" fill="#F1E9FA" />
          <rect x="12" y="300" width="876" height="148" rx="24" fill="#E4D9F3" />
          {/* vault arch */}
          <path
            d="M 318 274 L 318 142 A 132 116 0 0 1 582 142 L 582 274 Z"
            fill="#EFE4FA"
            stroke="#4A2C6D"
            strokeWidth="7"
            style={allGreen || vaultOpen ? { animation: "l555-glow 1.3s ease-in-out infinite" } : undefined}
          />
          <path d="M 340 274 L 340 152 A 110 98 0 0 1 560 152 L 560 274 Z" fill={vaultOpen ? "#2E2145" : "#DCCEF0"} stroke="#4A2C6D" strokeWidth="5" />
          {/* keystone + runes */}
          <path d="M 450 76 L 463 90 L 450 104 L 437 90 Z" fill="#FFD154" stroke="#4A2C6D" strokeWidth="4" strokeLinejoin="round" />
          {RUNES.map(([rx, ry], i) => (
            <path key={`rn${i}`} d={`M ${rx} ${ry - 7} L ${rx + 6} ${ry} L ${rx} ${ry + 7} L ${rx - 6} ${ry} Z`} fill="#B39DDB" stroke="#4A2C6D" strokeWidth="3" strokeLinejoin="round" />
          ))}
          {vaultOpen ? (
            <>
              {/* swung-open panels + treasure light */}
              <path d="M 340 271 L 340 155 L 286 173 L 286 271 Z" fill="#C9B6E8" stroke="#4A2C6D" strokeWidth="5" strokeLinejoin="round" />
              <path d="M 560 271 L 560 155 L 614 173 L 614 271 Z" fill="#C9B6E8" stroke="#4A2C6D" strokeWidth="5" strokeLinejoin="round" />
              <circle cx="430" cy="200" r="6" fill="#FFD154" />
              <circle cx="450" cy="232" r="8" fill="#FFD154" />
              <circle cx="470" cy="186" r="5" fill="#FFD154" />
            </>
          ) : (
            <>
              {/* closed double doors */}
              <rect x="343" y="155" width="106" height="116" rx="8" fill="#C9B6E8" stroke="#4A2C6D" strokeWidth="5" />
              <rect x="451" y="155" width="106" height="116" rx="8" fill="#C9B6E8" stroke="#4A2C6D" strokeWidth="5" />
              <line x1="450" y1="155" x2="450" y2="271" stroke="#4A2C6D" strokeWidth="4" />
              <circle cx="426" cy="213" r="6.5" fill="#FFD154" stroke="#4A2C6D" strokeWidth="3" />
              <circle cx="474" cy="213" r="6.5" fill="#FFD154" stroke="#4A2C6D" strokeWidth="3" />
            </>
          )}
          <rect x="296" y="274" width="308" height="16" rx="8" fill="#D9CBEA" stroke="#4A2C6D" strokeWidth="4" />
          {/* ground doodles */}
          <path d="M 130 340 q 6 -10 12 0 M 760 350 q 6 -10 12 0 M 190 400 q 6 -10 12 0 M 700 404 q 6 -10 12 0" stroke="#A08CD0" strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>
      </div>

      {/* task chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(36)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "عدد مخفی سه‌رقمی گنجانه را پیدا کن!" : "Find the vault's secret 3-digit number!"}
        </span>
      </div>

      {/* digit wheels */}
      {WHEELS_X.map((x, i) => (
        <React.Fragment key={`wheel${i}`}>
          <button
            type="button"
            onClick={() => step(i, 1)}
            disabled={frozen}
            aria-label={fa ? `افزایش رقم ${num(i + 1, "fa")}` : `increase digit ${i + 1}`}
            className="absolute block rounded-lg border-0 p-0 text-center"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(112)}%`,
              width: 24,
              height: 24,
              transform: "translate(-50%, -50%)",
              background: "#FFFDF5",
              border: "2.5px solid #4A2C6D",
              color: "#4A2C6D",
              fontSize: 11,
              fontWeight: 900,
              lineHeight: "18px",
              zIndex: 24,
              cursor: frozen ? "default" : "pointer",
              animation: hl && hintIdx === i ? "l555-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            ▲
          </button>
          <div
            className="absolute flex items-center justify-center rounded-2xl"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(170)}%`,
              width: 56,
              height: 84,
              transform: "translate(-50%, -50%)",
              background: "linear-gradient(180deg,#FFFDF5,#EFE2FA)",
              border: "3px solid #4A2C6D",
              boxShadow: "0 3px 0 rgba(74,44,109,.35)",
              zIndex: 22,
            }}
            aria-hidden
          >
            <span className="text-[32px] font-black" style={{ color: "#4A2C6D" }}>
              {num(digits[i], lang)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => step(i, -1)}
            disabled={frozen}
            aria-label={fa ? `کاهش رقم ${num(i + 1, "fa")}` : `decrease digit ${i + 1}`}
            className="absolute block rounded-lg border-0 p-0 text-center"
            style={{
              left: `${pctX(x)}%`,
              top: `${pctY(228)}%`,
              width: 24,
              height: 24,
              transform: "translate(-50%, -50%)",
              background: "#FFFDF5",
              border: "2.5px solid #4A2C6D",
              color: "#4A2C6D",
              fontSize: 11,
              fontWeight: 900,
              lineHeight: "18px",
              zIndex: 24,
              cursor: frozen ? "default" : "pointer",
            }}
          >
            ▼
          </button>
        </React.Fragment>
      ))}

      {/* constraint lamps */}
      {[
        { x: 235, text: fa ? `مجموع ارقام = ${num(15, "fa")}` : "digit sum = 15" },
        { x: 450, text: fa ? `رقم وسط = ${num(2, "fa")} × رقم اول` : "middle digit = 2 × first" },
        { x: 665, text: fa ? "رقم دوم و سوم برابرند" : "2nd and 3rd digits equal" },
      ].map((lamp, li) => {
        const on = lamps[li];
        return (
          <div
            key={`lamp${li}`}
            className="absolute flex items-center rounded-full"
            style={{
              left: `${pctX(lamp.x)}%`,
              top: `${pctY(318)}%`,
              transform: "translate(-50%, -50%)",
              gap: 5,
              padding: "4px 9px",
              background: on ? "#E8F5E9" : "#EFEFF2",
              border: `2.5px solid ${on ? "#4CAF50" : "#9E9E9E"}`,
              zIndex: 20,
              whiteSpace: "nowrap",
            }}
            role="status"
          >
            <span className="block shrink-0 rounded-full" style={{ width: 11, height: 11, background: on ? "#4CAF50" : "#9E9E9E" }} />
            <span className="text-[10.5px] font-black" style={{ color: on ? "#2E7D32" : "#757575" }} dir={fa ? "rtl" : "ltr"}>
              {lamp.text}
            </span>
            {on && (
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden className="shrink-0">
                <path d="M 3 8.5 L 6.5 12 L 13 4.5" fill="none" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        );
      })}

      {/* confirm button */}
      <div className="absolute" style={{ left: 0, right: 0, top: `${pctY(402)}%`, margin: "0 auto", width: "fit-content", zIndex: 26 }}>
        <button
          type="button"
          onClick={confirmOpen}
          disabled={frozen}
          aria-label={fa ? "باز کن!" : "Open!"}
          className="block rounded-full px-5 py-2 transition-transform active:scale-105"
          style={{
            background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 78%)",
            border: "3px solid #4A2C6D",
            boxShadow: "0 3px 0 #8a6d1f",
            cursor: frozen ? "default" : "pointer",
          }}
        >
          <span className="text-[14px] font-black" style={{ color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "باز کن!" : "Open!"}
          </span>
        </button>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "همهٔ قیدها برقرار بودند؛ گنجانه باز شد!"
              : "All constraints held — the vault opened!"
            : allGreen
              ? fa
                ? "همهٔ قیدها برقرارند — در را باز کن!"
                : "All constraints hold — open the door!"
              : fa
                ? "چرخ‌ها را بچرخان تا هر سه چراغ سبز شوند."
                : "Turn the wheels until all three lamps glow green."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #4A2C6D", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `عدد مخفی: ${num(366, "fa")}!` : "Secret number: 366!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
