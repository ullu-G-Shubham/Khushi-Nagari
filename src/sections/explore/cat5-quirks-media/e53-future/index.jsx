import { useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Download, Sparkles, CheckCircle2 } from "lucide-react";
import { E53_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, x, startY, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let y = startY;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
  }
  return y + lineHeight;
}

export default function E53Future({ onComplete, onShowToast }) {
  const canvasRef = useRef(null);
  const holdTimerRef = useRef(null);
  const progressRef = useRef(0);

  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [activeFortune, setActiveFortune] = useState(null);
  const [scannedList, setScannedList] = useState([]);
  const [completedSent, setCompletedSent] = useState(false);

  // Swirling inner stardust canvas inside the crystal ball
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const size = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const specks = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2,
      radius: 16 + (i % 7) * 12,
      speed: 0.008 + (i % 4) * 0.004,
      r: 1.5 + (i % 3) * 0.8,
      color: i % 2 === 0 ? "#fde047" : "#f472b6",
    }));

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const grad = ctx.createRadialGradient(85, 75, 10, 110, 110, 110);
      grad.addColorStop(0, "rgba(244, 114, 182, 0.35)");
      grad.addColorStop(0.55, "rgba(126, 34, 206, 0.45)");
      grad.addColorStop(1, "rgba(11, 5, 21, 0.95)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      const boost = isHolding ? 2.8 : 1;
      for (let i = 0; i < specks.length; i += 1) {
        const s = specks[i];
        s.angle += s.speed * boost;
        const x = size / 2 + Math.cos(s.angle) * s.radius;
        const y = size / 2 + Math.sin(s.angle * 1.15) * (s.radius * 0.78);
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = isHolding ? 0.92 : 0.65;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isHolding]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    };
  }, []);

  const revealNextFortune = () => {
    triggerHaptic([20, 40, 20]);
    const pool = E53_DATA.fortunes.filter(
      (f) => f.id !== activeFortune?.id
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] || E53_DATA.fortunes[0];
    setActiveFortune(chosen);

    const nextScanned = [...scannedList, chosen];
    setScannedList(nextScanned);

    try {
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#fde047", "#f472b6", "#c084fc"],
      });
    } catch {
      // Ignore
    }

    onShowToast?.(`🔮 Fortune Revealed: ${chosen.title}`, "gold");

    if (nextScanned.length >= 2 && !completedSent) {
      setCompletedSent(true);
      const summary = nextScanned.map((f) => f.title).join(" | ");
      logChoice({
        section: "E53 Future",
        action: "2027 Fortunes Scanned",
        detail: summary,
      });
      onComplete?.(`Scanned 2027 Fortunes: ${summary}`);
    }
  };

  const startHold = () => {
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    setIsHolding(true);
    progressRef.current = 0;
    setHoldProgress(0);
    triggerHaptic(12);

    holdTimerRef.current = window.setInterval(() => {
      progressRef.current = Math.min(100, progressRef.current + 5);
      setHoldProgress(progressRef.current);
      if (progressRef.current % 25 === 0 && progressRef.current < 100) {
        triggerHaptic(10);
      }
      if (progressRef.current >= 100) {
        window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setIsHolding(false);
        revealNextFortune();
      }
    }, 95);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHolding(false);
    if (progressRef.current < 100) {
      progressRef.current = 0;
      setHoldProgress(0);
    }
  };

  const handleSaveFortunePng = () => {
    if (!activeFortune) return;
    triggerHaptic(16);

    const out = document.createElement("canvas");
    out.width = 1080;
    out.height = 1350;
    const ctx = out.getContext("2d");

    const bg = ctx.createRadialGradient(540, 420, 60, 540, 675, 860);
    bg.addColorStop(0, "#31103a");
    bg.addColorStop(0.55, "#190822");
    bg.addColorStop(1, "#09030f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle stars
    ctx.fillStyle = "rgba(253, 224, 71, 0.55)";
    for (let i = 0; i < 65; i += 1) {
      const sx = ((i * 197) % 1000) + 40;
      const sy = ((i * 313) % 1250) + 50;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold outer frame
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 48, 48, 984, 1254, 42);
    ctx.stroke();

    ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 68, 68, 944, 1214, 34);
    ctx.stroke();

    // Header
    ctx.textAlign = "center";
    ctx.fillStyle = "#f9a8d4";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("KHUSHI JI • 2027 MYSTIC FORTUNE", 540, 160);

    // Crystal emblem circle
    ctx.beginPath();
    ctx.arc(540, 345, 115, 0, Math.PI * 2);
    const orb = ctx.createRadialGradient(505, 305, 15, 540, 345, 115);
    orb.addColorStop(0, "#f472b6");
    orb.addColorStop(0.6, "#7e22ce");
    orb.addColorStop(1, "#1e0a2b");
    ctx.fillStyle = orb;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fde047";
    ctx.stroke();

    ctx.font = "92px sans-serif";
    ctx.fillText("🔮", 540, 375);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 46px sans-serif";
    const afterTitleY = wrapCanvasText(
      ctx,
      activeFortune.title,
      540,
      565,
      860,
      58
    );

    ctx.fillStyle = "#a5ffd0";
    ctx.font = "bold 28px monospace";
    ctx.fillText(`AURA RATING: ${activeFortune.luckScore}`, 540, afterTitleY + 25);

    // Prediction card box
    drawRoundedRect(ctx, 110, afterTitleY + 75, 860, 340, 28);
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fff5fb";
    ctx.font = "34px sans-serif";
    wrapCanvasText(
      ctx,
      activeFortune.prediction,
      540,
      afterTitleY + 155,
      780,
      48
    );

    ctx.fillStyle = "#f9a8d4";
    ctx.font = "italic 30px sans-serif";
    wrapCanvasText(ctx, activeFortune.mantra, 540, 1110, 820, 40);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("★ Khushi Ji Birthday Universe • Sealed 2027 ★", 540, 1235);

    const link = document.createElement("a");
    link.download = "Khushi_2027_Fortune.png";
    link.href = out.toDataURL("image/png");
    link.click();
    onShowToast?.("📥 Fortune Card saved as Khushi_2027_Fortune.png!", "gold");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="glass-plum rounded-3xl p-5 sm:p-7">
        <h2 className="font-cursive text-3xl text-[#fde047] sm:text-4xl">
          {E53_DATA.title}
        </h2>
        <p className="mt-1 text-xs text-[#ffd7eb] sm:text-sm">
          {E53_DATA.subtitle}
        </p>

        {/* Crystal Ball */}
        <div className="relative mx-auto mt-5 flex h-56 w-56 items-center justify-center">
          <div
            style={{
              background: `conic-gradient(#fde047 ${holdProgress * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
            }}
            className="flex h-56 w-56 items-center justify-center rounded-full p-2 shadow-[0_0_45px_rgba(244,114,182,0.35)]"
          >
            <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[#fde047]/65 bg-[#0b0515]">
              <canvas
                ref={canvasRef}
                className="h-full w-full rounded-full"
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl">{isHolding ? "✨" : "🔮"}</span>
                {holdProgress > 0 && (
                  <span className="mt-1 rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#fde047]">
                    {holdProgress}%
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Hold-to-Scan Button */}
        <div className="mt-5">
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            className="inline-flex cursor-pointer touch-none select-none items-center gap-2 rounded-full bg-gradient-to-r from-[#f472b6] to-[#fde047] px-6 py-3 text-xs font-extrabold text-[#17061b] shadow-lg"
          >
            <Sparkles className="h-4 w-4" /> ✋ Press & Hold to Scan Your 2027 Aura
          </m.button>
          <p className="mt-2 text-[11px] text-[#ffd7eb]/80">
            Fortunes Scanned: {scannedList.length} / 2 needed for puzzle piece
          </p>
        </div>

        {/* Fortune Result */}
        <AnimatePresence mode="wait">
          {activeFortune && (
            <m.div
              key={activeFortune.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 rounded-2xl border border-[#fde047]/55 bg-[#12061c]/90 p-5"
            >
              <span className="inline-block rounded-full bg-[#7ef7b8]/20 px-3 py-0.5 font-mono text-[11px] font-bold text-[#a5ffd0]">
                {activeFortune.luckScore}
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-[#fde047]">
                {activeFortune.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white sm:text-sm">
                {activeFortune.prediction}
              </p>
              <p className="mt-2 text-xs italic text-[#f9a8d4]">
                {activeFortune.mantra}
              </p>

              <button
                type="button"
                onClick={handleSaveFortunePng}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fde047]/65 bg-[#fde047]/15 px-4 py-2 text-xs font-bold text-[#fde047] hover:bg-[#fde047]/25"
              >
                <Download className="h-3.5 w-3.5" /> 📥 Save Fortune Card (PNG)
              </button>
            </m.div>
          )}
        </AnimatePresence>

        {completedSent && (
          <p className="mt-4 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Crystal Aura Scanner Completed!
          </p>
        )}
      </div>
    </div>
  );
}
