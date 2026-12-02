"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 355 — The Invisibility Potion. DOCX: «کدام معجون نامرئی‌کننده   */
/* است؟» / راه‌حل: «بطری دارای علامت شفافیت را انتخاب کن و روی جادوگر     */
/* بریز.» (مشاهده) A wizard's table holds THREE labeled bottles: A red  */
/* round bottle with a skull-star label (wrong), B tall green with a    */
/* leaf label (wrong) and C light-BLUE with a SEMI-TRANSPARENT glass    */
/* (fillOpacity ≈ .55 so the table edge shows through) carrying a       */
/* see-through GHOST label — the invisibility potion. A cute wizard     */
/* (arms up, closed eyes) stands above the table. STEP 1: tap bottle C  */
/* → it lifts/tilts (pop + glow), progress 0.5. STEP 2: tap the wizard  */
/* → a liquid stream arcs from the bottle to the wizard; the wizard     */
/* fades to ghost opacity, bobs, sparkles → win (progress 1). Wrong     */
/* bottle = mistake + shake (deselects C); tapping the wizard before a  */
/* pick = mistake. hintPulse targets bottle C. Differs from L343        */
/* (dial-reading pick): observation of GLASS TRANSPARENCY + a two-stage */
/* select-then-pour interaction.                                        */
/* ------------------------------------------------------------------ */

type BottleId = "A" | "B" | "C";
const RIGHT: BottleId = "C";

const GHOST_SPARKS: Array<[number, number]> = [
  [398, 130],
  [506, 124],
  [416, 218],
  [490, 214],
  [450, 96],
];

