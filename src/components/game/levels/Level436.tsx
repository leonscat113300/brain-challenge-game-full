"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 436 — The Wet Handle («دستگیرهٔ خیس»). DOCX:                  */
/* «مظنون ادعا می‌کند دستش خیس نشده؛ اما حقیقت چیست؟» — "The suspect   */
/* claims his hands never got wet; what is the truth?" Solution: the   */
/* water drops on the handle belong to the suspect whose hands are wet.*/
/* Mechanic: Water-Drop Hand Compare (easy). LEFT: a warm wooden door  */
/* with a brass handle covered in 5 blue water drops and a small       */
/* puddle underneath; a speech bubble from the unseen suspect says     */
/* «دست‌هایم خیس نشده!» / "My hands never got wet!". RIGHT: three cute  */
/* suspects in a row — #1 dry hands holding a towel, #2 (middle) hands */
/* with blue drops, drips and a puddle under him, #3 dry hands wearing */
/* mittens (gloves ON — the claim would fit him, but the drops prove   */
/* someone touched the handle bare-handed and wet).                    */
/* INTERACTION: tap the wet-handed suspect (the middle one). He gets a */
/* red outline + «دروغگو!» / "Liar!" badge, the other two get green    */
/* checks → onProgress(1) → success badge («دروغگو پیدا شد!») →        */
/* onSolved ~1.4s. Tapping a dry suspect → rate-limited onMistake +    */
/* head-shake wobble.                                                  */
/* hintPulse: the wet-hands suspect pulses.                            */
/* KEY COORDS: door (70,70,180,268); handle (196,198,46,15); suspects  */
/* centered at x 500/655/810, feet on the floor line y≈400.            */
/* DIFFERS from the other observe-and-pick levels: the evidence is a   */
/* physical trace (drops) that must be matched to a body state (hands),*/
/* with a red-herring gloved suspect to keep it from being trivial.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#7EC3E8", "#FFD154", "#F48FB1", "#7CB56B"];
const DROP_D = "M 5 0 C 6.6 3 10 5.6 10 9 A 5 5 0 1 1 0 9 C 0 5.6 3.4 3 5 0 Z";
const SUSPECT_X = [500, 655, 810];

function SuspectArt({ i }: { i: number }) {
  const skin = "#F6D7B8";
  const skinStroke = "#C9A06B";
  const shirt = ["#E9B44C", "#E88A80", "#C98A54"][i];
  const shirtDark = ["#B98A1F", "#C25B50", "#A96F3E"][i];
  const pants = ["#8D8064", "#7A6A58", "#6D5B46"][i];
  return (
    <svg viewBox="0 0 120 150" className="block w-full" aria-hidden>
      {i === 1 ? (
        <ellipse cx="60" cy="144" rx="40" ry="7" fill="#AEDAEA" opacity="0.8" stroke="#7EC3E8" strokeWidth="2" />
      ) : (
        <ellipse cx="60" cy="144" rx="33" ry="5" fill="rgba(0,0,0,.14)" />
      )}
      {/* legs + shoes */}
      <rect x="44" y="116" width="11" height="24" rx="4" fill={pants} />
      <rect x="65" y="116" width="11" height="24" rx="4" fill={pants} />
      <ellipse cx="49" cy="141" rx="9" ry="4.5" fill="#4E342E" />
      <ellipse cx="71" cy="141" rx="9" ry="4.5" fill="#4E342E" />
      {/* body */}
      <rect x="36" y="68" width="48" height="54" rx="15" fill={shirt} stroke={shirtDark} strokeWidth="3" />
      <circle cx="60" cy="84" r="4" fill={shirtDark} opacity="0.6" />
      {/* arms */}
      <line x1="40" y1="78" x2="19" y2="95" stroke={shirtDark} strokeWidth="7" strokeLinecap="round" />
      <line x1="80" y1="78" x2="101" y2="95" stroke={shirtDark} strokeWidth="7" strokeLinecap="round" />
      {/* hands: dry / wet+ / gloved */}
      {i === 0 && (
        <>
          <circle cx="17" cy="99" r="9" fill={skin} stroke={skinStroke} strokeWidth="2.5" />
          <circle cx="103" cy="99" r="9" fill={skin} stroke={skinStroke} strokeWidth="2.5" />
          <rect x="88" y="88" width="30" height="24" rx="5" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="2.5" />
          <line x1="93" y1="94" x2="115" y2="94" stroke="#F2C4B4" strokeWidth="3" strokeLinecap="round" />
          <line x1="93" y1="101" x2="115" y2="101" stroke="#7CB56B" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {i === 1 && (
        <>
          <circle cx="17" cy="99" r="9" fill="#EDD3B3" stroke={skinStroke} strokeWidth="2.5" />
          <circle cx="103" cy="99" r="9" fill="#EDD3B3" stroke={skinStroke} strokeWidth="2.5" />
          <path d={DROP_D} fill="#7EC3E8" stroke="#4E97B8" strokeWidth="1.4" transform="translate(9,84) scale(.9)" />
          <path d={DROP_D} fill="#7EC3E8" stroke="#4E97B8" strokeWidth="1.4" transform="translate(100,84) scale(.85)" />
          <path d={DROP_D} fill="#A5DBEE" transform="translate(14,112) scale(.7)" />
          <path d={DROP_D} fill="#A5DBEE" transform="translate(96,114) scale(.6)" />
        </>
      )}
      {i === 2 && (
        <>
          <rect x="9" y="91" width="18" height="16" rx="7" fill="#E9B44C" stroke="#B98A1F" strokeWidth="2.5" />
          <circle cx="12" cy="94" r="3.5" fill="#E9B44C" stroke="#B98A1F" strokeWidth="2" />
          <rect x="93" y="91" width="18" height="16" rx="7" fill="#E9B44C" stroke="#B98A1F" strokeWidth="2.5" />
          <circle cx="108" cy="94" r="3.5" fill="#E9B44C" stroke="#B98A1F" strokeWidth="2" />
        </>
      )}
      {/* head */}
      <circle cx="60" cy="42" r="22" fill={skin} stroke={skinStroke} strokeWidth="2.5" />
      {i === 0 && (
        <path d="M 38 38 C 38 20 82 20 82 38 L 82 34 C 82 30 74 24 60 24 C 46 24 38 30 38 34 Z" fill="#8FBF9F" stroke="#5E9150" strokeWidth="2.5" />
      )}
      {i === 1 && (
        <path d="M 40 30 Q 46 18 56 24 Q 60 16 68 22 Q 76 18 80 30 Q 80 24 74 22 Q 66 18 58 22 Q 46 20 40 30 Z" fill="#6D4C41" />
      )}
      {i === 2 && (
        <path d="M 38 40 C 38 24 82 24 82 40 Q 82 34 76 32 Q 68 28 60 30 Q 48 28 42 34 Q 38 36 38 40 Z" fill="#8D6E63" />
      )}
      <circle cx="53" cy="44" r="2.6" fill="#4E342E" />
      <circle cx="67" cy="44" r="2.6" fill="#4E342E" />
      <path d="M 53 52 Q 60 57 67 52" fill="none" stroke="#4E342E" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="47" cy="50" r="3.2" fill="#F3B6A4" opacity="0.7" />
      <circle cx="73" cy="50" r="3.2" fill="#F3B6A4" opacity="0.7" />
    </svg>
  );
}

