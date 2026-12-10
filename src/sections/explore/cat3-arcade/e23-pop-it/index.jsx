import { useMemo, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import { E23_DATA, SHAPE_MASKS } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function playPopSfx(idx) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 320 + (idx % 6) * 55;
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.075);
    window.setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // Ignore
  }
}

export default function E23PopIt({ onComplete, onShowToast }) {
  const [shapeId, setShapeId] = useState("classic");
  const [poppedIndices, setPoppedIndices] = useState([]);
  const [totalPoppedAllTime, setTotalPoppedAllTime] = useState(0);
  const [floatingCompliment, setFloatingCompliment] = useState(null);
  const [completedOnce, setCompletedOnce] = useState(false);

  const mask = SHAPE_MASKS[shapeId];
  const activeIndices = useMemo(
    () => mask.map((on, i) => (on ? i : -1)).filter((i) => i !== -1),
    [mask]
  );

  // Pick 5 deterministic golden indices per shape
  const goldenSet = useMemo(() => {
    const picks = [];
    for (let i = 0; i < activeIndices.length; i += Math.max(1, Math.floor(activeIndices.length / 5))) {
      if (picks.length < 5) picks.push(activeIndices[i]);
    }
    return picks;
  }, [activeIndices]);

  const gussaPct = Math.max(
    0,
    Math.round(
      ((activeIndices.length - poppedIndices.length) / activeIndices.length) *
        100
    )
  );

  const handlePop = (idx) => {
    if (poppedIndices.includes(idx)) return;
    triggerHaptic(14);
    playPopSfx(idx);

    const nextPopped = [...poppedIndices, idx];
    const nextAll = totalPoppedAllTime + 1;
    setPoppedIndices(nextPopped);
    setTotalPoppedAllTime(nextAll);

    const gIdx = goldenSet.indexOf(idx);
    if (gIdx !== -1) {
      const text = E23_DATA.compliments[gIdx % E23_DATA.compliments.length];
      setFloatingCompliment({ id: Date.now(), text });
      window.setTimeout(() => setFloatingCompliment(null), 1500);
    }

    if (nextPopped.length >= activeIndices.length && !completedOnce) {
      setCompletedOnce(true);
      onShowToast?.("✨ Gussa 0% Cool Rasgulla! ✨", "gold");
      logChoice({
        section: "E23 Pop It",
        action: "Sheet Cleared",
        detail: `Popped ${nextAll} bubbles (${shapeId})`,
      });
      onComplete?.(`Popped ${nextAll} bubbles • Gussa 0%`);
    }
  };

  const handleResetSheet = (nextShape = shapeId) => {
    triggerHaptic(16);
    setShapeId(nextShape);
    setPoppedIndices([]);
  };

  const rowColors = [
    "#fb7185",
    "#f472b6",
    "#fde047",
    "#38bdf8",
    "#c084fc",
    "#7ef7b8",
  ];

  return (
    <div className="mx-auto max-w-md">
      <div className="glass-plum relative rounded-3xl p-5 text-center sm:p-6">
        {/* Gussa Meter */}
        <div className="mb-4 rounded-2xl border border-white/12 bg-black/35 p-3">
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span className="text-[#fb7185]">🌋 Gussa Meter</span>
            <span className="text-[#fde047]">
              {gussaPct === 0 ? "0% Cool Rasgulla 😌" : `${gussaPct}%`}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <m.div
              animate={{ width: `${gussaPct}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#7ef7b8] via-[#fde047] to-[#fb7185]"
            />
          </div>
        </div>

        {/* Shape Switcher */}
        <div className="mb-4 flex justify-center gap-1.5">
          {E23_DATA.shapes.map((sh) => (
            <button
              key={sh.id}
              type="button"
              onClick={() => handleResetSheet(sh.id)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold ${
                shapeId === sh.id
                  ? "border-[#fde047] bg-[#fde047]/20 text-[#fde047]"
                  : "border-white/15 bg-white/8 text-white/75"
              }`}
            >
              {sh.label}
            </button>
          ))}
        </div>

        {/* Floating Micro-Compliment */}
        <AnimatePresence>
          {floatingCompliment && (
            <m.div
              key={floatingCompliment.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: -6 }}
              exit={{ opacity: 0 }}
              className="mb-2 inline-block rounded-full border border-[#fde047]/55 bg-[#2a1522] px-3.5 py-1 text-xs font-bold text-[#fde047]"
            >
              ✨ {floatingCompliment.text}
            </m.div>
          )}
        </AnimatePresence>

        {/* 6x6 Silicone Pop-It Grid */}
        <div className="mx-auto grid max-w-[300px] grid-cols-6 gap-2 rounded-3xl border border-white/15 bg-[#120718] p-3.5 shadow-inner">
          {mask.map((enabled, idx) => {
            if (!enabled) {
              return <div key={idx} className="aspect-square" />;
            }
            const isPopped = poppedIndices.includes(idx);
            const isGold = goldenSet.includes(idx);
            const color = isGold
              ? "#fde047"
              : rowColors[Math.floor(idx / 6) % rowColors.length];

            return (
              <m.button
                key={idx}
                type="button"
                onClick={() => handlePop(idx)}
                animate={isPopped ? { scale: 0.86 } : { scale: 1 }}
                whileTap={{ scale: 0.78 }}
                style={{
                  borderColor: color,
                  backgroundColor: isPopped ? `${color}33` : `${color}cc`,
                  boxShadow: isPopped
                    ? "inset 0 4px 8px rgba(0,0,0,0.65)"
                    : `0 0 14px ${color}66`,
                }}
                className="flex aspect-square cursor-pointer items-center justify-center rounded-full border-2 text-[10px] font-bold text-[#14061a]"
              >
                {isGold && !isPopped ? "★" : ""}
              </m.button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-[#ffb6d5]">
            Total Popped: {totalPoppedAllTime}
          </span>
          <button
            type="button"
            onClick={() => handleResetSheet(shapeId)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> 🔄 Flip &amp; Reset Sheet
          </button>
        </div>

        {completedOnce && (
          <p className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Explore Puzzle Piece Unlocked!
          </p>
        )}
      </div>
    </div>
  );
}
