"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 279 — The Tower Photo. DOCX: عکاس می‌خواهد از برج عکس بگیرد /   */
/* موانع جلوی دوربین را کنار بزن و زاویه دوربین را تنظیم کن. (Drag)     */
/* Two obstacles block the sight line: a hanging branch (drag it back  */
/* onto the left tree) and a trash can (drag it onto the right hedge). */
/* Then drag the camera head vertically to tilt it; on release the     */
/* angle snaps to 10° notches. At exactly 60° the sight line locks on  */
/* the tower → flash → polaroid pops out → win. Releasing an aligned   */
/* camera while obstacles remain = mistake (view still blocked).       */
/* Differs from L263 (clear + deliver) and L267 (unload): clearing     */
/* feeds a precision-aim mechanic with a snapping gauge.               */
/* ------------------------------------------------------------------ */

const AIM_TARGET = 60;
const TOL = 0; /* snapping makes it exact */

export default function Level279({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [branchCleared, setBranchCleared] = useState(false);
  const [canCleared, setCanCleared] = useState(false);
  const [angle, setAngle] = useState(0);
  const [aligned, setAligned] = useState(false);
  const [flash, setFlash] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [done, setDone] = useState(false);
  const branchRef = useRef<HTMLDivElement | null>(null);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const canRef = useRef<HTMLDivElement | null>(null);
  const hedgeRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const startRef = useRef({ y: 0, a: 0 });
  const aimingRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const clearedBoth = branchCleared && canCleared;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  };

  const dragBranch = useDragMove((d, api) => {
    if (branchCleared || doneRef.current) return;
    if (overElement(branchRef, treeRef, 40)) {
      api.reset();
      setBranchCleared(true);
      sfx.pop();
      onProgress(0.3);
    } else {
      api.reset();
    }
  });

  const dragCan = useDragMove((d, api) => {
    if (canCleared || doneRef.current) return;
    if (overElement(canRef, hedgeRef, 40)) {
      api.reset();
      setCanCleared(true);
      sfx.pop();
      onProgress(0.55);
    } else {
      api.reset();
    }
  });

  const aimStart = (e: React.PointerEvent) => {
    if (solved || doneRef.current || aligned) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    aimingRef.current = true;
    startRef.current = { y: e.clientY, a: angleRef.current };
    sfx.tick();
  };
  const aimMove = (e: React.PointerEvent) => {
    if (!aimingRef.current || doneRef.current || aligned) return;
    const a = Math.max(-10, Math.min(95, startRef.current.a + (startRef.current.y - e.clientY) * 0.35));
    angleRef.current = a;
    setAngle(a);
  };
  const aimEnd = () => {
    if (!aimingRef.current || doneRef.current || aligned) return;
    aimingRef.current = false;
    const snapped = Math.max(0, Math.min(90, Math.round(angleRef.current / 10) * 10));
    angleRef.current = snapped;
    setAngle(snapped);
    sfx.click();
    if (Math.abs(snapped - AIM_TARGET) <= TOL) {
      if (!clearedBoth) {
        sfx.fail();
        onMistake({
          fa: "دید دوربین هنوز بسته است؛ اول موانع را کنار بگذار.",
          en: "The camera view is still blocked; clear the obstacles first.",
        });
        return;
      }
      setAligned(true);
      sfx.unlock();
      onProgress(0.9);
      timers.current.push(
        setTimeout(() => {
          setFlash(true);
          sfx.sparkle();
        }, 500)
      );
      timers.current.push(
        setTimeout(() => {
          setPhoto(true);
          sfx.cheer();
          timers.current.push(setTimeout(finish, 1500));
        }, 1000)
      );
    }
  };

  const hlBranch = hintPulse > 0 && !solved && !branchCleared;
  const hlCan = hintPulse > 0 && !solved && branchCleared && !canCleared;
  const hlCam = hintPulse > 0 && !solved && clearedBoth && !aligned;

  /* sight line geometry (percent coordinates) */
  const camX = 24, camY = 74;
  const towerX = 84, towerY = 26;
  const rad = (angle * Math.PI) / 180;
  const sightLen = 58;
  const sx = camX + Math.cos(-rad) * sightLen * 0.9;
  const sy = camY - Math.sin(rad) * sightLen;

  return (
    <Scene bg="linear-gradient(180deg,#FFE3B3 0%,#FFF3DC 45%,#CFE8B8 100%)">
      {/* left tree + branch anchor */}
      <div ref={treeRef} className="absolute" style={{ left: "1%", top: "16%", width: "18%", height: "62%" }} aria-hidden>
        <svg viewBox="0 0 100 220" className="block h-full w-full">
          <rect x="42" y="60" width="16" height="150" rx="7" fill="#8C5A2B" stroke="#5D3A17" strokeWidth="4" />
          <circle cx="50" cy="44" r="38" fill="#66BB6A" stroke="#388E3C" strokeWidth="5" />
          <circle cx="24" cy="66" r="22" fill="#81C784" stroke="#388E3C" strokeWidth="4" />
          <circle cx="76" cy="66" r="22" fill="#81C784" stroke="#388E3C" strokeWidth="4" />
        </svg>
      </div>
      {/* right hedge */}
      <div ref={hedgeRef} className="absolute" style={{ right: "2%", top: "58%", width: "24%", height: "26%" }} aria-hidden>
        <svg viewBox="0 0 120 70" className="block h-full w-full">
          <ellipse cx="60" cy="40" rx="56" ry="26" fill="#4CAF50" stroke="#2E7D32" strokeWidth="5" />
          <circle cx="38" cy="30" r="4" fill="#FFD154" />
          <circle cx="70" cy="44" r="4" fill="#FFD154" />
          <circle cx="90" cy="32" r="4" fill="#FFD154" />
        </svg>
      </div>

      {/* tower */}
      <div className="absolute" style={{ left: "70%", top: "5%", width: "26%" }} aria-hidden>
        <svg viewBox="0 0 120 260" className="block w-full">
          <rect x="30" y="60" width="60" height="195" rx="8" fill="#E8C89A" stroke="#8C5A2B" strokeWidth="5" />
          <polygon points="22,64 60,10 98,64" fill="#D95F43" stroke="#8C3A22" strokeWidth="5" />
          <line x1="60" y1="12" x2="60" y2="0" stroke="#8C3A22" strokeWidth="5" />
          <circle cx="60" cy="4" r="5" fill="#FFD154" stroke="#8C3A22" strokeWidth="2.5" />
          {[90, 130, 170].map((y) => (
            <g key={y}>
              <rect x="42" y={y} width="16" height="20" rx="4" fill="#FFF7E8" stroke="#8C5A2B" strokeWidth="3" />
              <rect x="64" y={y} width="16" height="20" rx="4" fill="#FFF7E8" stroke="#8C5A2B" strokeWidth="3" />
            </g>
          ))}
        </svg>
      </div>

      {/* sight line */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <line x1={camX} y1={camY} x2={sx} y2={sy} stroke={aligned ? "#4CAF50" : clearedBoth ? "#FFB300" : "#90A4AE"} strokeWidth="0.8" strokeDasharray="2.4 2.2" opacity={0.85} />
        {clearedBoth && !aligned && (
          <circle cx={towerX} cy={towerY} r="3.4" fill="none" stroke="#FFB300" strokeWidth="0.8" strokeDasharray="1.6 1.4" />
        )}
      </svg>

      {/* branch obstacle */}
      {!branchCleared && (
        <div
          ref={branchRef}
          {...dragBranch.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "34%",
            top: "26%",
            width: "22%",
            touchAction: "none",
            transform: `translate(${dragBranch.x}px, ${dragBranch.y}px)`,
            filter: hlBranch ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 120 56" className="block w-full">
            <path d="M4 14 q40 -12 74 6 q20 10 38 4" fill="none" stroke="#8C5A2B" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="52" cy="12" rx="13" ry="7" fill="#66BB6A" stroke="#388E3C" strokeWidth="3" />
            <ellipse cx="86" cy="22" rx="11" ry="6" fill="#81C784" stroke="#388E3C" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* trash can obstacle */}
      {!canCleared && (
        <div
          ref={canRef}
          {...dragCan.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "46%",
            top: "62%",
            width: "12%",
            touchAction: "none",
            transform: `translate(${dragCan.x}px, ${dragCan.y}px)`,
            filter: hlCan ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 70 90" className="block w-full">
            <ellipse cx="35" cy="14" rx="26" ry="8" fill="#B0BEC5" stroke="#546E7A" strokeWidth="3.5" />
            <path d="M14 20 h42 l-4 58 q-1 8 -9 8 h-16 q-8 0 -9 -8 z" fill="#78909C" stroke="#37474F" strokeWidth="4" />
            <line x1="24" y1="32" x2="24" y2="74" stroke="#546E7A" strokeWidth="3" />
            <line x1="35" y1="32" x2="35" y2="78" stroke="#546E7A" strokeWidth="3" />
            <line x1="46" y1="32" x2="46" y2="74" stroke="#546E7A" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* photographer + tripod camera (aim by dragging head) */}
      <div
        className="absolute cursor-grab touch-none"
        style={{ left: "14%", top: "56%", width: "24%", touchAction: "none", filter: hlCam ? "drop-shadow(0 0 12px #FFD154)" : undefined, zIndex: 7 }}
        onPointerDown={aimStart}
        onPointerMove={aimMove}
        onPointerUp={aimEnd}
        onPointerCancel={aimEnd}
        role="application"
        aria-label={fa ? "دوربین عکاس" : "photographer's camera"}
      >
        <svg viewBox="0 0 140 160" className="block w-full">
          {/* photographer */}
          <circle cx="26" cy="106" r="12" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="23" cy="106" r="1.8" fill="#3B2E5A" />
          <rect x="14" y="118" width="24" height="26" rx="8" fill="#D95F43" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M38 122 l10 10" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
          {/* tripod */}
          <line x1="86" y1="70" x2="62" y2="150" stroke="#5D3A17" strokeWidth="5" strokeLinecap="round" />
          <line x1="86" y1="70" x2="110" y2="150" stroke="#5D3A17" strokeWidth="5" strokeLinecap="round" />
          <line x1="86" y1="70" x2="86" y2="150" stroke="#5D3A17" strokeWidth="5" strokeLinecap="round" />
          {/* camera head rotates with angle around pivot (86,64) */}
          <g transform={`rotate(${-angle} 86 64)`}>
            <rect x="62" y="48" width="52" height="30" rx="8" fill="#546E7A" stroke="#263238" strokeWidth="4" />
            <rect x="110" y="54" width="20" height="16" rx="5" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
            <circle cx="132" cy="62" r="8" fill="#90A4AE" stroke="#263238" strokeWidth="3" />
            <circle cx="70" cy="56" r="4" fill="#FFD154" />
            {/* lens bulge showing aim */}
            <circle cx="120" cy="62" r="10" fill="#607D8B" stroke="#263238" strokeWidth="3" />
          </g>
          {/* pivot */}
          <circle cx="86" cy="64" r="7" fill="#37474F" />
        </svg>
        {/* angle gauge */}
        <div className="absolute" style={{ left: "6%", top: "-16%", width: "88%" }} aria-hidden>
          <div className="h-3 w-full rounded-full" style={{ background: "#E0D5BC", border: "2px solid #8C7B5A" }}>
            <div className="h-full rounded-full" style={{ width: `${(angle / 90) * 100}%`, background: aligned ? "#4CAF50" : "#FFB300", transition: "width .15s" }} />
          </div>
          <div className="mt-0.5 text-center text-[10px] font-black" style={{ color: "#6B4A1F" }}>
            {fa ? `زاویه: ${angle}°` : `Angle: ${angle}°`}
          </div>
        </div>
      </div>

      {/* flash overlay */}
      {flash && <div className="pointer-events-none absolute inset-0 z-30" style={{ background: "#fff", animation: "pop-in .25s ease both", opacity: 0.85 }} aria-hidden />}

      {/* polaroid photo */}
      {photo && (
        <div className="pointer-events-none absolute z-40" style={{ left: "38%", top: "18%", width: "22%", animation: "pop-in .5s ease both" }} aria-hidden>
          <div className="rounded-md p-1.5 pb-5" style={{ background: "#fff", border: "3px solid #B7A98C", transform: "rotate(-6deg)", boxShadow: "0 6px 14px rgba(60,40,10,.25)" }}>
            <svg viewBox="0 0 100 110" className="block w-full">
              <rect x="0" y="0" width="100" height="110" fill="#FFE9C7" />
              <rect x="30" y="26" width="40" height="76" rx="6" fill="#E8C89A" stroke="#8C5A2B" strokeWidth="4" />
              <polygon points="24,28 50,4 76,28" fill="#D95F43" stroke="#8C3A22" strokeWidth="4" />
              <circle cx="50" cy="52" r="9" fill="#FFD154" />
              <path d="M8 96 q42 -14 84 0" stroke="#8BC34A" strokeWidth="8" fill="none" />
            </svg>
          </div>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4A32]">
          {done
            ? fa
              ? "عکس برج گرفته شد!"
              : "Tower photo captured!"
            : photo
              ? ""
              : aligned
                ? fa
                  ? "عکس گرفته شد!"
                  : "Photo taken!"
                : clearedBoth
                  ? fa
                    ? "حالا سر دوربین را بکش تا دقیقاً به سمت برج بچرخد."
                    : "Now drag the camera head to aim at the tower."
                  : fa
                    ? "شاخه را به درخت و سطل را به بوته‌ها بکش تا دید باز شود."
                    : "Drag the branch to the tree and the can to the hedge."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#546E7A", color: "#fff", border: "3px solid #263238", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چه عکسی!" : "Great shot!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#546E7A", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#263238" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
