import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import { E68_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

const W = 440;
const H = 300;

export default function E68SkyArt({ onComplete, onShowToast }) {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);

  const [nextStarId, setNextStarId] = useState(1);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const playHarpNote = (freq) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.68);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.04;
      ctx.clearRect(0, 0, W, H);

      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.7);
      bg.addColorStop(0, "#1c0e28");
      bg.addColorStop(1, "#07040b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Ambient background twinkle dots
      for (let i = 0; i < 42; i += 1) {
        const bx = (i * 97) % W;
        const by = (i * 53) % H;
        ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.2 * Math.sin(tick + i)})`;
        ctx.fillRect(bx, by, 1.6, 1.6);
      }

      const stars = E68_DATA.stars;
      const connectedCount = completed ? stars.length : nextStarId - 1;

      // Constellation golden lines
      if (connectedCount >= 2) {
        ctx.save();
        ctx.strokeStyle = completed ? "#ffe066" : "rgba(255, 224, 102, 0.85)";
        ctx.lineWidth = completed ? 3.2 : 2.4;
        ctx.shadowColor = "#ffe066";
        ctx.shadowBlur = completed ? 14 : 6;
        ctx.beginPath();
        ctx.moveTo(stars[0].x, stars[0].y);
        for (let i = 1; i < connectedCount; i += 1) {
          ctx.lineTo(stars[i].x, stars[i].y);
        }
        if (completed) {
          ctx.lineTo(stars[6].x, stars[6].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw Stars 1..15
      stars.forEach((st) => {
        const isDone = completed || st.id < nextStarId;
        const isTarget = !completed && st.id === nextStarId;
        const r = isTarget ? 8 + Math.sin(tick * 3) * 2 : isDone ? 6 : 5;

        if (isDone || isTarget) {
          ctx.beginPath();
          ctx.arc(st.x, st.y, r + 6, 0, Math.PI * 2);
          ctx.fillStyle = isTarget
            ? "rgba(255, 126, 179, 0.35)"
            : "rgba(255, 224, 102, 0.24)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isTarget ? "#ff7eb3" : isDone ? "#ffe066" : "#94a3b8";
        ctx.fill();

        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = isTarget ? "#ffe066" : "#ffffff";
        ctx.fillText(String(st.id), st.x, st.y - 12);
      });

      if (completed) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe066";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("★ KHUSHI • YELLOW ROSE CONSTELLATION ★", W / 2, H - 16);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [nextStarId, completed]);

  const tryConnectAt = (e) => {
    if (completed) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;

    const targetStar = E68_DATA.stars.find((s) => s.id === nextStarId);
    if (!targetStar) return;

    if (Math.hypot(px - targetStar.x, py - targetStar.y) <= 28) {
      triggerHaptic(12);
      playHarpNote(targetStar.freq);

      if (targetStar.id === E68_DATA.stars.length) {
        setCompleted(true);
        setNextStarId(E68_DATA.stars.length + 1);
        triggerHaptic([20, 40, 20]);
        try {
          confetti({
            particleCount: 90,
            spread: 85,
            origin: { y: 0.6 },
            colors: ["#ffe066", "#ff7eb3", "#fff"],
          });
        } catch {
          // Ignore
        }
        logChoice({
          section: "E68 Sky Art",
          action: "Constellation Connected",
          detail: "Connected Stars 1 -> 15 into ★ KHUSHI ★ Constellation",
        });
        onShowToast?.("🌌 ★ KHUSHI ★ Constellation Illuminated!", "gold");
        onComplete?.("Traced all 15 stars of ★ KHUSHI ★ constellation!");
      } else {
        setNextStarId(targetStar.id + 1);
      }
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="glass-plum rounded-3xl p-5 sm:p-6">
        <h2 className="font-cursive text-3xl text-[#ffe066] sm:text-4xl">
          {E68_DATA.title}
        </h2>
        <p className="mt-1 text-xs text-[#ffd7eb] sm:text-sm">
          {E68_DATA.subtitle}
        </p>

        <div className="mt-3 flex items-center justify-center gap-3 text-xs font-bold">
          <span className="text-[#ffe066]">
            {completed
              ? "Constellation Complete: 15 / 15 ★"
              : `Next Target Star: #${nextStarId} / 15`}
          </span>
          <button
            type="button"
            onClick={() => {
              setCompleted(false);
              setNextStarId(1);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] text-white"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto mt-4 overflow-hidden rounded-2xl border-2 border-[#ffe066]/45 bg-[#07040b] shadow-2xl">
          <canvas
            ref={canvasRef}
            onPointerDown={tryConnectAt}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === "touch") tryConnectAt(e);
            }}
            className="block aspect-[44/30] w-full cursor-pointer touch-none"
          />
        </div>

        {completed && (
          <m.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]"
          >
            <CheckCircle2 className="h-4 w-4" /> Sky Constellation Traced!
          </m.p>
        )}
      </div>
    </div>
  );
}
