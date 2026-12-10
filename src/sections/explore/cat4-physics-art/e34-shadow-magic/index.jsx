import { useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { E34_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

export default function E34ShadowMagic({ onComplete, onShowToast }) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [lightAngle, setLightAngle] = useState(15); // 0..100
  const [solvedIds, setSolvedIds] = useState([]);

  const wallRef = useRef(null);
  const curScene = E34_DATA.scenes[sceneIdx];

  const diff = Math.abs(lightAngle - curScene.targetAngle);
  const alignmentPct = Math.max(0, Math.min(100, Math.round(100 - diff * 1.4)));
  const isSolved = alignmentPct >= 92 || solvedIds.includes(curScene.id);

  const checkAndMarkSolved = (angleVal) => {
    const d = Math.abs(angleVal - curScene.targetAngle);
    const pct = Math.max(0, Math.min(100, Math.round(100 - d * 1.4)));
    if (pct >= 92 && !solvedIds.includes(curScene.id)) {
      triggerHaptic([20, 35, 20]);
      const next = [...solvedIds, curScene.id];
      setSolvedIds(next);
      try {
        confetti({ particleCount: 75, spread: 75, origin: { y: 0.6 } });
      } catch {
        // Ignore
      }
      logChoice({
        section: "E34 Shadow Magic",
        action: "Shadow Aligned",
        detail: curScene.revealTitle,
      });
      onShowToast?.(`🔦 ${curScene.revealTitle} Revealed!`, "gold");
      if (curScene.id === "khushi") {
        onComplete?.(`Shadow Magic: ${curScene.revealTitle}`);
      }
    }
  };

  const handleDragOrb = (e) => {
    if (!wallRef.current) return;
    const rect = wallRef.current.getBoundingClientRect();
    const pct = Math.max(
      0,
      Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100))
    );
    setLightAngle(pct);
    checkAndMarkSolved(pct);
  };

  const shadowOffsetX = (50 - lightAngle) * 1.4;
  const shadowSkew = (lightAngle - curScene.targetAngle) * 0.8;
  const shadowBlur = Math.max(0, (100 - alignmentPct) * 0.14);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="glass-plum rounded-3xl p-5 sm:p-6">
        {/* Scene Selector (bonus scenes unlock after Scene 1) */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {E34_DATA.scenes.map((sc, idx) => {
              const unlocked =
                idx === 0 || solvedIds.includes("khushi");
              const done = solvedIds.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    setSceneIdx(idx);
                    setLightAngle(12);
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                    sceneIdx === idx
                      ? "border-[#fde047] bg-[#fde047]/20 text-[#fde047]"
                      : unlocked
                        ? "cursor-pointer border-white/15 bg-white/8 text-white"
                        : "cursor-not-allowed border-white/10 bg-white/5 text-white/35"
                  }`}
                >
                  {done ? "✓ " : !unlocked ? "🔒 " : ""}
                  Scene {idx + 1}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-bold text-[#7dd3fc]">
            Shadow Alignment: {alignmentPct}%
          </span>
        </div>

        {/* Theatre Stage */}
        <div
          ref={wallRef}
          onPointerDown={handleDragOrb}
          onPointerMove={(e) => {
            if (e.buttons === 1 || e.pointerType === "touch") handleDragOrb(e);
          }}
          className="relative flex h-72 w-full touch-none select-none flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#fde047]/35 bg-gradient-to-b from-[#0b0614] via-[#1c0d2b] to-[#120718] p-5"
        >
          {/* Theatre Wall Shadow Projection */}
          <div className="flex flex-col items-center pt-2">
            {isSolved ? (
              <m.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center"
              >
                <div className="text-6xl drop-shadow-[0_0_24px_rgba(253,224,71,0.85)]">
                  {curScene.silhouetteEmoji}
                </div>
                <p className="mt-2 text-sm font-extrabold text-[#fde047]">
                  {curScene.revealTitle}
                </p>
              </m.div>
            ) : (
              <div
                style={{
                  transform: `translateX(${shadowOffsetX}px) skewX(${shadowSkew}deg) scale(${0.85 + alignmentPct / 400})`,
                  filter: `blur(${shadowBlur}px)`,
                }}
                className="select-none text-5xl opacity-55 brightness-0 invert-[0.18]"
              >
                👓 ☕ 💛
              </div>
            )}
          </div>

          {/* 4 Backlit Stage Props */}
          <div className="flex items-center gap-5 text-2xl">
            <span title="Gol Chashma">👓</span>
            <span title="Coffee Mug">☕</span>
            <span title="Yellow Rose">💛</span>
            <span title="Tiny Umbrella">☂️</span>
          </div>

          {/* Draggable Flashlight Orb */}
          <div
            style={{ left: `${lightAngle}%` }}
            className="pointer-events-none absolute bottom-2 -translate-x-1/2 rounded-full border border-[#fde047] bg-[#fde047]/25 px-2.5 py-1 text-xs font-bold text-[#fde047] shadow-[0_0_24px_#fde047]"
          >
            🔦
          </div>
        </div>

        {/* Light Angle Slider */}
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-[#c084fc]">
            <span>Drag flashlight above or slide Light Angle:</span>
            <span>{lightAngle}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={lightAngle}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLightAngle(v);
              checkAndMarkSolved(v);
            }}
            className="w-full accent-[#fde047]"
          />
        </div>

        {isSolved && (
          <m.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-[#fde047]/50 bg-black/35 p-4 text-center"
          >
            <p className="text-xs font-bold text-[#fde047] sm:text-sm">
              <Sparkles className="mr-1 inline h-4 w-4" />
              {curScene.revealLine}
            </p>
            {solvedIds.includes("khushi") && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7ef7b8]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Scene Completed!
              </p>
            )}
          </m.div>
        )}
      </div>
    </div>
  );
}
