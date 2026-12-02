"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 329 — The Fingerprint Lock. DOCX: درِ پایگاه فضایی با اثر     */
/* انگشت باز می‌شود. / انگشت فضانورد را روی حسگر قرار بده. (لمس) Drag  */
/* the floating glove onto the scanner pad and KEEP holding still: a   */
/* scan line sweeps the whorl while a progress ring fills (~1.6s).     */
/* Releasing early or sliding off the pad breaks the scan = mistake    */
/* and the hand flies back. At 100% the door panels part → win.        */
/* Differs from L12/L15/L121 (static hold buttons), L272 (hold+tap     */
/* elevator) and L320's freeze hold: the held OBJECT is a draggable    */
/* that must stay engaged and motionless on a target pad.              */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const PAD = { x: 430, y: 250, w: 104, h: 128 };
const HAND_HOME = { x: 170, y: 300 };
const SCAN_MS = 1600;

export default function Level329({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [hand, setHand] = useState(HAND_HOME);
  const [engaged, setEngaged] = useState(false);
  const [scan, setScan] = useState(0);
  const [badFlash, setBadFlash] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const scanRef = useRef(0);
  const engagedRef = useRef(false);
  const intervalRef = useRef<number | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const stopScan = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => () => {
    stopScan();
    timers.current.forEach(clearTimeout);
  }, []);

  const breakScan = () => {
    stopScan();
    engagedRef.current = false;
    setEngaged(false);
    scanRef.current = 0;
    setScan(0);
    setHand(HAND_HOME);
    sfx.fail();
    onMistake({
      fa: "دستت را برداشتی! انگشت را روی حسگر نگه دار.",
      en: "You let go! Keep the finger pressed on the sensor.",
    });
    setBadFlash(true);
    timers.current.push(setTimeout(() => setBadFlash(false), 460));
  };

  const beginScan = () => {
    stopScan();
    intervalRef.current = window.setInterval(() => {
      if (doneRef.current) return stopScan();
      scanRef.current = Math.min(1, scanRef.current + 50 / SCAN_MS);
      setScan(scanRef.current);
      onProgress(Math.min(0.95, scanRef.current));
      if (scanRef.current >= 1) {
        stopScan();
        doneRef.current = true;
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.sparkle(), 350));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 1700)
        );
      }
    }, 50);
  };

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - hand.x, p.y - hand.y) > 78) return;
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (solved || doneRef.current || !fieldRef.current) return;
    const rect = fieldRef.current.getBoundingClientRect();
    const p = { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
    if (engagedRef.current) {
      // must stay still: leaving the pad breaks the scan
      if (
        p.x < PAD.x - 30 || p.x > PAD.x + PAD.w + 30 ||
        p.y < PAD.y - 30 || p.y > PAD.y + PAD.h + 30
      ) {
        breakScan();
      }
      return;
    }
    setHand(p);
    // engage the moment the hand is dragged onto the pad
    if (p.x > PAD.x - 16 && p.x < PAD.x + PAD.w + 16 && p.y > PAD.y - 16 && p.y < PAD.y + PAD.h + 16) {
      engagedRef.current = true;
      setEngaged(true);
      setHand({ x: PAD.x + PAD.w / 2, y: PAD.y + PAD.h / 2 });
      sfx.pop();
      beginScan();
    }
  };

  const onUp = () => {
    if (solved || doneRef.current) return;
    if (engagedRef.current) {
      breakScan();
      return;
    }
    sfx.whoosh();
    setHand(HAND_HOME);
  };

  const hlHand = hintPulse > 0 && !solved && !done && !engaged;

  return (
    <Scene bg="linear-gradient(180deg,#101820 0%,#1D3038 55%,#12242C 100%)">
      {/* stars */}
      {[
        { l: "5%", t: "7%" }, { l: "20%", t: "5%" }, { l: "38%", t: "9%" }, { l: "86%", t: "8%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "12%", touchAction: "none", cursor: engaged ? "not-allowed" : "grab" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* door frame */}
          <rect x="620" y="120" width="220" height="330" rx="22" fill="#2E3A44" stroke="#45505E" strokeWidth="8" />
          {/* sliding panels */}
          <g style={{ transform: done ? "translateX(-105px)" : "translateX(0)", transition: "transform 1s ease-in-out" }}>
            <rect x="628" y="130" width="102" height="310" rx="14" fill="#4E6E8E" stroke="#3A5468" strokeWidth="5" />
            <circle cx="679" cy="230" r="26" fill="#3A5468" />
            <circle cx="679" cy="230" r="12" fill="#B3E5FC" opacity="0.8" />
          </g>
          <g style={{ transform: done ? "translateX(105px)" : "translateX(0)", transition: "transform 1s ease-in-out" }}>
            <rect x="730" y="130" width="102" height="310" rx="14" fill="#4E6E8E" stroke="#3A5468" strokeWidth="5" />
            <circle cx="781" cy="230" r="26" fill="#3A5468" />
            <circle cx="781" cy="230" r="12" fill="#B3E5FC" opacity="0.8" />
          </g>
          {done && (
            <text x="730" y="300" textAnchor="middle" fontSize="34" fontWeight="900" fill="#7FCB8F" style={{ animation: "pop-in .5s ease both" }}>
              ✓
            </text>
          )}

          {/* scanner pad */}
          <g>
            <rect x={PAD.x - 12} y={PAD.y - 12} width={PAD.w + 24} height={PAD.h + 24} rx="18" fill="#182228" stroke="#37474F" strokeWidth="5" />
            <rect x={PAD.x} y={PAD.y} width={PAD.w} height={PAD.h} rx="12" fill={engaged ? "#12242C" : "#0E161C"} stroke={engaged ? "#7FCB8F" : "#546E7A"} strokeWidth="5" style={{ animation: engaged ? "breathe 1s ease-in-out infinite" : undefined }} />
            {/* fingerprint whorl */}
            <g transform={`translate(${PAD.x + PAD.w / 2} ${PAD.y + PAD.h / 2})`} opacity="0.9">
              {[16, 26, 36].map((r, i) => (
                <path key={i} d={`M -${r} 0 a ${r} ${r * 0.62} 0 1 1 ${r * 2} 0 a ${r} ${r * 0.62} 0 1 1 -${r * 2} 0`} fill="none" stroke="#5E8E9E" strokeWidth="4" strokeLinecap="round" strokeDasharray={engaged ? `${(scan * (r * 3.5)).toFixed(0)} 400` : undefined} />
              ))}
              <path d="M -6 0 q 6 -8 12 0" fill="none" stroke="#5E8E9E" strokeWidth="4" strokeLinecap="round" />
            </g>
            {/* scan line */}
            {engaged && !done && (
              <rect x={PAD.x} y={PAD.y + scan * PAD.h - 3} width={PAD.w} height="6" rx="3" fill="#FFD154" opacity="0.95" />
            )}
            {/* progress ring */}
            <circle cx={PAD.x + PAD.w / 2} cy={PAD.y - 34} r="20" fill="none" stroke="#37474F" strokeWidth="6" />
            <circle
              cx={PAD.x + PAD.w / 2} cy={PAD.y - 34} r="20" fill="none" stroke="#7FCB8F" strokeWidth="7" strokeLinecap="round"
              strokeDasharray={`${scan * 126} 126`}
              transform={`rotate(-90 ${PAD.x + PAD.w / 2} ${PAD.y - 34})`}
            />
            <text x={PAD.x + PAD.w / 2} y={PAD.y + PAD.h + 44} textAnchor="middle" fontSize="17" fontWeight="900" fill="#B0BEC5">
              {fa ? "حسگر" : "SENSOR"}
            </text>
          </g>

          {/* floating hand */}
          <g
            style={{
              transform: `translate(${hand.x}px, ${hand.y}px)`,
              transition: engaged ? "transform .18s ease" : "none",
              filter: hlHand ? "drop-shadow(0 0 14px #FFD154)" : engaged ? "drop-shadow(0 0 10px #7FCB8F)" : undefined,
            }}
          >
            {/* glove */}
            <path d="M -34 30 Q -44 -6 -20 -20 Q -14 -40 2 -38 Q 12 -52 28 -40 Q 44 -44 46 -26 Q 62 -18 54 4 Q 50 26 28 34 Q -8 44 -34 30 Z" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="5" />
            <circle cx="-8" cy="-14" r="7" fill="#B0BEC5" />
            <circle cx="12" cy="-18" r="7" fill="#B0BEC5" />
            <circle cx="30" cy="-14" r="7" fill="#B0BEC5" />
            <rect x="-26" y="20" width="52" height="18" rx="8" fill="#FFB74D" stroke="#C9A227" strokeWidth="4" />
          </g>

          {badFlash && <rect x="0" y="0" width={VW} height={VH} fill="#EF5350" opacity="0.18" />}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "درِ پایگاه باز شد!" : "The base door is open!"
            : engaged
              ? fa ? "بی‌حرکت نگه دار…" : "Hold it still…"
              : fa ? "دست فضانورد را روی حسگر بگذار و رها نکن." : "Drag the hand onto the sensor and keep holding."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "اثر انگشت تأیید شد!" : "Fingerprint accepted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
