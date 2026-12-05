"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 590 — Ratio-Constraint Trio Steppers. DOCX (590):             */
/* «سه شخصیت هرکدام یک عدد مخفی دارند. مجموع اعداد ۳۰ است. عدد شخصیت   */
/* اول دو برابر دومی و عدد سومی سه برابر دومی است. اعداد را پیدا کن.»  */
/* solution: «اعداد ۱۰، ۵ و ۱۵ را به‌ترتیب وارد کن.»                   */
/* Mechanic: Ratio-Constraint Trio Steppers (medium).                  */
/* SCENE: a sunny meadow stage. THREE cute characters stand on wooden  */
/* pedestals, each wearing a numbered badge (۱ = cat, ۲ = mouse — the  */
/* smallest, ۳ = elephant — the biggest; sizes hint the ratios!) and   */
/* holding a number sign driven by ▲▼ steppers (0–20). A live condition*/
/* board on top lights three chips: «اول = ۲ × دوم», «سوم = ۳ × دوم»,  */
/* «مجموع = ۳۰», plus a fill-bar for the running total. Overflowing 30 */
/* → bar shakes + toast «مجموع از ۳۰ بیشتر شد!»; hitting 30 with wrong */
/* ratios → toast «جمع درست است اما نسبت‌ها نه!». All three chips lit  */
/* → characters jump + confetti → win. hintPulse: the mouse (badge ۲,  */
/* the base of both ratios, l590-hint).                                */
/* DIFFERS from L544/L555 digit codes and L538 operator repairs: multi-*/
/* variable ratio system solved with live steppers, not a keypad.      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#8E3B46", "#7CB56B", "#FFD154", "#E8A8B8"];

const OVER_TOAST = { fa: "مجموع از ۳۰ بیشتر شد!", en: "The sum went over 30!" };
const REL_TOAST = { fa: "جمع درست است، اما نسبت‌ها نه!", en: "The sum is right, but the ratios are not!" };

function CatArt({ jump }: { jump: boolean }) {
  return (
    <svg viewBox="0 0 120 140" width="100%" height="100%" style={{ display: "block", animation: jump ? "l590-jump .8s ease" : "l590-bob 3s ease-in-out infinite" }} aria-hidden>
      {/* tail */}
      <path d="M92,118 Q112,114 110,96 Q108,84 96,88" fill="none" stroke="#B06A7E" strokeWidth="10" strokeLinecap="round" />
      <path d="M92,118 Q112,114 110,96 Q108,84 96,88" fill="none" stroke="#E8A8B8" strokeWidth="5" strokeLinecap="round" />
      {/* body + chest patch */}
      <ellipse cx="60" cy="110" rx="38" ry="26" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3.5" />
      <ellipse cx="60" cy="118" rx="17" ry="12" fill="#F7D4DC" />
      {/* ears with inner detail */}
      <path d="M32,44 L26,16 L48,32 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M33,38 L29,23 L43,31 Z" fill="#F2A9C4" />
      <path d="M88,44 L94,16 L72,32 Z" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M87,38 L91,23 L77,31 Z" fill="#F2A9C4" />
      {/* head */}
      <circle cx="60" cy="62" r="36" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="4" />
      <ellipse cx="60" cy="76" rx="24" ry="18" fill="#F7D4DC" />
      <circle cx="47" cy="54" r="5.5" fill="#3E2A1E" />
      <circle cx="73" cy="54" r="5.5" fill="#3E2A1E" />
      <circle cx="49" cy="52" r="1.8" fill="#FFF" />
      <circle cx="75" cy="52" r="1.8" fill="#FFF" />
      <path d="M60,64 L56,69 L64,69 Z" fill="#B06A7E" />
      <path d="M48,76 Q54,82 60,76 Q66,82 72,76" fill="none" stroke="#B06A7E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="34" cy="68" r="4.5" fill="#F2B8C6" opacity="0.9" />
      <circle cx="86" cy="68" r="4.5" fill="#F2B8C6" opacity="0.9" />
      {/* whiskers */}
      <path d="M26,62 L12,58 M26,68 L12,71" stroke="#B06A7E" strokeWidth="2" strokeLinecap="round" />
      <path d="M94,62 L108,58 M94,68 L108,71" stroke="#B06A7E" strokeWidth="2" strokeLinecap="round" />
      {/* paws */}
      <ellipse cx="40" cy="132" rx="12" ry="6" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3" />
      <ellipse cx="80" cy="132" rx="12" ry="6" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="3" />
    </svg>
  );
}

