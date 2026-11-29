"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 294 — The Shop Lamp. DOCX: چراغ مغازه خاموش شده است / لامپ     */
/* سوخته را با لامپ سالم جایگزین کن. (ترکیب اشیا) A hanging shop lamp   */
/* is dark because its bulb is burnt; a fresh bulb sits on the counter. */
/* Drag the new bulb into the socket under the shade → it screws in,    */
/* light rays switch on, the shop brightens → win. Tapping the dark     */
/* lamp = mistake.                                                      */
/* Differs from L284 (hose connect) and L283 (cover removal): object    */
/* swap with a screw-in mount + global lighting change.                 */
/* ------------------------------------------------------------------ */

export default function Level294({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [lit, setLit] = useState(false);
  const [done, setDone] = useState(false);
  const socketRef = useRef<HTMLDivElement>(null);
  const bulbRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const bulb = useDragMove((d, { reset }) => {
    if (doneRef.current) return;
    if (overElement(bulbRef, socketRef, 26)) {
      reset();
      setPlaced(true);
      sfx.click();
      onProgress(0.55);
      timers.current.push(setTimeout(() => {
        setLit(true);
        sfx.sparkle();
        onProgress(0.9);
      }, 550));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2100)
      );
    } else {
      sfx.whoosh();
      reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapLamp = () => {
    if (placed || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "حباب لامپ سوخته است؛ حباب نو را از پیشخوان بیاور.",
      en: "The lamp's bulb is burnt; bring the fresh bulb from the counter.",
    });
  };

  const hlBulb = hintPulse > 0 && !solved && !placed;

  return (
    <Scene bg={lit ? "linear-gradient(180deg,#FFF6E0 0%,#FFE9C2 60%,#F3D9A4 100%)" : "linear-gradient(180deg,#4A4038 0%,#6B5B4A 55%,#5C4A3A 100%)"}>
      {/* dark overlay fades away when lit */}
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-1000" style={{ background: "#1E1A16", opacity: lit ? 0 : 0.42 }} aria-hidden />

      {/* wall shelves with jars (decor) */}
      <svg viewBox="0 0 400 120" className="absolute inset-x-0" style={{ top: "6%", width: "100%" }} aria-hidden>
        <rect x="18" y="26" width="150" height="8" rx="4" fill="#8D6E63" />
        <rect x="18" y="72" width="150" height="8" rx="4" fill="#8D6E63" />
        <rect x="30" y="42" width="20" height="26" rx="5" fill="#A5D6A7" stroke="#5B8A5E" strokeWidth="3" />
        <rect x="58" y="48" width="16" height="20" rx="4" fill="#FFCC80" stroke="#B07B3F" strokeWidth="3" />
        <rect x="82" y="38" width="22" height="30" rx="6" fill="#B39DDB" stroke="#6A55A0" strokeWidth="3" />
        <rect x="40" y="86" width="18" height="16" rx="4" fill="#90CAF9" stroke="#5B8AB0" strokeWidth="3" />
        <rect x="70" y="84" width="24" height="18" rx="5" fill="#EF9A9A" stroke="#B06A6A" strokeWidth="3" />
        {/* shop sign */}
        <rect x="230" y="30" width="150" height="44" rx="12" fill={lit ? "#FFD54F" : "#6D5A4A"} stroke={lit ? "#B07B00" : "#4E4034"} strokeWidth="4" />
        <text x="305" y="60" textAnchor="middle" fontSize="22" fontWeight="900" fill={lit ? "#5D4037" : "#2E2620"}>{fa ? "مغازه" : "SHOP"}</text>
      </svg>

      {/* counter */}
      <div className="absolute" style={{ left: "48%", right: "4%", top: "62%", height: "12%", background: "#A1887F", borderTop: "10px solid #8D6E63", borderRadius: "10px 10px 0 0" }} aria-hidden>
        <div className="absolute inset-x-2" style={{ top: "34%", height: "10%", background: "#8D6E63", borderRadius: 6 }} />
      </div>

      {/* new bulb on counter (draggable) */}
      {!placed && (
        <div
          ref={bulbRef}
          {...bulb.bind}
          className="absolute"
          style={{
            left: "62%",
            top: "50%",
            width: "13%",
            transform: `translate(${bulb.x}px, ${bulb.y}px)`,
            cursor: bulb.dragging ? "grabbing" : "grab",
            filter: hlBulb && !bulb.dragging ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 8px #FFD54F)",
            zIndex: 30,
          }}
        >
          <button aria-label={fa ? "حباب نو" : "new bulb"} className="block w-full cursor-grab border-none bg-transparent p-0">
            <BulbSvg burnt={false} />
          </button>
        </div>
      )}

      {/* hanging lamp */}
      <div className="absolute" style={{ left: "22%", top: 0, width: "26%" }}>
        <div className="mx-auto" style={{ width: "3.5%", height: "17vh", minHeight: 74, background: "#5D4037" }} aria-hidden />
        <button
          onClick={tapLamp}
          disabled={placed || solved}
          aria-label={fa ? "لامپ مغازه" : "shop lamp"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hintPulse > 0 && placed && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          {/* shade */}
          <svg viewBox="0 0 120 90" className="block w-full" aria-hidden>
            <path d="M10 44 Q60 -8 110 44 L96 52 Q60 20 24 52 Z" fill="#FF8A65" stroke="#C0563B" strokeWidth="4" />
            <rect x="52" y="38" width="16" height="10" rx="4" fill="#5D4037" />
            {/* socket drop target visual: dark opening */}
            {placed && (
              <g style={{ animation: "pop-in .4s ease both" }}>
                <circle cx="60" cy="62" r="17" fill={lit ? "#FFF59D" : "#6D5A4A"} stroke={lit ? "#F9A825" : "#4E4034"} strokeWidth="4" />
                {lit && <circle cx="60" cy="62" r="8" fill="#FFFDE7" />}
              </g>
            )}
          </svg>
          {/* burnt bulb dangling before swap */}
          {!placed && (
            <div className="mx-auto" style={{ width: "26%", marginTop: -6 }} aria-hidden>
              <BulbSvg burnt />
            </div>
          )}
          {/* light rays when lit */}
          {lit && (
            <svg viewBox="0 0 200 110" className="pointer-events-none absolute" style={{ left: "-34%", top: "8%", width: "168%" }} aria-hidden>
              {[{ x1: 100, y1: 62, x2: 30, y2: 100 }, { x1: 100, y1: 62, x2: 74, y2: 106 }, { x1: 100, y1: 62, x2: 126, y2: 106 }, { x1: 100, y1: 62, x2: 170, y2: 100 }].map((l, i) => (
                <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#FFE082" strokeWidth="6" strokeLinecap="round" opacity="0.75" style={{ animation: `breathe ${1.1 + i * 0.2}s ease-in-out infinite` }} />
              ))}
            </svg>
          )}
        </button>
      </div>

      {/* invisible drop zone covering the lamp shade opening */}
      <div ref={socketRef} className="pointer-events-none absolute" style={{ left: "22%", top: "34%", width: "26%", height: "32%" }} aria-hidden />

      {/* cat sleeping on counter (decor, wakes when lit) */}
      <div className="pointer-events-none absolute" style={{ right: "6%", top: "56%", width: "13%" }} aria-hidden>
        <svg viewBox="0 0 80 44" className="block w-full" style={{ animation: lit ? "breathe 1.4s ease-in-out infinite" : undefined }}>
          <ellipse cx="40" cy="30" rx="26" ry="13" fill="#6D5A4A" stroke="#4E4034" strokeWidth="3" />
          <circle cx="62" cy="24" r="10" fill="#6D5A4A" stroke="#4E4034" strokeWidth="3" />
          <path d="M56 16 l-3 -8 6 3 z M67 15 l3 -8 -6 3 z" fill="#6D5A4A" stroke="#4E4034" strokeWidth="2" />
          <path d="M58 25 q2 2 4 0 M64 25 q2 2 4 0" fill="none" stroke="#2E2620" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className={`text-center text-xs font-black ${lit ? "text-[#5D4037]" : "text-[#E8DCCE]"}`}>
          {done
            ? fa ? "مغازه دوباره روشن شد!" : "The shop is bright again!"
            : lit
              ? fa ? "نور پخش شد..." : "Light is spreading..."
              : placed
                ? fa ? "حباب در جایش نشست..." : "The bulb is in place..."
                : fa ? "حباب نو را به جایگاه لامپ بکش." : "Drag the new bulb to the lamp socket."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#F9A825", color: "#4E342E", border: "3px solid #B07B00", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "لامپ روشن شد!" : "Lamp lit up!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFF59D", "#FFD54F", "#FF8A65", "#FFE082"][i]} stroke="#B07B00" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function BulbSvg({ burnt }: { burnt: boolean }) {
  return (
    <svg viewBox="0 0 60 84" className="block w-full">
      <rect x="22" y="2" width="16" height="12" rx="3" fill="#B0B0B0" stroke="#6E6E6E" strokeWidth="2.5" />
      <rect x="24" y="13" width="12" height="4" fill="#8A8A8A" />
      {burnt ? (
        <>
          <path d="M14 52 Q10 32 30 20 Q50 32 46 52 Q40 62 30 62 Q20 62 14 52 Z" fill="#9E9E9E" stroke="#616161" strokeWidth="4" />
          <path d="M20 34 l8 8 -5 7 9 9" fill="none" stroke="#4E4E4E" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M14 52 Q10 32 30 20 Q50 32 46 52 Q40 62 30 62 Q20 62 14 52 Z" fill="#FFEE58" stroke="#F9A825" strokeWidth="4" />
          <path d="M22 36 q6 -6 12 0" fill="none" stroke="#FFF9C4" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
