import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { E63_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

const DOME_SIZE = 320;

export default function E63SnowGlobe({ onComplete, onShowToast }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef(
    Array.from({ length: 75 }, (_, i) => ({
      x: 50 + ((i * 37) % 220),
      y: 45 + ((i * 59) % 210),
      vx: (Math.random() - 0.5) * 0.6,
      vy: 0.35 + (i % 4) * 0.2,
      size: 10 + (i % 3) * 4,
      idx: i,
    }))
  );
  const swirlImpulseRef = useRef(0);
  const lastDragRef = useRef({ x: 0, y: 0 });

  const [themeIdx, setThemeIdx] = useState(0);
  const [swirlCount, setSwirlCount] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [completedSent, setCompletedSent] = useState(false);

  const activeTheme = E63_DATA.themes[themeIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = DOME_SIZE * dpr;
    canvas.height = DOME_SIZE * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, DOME_SIZE, DOME_SIZE);
      const cx = DOME_SIZE / 2;
      const cy = DOME_SIZE / 2;
      const r = 148;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Night garden sky
      const sky = ctx.createRadialGradient(cx, 110, 15, cx, cy, r);
      sky.addColorStop(0, "#3b1720");
      sky.addColorStop(0.7, "#1a0a14");
      sky.addColorStop(1, "#0d060b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, DOME_SIZE, DOME_SIZE);

      // Garden hill + miniature scene (bench + yellow roses + star)
      ctx.fillStyle = "#162614";
      ctx.beginPath();
      ctx.ellipse(cx, 275, 160, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "center";
      ctx.font = "28px sans-serif";
      ctx.fillText("🌹", cx - 54, 246);
      ctx.fillText("🌹", cx + 54, 246);
      ctx.font = "36px sans-serif";
      ctx.fillText("🪑", cx, 246);
      ctx.font = "24px sans-serif";
      ctx.fillText("👓✨", cx, 102);

      // Particle fluid swirl physics
      const swirl = swirlImpulseRef.current;
      swirlImpulseRef.current *= 0.96;

      const list = particlesRef.current;
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        if (swirl > 0.2) {
          const dx = p.x - cx;
          const dy = p.y - cy;
          p.vx += (-dy * 0.008 + (Math.random() - 0.5) * 0.6) * swirl * 0.15;
          p.vy += (dx * 0.008 - 0.2) * swirl * 0.15;
        }
        p.vx *= 0.985;
        p.vy = p.vy * 0.97 + 0.025;
        p.x += p.vx;
        p.y += p.vy;

        if (p.y > 272) {
          p.y = 35;
          p.x = cx + (Math.random() - 0.5) * 200;
          p.vy = 0.35;
        }
        if (p.x < 24) p.x = DOME_SIZE - 28;
        if (p.x > DOME_SIZE - 24) p.x = 28;

        const ch = activeTheme.chars[p.idx % activeTheme.chars.length];
        ctx.font = `${p.size}px sans-serif`;
        ctx.fillText(ch, p.x, p.y);
      }

      // Subtle glass specular highlight
      const glare = ctx.createLinearGradient(25, 25, 175, 175);
      glare.addColorStop(0, "rgba(255,255,255,0.28)");
      glare.addColorStop(0.5, "rgba(255,255,255,0.0)");
      ctx.fillStyle = glare;
      ctx.fillRect(0, 0, DOME_SIZE, DOME_SIZE);

      ctx.restore();

      // Golden Dome Ring
      ctx.strokeStyle = "rgba(255, 224, 102, 0.72)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTheme]);

  const triggerSwirl = () => {
    triggerHaptic(14);
    swirlImpulseRef.current = 4.5;
    const nextSwirl = swirlCount + 1;
    setSwirlCount(nextSwirl);
    setQuoteIdx((q) => (q + 1) % E63_DATA.quotes.length);

    if (nextSwirl >= 3 && !completedSent) {
      setCompletedSent(true);
      logChoice({
        section: "E63 Snow Globe",
        action: "Dreamy Garden Swirled",
        detail: `Favourite mode: ${activeTheme.label}`,
      });
      onShowToast?.("❄️ Garden Snow Globe Magic Unlocked!", "gold");
      onComplete?.(`Swirled Snow Globe 3+ times (${activeTheme.label})`);
    }
  };

  const handleDomeMove = (e) => {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    const dx = Math.abs(e.clientX - lastDragRef.current.x);
    const dy = Math.abs(e.clientY - lastDragRef.current.y);
    if (dx + dy > 42) {
      lastDragRef.current = { x: e.clientX, y: e.clientY };
      triggerSwirl();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="glass-plum rounded-3xl p-5 sm:p-7">
        <h2 className="font-cursive text-3xl text-[#ffe066] sm:text-4xl">
          {E63_DATA.title}
        </h2>
        <p className="mt-1 text-xs text-[#ffd7eb] sm:text-sm">
          {E63_DATA.subtitle}
        </p>

        {/* Theme Switcher */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {E63_DATA.themes.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setThemeIdx(idx);
              }}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                idx === themeIdx
                  ? "border-[#ffe066] bg-[#ffe066] text-[#17061b]"
                  : "border-white/15 bg-white/8 text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Canvas Globe */}
        <div className="mx-auto mt-5 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              lastDragRef.current = { x: e.clientX, y: e.clientY };
              triggerSwirl();
            }}
            onPointerMove={handleDomeMove}
            className="h-[300px] w-[300px] cursor-grab touch-none rounded-full active:cursor-grabbing sm:h-[320px] sm:w-[320px]"
          />

          {/* Golden Plaque Base */}
          <div className="-mt-4 w-full max-w-[290px] rounded-2xl border-2 border-[#ffe066] bg-gradient-to-r from-[#42230a] via-[#2c1509] to-[#42230a] px-4 py-3 shadow-2xl">
            <p className="text-[11px] font-bold leading-relaxed text-[#ffe066]">
              "{E63_DATA.quotes[quoteIdx]}"
            </p>
          </div>
        </div>

        <div className="mt-5">
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={triggerSwirl}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#ff7eb3] to-[#ffe066] px-6 py-2.5 text-xs font-extrabold text-[#17061b] shadow-lg"
          >
            <Sparkles className="h-4 w-4" /> ✨ Swirl Globe ({swirlCount}/3)
          </m.button>
        </div>

        {completedSent && (
          <p className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Snow Globe Magic Completed!
          </p>
        )}
      </div>
    </div>
  );
}
