"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 274 — The Open Shop. DOCX: کدام مغازه هنوز باز است؟ /         */
/* مغازه‌ای را انتخاب کن که چراغ داخل آن روشن و کرکره‌اش بالا است.       */
/* (Observe) Three storefronts: left has its shutter DOWN (closed),    */
/* right has shutter up but the interior light OFF (nobody inside),    */
/* the MIDDLE shop has both clues → tap it to win. Tapping a closed    */
/* shop = mistake with the specific clue explained.                    */
/* Differs from L265 (window props check) and L269 (route safety):     */
/* here two independent clues must be combined on one target.          */
/* ------------------------------------------------------------------ */

type ShopDef = {
  wall: string;
  wallDark: string;
  awning: string;
  awningDark: string;
  shutterUp: boolean;
  lightOn: boolean;
  sign: "fruit" | "tools" | "bakery";
};

const SHOPS: ShopDef[] = [
  { wall: "#F2C57C", wallDark: "#8C5A2B", awning: "#E2574C", awningDark: "#8C3229", shutterUp: false, lightOn: true, sign: "fruit" },
  { wall: "#9CCC65", wallDark: "#4E7A2E", awning: "#2FA898", awningDark: "#1C6B60", shutterUp: true, lightOn: true, sign: "tools" },
  { wall: "#EC9BB4", wallDark: "#96405D", awning: "#D95FA6", awningDark: "#8C3A6B", shutterUp: true, lightOn: false, sign: "bakery" },
];

