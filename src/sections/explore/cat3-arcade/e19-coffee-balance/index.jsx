import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { RotateCcw, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { E19_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

const MAX_SAFE_ANGLE = 32;

export default function E19CoffeeBalance({ onComplete, onShowToast }) {
  const [phase, setPhase] = useState("ready"); // "ready" | "playing" | "spilled" | "won"
  const [roundIdx, setRoundIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(E19_DATA.rounds[0].durationSec);
  const [angle, setAngle] = useState(0);

  const angleRef = useRef(0);
  const userTiltRef = useRef(0);
  const keysRef = useRef({ left: false, right: false });
  const rafRef = useRef(null);

  const curRound = E19_DATA.rounds[roundIdx];

  useEffect(() => {
    const kd = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a") keysRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d") keysRef.current.right = true;
    };
    const ku = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a") keysRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d") keysRef.current.right = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  const startRound = (idx = 0) => {
    triggerHaptic(15);
    angleRef.current = 0;
    userTiltRef.current = 0;
    setAngle(0);
    setRoundIdx(idx);
    setTimeLeft(E19_DATA.rounds[idx].durationSec);
    setPhase("playing");
  };

  useEffect(() => {
    if (phase !== "playing") {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const round = E19_DATA.rounds[roundIdx];
    let elapsed = 0;
    let lastTs = performance.now();
    let driftPhase = Math.random() * 10;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      driftPhase += dt * 1.9;

      if (keysRef.current.left) userTiltRef.current -= 52 * dt;
      if (keysRef.current.right) userTiltRef.current += 52 * dt;

      const windDrift =
        Math.sin(driftPhase) * 18 * round.windStrength +
        Math.cos(driftPhase * 0.6) * 8 * round.windStrength;

      const nextAngle = Math.max(
        -45,
        Math.min(45, userTiltRef.current * 0.7 + windDrift)
      );
      angleRef.current = nextAngle;
      setAngle(nextAngle);
      setTimeLeft(Math.max(0, Math.ceil(round.durationSec - elapsed)));

      if (Math.abs(nextAngle) >= MAX_SAFE_ANGLE) {
        triggerHaptic([35, 30, 35]);
        setPhase("spilled");
        const roast = E19_DATA.spillRoasts[roundIdx % E19_DATA.spillRoasts.length];
        onShowToast?.(roast, "warn");
        return;
      }

      if (elapsed >= round.durationSec) {
        if (roundIdx + 1 < E19_DATA.rounds.length) {
          onShowToast?.(`☕ Round ${roundIdx + 1} Balanced!`, "gold");
          startRound(roundIdx + 1);
        } else {
          setPhase("won");
          triggerHaptic([20, 40, 25]);
          try {
            confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
          } catch {
            // Ignore
          }
          logChoice({
            section: "E19 Coffee Balance",
            action: "Balanced 3 Rounds",
            detail: E19_DATA.winMessage,
          });
          onComplete?.("Balanced coffee across all 3 rounds!");
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, roundIdx]);

  const inDanger = Math.abs(angle) > 22;

  return (
    <div className="mx-auto max-w-xl">
      <div className="glass-plum rounded-3xl p-5 text-center sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[#fde047]">{curRound.label}</span>
          <span className="text-[#7ef7b8]">⏱️ {timeLeft}s</span>
        </div>

        {/* Animated Coffee Mug Stage */}
        <div className="relative flex h-64 flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/35">
          {phase === "won" && (
            <m.div
              animate={{ y: [0, -18, -32], opacity: [0.4, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mb-1 text-2xl"
            >
              ♨️💛♨️
            </m.div>
          )}

          {/* Tilting Cup */}
          <m.div
            animate={{ rotate: angle }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="relative flex h-28 w-28 items-end justify-center rounded-b-3xl rounded-t-lg border-2 border-[#fde047]/70 bg-gradient-to-b from-[#2b1420] to-[#1a0912] p-1.5 shadow-xl"
          >
            {/* Coffee Liquid Slosh */}
            <div
              style={{ transform: `rotate(${-angle * 0.65}deg)` }}
              className="h-16 w-full rounded-b-2xl bg-gradient-to-b from-[#7c3f20] to-[#4a210d]"
            />
            {/* Mug Handle */}
            <div className="absolute -right-5 top-6 h-12 w-5 rounded-r-full border-2 border-l-0 border-[#fde047]/70" />
          </m.div>

          <p
            className={`mt-4 text-xs font-bold ${
              inDanger ? "text-red-300" : "text-[#ffb6d5]"
            }`}
          >
            Tilt: {Math.round(angle)}° (Danger at ±{MAX_SAFE_ANGLE}°)
          </p>

          {phase === "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-5 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-[#fde047]">
                Girna Mana Hai Ji! ☕
              </h3>
              <p className="mt-1 text-xs text-[#ffe9f4]">
                Phone tilt, arrow keys, ya neeche slider/buttons se cup balance
                rakho!
              </p>
              <button
                type="button"
                onClick={() => startRound(0)}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#fb7185] to-[#fde047] px-6 py-3 text-sm font-bold text-[#17061b]"
              >
                <Play className="h-4 w-4" /> Start Balancing
              </button>
            </div>
          )}

          {phase === "spilled" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-5 backdrop-blur-sm">
              <p className="text-4xl">☕💥</p>
              <h3 className="mt-2 text-base font-bold text-[#fb7185]">
                {E19_DATA.spillRoasts[roundIdx % E19_DATA.spillRoasts.length]}
              </h3>
              <button
                type="button"
                onClick={() => startRound(roundIdx)}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#fb7185] to-[#fde047] px-5 py-2.5 text-xs font-bold text-[#17061b]"
              >
                <RotateCcw className="h-4 w-4" /> Retry Round {roundIdx + 1}
              </button>
            </div>
          )}

          {phase === "won" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-6 backdrop-blur-sm">
              <p className="text-3xl">☕💛✨</p>
              <h3 className="mt-2 text-base font-bold text-[#fde047]">
                {E19_DATA.winMessage}
              </h3>
              <button
                type="button"
                onClick={() => startRound(0)}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Play Again
              </button>
            </div>
          )}
        </div>

        {/* Fallback Tactile Tilt Controls */}
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.left = true;
            }}
            onPointerUp={() => {
              keysRef.current.left = false;
            }}
            onPointerLeave={() => {
              keysRef.current.left = false;
            }}
            className="cursor-pointer rounded-xl border border-white/20 bg-white/10 p-2.5 text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="range"
            min={-35}
            max={35}
            value={Math.round(userTiltRef.current)}
            onChange={(e) => {
              userTiltRef.current = Number(e.target.value);
            }}
            className="flex-1 accent-[#fb7185]"
          />

          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.right = true;
            }}
            onPointerUp={() => {
              keysRef.current.right = false;
            }}
            onPointerLeave={() => {
              keysRef.current.right = false;
            }}
            className="cursor-pointer rounded-xl border border-white/20 bg-white/10 p-2.5 text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
