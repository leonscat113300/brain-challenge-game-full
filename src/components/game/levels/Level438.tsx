"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — Photo in the Dark («عکس در تاریکی»). DOCX:                  */
/* «کارآگاه باید از اتاق تاریک عکس بگیرد.» — the camera flash must be  */
/* turned ON before the shutter is pressed. Mechanic: Flash-Before-    */
/* Shutter order (medium).                                             */
/* SCENE: pitch-dark navy room (#0B1026) with faint furniture outlines, */
/* an instant-photo slot top-center (dark/blank at first), and a cute  */
/* flat pink camera bottom-right with TWO controls: a flash toggle     */
/* (OFF at start, red/green pill) and a big round shutter button.      */
/* INTERACTION: shutter with flash OFF → a black photo slides out of   */
/* the slot + rate-limited onMistake + toast «تاریک است! فلاش را       */
/* روشن کن». Flash ON → green pill + warm light beam into the room.    */
/* Shutter with flash ON → white flash overlay blinks (~240ms), a      */
/* photo slides out gradually revealing the clue (magnifier +          */
/* footprints) → onProgress(.5) at press, onProgress(1) when the      */
/* photo is out → celebratory badge «عکس واضح شد!» + confetti →        */
/* onSolved ~1.4s later. Shutter spam is allowed but mistakes are      */
/* rate-limited (~600ms).                                              */
/* hintPulse: flash switch pulses while OFF; once ON the shutter       */
/* pulses.                                                             */
/* KEY LAYOUT: photo slot center (450,96) w 19%; camera center (715,   */
/* 345) w 27% viewBox 220x160 — flash pill over slot (24,44,52,30),   */
/* shutter over ring (184,118) r 24; beam polygon (640,320)-(330,120)  */
/* -(380,230).                                                         */
/* DIFFERS from sequence levels: a 2-control ORDER gate — no photo is  */
/* ever usable until the toggle is flipped first.                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.5)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

type PhotoStage = "empty" | "dark" | "clear";

function CluePhotoArt({ clear }: { clear: boolean }) {
  return (
    <svg viewBox="0 0 120 76" className="block h-full w-full" aria-hidden>
      <rect x="0" y="0" width="120" height="76" fill={clear ? "#FBF3DF" : "#10162E"} />
      {clear ? (
        <g>
          {/* magnifying glass */}
          <circle cx="36" cy="30" r="17" fill="#A9D3E8" opacity="0.85" stroke="#4E342E" strokeWidth="3.5" />
          <circle cx="31" cy="25" r="5" fill="#E1F5FE" opacity="0.9" />
          <rect x="46" y="42" width="7" height="20" rx="3.5" fill="#8D6E63" stroke="#5D4037" strokeWidth="2" transform="rotate(40 49 52)" />
          {/* footprints trail */}
          <ellipse cx="70" cy="56" rx="6" ry="9" fill="#8D6E63" />
          <ellipse cx="86" cy="62" rx="6" ry="9" fill="#A1887F" />
          <ellipse cx="102" cy="56" rx="6" ry="9" fill="#8D6E63" />
          <circle cx="72" cy="44" r="2" fill="#8D6E63" />
          <circle cx="88" cy="50" r="2" fill="#A1887F" />
          <circle cx="104" cy="44" r="2" fill="#8D6E63" />
          {/* sparkle */}
          <path d="M 96 12 L 98 18 L 104 18.5 L 99.5 22.5 L 101 28.5 L 96 25 L 91 28.5 L 92.5 22.5 L 88 18.5 L 94 18 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.2" />
        </g>
      ) : (
        <g>
          <circle cx="60" cy="38" r="24" fill="#151C36" />
          <circle cx="60" cy="38" r="24" fill="none" stroke="#1B2444" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

export default function Level438({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [flashOn, setFlashOn] = useState(() => solved);
  const [photoStage, setPhotoStage] = useState<PhotoStage>(() => (solved ? "clear" : "empty"));
  const [ejectKey, setEjectKey] = useState(0);
  const [flashBlink, setFlashBlink] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function toggleFlash() {
    if (solved || celebrate) return;
    const nv = !flashOn;
    setFlashOn(nv);
    sfx.click();
    if (nv) timers.current.push(window.setTimeout(() => sfx.tick(), 140));
  }

  function pressShutter() {
    if (solved || celebrate) return;
    if (!flashOn) {
      setPhotoStage("dark");
      setEjectKey((k) => k + 1);
      wrong({
        fa: "تاریک است! فلاش را روشن کن.",
        en: "Too dark! Turn on the flash.",
      });
      return;
    }
    /* correct order: flash was ON first */
    sfx.pop();
    sfx.whoosh();
    setFlashBlink(true);
    timers.current.push(window.setTimeout(() => setFlashBlink(false), 250));
    setPhotoStage("clear");
    setEjectKey((k) => k + 1);
    onProgress(0.5);
    timers.current.push(
      window.setTimeout(() => {
        onProgress(1);
        setCelebrate(true);
        sfx.sparkle();
        sfx.chime();
      }, 1050)
    );
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1250));
    timers.current.push(window.setTimeout(() => onSolved(), 2450));
  }

  const frozen = solved || celebrate;
  const hlFlash = hintPulse > 0 && !frozen && !flashOn;
  const hlShutter = hintPulse > 0 && !frozen && flashOn;

  return (
    <Scene bg="#0B1026">
      <style>{`
        @keyframes l438-eject { from { transform: translateY(-104%); } to { transform: translateY(0); } }
        @keyframes l438-flash { 0% { opacity: 0; } 35% { opacity: .92; } 100% { opacity: 0; } }
        @keyframes l438-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l438-beam { 0%,100% { opacity: .16; } 50% { opacity: .3; } }
      `}</style>

      {/* dark room panel with faint furniture */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#0D1326" stroke="#1E2A4A" strokeWidth="8" />
          {/* faint table + chair */}
          <g stroke="#232C4A" strokeWidth="4" fill="#101830">
            <rect x="120" y="300" width="200" height="16" rx="6" />
            <line x1="140" y1="316" x2="140" y2="384" />
            <line x1="300" y1="316" x2="300" y2="384" />
            <rect x="52" y="322" width="46" height="60" rx="8" />
            {/* faint shelf + books */}
            <rect x="520" y="150" width="240" height="12" rx="5" />
            <rect x="540" y="112" width="16" height="38" rx="3" />
            <rect x="560" y="118" width="14" height="32" rx="3" />
            <rect x="578" y="110" width="18" height="40" rx="3" />
            {/* faint rug */}
            <ellipse cx="300" cy="416" rx="130" ry="24" />
          </g>
          {/* warm light beam when flash is on */}
          <polygon points="640,320 330,120 380,230" fill="#FFE78D" style={{ opacity: flashOn ? 0.22 : 0, transition: "opacity .4s", animation: flashOn ? "l438-beam 1.6s ease-in-out infinite" : undefined }} />
          <polygon points="640,320 420,140 470,230" fill="#FFF6C9" style={{ opacity: flashOn ? 0.14 : 0, transition: "opacity .4s" }} />
        </svg>
      </div>

      {/* instant-photo slot (top center) */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(96)}%`, width: "19%", minWidth: 132, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <div style={{ background: "#F5EFE0", border: "3px solid #C9B896", borderRadius: 12, padding: "7px 7px 0", boxShadow: "0 4px 10px rgba(0,0,0,.4)" }}>
          <div style={{ overflow: "hidden", borderRadius: 7, background: "#0A0F1E", aspectRatio: "120 / 76" }}>
            {photoStage !== "empty" && (
              <div key={ejectKey} style={{ width: "100%", height: "100%", animation: "l438-eject 1s cubic-bezier(.3,.9,.4,1) both" }}>
                <CluePhotoArt clear={photoStage === "clear"} />
              </div>
            )}
          </div>
          <div style={{ height: 20 }} />
        </div>
      </div>

      {/* the camera (bottom right) */}
      <div className="absolute" style={{ left: `${pctX(715)}%`, top: `${pctY(345)}%`, width: "27%", minWidth: 190, aspectRatio: "220 / 160", transform: "translate(-50%, -50%)", zIndex: 14 }}>
        <svg viewBox="0 0 220 160" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* flash housing hump */}
          <rect x="66" y="10" width="92" height="30" rx="10" fill="#EC7FA4" stroke="#AD4B72" strokeWidth="3" />
          <rect x="76" y="16" width="72" height="18" rx="6" fill="#FFF3C9" stroke="#C9A227" strokeWidth="2" />
          {/* body */}
          <rect x="12" y="36" width="196" height="112" rx="20" fill="#F48FB1" stroke="#AD4B72" strokeWidth="3.5" />
          {/* flash slot base (behind the toggle pill) */}
          <rect x="22" y="42" width="56" height="32" rx="16" fill="#4E342E" stroke="#3E2723" strokeWidth="2" />
          {/* lens */}
          <circle cx="108" cy="98" r="36" fill="#FFFDF5" stroke="#4E342E" strokeWidth="4" />
          <circle cx="108" cy="98" r="26" fill="#A9D3E8" stroke="#5E7E8E" strokeWidth="3" />
          <circle cx="98" cy="88" r="8" fill="#DCF1FA" />
          {/* viewfinder */}
          <rect x="164" y="48" width="26" height="18" rx="5" fill="#FFFDF5" stroke="#4E342E" strokeWidth="2.5" />
          <circle cx="177" cy="57" r="3" fill="#E57373" />
          {/* shutter ring base */}
          <circle cx="184" cy="118" r="25" fill="#C9A227" stroke="#A8871F" strokeWidth="2" />
          {/* strap */}
          <path d="M 20 148 Q 8 156 14 160" fill="none" stroke="#AD4B72" strokeWidth="5" strokeLinecap="round" />
        </svg>

        {/* flash switch (HTML toggle) */}
        <button
          type="button"
          aria-label={fa ? "کلید فلاش" : "flash switch"}
          aria-pressed={flashOn}
          onClick={toggleFlash}
          disabled={frozen}
          className="absolute flex items-center border-0 bg-transparent p-0"
          style={{ left: "11%", top: "27%", width: "24%", height: "19%", cursor: frozen ? "default" : "pointer", zIndex: 2 }}
        >
          <span
            className="relative block h-full w-full rounded-full transition-colors duration-200"
            style={{
              background: flashOn ? "#7CB56B" : "#E57373",
              border: "2.5px solid",
              borderColor: flashOn ? "#5E9150" : "#C62828",
              boxShadow: "0 2px 4px rgba(0,0,0,.35)",
              animation: hlFlash ? `l438-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <span
              className="absolute rounded-full bg-white"
              style={{
                width: "42%",
                height: "74%",
                top: "13%",
                left: flashOn ? "52%" : "6%",
                transition: "left .2s ease",
                boxShadow: "0 1px 2px rgba(0,0,0,.3)",
              }}
            />
          </span>
        </button>

        {/* shutter button */}
        <button
          type="button"
          aria-label={fa ? "دکمهٔ عکس گرفتن" : "shutter button"}
          onClick={pressShutter}
          disabled={frozen}
          className="absolute rounded-full border-0"
          style={{
            left: "83.5%",
            top: "73.5%",
            width: "22%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            background: "#FFD154",
            border: "3px solid #C9A227",
            boxShadow: "0 3px 6px rgba(0,0,0,.35), inset 0 -3px 0 rgba(0,0,0,.12)",
            cursor: frozen ? "default" : "pointer",
            zIndex: 2,
            animation: hlShutter ? `l438-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        />
      </div>

      {/* white flash overlay */}
      {flashBlink && <div className="pointer-events-none absolute inset-0 z-40" style={{ background: "#FFFDF2", animation: "l438-flash .25s ease-out both" }} aria-hidden />}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "26%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9D4F2]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {celebrate
            ? fa
              ? "از تاریکی، سرنخ بیرون آمد! 🔍"
              : "The clue came out of the darkness! 🔍"
            : flashOn
              ? fa
                ? "فلاش روشن شد! حالا دکمهٔ شاتر را بزن."
                : "Flash is on! Now press the shutter."
              : fa
                ? "اتاق تاریک است؛ اول فلاش را روشن کن، بعد عکس بگیر."
                : "The room is dark; turn the flash on first, then take the photo."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عکس واضح شد! 📸✨" : "The photo is clear! 📸✨"}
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
