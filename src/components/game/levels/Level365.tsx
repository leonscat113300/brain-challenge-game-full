"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 365 — The Wingless Fairy. DOCX: «پری نمی‌تواند پرواز کند.»    */
/* راه‌حل: «بال‌هایش را از داخل جعبه بیرون بیاور و به او وصل کن.»       */
/* (Hidden Object) Castle garden nook: a cute wingless fairy with a    */
/* sad face and drooping antenna-hair sits on a tree stump at          */
/* left-center; on the right a wooden chest with a latch leaks a faint */
/* golden glow from its lid seam, with sparkles above it. TWO STAGES:  */
/* (1) tap the chest lid → it flips open at the hinge, glowing         */
/* pink-white WINGS rise and hover above the box (bob), sfx.pop +      */
/* sparkle, onProgress(0.4). (2) drag the wings onto the fairy         */
/* (overElement pad 18): they snap onto her back, her face turns       */
/* happy, her hair perks up, she lifts off the stump and hovers with   */
/* a float animation and a sparkle trail → win. Tapping the fairy      */
/* before the wings are attached = sfx.fail + rate-limited onMistake   */
/* («اول بال‌های او را از جعبه پیدا کن!»); dropping the wings anywhere */
/* else = silent reset + sfx.click. hintPulse: box (stage 1), wings +  */
/* fairy (stage 2). Differs from L295/L362: hidden-object lid peek     */
/* gates a second drag-to-attach stage.                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level365({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [boxOpen, setBoxOpen] = useState(false);
  const [wingsOut, setWingsOut] = useState(false);
  const [attached, setAttached] = useState(false);
  const [lift, setLift] = useState(false);
  const [float, setFloat] = useState(false);
  const [done, setDone] = useState(false);
  const fairyRef = useRef<HTMLDivElement | null>(null);
  const wingsRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBox = hintPulse > 0 && !boxOpen && !done && !solved;
  const hlWings = hintPulse > 0 && boxOpen && !attached && !done && !solved;
  const hlFairy = hintPulse > 0 && boxOpen && !attached && !done && !solved;

  function attachSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setWingsOut(false);
    setAttached(true);
    sfx.pop();
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setLift(true);
        sfx.sparkle();
      }, 320)
    );
    timers.current.push(setTimeout(() => setFloat(true), 1350));
    timers.current.push(setTimeout(() => sfx.sparkle(), 1500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1800));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2100)
    );
  }

  function openBox() {
    if (solved || doneRef.current || boxOpen) return;
    setBoxOpen(true);
    sfx.pop();
    onProgress(0.4);
    timers.current.push(
      setTimeout(() => {
        setWingsOut(true);
        sfx.sparkle();
      }, 400)
    );
  }

  function tapFairy() {
    if (solved || doneRef.current || attached) return;
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "اول بال‌های او را از جعبه پیدا کن!",
      en: "First find her wings in the box!",
    });
  }

  function dropWings(api: { reset: () => void }) {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = overElement(wingsRef, fairyRef, 18);
    api.reset();
    if (!hit) {
      sfx.click();
      return;
    }
    attachSeq();
  }

  const dragWings = useDragMove((_d, api) => dropWings(api));

  return (
    <Scene bg="linear-gradient(180deg,#E4F1E4 0%,#C8E6C9 60%,#A8D5AD 100%)">
      {/* garden nook scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* old stone wall */}
          <rect x="0" y="46" width="900" height="130" fill="#C9D6C4" />
          <rect x="0" y="46" width="900" height="12" fill="#B7C6B2" />
          <line x1="0" y1="88" x2="900" y2="88" stroke="#ABBBA6" strokeWidth="4" />
          <line x1="0" y1="128" x2="900" y2="128" stroke="#ABBBA6" strokeWidth="4" />
          {[90, 240, 390, 540, 690, 840].map((x, i) => (
            <line key={i} x1={x} y1={i % 2 === 0 ? 46 : 88} x2={x} y2={i % 2 === 0 ? 88 : 128} stroke="#ABBBA6" strokeWidth="4" opacity="0.8" />
          ))}
          {/* bushes along the wall */}
          <ellipse cx="90" cy="182" rx="58" ry="30" fill="#7FCB8F" stroke="#4E9B5F" strokeWidth="4" />
          <ellipse cx="330" cy="178" rx="50" ry="27" fill="#66BB6A" stroke="#4E9B5F" strokeWidth="4" />
          <ellipse cx="610" cy="180" rx="52" ry="28" fill="#7FCB8F" stroke="#4E9B5F" strokeWidth="4" />
          <ellipse cx="838" cy="184" rx="58" ry="30" fill="#66BB6A" stroke="#4E9B5F" strokeWidth="4" />
          {/* grass ground */}
          <rect x="0" y="348" width="900" height="112" fill="#A5D6A7" />
          <rect x="0" y="348" width="900" height="8" fill="#8BC34A" />
          {[100, 340, 470, 620, 800].map((x, i) => (
            <path key={i} d={`M ${x} 396 q 4 -12 8 0 M ${x + 11} 399 q 4 -10 8 0`} stroke="#7CB65E" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          ))}
          {/* flowers */}
          {[
            { x: 130, y: 398, c: "#F48FB1" },
            { x: 330, y: 412, c: "#FFD54F" },
            { x: 460, y: 396, c: "#BA68C8" },
            { x: 640, y: 412, c: "#F48FB1" },
            { x: 790, y: 398, c: "#FFD54F" },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <line x1="0" y1="4" x2="0" y2="18" stroke="#4E9B5F" strokeWidth="3" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 6} cy={4 + Math.sin((a * Math.PI) / 180) * 6} r="4" fill={f.c} />
              ))}
              <circle cy="4" r="3.4" fill="#FFE082" />
            </g>
          ))}

          {/* tree stump */}
          <path d="M 152 344 L 152 392 Q 200 404 248 392 L 248 344 Z" fill="#8D6E63" stroke="#6D4C41" strokeWidth="5" />
          <ellipse cx="200" cy="344" rx="48" ry="14" fill="#C89B6B" stroke="#6D4C41" strokeWidth="4" />
          <ellipse cx="200" cy="344" rx="30" ry="8" fill="none" stroke="#A9825B" strokeWidth="3" />

          {/* ===== the fairy (lifts off the stump after the wings attach) ===== */}
          <g transform="translate(200 318)">
            <g style={{ transform: lift ? "translateY(-46px)" : "translateY(0px)", transition: "transform 1.1s cubic-bezier(.34,1.2,.5,1)" }}>
              <g style={{ animation: float ? "bob 1.9s ease-in-out infinite" : undefined }}>
                {/* attached wings behind her back */}
                {attached && (
                  <g style={{ animation: "pop-in .4s ease both" }}>
                    <path d="M -6 2 C -26 18 -44 14 -50 0 C -53 -9 -44 -15 -34 -12 C -30 -22 -12 -22 -6 -8 Z" fill="#FCE4EC" stroke="#F48FB1" strokeWidth="3.5" strokeLinejoin="round" />
                    <path d="M 6 2 C 26 18 44 14 50 0 C 53 -9 44 -15 34 -12 C 30 -22 12 -22 6 -8 Z" fill="#FCE4EC" stroke="#F48FB1" strokeWidth="3.5" strokeLinejoin="round" />
                    <path d="M -14 0 Q -30 2 -42 -2 M 14 0 Q 30 2 42 -2" stroke="#FFFFFF" strokeWidth="2.4" fill="none" opacity="0.8" />
                  </g>
                )}
                {/* dress */}
                <path d="M -16 6 L 16 6 L 26 34 Q 0 44 -26 34 Z" fill="#F06292" stroke="#C2185B" strokeWidth="4" strokeLinejoin="round" />
                <circle cx="-6" cy="18" r="2.4" fill="#FCE4EC" />
                <circle cx="7" cy="24" r="2.4" fill="#FCE4EC" />
                {/* arms: drooping when sad, raised when happy */}
                {attached ? (
                  <>
                    <path d="M -14 10 Q -30 2 -32 -10" stroke="#FFDFB8" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                    <path d="M 14 10 Q 30 2 32 -10" stroke="#FFDFB8" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <path d="M -14 12 Q -26 18 -24 28" stroke="#FFDFB8" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                    <path d="M 14 12 Q 26 18 24 28" stroke="#FFDFB8" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                  </>
                )}
                {/* little dangling feet */}
                <ellipse cx="-9" cy="40" rx="5" ry="3.5" fill="#FFDFB8" stroke="#D9A066" strokeWidth="2.5" />
                <ellipse cx="9" cy="40" rx="5" ry="3.5" fill="#FFDFB8" stroke="#D9A066" strokeWidth="2.5" />
                {/* head */}
                <circle cx="0" cy="-12" r="15" fill="#FFDFB8" stroke="#D9A066" strokeWidth="4" />
                {/* hair bun + antenna strands: drooping when sad, perked when happy */}
                <circle cx="0" cy="-27" r="7" fill="#FFCA28" stroke="#E29B00" strokeWidth="3" />
                {attached ? (
                  <>
                    <path d="M -7 -30 Q -19 -40 -17 -47" stroke="#E29B00" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path d="M 7 -30 Q 19 -40 17 -47" stroke="#E29B00" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <circle cx="-17" cy="-47" r="3.2" fill="#FFCA28" stroke="#E29B00" strokeWidth="2.4" />
                    <circle cx="17" cy="-47" r="3.2" fill="#FFCA28" stroke="#E29B00" strokeWidth="2.4" />
                  </>
                ) : (
                  <>
                    <path d="M -7 -30 Q -18 -26 -16 -14" stroke="#E29B00" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path d="M 7 -30 Q 18 -26 16 -14" stroke="#E29B00" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <circle cx="-16" cy="-14" r="3.2" fill="#FFCA28" stroke="#E29B00" strokeWidth="2.4" />
                    <circle cx="16" cy="-14" r="3.2" fill="#FFCA28" stroke="#E29B00" strokeWidth="2.4" />
                  </>
                )}
                {/* face: sad → happy */}
                <circle cx="-5.5" cy="-12" r="2.2" fill="#5D4037" />
                <circle cx="5.5" cy="-12" r="2.2" fill="#5D4037" />
                {attached ? (
                  <>
                    <path d="M -5 -6 Q 0 0 5 -6" fill="none" stroke="#5D4037" strokeWidth="2.4" strokeLinecap="round" />
                    <circle cx="-10" cy="-7" r="3" fill="#F8BBD0" opacity="0.75" />
                    <circle cx="10" cy="-7" r="3" fill="#F8BBD0" opacity="0.75" />
                  </>
                ) : (
                  <>
                    <path d="M -9 -17 l 6 2.4 M 9 -17 l -6 2.4" stroke="#5D4037" strokeWidth="2.2" strokeLinecap="round" />
                    <path d="M -5 -5 Q 0 -10 5 -5" fill="none" stroke="#5D4037" strokeWidth="2.4" strokeLinecap="round" />
                  </>
                )}
              </g>
            </g>
          </g>

          {/* sparkle trail while she hovers */}
          {float &&
            [
              { x: 162, y: 252 },
              { x: 244, y: 244 },
              { x: 186, y: 216 },
              { x: 226, y: 208 },
            ].map((s, i) => (
              <g key={i} transform={`translate(${s.x} ${s.y})`}>
                <circle r={3.5 + (i % 2)} fill="#FFE082" style={{ animation: `float-up 1.3s ${i * 0.3}s ease-out infinite` }} />
              </g>
            ))}
        </svg>
      </div>

      {/* fairy tap target (mistake path before the wings are attached) */}
      <button
        type="button"
        aria-label={fa ? "پری" : "the fairy"}
        disabled={attached || done || solved}
        onClick={tapFairy}
        className="absolute rounded-full border-none bg-transparent p-0"
        style={{ left: `${pctX(200)}%`, top: `${pctY(300)}%`, width: "17%", aspectRatio: "1 / 1.2", transform: "translate(-50%, -50%)", cursor: attached || done || solved ? "default" : "pointer", filter: hlFairy ? "drop-shadow(0 0 10px rgba(255,209,84,.75))" : undefined, zIndex: 12 }}
      />

      {/* invisible fairy drop zone */}
      <div
        ref={fairyRef}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(200)}%`, top: `${pctY(300)}%`, width: "18%", aspectRatio: "1 / 1.2", transform: "translate(-50%, -50%)" }}
        aria-hidden
      />

      {/* the wooden chest with glowing seam */}
      <div className="absolute" style={{ left: "60%", top: "34%", width: "27%", minWidth: 160, zIndex: 15, filter: hlBox ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
        <button
          type="button"
          aria-label={fa ? "جعبهٔ چوبی" : "wooden box"}
          disabled={boxOpen || done || solved}
          onClick={openBox}
          className="block w-full rounded-xl border-none bg-transparent p-0"
          style={{ cursor: boxOpen || done || solved ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 220 170" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.18))" }} aria-hidden>
            {/* sparkles above the closed chest */}
            {!boxOpen && (
              <>
                <path d="M 58 26 l 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z" fill="#FFD154" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />
                <path d="M 164 40 l 1.6 5 5 1.6 -5 1.6 -1.6 5 -1.6 -5 -5 -1.6 5 -1.6 Z" fill="#FFE082" style={{ animation: "breathe 1.4s .3s ease-in-out infinite" }} />
              </>
            )}
            {/* glow leaking from the lid seam */}
            {!boxOpen && (
              <rect x="34" y="76" width="152" height="7" rx="3.5" fill="#FFD154" style={{ animation: "breathe 1.3s ease-in-out infinite", filter: "drop-shadow(0 0 6px rgba(255,209,84,.85))" }} />
            )}
            {/* interior + inner glow once open */}
            <rect x="34" y="76" width="152" height="12" fill="#3E2B20" />
            {boxOpen && <rect x="40" y="77" width="140" height="9" rx="4" fill="#FFD154" opacity="0.55" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />}
            {/* base box */}
            <rect x="28" y="82" width="164" height="72" rx="12" fill="#A1622F" stroke="#6D4C2F" strokeWidth="5" />
            <line x1="32" y1="108" x2="188" y2="108" stroke="#8A4E24" strokeWidth="3" />
            <line x1="32" y1="130" x2="188" y2="130" stroke="#8A4E24" strokeWidth="3" />
            <rect x="52" y="82" width="16" height="72" fill="#5D4037" rx="3" />
            <rect x="152" y="82" width="16" height="72" fill="#5D4037" rx="3" />
            {/* lid flips open at the hinge */}
            <g
              style={{
                transform: boxOpen ? "rotate(-104deg)" : "rotate(0deg)",
                transformBox: "fill-box",
                transformOrigin: "8% 96%",
                transition: "transform .55s cubic-bezier(.3,1.3,.5,1)",
              }}
            >
              <rect x="22" y="34" width="176" height="46" rx="20" fill="#B06F35" stroke="#6D4C2F" strokeWidth="5" />
              <line x1="40" y1="46" x2="180" y2="46" stroke="#8A4E24" strokeWidth="3" />
              <rect x="98" y="64" width="24" height="18" rx="4" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
              <circle cx="110" cy="73" r="2.6" fill="#6D4C2F" />
            </g>
          </svg>
        </button>
      </div>

      {/* glowing wings hovering above the open box (draggable) */}
      {wingsOut && (
        <div
          ref={wingsRef}
          {...(solved || done ? {} : dragWings.bind)}
          className="absolute"
          style={{
            left: "63.5%",
            top: "13%",
            width: "18%",
            minWidth: 100,
            zIndex: dragWings.dragging ? 45 : 18,
            transform: `translate(${dragWings.x}px, ${dragWings.y}px)`,
            transition: dragWings.dragging ? "none" : "transform .35s cubic-bezier(.3,1.4,.5,1)",
            touchAction: "none",
          }}
        >
          <button
            type="button"
            aria-label={fa ? "بال‌ها" : "the wings"}
            disabled={solved || done}
            className="block w-full rounded-full border-none bg-transparent p-0"
            style={{ cursor: dragWings.dragging ? "grabbing" : "grab", filter: hlWings ? "drop-shadow(0 0 12px #FFD154)" : "drop-shadow(0 0 10px rgba(248,187,208,.9))" }}
          >
            <WingsArt />
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B39]" style={{ textShadow: "0 1px 3px rgba(255,255,255,.5)" }}>
          {done
            ? fa
              ? "پری پرواز کرد! 🧚✨"
              : "The fairy flies! 🧚✨"
            : !boxOpen
              ? fa
                ? "پری نمی‌تواند پرواز کند. اول جعبهٔ درخشان را باز کن!"
                : "The fairy can't fly. First open the glowing box!"
              : fa
                ? "بال‌ها را بگیر و روی پری بکش!"
                : "Grab the wings and drag them onto the fairy!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پری پرواز کرد! 🧚✨" : "The fairy flies! 🧚✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* glowing pink-white fairy wings */
function WingsArt() {
  return (
    <svg viewBox="0 0 150 92" className="block w-full" aria-hidden>
      <g style={{ animation: "bob 1.7s ease-in-out infinite" }}>
        <path d="M 72 52 C 44 76 12 70 4 48 C 0 34 12 24 26 28 C 30 12 54 12 68 32 Z" fill="#FCE4EC" stroke="#F48FB1" strokeWidth="4" strokeLinejoin="round" />
        <path d="M 78 52 C 106 76 138 70 146 48 C 150 34 138 24 124 28 C 120 12 96 12 82 32 Z" fill="#FCE4EC" stroke="#F48FB1" strokeWidth="4" strokeLinejoin="round" />
        <path d="M 24 38 Q 44 34 62 44 M 126 38 Q 106 34 88 44" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.85" strokeLinecap="round" />
        <path d="M 30 52 Q 48 50 62 52 M 120 52 Q 102 50 88 52" stroke="#FFFFFF" strokeWidth="2.6" fill="none" opacity="0.7" strokeLinecap="round" />
        <path d="M 75 38 l 2 5.4 5.4 2 -5.4 2 -2 5.4 -2 -5.4 -5.4 -2 5.4 -2 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