function MouseArt({ jump }: { jump: boolean }) {
  return (
    <svg viewBox="0 0 120 140" width="100%" height="100%" style={{ display: "block", animation: jump ? "l590-jump .8s ease" : "l590-bob 3.2s ease-in-out infinite" }} aria-hidden>
      {/* tail */}
      <path d="M56,104 Q88,102 90,82 Q91,66 78,70" fill="none" stroke="#7A6A52" strokeWidth="6" strokeLinecap="round" />
      <path d="M56,104 Q88,102 90,82 Q91,66 78,70" fill="none" stroke="#B8A88C" strokeWidth="2.5" strokeLinecap="round" />
      {/* round ears with inner detail */}
      <circle cx="26" cy="37" r="13" fill="#B8A88C" stroke="#7A6A52" strokeWidth="3.5" />
      <circle cx="26" cy="35" r="6" fill="#F7E8D0" />
      <circle cx="54" cy="37" r="13" fill="#B8A88C" stroke="#7A6A52" strokeWidth="3.5" />
      <circle cx="54" cy="35" r="6" fill="#F7E8D0" />
      {/* head + body blob */}
      <ellipse cx="40" cy="78" rx="27" ry="34" fill="#B8A88C" stroke="#7A6A52" strokeWidth="4" />
      <ellipse cx="40" cy="92" rx="16" ry="16" fill="#E2D5BC" />
      {/* face */}
      <circle cx="31" cy="63" r="4.5" fill="#3E2A1E" />
      <circle cx="49" cy="63" r="4.5" fill="#3E2A1E" />
      <circle cx="32.5" cy="61.5" r="1.5" fill="#FFF" />
      <circle cx="50.5" cy="61.5" r="1.5" fill="#FFF" />
      <circle cx="40" cy="72" r="3.5" fill="#E8A8B8" stroke="#7A6A52" strokeWidth="1.5" />
      <path d="M36,78 Q40,82 44,78" fill="none" stroke="#7A6A52" strokeWidth="2" strokeLinecap="round" />
      <circle cx="23" cy="70" r="3.5" fill="#E8A8B8" opacity="0.9" />
      <circle cx="57" cy="70" r="3.5" fill="#E8A8B8" opacity="0.9" />
      {/* whiskers */}
      <path d="M28,72 L13,68 M28,76 L13,79" stroke="#7A6A52" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M52,72 L67,68 M52,76 L67,79" stroke="#7A6A52" strokeWidth="1.8" strokeLinecap="round" />
      {/* feet */}
      <ellipse cx="30" cy="116" rx="9" ry="6" fill="#B8A88C" stroke="#7A6A52" strokeWidth="3" />
      <ellipse cx="50" cy="116" rx="9" ry="6" fill="#B8A88C" stroke="#7A6A52" strokeWidth="3" />
    </svg>
  );
}