export default function Level274({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [done, setDone] = useState(false);
  const [keeperWave, setKeeperWave] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const tapShop = (i: number) => {
    if (solved || doneRef.current || done) return;
    if (i === 1) {
      setKeeperWave(true);
      sfx.cheer();
      onProgress(0.9);
      timers.current.push(setTimeout(finish, 1100));
      return;
    }
    sfx.fail();
    onMistake(
      SHOPS[i].shutterUp
        ? {
            fa: "چراغ این مغازه خاموش است؛ کسی داخل نیست.",
            en: "This shop's light is off; nobody is inside.",
          }
        : {
            fa: "کرکرهٔ این مغازه پایین است؛ بسته است.",
            en: "This shutter is down; the shop is closed.",
          }
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFE3B3 0%,#FFF3DC 55%,#E3CFA8 100%)">
      {/* sidewalk */}
      <div className="absolute inset-x-0 bottom-0 h-[16%]" style={{ background: "#B7A98C", borderTop: "6px solid #8C7B5A" }} aria-hidden />

      {/* three shops */}
      <div className="absolute inset-x-0" style={{ top: "10%", display: "flex", justifyContent: "center", gap: "4%", padding: "0 4%" }}>
        {SHOPS.map((s, i) => (
          <button
            key={i}
            onClick={() => tapShop(i)}
            disabled={solved || done}
            aria-label={fa ? `مغازه ${i + 1}` : `shop ${i + 1}`}
            className="relative block cursor-pointer"
            style={{
              width: "30%",
              border: "none",
              background: "transparent",
              padding: 0,
              filter: hintPulse > 0 && !solved && i === 1 ? "drop-shadow(0 0 14px #FFD154)" : undefined,
            }}
          >
            <svg viewBox="0 0 130 200" className="block w-full">
              {/* facade */}
              <rect x="4" y="30" width="122" height="162" rx="8" fill={s.wall} stroke={s.wallDark} strokeWidth="5" />
              {/* awning */}
              <polygon points="0,34 65,6 130,34 130,44 0,44" fill={s.awning} stroke={s.awningDark} strokeWidth="4" />
              {[16, 40, 64, 88, 112].map((x) => (
                <line key={x} x1={x} y1="36" x2={x + 12} y2="12" stroke={s.awningDark} strokeWidth="3" opacity="0.55" />
              ))}
              {/* window */}
              <rect x="18" y="56" width="94" height="66" rx="8" fill={s.lightOn ? "#FFE9A8" : "#C9C2B4"} stroke={s.wallDark} strokeWidth="4" />
              {s.lightOn && <rect x="26" y="64" width="78" height="50" rx="6" fill="#FFD154" opacity="0.85" />}
              {/* shopkeeper */}
              {s.lightOn && (
                <g>
                  <circle cx={i === 1 ? 58 : 52} cy="92" r="12" fill="#FFCC80" stroke={s.wallDark} strokeWidth="2.5" />
                  <rect x={i === 1 ? 46 : 40} y="104" width="24" height="18" rx="7" fill={i === 1 ? "#7E57C2" : "#4E7A2E"} stroke={s.wallDark} strokeWidth="2.5" />
                  {i === 1 && keeperWave && (
                    <path d="M72 106 q14 -8 12 -22" fill="none" stroke={s.wallDark} strokeWidth="5" strokeLinecap="round" style={{ animation: "bob .5s ease-in-out 3" }} />
                  )}
                </g>
              )}
              {/* shutter */}
              {s.shutterUp ? (
                <g>
                  <rect x="18" y="132" width="94" height="12" rx="4" fill="#B0BEC5" stroke="#546E7A" strokeWidth="3.5" />
                  <rect x="18" y="146" width="94" height="42" rx="6" fill="#FFF7E8" stroke={s.wallDark} strokeWidth="3.5" />
                </g>
              ) : (
                <g>
                  <rect x="18" y="132" width="94" height="56" rx="6" fill="#CFD8DC" stroke="#546E7A" strokeWidth="3.5" />
                  {[140, 152, 164, 176].map((y) => (
                    <line key={y} x1="20" y1={y} x2="110" y2={y} stroke="#90A4AE" strokeWidth="4" />
                  ))}
                </g>
              )}
              {/* sign icons */}
              {s.sign === "fruit" && (
                <g>
                  <circle cx="46" cy="186" r="7" fill="#F4933F" stroke="#8C5A2B" strokeWidth="2.5" />
                  <circle cx="62" cy="186" r="7" fill="#D95F43" stroke="#8C5A2B" strokeWidth="2.5" />
                  <circle cx="78" cy="186" r="7" fill="#9CCC65" stroke="#8C5A2B" strokeWidth="2.5" />
                </g>
              )}
              {s.sign === "tools" && (
                <g>
                  <rect x="40" y="180" width="44" height="12" rx="5" fill="#546E7A" stroke="#37474F" strokeWidth="2.5" />
                  <circle cx="46" cy="186" r="4" fill="#FFD154" />
                </g>
              )}
              {s.sign === "bakery" && (
                <g>
                  <rect x="44" y="178" width="36" height="14" rx="6" fill="#B98A4E" stroke="#6B4A1F" strokeWidth="2.5" />
                  <ellipse cx="62" cy="176" rx="9" ry="4" fill="#FFF3D6" stroke="#6B4A1F" strokeWidth="2" />
                </g>
              )}
            </svg>
            {/* light rays on the open shop */}
            {s.lightOn && s.shutterUp && !done && (
              <svg viewBox="0 0 40 40" className="absolute" style={{ right: "4%", top: "18%", width: "14%" }} aria-hidden>
                <circle cx="20" cy="20" r="8" fill="#FFD154" stroke="#8D5B00" strokeWidth="2.5" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
                {[0, 45, 90, 135].map((a) => (
                  <line key={a} x1="20" y1="6" x2="20" y2="1" stroke="#FFD154" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 20 20)`} />
                ))}
              </svg>
            )}
          </button>
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "این مغازه هنوز باز است!"
              : "This shop is still open!"
            : fa
              ? "به چراغ داخل و کرکرهٔ هر مغازه نگاه کن."
              : "Check each shop's light and its shutter."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2FA898", color: "#fff", border: "3px solid #1C6B60", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "درست است!" : "Correct!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#2FA898", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#1C6B60" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
