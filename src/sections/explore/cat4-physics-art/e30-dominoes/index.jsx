import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Rocket, RotateCcw, Sparkles } from "lucide-react";
import { E30_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function playStepTone(freq, type = "triangle") {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    window.setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {
    // Ignore
  }
}

export default function E30Dominoes({ onComplete, onShowToast }) {
  const [slots, setSlots] = useState(Array(6).fill(null));
  const [selectedPieceId, setSelectedPieceId] = useState(null);
  const [activeStep, setActiveStep] = useState(-1); // 0..5 during animation
  const [running, setRunning] = useState(false);
  const [won, setWon] = useState(false);

  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const placeInSlot = (slotIdx, pieceId) => {
    if (running || !pieceId) return;
    triggerHaptic(12);
    setSlots((prev) => {
      const next = prev.map((v) => (v === pieceId ? null : v));
      next[slotIdx] = pieceId;
      return next;
    });
    setSelectedPieceId(null);
  };

  const applyPreset = (preset) => {
    if (running) return;
    triggerHaptic(14);
    setSlots([...preset.slots]);
    onShowToast?.(`Loaded "${preset.label}" Blueprint! 🚀`, "info");
  };

  const allFilled = slots.every(Boolean);

  const handleStartChaos = () => {
    if (!allFilled || running) {
      if (!allFilled) {
        onShowToast?.(
          "Pehle saare 6 slots me components lagao (ya Preset chuno)! ⚙️",
          "warn"
        );
      }
      return;
    }

    clearTimers();
    setRunning(true);
    setWon(false);
    setActiveStep(0);

    const freqs = [320, 400, 480, 560, 660, 880];
    for (let step = 0; step < 6; step += 1) {
      const tid = window.setTimeout(() => {
        setActiveStep(step);
        triggerHaptic(step === 5 ? [25, 40, 25] : 14);
        playStepTone(freqs[step], step === 5 ? "sine" : "triangle");

        if (step === 5) {
          setRunning(false);
          setWon(true);
          try {
            confetti({ particleCount: 95, spread: 85, origin: { y: 0.6 } });
          } catch {
            // Ignore
          }
          logChoice({
            section: "E30 Dominoes",
            action: "Chain Reaction Complete",
            detail: slots.join(" -> "),
          });
          onComplete?.("Rube Goldberg Domino Chaos Completed!");
        }
      }, step * 620);
      timersRef.current.push(tid);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="glass-plum rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#fde047]">
            ⚙️ Rasgulla&apos;s Domino Factory (6-Step Machine)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {E30_DATA.presets.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => applyPreset(pr)}
                className="cursor-pointer rounded-full border border-[#38bdf8]/45 bg-[#38bdf8]/15 px-3 py-1 text-[11px] font-bold text-[#bae6fd]"
              >
                Blueprint: {pr.label}
              </button>
            ))}
          </div>
        </div>

        {/* 6 Sequential Machine Slots */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {slots.map((pieceId, idx) => {
            const comp = E30_DATA.components.find((c) => c.id === pieceId);
            const isActive = activeStep === idx;
            const isPassed = activeStep > idx;

            return (
              <m.div
                key={idx}
                onClick={() => {
                  if (selectedPieceId) placeInSlot(idx, selectedPieceId);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const droppedId = e.dataTransfer.getData("text/plain");
                  if (droppedId) placeInSlot(idx, droppedId);
                }}
                animate={
                  isActive
                    ? { scale: [1, 1.09, 1], rotate: [0, 6, -4, 0] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45 }}
                className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 p-3 text-center ${
                  isActive
                    ? "border-[#fde047] bg-[#361630] shadow-[0_0_28px_rgba(253,224,71,0.6)]"
                    : isPassed
                      ? "border-[#7ef7b8]/60 bg-[#123325]/80"
                      : comp
                        ? "border-[#c084fc]/55 bg-[#1b0c29]"
                        : "border-dashed border-white/25 bg-black/30 hover:border-[#38bdf8]"
                }`}
              >
                <span className="font-mono text-[10px] font-bold text-white/50">
                  SLOT {idx + 1}
                </span>
                {comp ? (
                  <>
                    <span className="mt-1.5 text-3xl">{comp.icon}</span>
                    <p className="mt-1 text-[11px] font-bold text-[#ffe9f4]">
                      {comp.label}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-[11px] text-white/45">
                    {selectedPieceId ? "Tap to Place +" : "Empty Slot"}
                  </p>
                )}
              </m.div>
            );
          })}
        </div>

        {/* Component Tray */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-3.5">
          <p className="mb-2 text-[11px] font-semibold text-[#c084fc]">
            Tap a piece (or drag on desktop), then tap any slot:
          </p>
          <div className="flex flex-wrap gap-2">
            {E30_DATA.components.map((comp) => {
              const placed = slots.includes(comp.id);
              const selected = selectedPieceId === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", comp.id)}
                  onClick={() =>
                    setSelectedPieceId((s) => (s === comp.id ? null : comp.id))
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    selected
                      ? "border-[#fde047] bg-[#fde047] text-[#17061b]"
                      : placed
                        ? "border-[#7ef7b8]/45 bg-[#123325] text-[#a5ffd0]"
                        : "border-white/20 bg-white/10 text-white"
                  }`}
                >
                  <span>{comp.icon}</span>
                  <span>{comp.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Launch Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              clearTimers();
              setRunning(false);
              setActiveStep(-1);
              setSlots(Array(6).fill(null));
              setWon(false);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>

          <button
            type="button"
            onClick={handleStartChaos}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#c084fc] via-[#fb7185] to-[#fde047] px-6 py-3 text-sm font-bold text-[#17061b] shadow-lg"
          >
            <Rocket className="h-4 w-4" /> 🚀 START THE CHAOS
          </button>
        </div>

        {won && (
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 rounded-2xl border border-[#fde047]/55 bg-gradient-to-r from-[#281131] to-[#231910] p-4 text-center"
          >
            <p className="text-xl">🦋🔔🎉</p>
            <p className="mt-1 text-xs font-bold leading-relaxed text-[#fde047] sm:text-sm">
              <Sparkles className="mr-1 inline h-4 w-4" />
              {E30_DATA.winMessage}
            </p>
          </m.div>
        )}
      </div>
    </div>
  );
}
