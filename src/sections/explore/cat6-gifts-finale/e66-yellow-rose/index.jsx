import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Droplets, CheckCircle2 } from "lucide-react";
import { E66_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function YellowRoseSvg({ stageIdx }) {
  return (
    <svg viewBox="0 0 220 230" className="mx-auto h-56 w-56">
      {/* Soil Pot */}
      <path d="M72 175 L148 175 L138 214 L82 214 Z" fill="#6d3519" stroke="#ffe066" strokeWidth="2" />
      <rect x="66" y="166" width="88" height="12" rx="6" fill="#8a4422" />

      {/* Stage 0 Seed */}
      {stageIdx === 0 && (
        <ellipse cx="110" cy="160" rx="10" ry="7" fill="#fde047" />
      )}

      {/* Stem */}
      {stageIdx >= 1 && (
        <path
          d="M110 166 Q106 128 110 86"
          fill="none"
          stroke="#4ade80"
          strokeWidth={stageIdx >= 2 ? 6 : 4}
          strokeLinecap="round"
        />
      )}

      {/* Leaves */}
      {stageIdx >= 2 && (
        <>
          <path d="M108 134 Q78 122 86 106 Q102 114 108 134 Z" fill="#22c55e" />
          <path d="M112 122 Q142 110 134 94 Q118 102 112 122 Z" fill="#22c55e" />
        </>
      )}

      {/* Stage 3 Bud */}
      {stageIdx === 3 && (
        <path d="M96 86 Q110 52 124 86 Q110 96 96 86 Z" fill="#facc15" />
      )}

      {/* Stage 4 Full Radiant Yellow Rose */}
      {stageIdx >= 4 && (
        <g>
          <circle cx="110" cy="66" r="42" fill="#fde047" opacity="0.18" />
          <circle cx="94" cy="64" r="18" fill="#facc15" />
          <circle cx="126" cy="64" r="18" fill="#facc15" />
          <circle cx="110" cy="50" r="19" fill="#fde047" />
          <circle cx="110" cy="76" r="18" fill="#eab308" />
          <circle cx="110" cy="64" r="14" fill="#fef08a" />
          <path
            d="M104 64 Q110 56 116 64 Q110 72 104 64"
            fill="none"
            stroke="#ca8a04"
            strokeWidth="2.5"
          />
          <text x="64" y="40" fontSize="18">
            ✨
          </text>
          <text x="144" y="42" fontSize="18">
            💛
          </text>
        </g>
      )}
    </svg>
  );
}

export default function E66YellowRose({ onComplete, onShowToast }) {
  const [stageIdx, setStageIdx] = useState(0);
  const [moisture, setMoisture] = useState(15);
  const [overflowMeter, setOverflowMeter] = useState(0);
  const [spilled, setSpilled] = useState(false);
  const [spillCount, setSpillCount] = useState(0);
  const [completedSent, setCompletedSent] = useState(false);

  const lastTapRef = useRef(0);

  useEffect(() => {
    const t = window.setInterval(() => {
      setOverflowMeter((mVal) => Math.max(0, mVal - 8));
    }, 280);
    return () => window.clearInterval(t);
  }, []);

  const handleWater = () => {
    if (spilled || stageIdx >= 4) return;
    triggerHaptic(14);

    const now = Date.now();
    const delta = now - lastTapRef.current;
    lastTapRef.current = now;

    // Rapid tapping increases overflow risk
    const spike = delta < 500 ? 36 : 16;
    const nextOverflow = Math.min(100, overflowMeter + spike);
    setOverflowMeter(nextOverflow);

    if (nextOverflow >= 88) {
      setSpilled(true);
      setSpillCount((c) => c + 1);
      triggerHaptic([35, 35, 35]);
      onShowToast?.(E66_DATA.spillAlert, "warn");
      return;
    }

    const nextMoisture = moisture + 24;
    if (nextMoisture >= 100) {
      const nextStage = Math.min(4, stageIdx + 1);
      setStageIdx(nextStage);
      setMoisture(nextStage === 4 ? 100 : 25);

      if (nextStage === 4 && !completedSent) {
        setCompletedSent(true);
        triggerHaptic([20, 40, 20]);
        try {
          confetti({
            particleCount: 90,
            spread: 80,
            origin: { y: 0.6 },
            colors: ["#fde047", "#facc15", "#fef08a"],
          });
        } catch {
          // Ignore
        }
        logChoice({
          section: "E66 Yellow Rose",
          action: "Yellow Rose Bloomed",
          detail: `Full bloom achieved! Table spills: ${spillCount}`,
        });
        onShowToast?.("🌹 Yellow Rose Poori Khil Gayi! 💛", "gold");
        onComplete?.(`Bloomed Yellow Rose (spills: ${spillCount})`);
      }
    } else {
      setMoisture(nextMoisture);
    }
  };

  const handleWipeTable = () => {
    triggerHaptic(16);
    setSpilled(false);
    setOverflowMeter(0);
    onShowToast?.("🧻 Table Bilkul VIP Saaf Ho Gaya! Ab aaram se paani daalo!", "info");
  };

  const stageMeta = E66_DATA.stages[stageIdx];

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <m.div
        animate={spilled ? { x: [0, -10, 10, -8, 8, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-plum rounded-3xl p-5 sm:p-7"
      >
        <h2 className="font-cursive text-3xl text-[#ffe066] sm:text-4xl">
          {E66_DATA.title}
        </h2>
        <p className="mt-1 text-xs text-[#ffd7eb] sm:text-sm">
          {E66_DATA.subtitle}
        </p>

        <div className="mt-4 inline-block rounded-full border border-[#ffe066]/45 bg-[#ffe066]/15 px-4 py-1 text-xs font-extrabold text-[#ffe066]">
          {stageMeta.label}
        </div>

        {/* SVG Rose Stage */}
        <div className="mt-3 rounded-3xl border border-white/10 bg-[#12070c]/85 p-4">
          <YellowRoseSvg stageIdx={stageIdx} />
          <p className="mt-1 text-xs font-semibold text-[#ffe7f3]">
            {stageMeta.note}
          </p>
        </div>

        {/* Moisture & Overflow Bars */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/40 p-3">
            <div className="flex justify-between text-[11px] font-bold text-[#7dd3fc]">
              <span>Growth Moisture 💧</span>
              <span>{moisture}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                style={{ width: `${moisture}%` }}
                className="h-full rounded-full bg-sky-400"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-3">
            <div className="flex justify-between text-[11px] font-bold text-rose-300">
              <span>Table Overflow Risk ⚠️</span>
              <span>{overflowMeter}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                style={{ width: `${overflowMeter}%` }}
                className={`h-full rounded-full ${
                  overflowMeter > 65 ? "bg-rose-500" : "bg-amber-400"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Spill Trap or Water CTA */}
        <div className="mt-5">
          {spilled ? (
            <div className="space-y-3 rounded-2xl border border-rose-400/60 bg-rose-950/50 p-4">
              <p className="text-xs font-extrabold text-rose-200 sm:text-sm">
                {E66_DATA.spillAlert}
              </p>
              <m.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleWipeTable}
                className="cursor-pointer rounded-full bg-gradient-to-r from-amber-300 to-rose-300 px-6 py-2.5 text-xs font-extrabold text-[#17061b]"
              >
                🧻 Wipe Table Fast
              </m.button>
            </div>
          ) : stageIdx < 4 ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleWater}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#ffe066] px-6 py-3 text-xs font-extrabold text-[#17061b] shadow-lg"
            >
              <Droplets className="h-4 w-4" /> 💧 Paani Daalo
            </m.button>
          ) : (
            <p className="flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
              <CheckCircle2 className="h-4 w-4" /> Radiant Yellow Rose Complete!
            </p>
          )}
        </div>
      </m.div>
    </div>
  );
}
