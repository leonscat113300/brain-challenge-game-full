"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 180 — Counting the Class. DOCX: معلم می‌خواهد تعداد            */
/* دانش‌آموزان را بشمارد / دانش‌آموزان پشت نیمکت‌ها را هم حساب کن.      */
/* Three students sit in the open; five more are hidden (two heads     */
/* behind desks, one behind the door, one in the plant, one behind     */
/* the wall map). Tap every hiding spot to reveal them: the class has  */
/* 8 students in total. Tapping empty spots is a mistake.              */
/* ------------------------------------------------------------------ */

type Spot = "desk1" | "desk2" | "door" | "plant" | "map";
const SPOTS: Spot[] = ["desk1", "desk2", "door", "plant", "map"];

function StudentSvg({ shirt, hair, skin }: { shirt: string; hair: string; skin: string }) {
  return (
    <svg viewBox="0 0 60 90" className="block w-full" aria-hidden>
      <rect x="16" y="40" width="28" height="34" rx="11" fill={shirt} stroke="#3B2E5A" strokeWidth="2.8" />
      <circle cx="30" cy="24" r="14" fill={skin} stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M16 20 Q18 6 30 6 Q42 6 44 20 Q36 13 30 13 Q24 13 16 20 Z" fill={hair} />
      <circle cx="25" cy="24" r="2.2" fill="#3B2E5A" />
      <circle cx="35" cy="24" r="2.2" fill="#3B2E5A" />
      <path d="M25 30 Q30 34 35 30" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      {/* raised hand */}
      <rect x="44" y="30" width="6" height="20" rx="3" fill={skin} stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-14 44 30)" />
    </svg>
  );
}

