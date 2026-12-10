import { useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { CheckCircle2 } from "lucide-react";
import { E26_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

export default function E26Tamatar({ onComplete, onShowToast }) {
  const [stage, setStage] = useState("perfection"); // "perfection" | "blush" | "done"
  const [taskIdx, setTaskIdx] = useState(0); // 0: tilt, 1: center rose, 2: 100% bar

  const [tiltDeg, setTiltDeg] = useState(-14);
  const [roseX, setRoseX] = useState(18);
  const [barVal, setBarVal] = useState(42);
  const [sirenStep, setSirenStep] = useState(null); // null | "alarm" | "jk"

  const [blushPct, setBlushPct] = useState(35);
  const [holding, setHolding] = useState(false);
  const holdTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    };
  }, []);

  const triggerPerfectionTwist = () => {
    if (sirenStep) return;
    triggerHaptic([35, 30, 35]);
    setSirenStep("alarm");
    window.setTimeout(() => {
      setSirenStep("jk");
      window.setTimeout(() => {
        setSirenStep(null);
        if (taskIdx < 2) {
          setTaskIdx((i) => i + 1);
        } else {
          setStage("blush");
        }
      }, 1500);
    }, 1050);
  };

  const handleVerifyTask = () => {
    if (taskIdx === 0) {
      if (Math.abs(tiltDeg) <= 2) triggerPerfectionTwist();
      else onShowToast?.("Thoda aur seedha 0° ke paas lao! 📐", "info");
    } else if (taskIdx === 1) {
      if (Math.abs(roseX - 50) <= 5) triggerPerfectionTwist();
      else onShowToast?.("Yellow Rose ko center ring (50%) me lao 🌹", "info");
    } else if (taskIdx === 2) {
      if (barVal >= 98) triggerPerfectionTwist();
      else onShowToast?.("Bar ko poora 100% tak le jaao! ✨", "info");
    }
  };

  const startHoldBlush = () => {
    if (stage !== "blush" || holdTimerRef.current) return;
    setHolding(true);
    holdTimerRef.current = window.setInterval(() => {
      triggerHaptic(10);
      setBlushPct((p) => {
        const next = Math.min(100, p + 5);
        if (next >= 100) {
          window.clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
          setHolding(false);
          try {
            confetti({
              particleCount: 85,
              spread: 80,
              origin: { y: 0.6 },
              colors: ["#ff4d6d", "#fde047", "#ff7eb3"],
            });
          } catch {
            // Ignore
          }
          logChoice({
            section: "E26 Tamatar",
            action: "Tamatar Meter Maxed",
            detail: E26_DATA.tamatarFinal,
          });
          setStage("done");
          onComplete?.(`Perfection 10/10 + ${E26_DATA.tamatarFinal}`);
        }
        return next;
      });
    }, 90);
  };

  const stopHoldBlush = () => {
    setHolding(false);
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="glass-plum relative overflow-hidden rounded-3xl p-5 text-center sm:p-7">
        {stage === "perfection" && (
          <div>
            <span className="rounded-full bg-[#fde047]/20 px-3 py-1 text-xs font-bold text-[#fde047]">
              Stage 1: Perfection Test • Task {taskIdx + 1}/3
            </span>

            {taskIdx === 0 && (
              <div className="mt-5 space-y-4">
                <p className="text-sm font-bold text-white">
                  1. Tilted Polaroid ko exact 0° straight karo:
                </p>
                <div className="flex h-36 items-center justify-center">
                  <div
                    style={{ transform: `rotate(${tiltDeg}deg)` }}
                    className="polaroid-card flex h-28 w-24 items-center justify-center rounded-sm text-2xl"
                  >
                    📸
                  </div>
                </div>
                <p className="font-mono text-xs text-[#fde047]">
                  Angle: {tiltDeg}°
                </p>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Number(e.target.value))}
                  className="w-full accent-[#fb7185]"
                />
              </div>
            )}

            {taskIdx === 1 && (
              <div className="mt-5 space-y-4">
                <p className="text-sm font-bold text-white">
                  2. Yellow Rose ko golden target ring ke center (50%) me lao:
                </p>
                <div className="relative mx-auto h-28 w-full rounded-2xl border border-white/15 bg-black/35">
                  <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#fde047]" />
                  <span
                    style={{ left: `${roseX}%` }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl"
                  >
                    🌹
                  </span>
                </div>
                <p className="font-mono text-xs text-[#fde047]">
                  Position: {roseX}%
                </p>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={roseX}
                  onChange={(e) => setRoseX(Number(e.target.value))}
                  className="w-full accent-[#fde047]"
                />
              </div>
            )}

            {taskIdx === 2 && (
              <div className="mt-5 space-y-4">
                <p className="text-sm font-bold text-white">
                  3. Progress bar ko exact 100% perfection par lock karo:
                </p>
                <div className="h-5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${barVal}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#fb7185] to-[#fde047]"
                  />
                </div>
                <p className="font-mono text-xs text-[#fde047]">{barVal}%</p>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={barVal}
                  onChange={(e) => setBarVal(Number(e.target.value))}
                  className="w-full accent-[#7ef7b8]"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleVerifyTask}
              className="mt-5 cursor-pointer rounded-2xl bg-gradient-to-r from-[#fb7185] to-[#fde047] px-6 py-2.5 text-xs font-bold text-[#17061b]"
            >
              Lock Perfection ✓
            </button>
          </div>
        )}

        {/* Siren Overlay */}
        <AnimatePresence>
          {sirenStep && (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`absolute inset-0 z-20 flex flex-col items-center justify-center p-6 backdrop-blur-md ${
                sirenStep === "alarm" ? "bg-red-950/92" : "bg-[#1a0b22]/94"
              }`}
            >
              <p className="text-4xl">
                {sirenStep === "alarm" ? "🚨" : "😌✨"}
              </p>
              <h3 className="mt-3 text-xl font-extrabold text-[#fde047]">
                {sirenStep === "alarm" ? E26_DATA.sirenTitle : E26_DATA.sirenSub}
              </h3>
            </m.div>
          )}
        </AnimatePresence>

        {/* Stage 2: Teacher's Tamatar Blush Meter */}
        {stage === "blush" && (
          <div className="space-y-5">
            <span className="rounded-full bg-[#fb7185]/20 px-3 py-1 text-xs font-bold text-[#fda4af]">
              Stage 2: Teacher&apos;s Tamatar Blush Detector 🍅👓
            </span>
            <h3 className="text-lg font-bold text-white">
              Press &amp; Hold karke blushing rokne ki koshish karo!
            </h3>

            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#fb7185]/60 bg-[#2d0d1d] text-5xl shadow-[0_0_32px_rgba(251,113,133,0.45)]">
              🍅
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-bold text-[#fde047]">
                <span>Blush Surge</span>
                <span>{blushPct}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <m.div
                  animate={{ width: `${blushPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#ff7eb3] to-red-500"
                />
              </div>
            </div>

            <button
              type="button"
              onPointerDown={startHoldBlush}
              onPointerUp={stopHoldBlush}
              onPointerLeave={stopHoldBlush}
              onPointerCancel={stopHoldBlush}
              className="cursor-pointer select-none rounded-2xl bg-gradient-to-r from-[#fb7185] to-[#fde047] px-6 py-3.5 text-sm font-bold text-[#17061b] shadow-lg"
            >
              {holding
                ? "Hold! Blush rokna mushkil hai... 🤭"
                : "Press & Hold to Stop Blushing 🍅"}
            </button>
          </div>
        )}

        {stage === "done" && (
          <div className="space-y-3 py-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#7ef7b8]" />
            <h3 className="font-cursive text-4xl text-[#fde047] text-glow-gold">
              {E26_DATA.tamatarFinal}
            </h3>
            <p className="text-xs text-[#ffe9f4]">
              Roka toh bahut, par blush level 100% pahunch hi gaya! 😂🍅
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
