"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 417 — The Forged Photo («عکس جعلی»). DOCX:                     */
/* «کدام تصویر جعلی است؟» — «نور از چپ می‌تابد، پس سایه‌ها باید راست   */
/* بیفتند؛ عکس وسطی که سایه‌اش چپ است جعلی است.»                       */
/* Mechanic: Shadow Direction Forgery Pick (medium). Night gallery:    */
/* slate wall #3E4F59, wood floor, wall LAMP at (90,120) with a big    */
/* semi-transparent warm light cone shining to the RIGHT (polygon      */
/* 110,110 → 850,42 → 850,240 → 110,150) and a muted plaque under it   */
/* (90,197): «نور از چپ»/"Light from left". Three wood-framed PHOTOS   */
/* (centers x 205/450/695, y≈252, ≈24% wide / min 104px, hanging       */
/* strings from nails at y≈146): each shows a table + vase; photo1     */
/* RIGHT (correct), photo2 (middle) shadow falls LEFT (FORGED),        */
/* photo3 shadow falls RIGHT (correct). Each photo also shows its own  */
/* mini lamp on the left so the light rule is checkable inside.        */
/* INTERACTION: tap photo1 or photo3 → rate-limited onMistake «سایهٔ   */
/* این عکس هم‌جهت نور است؛ درست به نظر می‌رسد.» + tiny frame wiggle +  */
/* sfx.fail. Tap photo2 → FORGED: hard frame shake, 3 glass crack      */
/* lines pop in, red «جعلی!»/"FAKE!" stamp rotates in, sfx.fail then   */
/* sfx.sparkle + fanfare after ~1.2s, onSolved ~1.6s (onProgress 1).   */
/* Tap the wall lamp → sfx.click + cone briefly brighter (no penalty,  */
/* counts as "any tap" for the hint stage). hintPulse → lamp until any */
/* tap, then photo2.                                                   */
/* KEY SVG COORDS: lamp (90,120), cone (110,110)-(850,42)-(850,240)-   */
/* (110,150), plaque (90,197), photos (280/450/620, 230), nails        */
/* (x,126), cracks over photo2, stamp center (450,230).                */
/* DIFFERS from L403/L414 (suspect picks): pure observation pick on    */
/* framed evidence — no drag, no camera step; the lamp itself teaches  */
/* the rule.                                                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.45)" };

const LAMP = { x: 92, y: 128 };
const PHOTOS = [
  { x: 205, fa: "عکس چپ", en: "the left photo" },
  { x: 450, fa: "عکس وسط", en: "the middle photo" },
  { x: 695, fa: "عکس راست", en: "the right photo" },
];
const CRACKS = ["M 38 22 L 56 54 L 44 86", "M 98 30 L 86 64 L 104 98 L 92 130", "M 62 58 L 72 92 L 56 120"];
const SPARKS = [
  { x: 395, y: 185, d: 0 },
  { x: 505, y: 190, d: 0.1 },
  { x: 420, y: 280, d: 0.2 },
  { x: 480, y: 285, d: 0.3 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function PhotoArt({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 150 170" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="144" height="164" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="14" y="14" width="122" height="142" rx="6" fill="#FFFDF5" stroke="#E0D5BC" strokeWidth="2" />
      <rect x="20" y="20" width="110" height="130" rx="4" fill="#F3ECD9" />
      {/* mini lamp inside the photo: light comes from the left here too */}
      <circle cx="36" cy="46" r="11" fill="#FFD154" opacity="0.3" />
      <path d="M 24 40 L 48 40 L 43 52 L 29 52 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
      {/* table */}
      <rect x="30" y="110" width="90" height="9" rx="4" fill="#8D6E63" stroke="#5D4037" strokeWidth="2.5" />
      <rect x="38" y="119" width="8" height="26" fill="#6D4C41" />
      <rect x="104" y="119" width="8" height="26" fill="#6D4C41" />
      {/* the vase */}
      <path d="M 66 110 L 84 110 Q 90 94 84 84 L 66 84 Q 60 94 66 110 Z" fill="#F48FB1" stroke="#D77A9E" strokeWidth="2.5" />
      <ellipse cx="75" cy="84" rx="10" ry="3.5" fill="#EC6E9C" stroke="#D77A9E" strokeWidth="2" />
      <circle cx="75" cy="76" r="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
      <path d="M 71 92 Q 66 98 68 104" stroke="#5E9150" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* the shadow: falls RIGHT in real photos, LEFT in the forged one */}
      <ellipse cx={dir === "right" ? 101 : 49} cy="112" rx="19" ry="5.5" fill="#3E2723" opacity="0.55" />
      <ellipse cx={dir === "right" ? 96 : 54} cy="111" rx="11" ry="4" fill="#3E2723" opacity="0.45" />
      {/* glass shine */}
      <line x1="30" y1="30" x2="52" y2="118" stroke="#FFFFFF" strokeWidth="3" opacity="0.22" strokeLinecap="round" />
    </svg>
  );
}