export default function Level436({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [caught, setCaught] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* reopen of an already-solved level: frozen final state, no sounds */
  useEffect(() => {
    if (!solved) return;
    doneRef.current = true;
    setCaught(true);
    setDone(true);
  }, [solved]);

  function catchLiar() {
    doneRef.current = true;
    setCaught(true);
    onProgress(1);
    sfx.pop();
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 420));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 880));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400)
    );
  }

  function tapSuspect(i: number) {
    if (solved || doneRef.current) return;
    if (i === 1) {
      catchLiar();
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 650) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    onMistake({
      fa: "دست‌هایش خیس نیست؛ به قطره‌های دستگیره دقت کن.",
      en: "Those hands are dry; look closely at the drops on the handle.",
    });
  }

  const hlSuspect = hintPulse > 0 && !caught && !done && !solved;
  const ORD = fa ? ["اول", "دوم", "سوم"] : ["first", "second", "third"];

  return (
    <Scene bg="#EFE6D8">
      <style>{`
        @keyframes l436-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l436-no { 0%,100% { transform: rotate(0); } 20% { transform: rotate(-6deg); } 45% { transform: rotate(6deg); } 70% { transform: rotate(-3deg); } }
        @keyframes l436-drip { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(7px); opacity: 0; } }
      `}</style>

      {/* scenery: wall, floor, the door with the wet brass handle */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F6ECD9" stroke="#A1887F" strokeWidth="7" />
          <rect x="31" y="330" width="838" height="100" rx="16" fill="#DDBE92" />
          <line x1="34" y1="330" x2="866" y2="330" stroke="#B98E5F" strokeWidth="5" strokeLinecap="round" />
          {/* door */}
          <rect x="70" y="70" width="180" height="268" rx="10" fill="#B0793F" stroke="#8D5B2B" strokeWidth="6" />
          <rect x="92" y="92" width="136" height="100" rx="8" fill="#C98F4F" stroke="#8D5B2B" strokeWidth="3" />
          <rect x="92" y="210" width="136" height="100" rx="8" fill="#C98F4F" stroke="#8D5B2B" strokeWidth="3" />
          {/* brass handle */}
          <circle cx="200" cy="205" r="3.5" fill="#B98A1F" />
          <circle cx="238" cy="205" r="3.5" fill="#B98A1F" />
          <rect x="196" y="198" width="46" height="15" rx="7.5" fill="#E3B23C" stroke="#B98A1F" strokeWidth="3" />
          {/* the five water drops on the handle */}
          <path d={DROP_D} fill="#7EC3E8" stroke="#4E97B8" strokeWidth="1.4" transform="translate(200,180) scale(.85)" />
          <path d={DROP_D} fill="#7EC3E8" stroke="#4E97B8" strokeWidth="1.4" transform="translate(226,184) scale(.7)" />
          <path d={DROP_D} fill="#7EC3E8" stroke="#4E97B8" strokeWidth="1.4" transform="translate(204,220) scale(.95)" />
          <path d={DROP_D} fill="#A5DBEE" transform="translate(236,216) scale(.6)" />
          <path d={DROP_D} fill="#A5DBEE" transform="translate(220,240) scale(.7)" />
          <path d={DROP_D} fill="#A5DBEE" style={{ animation: "l436-drip 1.2s ease-in infinite" }} transform="translate(214,236) scale(.5)" />
          {/* puddle under the handle */}
          <ellipse cx="218" cy="342" rx="34" ry="8" fill="#AEDAEA" opacity="0.75" stroke="#7EC3E8" strokeWidth="2" />
        </svg>
      </div>

      {/* speech bubble from the unseen suspect */}
      <div className="absolute" style={{ left: "4%", top: "3.5%", width: "32%", zIndex: 20 }} aria-hidden>
        <div className="relative rounded-2xl px-3 py-2" style={{ background: "#FFFDF5", border: "3px solid #C9BBA4", filter: "drop-shadow(0 3px 4px rgba(0,0,0,.12))" }}>
          <p className="text-center text-xs font-black" style={{ color: "#4E342E" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "دست‌هایم خیس نشده!" : "My hands never got wet!"}
          </p>
          <div
            className="absolute"
            style={{ right: "20%", bottom: -9, width: 16, height: 16, background: "#FFFDF5", borderRight: "3px solid #C9BBA4", borderBottom: "3px solid #C9BBA4", transform: "rotate(45deg)" }}
          />
        </div>
      </div>

      {/* the three suspects */}
      {SUSPECT_X.map((sx, i) => (
        <div
          key={`sp${i}`}
          className="absolute"
          style={{
            left: `${pctX(sx)}%`,
            top: `${pctY(305)}%`,
            width: "17%",
            minWidth: 110,
            aspectRatio: "120 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 18,
            transition: "opacity .3s ease, filter .3s ease",
          }}
        >
          <button
            type="button"
            aria-label={fa ? `مظنون ${ORD[i]}` : `the ${ORD[i]} suspect`}
            onClick={() => tapSuspect(i)}
            disabled={solved || done}
            className="relative block h-full w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done ? "default" : "pointer" }}
          >
            <div
              className="h-full w-full"
              style={{
                animation: shakeIdx === i ? "l436-no .7s ease both" : hlSuspect && i === 1 ? `l436-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                filter: caught && i !== 1 ? "saturate(.82) opacity(.9)" : "drop-shadow(0 3px 4px rgba(0,0,0,.14))",
              }}
            >
              <SuspectArt i={i} />
            </div>
            {/* red liar ring around the caught suspect */}
            {caught && i === 1 && <span className="pointer-events-none absolute rounded-3xl" style={{ inset: -6, border: "4px solid #E53935", boxShadow: "0 0 10px rgba(229,57,53,.45)" }} aria-hidden />}
          </button>
          {/* liar badge / innocent checks */}
          {caught && i === 1 && (
            <span
              className="pointer-events-none absolute rounded-full px-2.5 py-1 text-[11px] font-black"
              style={{ left: "50%", top: "-13%", transform: "translateX(-50%)", background: "#FFCDD2", color: "#B71C1C", border: "2.5px solid #E53935", whiteSpace: "nowrap", animation: "pop-in .4s ease both", zIndex: 24 }}
              dir={fa ? "rtl" : "ltr"}
              aria-hidden
            >
              {fa ? "دروغگو!" : "Liar!"}
            </span>
          )}
          {caught && i !== 1 && (
            <svg viewBox="0 0 40 40" className="pointer-events-none absolute" style={{ left: "50%", top: "-11%", width: "22%", transform: "translateX(-50%)", animation: "pop-in .4s ease both" }} aria-hidden>
              <circle cx="20" cy="20" r="17" fill="#C8E6C9" stroke="#7CB56B" strokeWidth="3" />
              <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#2E7D32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "36%", top: "1.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "قطره‌های دستگیره دست‌های خیس را لو دادند! 💧"
              : "The drops on the handle exposed the wet hands! 💧"
            : caught
              ? fa
                ? "دروغگو پیدا شد!"
                : "The liar is caught!"
              : fa
                ? "مظنون می‌گوید دست‌هایش خیس نشده؛ ببین دستِ کدام مظنون خیس است."
                : "The suspect claims his hands stayed dry; find whose hands are wet."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروغگو پیدا شد! 💧✨" : "The liar is caught! 💧✨"}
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