export default function Level355({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [selected, setSelected] = useState<BottleId | null>(null);
  const [pouring, setPouring] = useState(false);
  const [ghost, setGhost] = useState(false);
  const [shakeId, setShakeId] = useState<BottleId | "wizard" | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBottleC = hintPulse > 0 && selected !== "C" && !pouring && !done && !solved;

  const shake = (id: BottleId | "wizard") => {
    setShakeId(id);
    timers.current.push(setTimeout(() => setShakeId(null), 500));
  };

  const tapBottle = (id: BottleId) => {
    if (solved || doneRef.current || pouring) return;
    if (id === RIGHT) {
      if (selected === "C") return;
      setSelected("C");
      sfx.pop();
      onProgress(0.5);
      return;
    }
    /* wrong bottle: mistake + shake; a C selection is cancelled */
    if (Date.now() - lastWrongRef.current < 700) return;
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "این معجون کار دیگری می‌کند؛ برچسب‌ها را بخوان!",
      en: "This potion does something else; read the labels!",
    });
    if (selected === "C") setSelected(null);
    shake(id);
  };

  const tapWizard = () => {
    if (solved || doneRef.current || pouring) return;
    if (selected !== "C") {
      if (Date.now() - lastWrongRef.current < 700) return;
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "اول بطری درست را انتخاب کن!",
        en: "Pick the right bottle first!",
      });
      shake("wizard");
      return;
    }
    /* pour the invisibility potion over the wizard → win */
    doneRef.current = true;
    setPouring(true);
    sfx.whoosh();
    onProgress(1);
    timers.current.push(setTimeout(() => sfx.unlock(), 250));
    timers.current.push(setTimeout(() => sfx.sparkle(), 600));
    timers.current.push(setTimeout(() => setGhost(true), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const bottleShake = (id: BottleId) => (shakeId === id ? "shake-hard .45s ease-in-out" : undefined);

  return (
    <Scene bg="linear-gradient(180deg,#3B2A55 0%,#5A3E7E 60%,#6B4E9B 100%)">
      {/* floating magic sparkles */}
      {[
        { l: "6%", t: "8%" },
        { l: "20%", t: "20%" },
        { l: "35%", t: "6%" },
        { l: "58%", t: "12%" },
        { l: "76%", t: "7%" },
        { l: "92%", t: "18%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.75, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* stone wall */}
          {[0, 1, 2, 3].map((r) => (
            <g key={r} opacity="0.09">
              {[0, 1, 2, 3, 4, 5, 6].map((c) => (
                <rect key={c} x={((r % 2) * 75 + c * 150 - 75) % 900} y={16 + r * 82} width="138" height="70" rx="12" fill="#FFFFFF" />
              ))}
            </g>
          ))}

          {/* ---------------- the cute wizard (arms up, closed eyes) ---------------- */}
          <g
            style={{
              opacity: ghost ? 0.45 : 1,
              transition: "opacity .8s ease",
              animation: ghost ? "bob 1.6s ease-in-out infinite" : undefined,
              filter: ghost ? "drop-shadow(0 0 14px #B3E5FC)" : undefined,
              transformBox: "fill-box",
              transformOrigin: "center",
            }}
          >
            <g style={{ animation: shakeId === "wizard" ? "shake-hard .45s ease-in-out" : undefined, transformBox: "fill-box", transformOrigin: "center" }}>
              {/* sparkles when ghostly */}
              {ghost &&
                GHOST_SPARKS.map(([x, y], i) => (
                  <path key={`gs-${i}`} d="M0 -8 L2.3 -2.3 L8 0 L2.3 2.3 L0 8 L-2.3 2.3 L-8 0 L-2.3 -2.3 Z" fill="#B3E5FC" transform={`translate(${x} ${y})`} style={{ animation: `star-pop .5s ${i * 0.12}s ease both` }} />
                ))}
              {/* arms raised up */}
              <line x1="432" y1="212" x2="410" y2="178" stroke="#7E57C2" strokeWidth="13" strokeLinecap="round" />
              <line x1="468" y1="212" x2="490" y2="178" stroke="#7E57C2" strokeWidth="13" strokeLinecap="round" />
              <circle cx="408" cy="174" r="9" fill="#FFE0B2" stroke="#C98850" strokeWidth="3.5" />
              <circle cx="492" cy="174" r="9" fill="#FFE0B2" stroke="#C98850" strokeWidth="3.5" />
              {/* robe */}
              <path d="M 430 202 Q 450 192 470 202 L 494 272 Q 450 286 406 272 Z" fill="#7E57C2" stroke="#4A3660" strokeWidth="5" strokeLinejoin="round" />
              <path d="M 444 236 l 4.4 11 l 11 -4.4 l -4.4 -11 Z M 466 252 l 3.6 9 l 9 -3.6 l -3.6 -9 Z" fill="#FFD154" opacity="0.9" />
              {/* beard */}
              <ellipse cx="450" cy="184" rx="24" ry="16" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
              {/* head */}
              <circle cx="450" cy="156" r="27" fill="#FFE0B2" stroke="#C98850" strokeWidth="4" />
              {/* closed happy eyes + rosy cheeks */}
              <path d="M 436 154 q 6 6 12 0 M 454 154 q 6 6 12 0" fill="none" stroke="#33513C" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="434" cy="164" r="4.5" fill="#F8BBD0" />
              <circle cx="466" cy="164" r="4.5" fill="#F8BBD0" />
              <path d="M 444 168 q 6 6 12 0" fill="none" stroke="#33513C" strokeWidth="3" strokeLinecap="round" />
              {/* pointed hat with stars */}
              <path d="M 450 84 L 426 142 L 474 142 Z" fill="#5E4090" stroke="#3B2A55" strokeWidth="5" strokeLinejoin="round" />
              <ellipse cx="450" cy="142" rx="36" ry="9" fill="#5E4090" stroke="#3B2A55" strokeWidth="5" />
              <path d="M 446 112 L 449 119 L 456 120 L 450.5 125 L 452 132 L 446 128 L 440 132 L 441.5 125 L 436 120 L 443 119 Z" fill="#FFD154" />
              <circle cx="462" cy="132" r="3.4" fill="#FFD154" />
            </g>
          </g>

          {/* ---------------- pouring stream (bottle C → wizard) ---------------- */}
          {pouring && (
            <g>
              <path d="M 636 234 Q 566 112 476 156" fill="none" stroke="#A9DBF2" strokeWidth="9" strokeLinecap="round" strokeDasharray="13 9" opacity="0.92" />
              <path d="M 636 234 Q 566 112 476 156" fill="none" stroke="#E1F5FE" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5 14" opacity="0.9" />
              <circle r="6" fill="#E1F5FE" stroke="#81D4FA" strokeWidth="2">
                <animateMotion dur="0.9s" repeatCount="indefinite" path="M 636 234 Q 566 112 476 156" />
              </circle>
            </g>
          )}

          {/* ---------------- the wooden table (drawn first so C's glass shows it through) ---------------- */}
          <rect x="130" y="330" width="660" height="24" rx="10" fill="#9C6B4B" stroke="#6D4C33" strokeWidth="6" />
          <line x1="140" y1="342" x2="780" y2="342" stroke="#7E543A" strokeWidth="4" opacity="0.8" />
          <rect x="176" y="354" width="24" height="92" rx="8" fill="#795548" stroke="#5D4037" strokeWidth="5" />
          <rect x="720" y="354" width="24" height="92" rx="8" fill="#795548" stroke="#5D4037" strokeWidth="5" />

          {/* ---------------- bottle A: red round, skull-star label (wrong) ---------------- */}
          <g style={{ animation: bottleShake("A"), transformBox: "fill-box", transformOrigin: "center" }}>
            <rect x="238" y="212" width="24" height="16" rx="5" fill="#C98850" stroke="#8A5A2B" strokeWidth="3.5" />
            <rect x="240" y="226" width="20" height="26" fill="#EF5350" stroke="#B34A42" strokeWidth="5" />
            <circle cx="250" cy="292" r="42" fill="#EF5350" stroke="#B34A42" strokeWidth="6" />
            <line x1="228" y1="262" x2="228" y2="292" stroke="#FFFFFF" strokeWidth="5" opacity="0.4" strokeLinecap="round" />
            {/* paper label with the skull-star */}
            <rect x="222" y="282" width="56" height="38" rx="7" fill="#FFF7E8" stroke="#C9B37E" strokeWidth="3.5" />
            <path d="M250 288 L254.4 297.4 L264.5 298.4 L257 305.4 L259.5 315.4 L250 310 L240.5 315.4 L243 305.4 L235.5 298.4 L245.6 297.4 Z" fill="#B34A42" />
            <circle cx="245.5" cy="300" r="2.6" fill="#FFF7E8" />
            <circle cx="254.5" cy="300" r="2.6" fill="#FFF7E8" />
            <path d="M 246 306 l 2 2 l 2 -2 l 2 2 l 2 -2" fill="none" stroke="#FFF7E8" strokeWidth="1.8" strokeLinecap="round" />
          </g>

          {/* ---------------- bottle B: tall green, leaf label (wrong) ---------------- */}
          <g style={{ animation: bottleShake("B"), transformBox: "fill-box", transformOrigin: "center" }}>
            <rect x="438" y="206" width="24" height="16" rx="5" fill="#C98850" stroke="#8A5A2B" strokeWidth="3.5" />
            <rect x="440" y="220" width="20" height="24" fill="#66BB6A" stroke="#388E3C" strokeWidth="5" />
            <rect x="426" y="242" width="48" height="86" rx="14" fill="#66BB6A" stroke="#388E3C" strokeWidth="6" />
            <line x1="436" y1="256" x2="436" y2="298" stroke="#FFFFFF" strokeWidth="5" opacity="0.4" strokeLinecap="round" />
            {/* paper label with the leaf */}
            <rect x="424" y="272" width="52" height="36" rx="7" fill="#FFF7E8" stroke="#C9B37E" strokeWidth="3.5" />
            <path d="M 450 302 C 440 300 434 290 438 282 C 446 274 462 276 464 284 C 466 294 458 302 450 302 Z" fill="#7CB342" stroke="#388E3C" strokeWidth="3" />
            <path d="M 442 296 Q 452 288 460 280" fill="none" stroke="#FFF7E8" strokeWidth="2.6" strokeLinecap="round" />
          </g>

          {/* ---------------- bottle C: translucent blue with the ghost label (right!) ---------------- */}
          <g
            style={{
              animation: bottleShake("C"),
              transformBox: "fill-box",
              transformOrigin: "center",
              filter: hlBottleC ? "drop-shadow(0 0 12px #FFD154)" : selected === "C" ? "drop-shadow(0 0 14px #B3E5FC)" : undefined,
              transform: selected === "C" ? (pouring ? "translate(0px, -14px) rotate(-30deg)" : "translate(0px, -16px) rotate(-9deg)") : undefined,
              transition: "transform .4s cubic-bezier(.3,1.4,.5,1)",
            }}
          >
            <rect x="646" y="212" width="22" height="16" rx="5" fill="#C98850" stroke="#8A5A2B" strokeWidth="3.5" />
            <rect x="647" y="226" width="20" height="20" fill="#A9DBF2" fillOpacity="0.55" stroke="#6FA8C9" strokeWidth="5" />
            {/* semi-transparent glass body — the table edge behind shows through */}
            <rect x="628" y="244" width="58" height="84" rx="16" fill="#A9DBF2" fillOpacity="0.55" stroke="#6FA8C9" strokeWidth="6" />
            <circle cx="646" cy="262" r="4" fill="#FFFFFF" opacity="0.5" />
            <circle cx="664" cy="276" r="3" fill="#FFFFFF" opacity="0.45" />
            <circle cx="652" cy="292" r="3.4" fill="#FFFFFF" opacity="0.4" />
            <line x1="638" y1="256" x2="638" y2="300" stroke="#FFFFFF" strokeWidth="5" opacity="0.5" strokeLinecap="round" />
            {/* paper label with the see-through ghost */}
            <rect x="630" y="272" width="54" height="38" rx="7" fill="#FFF7E8" stroke="#C9B37E" strokeWidth="3.5" />
            <path d="M 657 304 Q 649 304 649 294 Q 649 282 657 282 Q 665 282 665 294 Q 665 304 661 300 L 659 303 L 657 300.5 L 655 303 L 653 300.5 L 651 303 Z" fill="#B3E5FC" fillOpacity="0.85" stroke="#6FA8C9" strokeWidth="2.6" />
            <circle cx="653.5" cy="291" r="2.2" fill="#33513C" />
            <circle cx="660.5" cy="291" r="2.2" fill="#33513C" />
          </g>
        </svg>
      </div>

      {/* bottle tap targets */}
      {([
        { id: "A" as BottleId, x: 250, y: 272, w: 12.4, h: 30 },
        { id: "B" as BottleId, x: 450, y: 270, w: 11.2, h: 29 },
        { id: "C" as BottleId, x: 655, y: 268, w: 12.6, h: 29 },
      ]).map((b) => (
        <button
          key={b.id}
          type="button"
          onClick={() => tapBottle(b.id)}
          disabled={solved || done || pouring}
          className="absolute rounded-2xl"
          style={{
            left: `${(b.x / 900) * 96 + 2}%`,
            top: `${(b.y / 460) * 82 + 2}%`,
            width: `${b.w}%`,
            height: `${b.h}%`,
            minWidth: 44,
            transform: "translate(-50%,-50%)",
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: solved || done || pouring ? "default" : "pointer",
          }}
          aria-label={
            fa
              ? b.id === "A"
                ? "بطری قرمز گرد با برچسب ستارهٔ جمجمه‌ای"
                : b.id === "B"
                  ? "بطری سبز بلند با برچسب برگ"
                  : "بطری آبی نیمه‌شفاف با برچسب روح"
              : b.id === "A"
                ? "round red bottle with a skull-star label"
                : b.id === "B"
                  ? "tall green bottle with a leaf label"
                  : "translucent blue bottle with a ghost label"
          }
        />
      ))}

      {/* wizard tap target */}
      <button
        type="button"
        onClick={tapWizard}
        disabled={solved || done || pouring}
        className="absolute rounded-3xl"
        style={{
          left: "52%",
          top: "34%",
          width: "17%",
          height: "48%",
          transform: "translate(-50%,-50%)",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: solved || done || pouring ? "default" : "pointer",
        }}
        aria-label={fa ? "جادوگر" : "the wizard"}
      />

      {/* progress chip */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="rounded-full px-4 py-1.5 text-xs font-black" style={{ background: ghost ? "#7FCB8F" : "#3B2A55", color: ghost ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa
            ? ghost ? "جادوگر نامرئی شد!" : selected === "C" ? "حالا روی جادوگر بزن تا معجون را بریزد!" : "قدم ۱ از ۲: بطری درست را انتخاب کن"
            : ghost ? "The wizard turned invisible!" : selected === "C" ? "Now tap the wizard to pour!" : "Step 1 of 2: pick the right bottle"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "معجون نامرئی‌کننده پیدا شد و جادوگر محو شد!" : "The invisibility potion worked — the wizard vanished!"
            : fa ? "برچسب‌ها را بخوان؛ بطریِ شفاف با علامت روح، معجون نامرئی‌کننده است." : "Read the labels; the see-through bottle with the ghost mark is the invisibility potion."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "نامرئی شد! 👻" : "Invisible! 👻"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#B39DDB", "#FFD154", "#A9DBF2"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