export default function Level417({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [anyTap, setAnyTap] = useState(false);
  const [lampBright, setLampBright] = useState(false);
  const [forged, setForged] = useState(false);
  const [wiggleIdx, setWiggleIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  function tapLamp() {
    if (solved || doneRef.current) return;
    setAnyTap(true);
    sfx.click();
    setLampBright(true);
    timers.current.push(setTimeout(() => setLampBright(false), 900));
  }

  function tapPhoto(i: number) {
    if (solved || doneRef.current) return;
    setAnyTap(true);
    if (i === 1) {
      /* the forged photo! */
      doneRef.current = true;
      setForged(true);
      onProgress(1);
      sfx.fail();
      timers.current.push(
        setTimeout(() => {
          sfx.sparkle();
          sfx.fanfare();
        }, 1200)
      );
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1600)
      );
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1300) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWiggleIdx(i);
    timers.current.push(setTimeout(() => setWiggleIdx(null), 500));
    onMistake({
      fa: "سایهٔ این عکس هم‌جهت نور است؛ درست به نظر می‌رسد.",
      en: "This photo's shadow follows the light; it looks right.",
    });
  }

  const hlLamp = hintPulse > 0 && !anyTap && !done && !solved;
  const hlPhoto2 = hintPulse > 0 && anyTap && !forged && !done && !solved;

  return (
    <Scene bg="#141B21">
      <style>{`
        @keyframes l417-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l417-wiggle { 0%,100% { transform: rotate(0); } 30% { transform: rotate(-3deg); } 65% { transform: rotate(3deg); } }
        @keyframes l417-shake-hard { 0%,100% { transform: rotate(0) translateX(0); } 20% { transform: rotate(-9deg) translateX(-6px); } 45% { transform: rotate(8deg) translateX(6px); } 70% { transform: rotate(-6deg) translateX(-4px); } }
        @keyframes l417-stamp { 0% { transform: translate(-50%, -50%) rotate(-16deg) scale(2.4); opacity: 0; } 70% { transform: translate(-50%, -50%) rotate(-16deg) scale(.94); opacity: 1; } 100% { transform: translate(-50%, -50%) rotate(-16deg) scale(1); opacity: 1; } }
        @keyframes l417-spark { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* gallery scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#3E4F59" stroke="#0F161B" strokeWidth="5" />
          {/* chair rail + baseboard + floor */}
          <rect x="25" y="302" width="850" height="8" fill="#455A64" opacity="0.6" />
          <rect x="25" y="362" width="850" height="10" fill="#37474F" />
          <rect x="25" y="372" width="850" height="63" fill="#4E342E" />
          {[90, 210, 330, 450, 570, 690, 810].map((x) => (
            <line key={x} x1={x} y1="376" x2={x} y2="432" stroke="#3E2723" strokeWidth="3" opacity="0.6" />
          ))}
          {/* the light cone shining to the RIGHT from the lamp */}
          <polygon
            points="110,110 850,42 850,240 110,150"
            fill="#FFD154"
            style={{ opacity: lampBright ? 0.32 : 0.16, transition: "opacity .35s ease" }}
          />
          {/* wall lamp */}
          <g key={hlLamp ? `lamp${hintPulse}` : "lamp"} style={hlLamp ? { animation: `l417-hint 1.1s ease-in-out ${hintPulse}` } : undefined}>
            <circle cx="100" cy="132" r="44" fill="#FFD154" opacity="0.18" />
            <rect x="76" y="94" width="18" height="46" rx="7" fill="#5D4037" stroke="#4E342E" strokeWidth="3" />
            <path d="M 62 106 L 112 106 L 124 136 L 54 136 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="90" cy="134" rx="17" ry="6" fill="#FFE082" />
          </g>
          {/* plaque under the lamp (text is an HTML overlay) */}
          <rect x="52" y="182" width="76" height="30" rx="6" fill="#FFF8E1" stroke="#C9A227" strokeWidth="3" />
          <circle cx="60" cy="188" r="2" fill="#C9A227" />
          <circle cx="120" cy="188" r="2" fill="#C9A227" />
          {/* nails + hanging strings */}
          {PHOTOS.map((p, i) => (
            <g key={`str${i}`}>
              <circle cx={p.x} cy="146" r="3.5" fill="#B0BEC5" />
              <line x1={p.x} y1="146" x2={p.x - 52} y2="168" stroke="#B0BEC5" strokeWidth="2" opacity="0.7" />
              <line x1={p.x} y1="146" x2={p.x + 52} y2="168" stroke="#B0BEC5" strokeWidth="2" opacity="0.7" />
            </g>
          ))}
        </svg>
      </div>

      {/* plaque text overlay */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(90)}%`, top: `${pctY(197)}%`, transform: "translate(-50%, -50%)", width: "11%", minWidth: 92, zIndex: 10 }}
        aria-hidden
      >
        <p className="text-center text-[10px] font-black leading-tight text-[#8A7A5C]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "نور از چپ" : "Light from left"}
        </p>
      </div>

      {/* invisible tap target over the wall lamp */}
      <div className="absolute" style={{ left: `${pctX(LAMP.x)}%`, top: `${pctY(LAMP.y)}%`, width: "13%", minWidth: 100, height: "15%", minHeight: 56, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <button
          type="button"
          aria-label={fa ? "چراغ دیواری" : "the wall lamp"}
          onClick={tapLamp}
          disabled={solved || done}
          className="block h-full w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer" }}
        />
      </div>

      {/* the three framed photos */}
      {PHOTOS.map((p, i) => (
        <div
          key={`ph${i}`}
          className="absolute"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(252)}%`, width: "24%", minWidth: 104, aspectRatio: "150 / 170", transform: "translate(-50%, -50%)", zIndex: 15 }}
        >
          <button
            type="button"
            aria-label={fa ? p.fa : p.en}
            onClick={() => tapPhoto(i)}
            disabled={solved || done}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              key={hlPhoto2 && i === 1 ? `p2${hintPulse}` : `art${i}`}
              className="relative"
              style={{
                animation:
                  forged && i === 1
                    ? "l417-shake-hard .6s ease both"
                    : wiggleIdx === i
                      ? "l417-wiggle .5s ease both"
                      : hlPhoto2 && i === 1
                        ? `l417-hint 1.1s ease-in-out ${hintPulse}`
                        : undefined,
                borderRadius: 10,
                filter: "drop-shadow(0 5px 8px rgba(0,0,0,.35))",
              }}
            >
              <PhotoArt dir={i === 1 ? "left" : "right"} />
              {forged && i === 1 && (
                <>
                  <svg viewBox="0 0 150 170" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                    {CRACKS.map((d, k) => (
                      <path key={`cr${k}`} d={d} fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" style={{ animation: `pop-in .3s ${0.08 * k}s ease both` }} />
                    ))}
                  </svg>
                  <div
                    className="pointer-events-none absolute flex items-center justify-center"
                    style={{
                      left: "50%",
                      top: "50%",
                      width: "70%",
                      height: "30%",
                      transform: "translate(-50%, -50%) rotate(-16deg)",
                      border: "4px solid #E53935",
                      borderRadius: 10,
                      color: "#E53935",
                      background: "rgba(255,255,255,.78)",
                      animation: "l417-stamp .5s .3s cubic-bezier(.2,1.4,.4,1) both",
                    }}
                    aria-hidden
                  >
                    <span className="text-lg font-black" dir={fa ? "rtl" : "ltr"}>
                      {fa ? "جعلی!" : "FAKE!"}
                    </span>
                  </div>
                </>
              )}
            </div>
          </button>
        </div>
      ))}

      {/* sparkles over the exposed fake */}
      {done &&
        SPARKS.map((p, k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute z-30 w-[2.2%]"
            style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l417-spark 1s ${p.d}s ease both` }}
            aria-hidden
          >
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "عکس وسط جعلی بود؛ سایه‌اش برعکسِ نور افتاده بود!"
              : "The middle photo was forged; its shadow fell against the light!"
            : forged
              ? fa
                ? "شکست شیشه و مُهر جعل! این عکس دستکاری شده است."
                : "Cracked glass and a FAKE stamp! This photo was tampered with."
              : fa
                ? "نور از چپ می‌تابد؛ سایه‌ها باید به راست بیفتند! کدام عکس جعلی است؟"
                : "Light shines from the left; shadows must fall right! Which photo is forged?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#263238", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عکس جعلی کشف شد! 🕵️✨" : "The forged photo is exposed! 🕵️✨"}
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