function ElephantArt({ jump }: { jump: boolean }) {
  return (
    <svg viewBox="0 0 120 140" width="100%" height="100%" style={{ display: "block", animation: jump ? "l590-jump .8s ease" : "l590-bob 2.8s ease-in-out infinite" }} aria-hidden>
      {/* tail */}
      <path d="M106,80 Q122,88 114,102" fill="none" stroke="#4A2C6D" strokeWidth="4" strokeLinecap="round" />
      {/* legs */}
      <rect x="46" y="106" width="17" height="28" rx="7" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" />
      <rect x="80" y="106" width="17" height="28" rx="7" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" />
      {/* body */}
      <ellipse cx="68" cy="88" rx="44" ry="34" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" />
      {/* head */}
      <circle cx="36" cy="50" r="28" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" />
      {/* big floppy ear */}
      <ellipse cx="22" cy="52" rx="14" ry="18" fill="#B39DDB" stroke="#4A2C6D" strokeWidth="3.5" />
      {/* face */}
      <circle cx="44" cy="44" r="5.5" fill="#2E1A47" />
      <circle cx="46" cy="42" r="1.8" fill="#FFF" />
      <circle cx="48" cy="56" r="4" fill="#B39DDB" opacity="0.9" />
      {/* trunk — purple tube with dark outline */}
      <path d="M58,66 Q66,72 63,83 Q60,96 44,98" fill="none" stroke="#4A2C6D" strokeWidth="13" strokeLinecap="round" />
      <path d="M58,66 Q66,72 63,83 Q60,96 44,98" fill="none" stroke="#9575CD" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export default function Level590({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [vals, setVals] = useState<[number, number, number]>([4, 7, 3]);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [barShake, setBarShake] = useState(false);
  const everMovedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  const [v1, v2, v3] = vals;
  const total = v1 + v2 + v3;
  const rel1 = v1 === 2 * v2 && v2 > 0;
  const rel2 = v3 === 3 * v2 && v2 > 0;
  const sumOk = total === 30;
  const allOk = rel1 && rel2 && sumOk;

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setBarShake(true);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setBarShake(false);
    }, 2200));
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

  function bump(i: number, delta: number) {
    if (solved || celebrate) return;
    const nv = [...vals] as [number, number, number];
    nv[i] = Math.min(20, Math.max(0, nv[i] + delta));
    setVals(nv);
    if (!everMovedRef.current) {
      everMovedRef.current = true;
      onProgress(0.4);
    } else if (rel1 && rel2 && !allOk) {
      onProgress(0.7);
    }
    sfx.tick();
    const t = nv[0] + nv[1] + nv[2];
    if (t > 30) {
      timers.current.push(window.setTimeout(() => wrong(OVER_TOAST), 60));
    } else if (t === 30 && !(nv[0] === 2 * nv[1] && nv[2] === 3 * nv[1])) {
      timers.current.push(window.setTimeout(() => wrong(REL_TOAST), 60));
    }
  }

  useEffect(() => {
    if (allOk && !celebrate && !solved) {
      timers.current.push(window.setTimeout(() => win(), 400));
    }
  }, [allOk]);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  const CHAR_POS = fa
    ? [
        { badge: "۱", x: 730, art: (jump: boolean) => <CatArt jump={jump} />, vi: 0, hint: false, lbl: { fa: "شخصیت اول", en: "first" } },
        { badge: "۲", x: 450, art: (jump: boolean) => <MouseArt jump={jump} />, vi: 1, hint: true, lbl: { fa: "شخصیت دوم", en: "second" } },
        { badge: "۳", x: 170, art: (jump: boolean) => <ElephantArt jump={jump} />, vi: 2, hint: false, lbl: { fa: "شخصیت سوم", en: "third" } },
      ]
    : [
        { badge: "1", x: 170, art: (jump: boolean) => <CatArt jump={jump} />, vi: 0, hint: false, lbl: { fa: "شخصیت اول", en: "first" } },
        { badge: "2", x: 450, art: (jump: boolean) => <MouseArt jump={jump} />, vi: 1, hint: true, lbl: { fa: "شخصیت دوم", en: "second" } },
        { badge: "3", x: 730, art: (jump: boolean) => <ElephantArt jump={jump} />, vi: 2, hint: false, lbl: { fa: "شخصیت سوم", en: "third" } },
      ];

  const chip = (ok: boolean, text: string): React.CSSProperties => ({
    background: ok ? "#CDEBDD" : "rgba(255,253,245,.85)",
    border: `2.5px solid ${ok ? "#43AA8B" : "#B8A88C"}`,
    color: ok ? "#1F5C44" : "#5E3A1C",
    boxShadow: ok ? "0 0 12px rgba(67,170,139,.5)" : undefined,
  });

  return (
    <Scene bg="#DFF0E2">
      <style>{`
        @keyframes l590-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l590-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes l590-jump { 0% { transform: translateY(0); } 40% { transform: translateY(-30px); } 75% { transform: translateY(0) scale(.97,1.04); } 100% { transform: translateY(0) scale(1,1); } }
        @keyframes l590-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-8px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(5px); } }
        @keyframes l590-fill { 0% { width: 0%; } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#EAF5E4" stroke="#8E3B46" strokeWidth="7" />
          {/* sun */}
          <circle cx="812" cy="70" r="34" fill="#FFD154" opacity="0.85" />
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k * Math.PI) / 4;
            return <line key={`sr${k}`} x1={812 + 40 * Math.cos(a)} y1={70 + 40 * Math.sin(a)} x2={812 + 50 * Math.cos(a)} y2={70 + 50 * Math.sin(a)} stroke="#E0A62B" strokeWidth="4" strokeLinecap="round" />;
          })}
          {/* clouds */}
          <ellipse cx="180" cy="70" rx="46" ry="16" fill="#FFFDF5" opacity="0.9" />
          <ellipse cx="220" cy="62" rx="30" ry="13" fill="#FFFDF5" opacity="0.9" />
          {/* grass */}
          <rect x="20" y="400" width="860" height="46" rx="12" fill="#A5CF8E" />
          <rect x="20" y="400" width="860" height="8" rx="4" fill="#8FBF76" />
          {/* pedestals */}
          {[170, 450, 730].map((x) => (
            <g key={`pd${x}`}>
              <rect x={x - 62} y="356" width="124" height="42" rx="8" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="4" />
              <rect x={x - 52} y="348" width="104" height="12" rx="5" fill="#A9713B" />
            </g>
          ))}
        </svg>
      </div>

      {/* condition board */}
      <div className="absolute flex flex-col items-center gap-1.5" style={{ left: "5%", right: "5%", top: "2%", zIndex: 24 }}>
        <div className="flex flex-wrap justify-center gap-1.5" dir={fa ? "rtl" : "ltr"}>
          <span className="rounded-full px-2.5 py-1 text-[10px] font-black" style={chip(rel1, "")} dir={fa ? "rtl" : "ltr"}>
            {fa ? "" : ""} {rel1 ? "✓" : ""}
          </span>
          <span className="rounded-full px-2.5 py-1 text-[10px] font-black" style={chip(rel2, "")} dir={fa ? "rtl" : "ltr"}>
            {fa ? "سوم = ۳ × دوم" : "third = 3 × second"} {rel2 ? "✓" : ""}
          </span>
          <span className="rounded-full px-2.5 py-1 text-[10px] font-black" style={chip(sumOk, "")} dir={fa ? "rtl" : "ltr"}>
            {fa ? "مجموع = ۳۰" : "sum = 30"} {sumOk ? "✓" : ""}
          </span>
        </div>
        {/* sum bar */}
        <div
          className="relative w-full overflow-hidden rounded-full"
          style={{ height: 18, background: "#FFFDF5", border: "2.5px solid #B8A88C", animation: barShake ? "l590-shake .5s ease both" : undefined }}
          role="status"
          aria-label={fa ? `مجموع فعلی ${num(total, "fa")}` : `current sum ${total}`}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, (total / 30) * 100)}%`,
              background: total > 30 ? "#E57373" : sumOk ? "#43AA8B" : "#FFB84D",
            }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black" style={{ color: "#5E3A1C" }} dir="ltr">
            {num(total, fa ? "fa" : "en")} / {num(30, fa ? "fa" : "en")}
          </span>
        </div>
      </div>

      {/* characters + horizontal steppers (flex row fits short scene boxes) */}
      <div className="absolute flex items-end justify-center gap-1" style={{ left: "4%", right: "4%", top: "30%", bottom: "3%", zIndex: 20 }} dir={fa ? "rtl" : "ltr"}>
        {CHAR_POS.map((c) => {
          const v = vals[c.vi];
          return (
            <div key={`ch${c.badge}`} className="relative flex h-full flex-1 flex-col items-center justify-end">
              {/* badge */}
              <div
                className="pointer-events-none absolute flex items-center justify-center rounded-full"
                style={{
                  top: 0,
                  left: fa ? "12%" : "88%",
                  transform: "translate(-50%, -50%)",
                  width: 34,
                  height: 34,
                  zIndex: 26,
                  background: "#FFD154",
                  border: "3px solid #C9A227",
                  color: "#5E3A1C",
                  fontSize: 15,
                  fontWeight: 900,
                }}
                aria-hidden
              >
                {c.badge}
              </div>
              {/* character art */}
              <div className="flex w-full items-end justify-center" style={{ height: "62%" }}>
                {c.art(frozen)}
              </div>
              {/* horizontal stepper */}
              <div
                className="mt-0.5 flex w-full items-center justify-center gap-1 rounded-2xl px-1 py-1"
                style={{
                  background: "#FFFDF5",
                  border: `3px solid ${hl && c.hint ? "#E0A62B" : "#D8AFA2"}`,
                  boxShadow: hl && c.hint ? "0 0 14px rgba(255,209,84,.85)" : "0 2px 0 rgba(0,0,0,.15)",
                  zIndex: 26,
                }}
              >
                <button
                  type="button"
                  onClick={() => bump(c.vi, -1)}
                  disabled={frozen || v <= 0}
                  aria-label={fa ? "کاهش" : "decrease"}
                  className="flex items-center justify-center rounded-lg"
                  style={{ background: "#FBE3E3", color: "#8E2C2C", border: "2px solid #E57373", width: 34, height: 30, cursor: frozen || v <= 0 ? "default" : "pointer", fontSize: 13 }}
                >
                  ▼
                </button>
                <span className="text-xl font-black" style={{ color: "#8E3B46", minWidth: 40, textAlign: "center" }}>
                  {num(v, fa ? "fa" : "en")}
                </span>
                <button
                  type="button"
                  onClick={() => bump(c.vi, 1)}
                  disabled={frozen || v >= 20}
                  aria-label={fa ? "افزودن" : "increase"}
                  className="flex items-center justify-center rounded-lg"
                  style={{ background: "#DFF0E2", color: "#3E5530", border: "2px solid #7CB56B", width: 34, height: 30, cursor: frozen || v >= 20 ? "default" : "pointer", fontSize: 13 }}
                >
                  ▲
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "22%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر سه نشان سبز شد: ۱۰ و ۵ و ۱۵!" : "All three chips lit: 10, 5 and 15!"}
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