/** tiny visible clues for each hiding spot (what gives them away) */
function Clue({ spot, found }: { spot: Spot; found: boolean }) {
  if (found) return null;
  if (spot === "desk1" || spot === "desk2") {
    return (
      <svg viewBox="0 0 40 24" className="absolute" style={{ left: "18%", top: "-30%", width: "44%" }} aria-hidden>
        <path d="M8 22 Q8 6 20 6 Q32 6 32 22 Z" fill={spot === "desk1" ? "#4A2E88" : "#8C5A2B"} stroke="#3B2E5A" strokeWidth="2.4" />
        <circle cx="15" cy="14" r="1.6" fill="#3B2E5A" />
        <circle cx="25" cy="14" r="1.6" fill="#3B2E5A" />
      </svg>
    );
  }
  if (spot === "door") {
    return (
      <svg viewBox="0 0 30 20" className="absolute" style={{ left: "20%", bottom: "-14%", width: "50%" }} aria-hidden>
        <rect x="6" y="2" width="9" height="16" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" />
        <rect x="17" y="4" width="8" height="14" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" />
      </svg>
    );
  }
  if (spot === "plant") {
    return (
      <svg viewBox="0 0 34 26" className="absolute" style={{ left: "24%", top: "-22%", width: "44%" }} aria-hidden>
        <circle cx="17" cy="14" r="8" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.4" />
        <circle cx="14" cy="13" r="1.5" fill="#3B2E5A" />
        <circle cx="20" cy="13" r="1.5" fill="#3B2E5A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 34 26" className="absolute" style={{ left: "24%", bottom: "-16%", width: "44%" }} aria-hidden>
      <circle cx="17" cy="13" r="8" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="14" cy="12" r="1.5" fill="#3B2E5A" />
      <circle cx="20" cy="12" r="1.5" fill="#3B2E5A" />
    </svg>
  );
}

interface DeskRowProps {
  left: string;
  /** hiding spot behind this desk, or null for an empty decoy desk */
  spot: Spot | null;
  found: boolean;
  solved: boolean;
  hint: boolean;
  decoy: boolean;
  onTap: () => void;
  onDecoy: () => void;
  shake: boolean;
  fa: boolean;
}

/** a classroom desk; some desks hide a peeking student */
function DeskRow({ left, spot, found, solved, hint, decoy, onTap, onDecoy, shake, fa }: DeskRowProps) {
  const showHead = spot !== null && !found;
  return (
    <div className="absolute" style={{ left, bottom: "26%", width: "20%" }}>
      {spot !== null && found && (
        <div className="absolute z-20" style={{ left: "10%", bottom: "88%", width: "74%", animation: "pop-in .4s ease both" }}>
          <div className="relative">
            <StudentSvg shirt={spot === "desk1" ? "#FF8C42" : "#4CAF50"} hair={spot === "desk1" ? "#4A2E88" : "#8C5A2B"} skin="#FFD9B3" />
            <span className="absolute -top-1 right-full whitespace-nowrap rounded-full border-2 border-[#3B2E5A] bg-white px-1.5 text-[9px] font-black text-[#3B2E5A]">
              {fa ? "حضور دارم!" : "Here!"}
            </span>
          </div>
        </div>
      )}
      {showHead ? (
        <button
          aria-label={fa ? "سرِ پشت نیمکت" : "head behind the desk"}
          onClick={onTap}
          disabled={solved}
          className="relative block w-full cursor-pointer"
          style={{ filter: hint ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
        >
          <Clue spot={spot} found={false} />
          <svg viewBox="0 0 40 24" className="block w-full" aria-hidden>
            <path d="M8 22 Q8 4 20 4 Q32 4 32 22 Z" fill={spot === "desk1" ? "#4A2E88" : "#8C5A2B"} stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="15" cy="14" r="1.8" fill="#3B2E5A" />
            <circle cx="25" cy="14" r="1.8" fill="#3B2E5A" />
          </svg>
        </button>
      ) : (
        <button onClick={onDecoy} disabled={solved} className="block w-full" aria-label={fa ? "نیمکت" : "desk"}>
          <svg viewBox="0 0 90 66" className="block w-full" style={{ animation: shake ? "shake-hard .4s ease-in-out" : undefined }} aria-hidden>
            <rect x="4" y="18" width="82" height="12" rx="6" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="10" y="30" width="8" height="30" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="72" y="30" width="8" height="30" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="24" y="34" width="42" height="14" rx="5" fill="#B57748" stroke="#3B2E5A" strokeWidth="2.6" />
          </svg>
        </button>
      )}
    </div>
  );
}

export default function Level180({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<Spot[]>([]);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState<string | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";
  const total = 8;

  const reveal = (spot: Spot) => {
    if (solved || doneRef.current || found.includes(spot)) return;
    const next = [...found, spot];
    setFound(next);
    sfx.unlock();
    onProgress((3 + next.length) / total);
    if (next.length === SPOTS.length) {
      timers.current.push(setTimeout(() => sfx.sparkle(), 450));
      timers.current.push(setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1500)
      );
    }
  };

  const wrongTap = (id: string) => {
    if (solved || doneRef.current) return;
    sfx.pop();
    setShake(id);
    timers.current.push(setTimeout(() => setShake(null), 450));
    onMistake(fa ? { fa: "اینجا کسی نیست!", en: "Nobody is hiding here!" } : undefined);
  };

  const count = 3 + found.length;
  const allFound = found.length === SPOTS.length;

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* attendance counter */}
      <div className="absolute card-chunky z-30 flex items-center gap-2 bg-white px-3 py-1.5" style={{ left: "50%", top: "3%", transform: "translateX(-50%)" }}>
        <span className="text-xs font-black text-[#3B2E5A]">{fa ? "حضور:" : "Present:"}</span>
        <span className="text-base font-black text-[#4CAF50]" dir="ltr">
          {num(count, lang)}/{num(total, lang)}
        </span>
      </div>

      {/* wall map (right) — one student hides behind it */}
      <div className="absolute" style={{ right: "4%", top: "10%", width: "24%" }}>
        <button
          onClick={() => (found.includes("map") ? undefined : reveal("map"))}
          disabled={solved || found.includes("map")}
          className="relative block w-full cursor-pointer"
          style={{ filter: hintPulse > 0 && !solved && !found.includes("map") ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          aria-label={fa ? "نقشهٔ کلاس" : "class map"}
        >
          {!found.includes("map") && <Clue spot="map" found={false} />}
          <svg viewBox="0 0 90 110" className="block w-full" style={shake === "map" ? { animation: "shake-hard .4s ease-in-out" } : undefined} aria-hidden>
            <rect x="4" y="4" width="82" height="96" rx="8" fill={found.includes("map") ? "#D8D4E4" : "#1EC8CF"} stroke="#3B2E5A" strokeWidth="3.2" />
            {!found.includes("map") && (
              <>
                <circle cx="30" cy="34" r="12" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" />
                <path d="M46 60 q14 -18 30 -6" fill="none" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" />
                <circle cx="62" cy="78" r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
              </>
            )}
          </svg>
        </button>
        {found.includes("map") && (
          <div className="absolute z-20" style={{ right: "58%", bottom: "-6%", width: "76%", animation: "pop-in .4s ease both" }}>
            <StudentSvg shirt="#FFD154" hair="#3B2E5A" skin="#F2C094" />
          </div>
        )}
      </div>

      {/* door (left) — one student hides behind it */}
      <div className="absolute" style={{ left: "4%", top: "12%", width: "20%" }}>
        <button
          onClick={() => (found.includes("door") ? undefined : reveal("door"))}
          disabled={solved || found.includes("door")}
          className="relative block w-full cursor-pointer"
          style={{ filter: hintPulse > 0 && !solved && !found.includes("door") ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          aria-label={fa ? "در کلاس" : "classroom door"}
        >
          {!found.includes("door") && <Clue spot="door" found={false} />}
          <svg viewBox="0 0 80 130" className="block w-full" style={shake === "door" ? { animation: "shake-hard .4s ease-in-out" } : undefined} aria-hidden>
            <rect x="4" y="4" width="72" height="122" rx="10" fill={found.includes("door") ? "#D8D4E4" : "#B57748"} stroke="#3B2E5A" strokeWidth="3.2" />
            <circle cx="62" cy="66" r="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
            <rect x="14" y="18" width="24" height="30" rx="6" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="2.2" opacity="0.7" />
          </svg>
        </button>
        {found.includes("door") && (
          <div className="absolute z-20" style={{ left: "62%", bottom: "-8%", width: "72%", animation: "pop-in .4s ease both" }}>
            <StudentSvg shirt="#FF6B81" hair="#4A2E88" skin="#FFD9B3" />
          </div>
        )}
      </div>

      {/* plant pot in the middle-left — one student hides inside */}
      <div className="absolute" style={{ left: "27%", bottom: "6%", width: "15%" }}>
        <button
          onClick={() => (found.includes("plant") ? undefined : reveal("plant"))}
          disabled={solved || found.includes("plant")}
          className="relative block w-full cursor-pointer"
          style={{ filter: hintPulse > 0 && !solved && !found.includes("plant") ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          aria-label={fa ? "گلدان" : "plant pot"}
        >
          {!found.includes("plant") && <Clue spot="plant" found={false} />}
          <svg viewBox="0 0 60 100" className="block w-full" style={shake === "plant" ? { animation: "shake-hard .4s ease-in-out" } : undefined} aria-hidden>
            <path d="M30 42 Q10 30 14 10 Q30 22 30 42 Q50 30 46 10 Q30 22 30 42" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.6" />
            <path d="M30 44 q-12 6 -10 20 M30 44 q12 6 10 20 M30 44 v22" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
            <path d="M12 66 h36 l-4 30 h-28 Z" fill="#E07A5F" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </button>
        {found.includes("plant") && (
          <div className="absolute z-20" style={{ left: "14%", bottom: "80%", width: "72%", animation: "pop-in .4s ease both" }}>
            <StudentSvg shirt="#1EC8CF" hair="#8C5A2B" skin="#FFD9B3" />
          </div>
        )}
      </div>

      {/* visible students (already present) */}
      {[
        { left: "46%", shirt: "#6C4AB6", hair: "#4A2E88", skin: "#FFD9B3" },
        { left: "63%", shirt: "#FF6B81", hair: "#8C5A2B", skin: "#F2C094" },
        { left: "80%", shirt: "#4CAF50", hair: "#3B2E5A", skin: "#FFD9B3" },
      ].map((s, i) => (
        <div key={i} className="absolute" style={{ left: s.left, bottom: "26%", width: "13%" }}>
          <StudentSvg shirt={s.shirt} hair={s.hair} skin={s.skin} />
        </div>
      ))}

      {/* desks: two hide students, one is empty (decoy) */}
      <DeskRow left="47%" spot="desk1" found={found.includes("desk1")} solved={solved} hint={hintPulse > 0 && !solved} decoy={false} onTap={() => reveal("desk1")} onDecoy={() => wrongTap("desk-empty")} shake={shake === "desk"} fa={fa} />
      <DeskRow left="80%" spot={null} found={false} solved={solved} hint={false} decoy onTap={() => undefined} onDecoy={() => wrongTap("desk-empty")} shake={shake === "desk"} fa={fa} />
      <DeskRow left="63%" spot="desk2" found={found.includes("desk2")} solved={solved} hint={hintPulse > 0 && !solved} decoy={false} onTap={() => reveal("desk2")} onDecoy={() => wrongTap("desk-empty")} shake={shake === "desk"} fa={fa} />

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">
              {fa ? `همه پیدا شدند: ${num(8, lang)} دانش‌آموز!` : `Everyone found: ${num(8, lang)} students!`}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
