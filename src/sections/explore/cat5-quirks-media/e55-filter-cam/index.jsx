import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Download, Sparkles, CheckCircle2 } from "lucide-react";
import { E55_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function drawIllustratedAvatar(ctx, w, h, vibe, tick) {
  const grad = ctx.createRadialGradient(
    w / 2,
    h * 0.42,
    30,
    w / 2,
    h / 2,
    w * 0.72
  );
  grad.addColorStop(0, vibe.bgInner);
  grad.addColorStop(0.6, "#1b0926");
  grad.addColorStop(1, vibe.bgOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Floating ambient bokeh
  for (let i = 0; i < 16; i += 1) {
    const bx = ((i * 73 + tick * 0.35) % (w + 40)) - 20;
    const by = (i * 97 + Math.sin(tick * 0.03 + i) * 14) % h;
    ctx.beginPath();
    ctx.arc(bx, by, 6 + (i % 4) * 4, 0, Math.PI * 2);
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(244,114,182,0.18)" : "rgba(253,224,71,0.16)";
    ctx.fill();
  }

  ctx.save();
  ctx.translate(w / 2, h * 0.56);

  // Shoulders / hoodie
  ctx.fillStyle = vibe.hoodieColor;
  ctx.beginPath();
  ctx.ellipse(0, 128, 125, 75, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Hair back
  ctx.fillStyle = "#1d0d1d";
  ctx.beginPath();
  ctx.arc(0, -18, 102, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = "#ffe0c8";
  ctx.beginPath();
  ctx.arc(0, -10, 78, 0, Math.PI * 2);
  ctx.fill();

  // Hair bangs
  ctx.fillStyle = "#1d0d1d";
  ctx.beginPath();
  ctx.arc(0, -34, 80, Math.PI, Math.PI * 2);
  ctx.fill();

  // Rosy blush cheeks
  ctx.fillStyle = "rgba(244, 114, 182, 0.42)";
  ctx.beginPath();
  ctx.ellipse(-42, 6, 15, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(42, 6, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = "#220c24";
  ctx.beginPath();
  ctx.arc(-28, -12, 7.5, 0, Math.PI * 2);
  ctx.arc(28, -12, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-26, -15, 2.5, 0, Math.PI * 2);
  ctx.arc(30, -15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = "#b91c5c";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 10, 20, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Cozy vibe extra glasses accent
  if (vibe.id === "cozy") {
    ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-28, -12, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(28, -12, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFrameOverlay(ctx, w, h, filterId, tick) {
  ctx.save();
  if (filterId === "chashma") {
    const cx = w / 2;
    const cy = h * 0.48;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 7;
    ctx.fillStyle = "rgba(255, 224, 102, 0.14)";
    ctx.beginPath();
    ctx.arc(cx - 56, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 56, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.stroke();

    ctx.font = "bold 20px sans-serif";
    ctx.fillStyle = "#fde047";
    ctx.textAlign = "center";
    ctx.fillText("★ CHASHMA SWAG 100% ★", w / 2, h - 28);
  } else if (filterId === "crown") {
    const bob = Math.sin(tick * 0.08) * 4;
    ctx.font = "76px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("👑", w / 2, h * 0.24 + bob);
    ctx.font = "26px sans-serif";
    ctx.fillText("✨", w * 0.26, h * 0.25);
    ctx.fillText("✨", w * 0.74, h * 0.25);
    ctx.font = "bold 20px sans-serif";
    ctx.fillStyle = "#fde047";
    ctx.fillText("ROYAL BIRTHDAY QUEEN", w / 2, h - 28);
  } else if (filterId === "yellow-rose") {
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.fillStyle = "#fff8eb";
    ctx.fillRect(0, h - 78, w, 78);
    ctx.fillStyle = "#31103a";
    ctx.font = "bold 19px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText('"Zero Makeup, 1000% Glow" 🌹💛', w / 2, h - 34);
    ctx.font = "34px sans-serif";
    ctx.fillText("🌹", 46, 54);
    ctx.fillText("🌹", w - 46, 54);
  } else if (filterId === "evilkm") {
    ctx.fillStyle = "rgba(255, 210, 120, 0.09)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0, 0, 0, 0.68)";
    ctx.fillRect(0, h * 0.76, w, 48);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("👻 EVILKM VINTAGE FRAME • STREAK 🔥", w / 2, h * 0.76 + 31);
  } else if (filterId === "butterfly") {
    const spots = [
      { x: 0.18, y: 0.25 },
      { x: 0.82, y: 0.28 },
      { x: 0.16, y: 0.68 },
      { x: 0.84, y: 0.65 },
      { x: 0.5, y: 0.16 },
    ];
    ctx.font = "32px sans-serif";
    ctx.textAlign = "center";
    spots.forEach((sp, i) => {
      const dx = Math.sin(tick * 0.05 + i) * 8;
      const dy = Math.cos(tick * 0.06 + i) * 7;
      ctx.fillText("🦋", w * sp.x + dx, h * sp.y + dy);
    });
    ctx.font = "bold 19px sans-serif";
    ctx.fillStyle = "#f9a8d4";
    ctx.fillText("✦ BUTTERFLIES AURA ✦", w / 2, h - 26);
  }
  ctx.restore();
}

export default function E55AvatarStudio({ onComplete, onShowToast }) {
  const canvasRef = useRef(null);

  const [selectedVibeId, setSelectedVibeId] = useState(E55_DATA.vibes[0].id);
  const [selectedFilterId, setSelectedFilterId] = useState(
    E55_DATA.filters[0].id
  );
  const [triedFilters, setTriedFilters] = useState([E55_DATA.filters[0].id]);
  const [capturesCount, setCapturesCount] = useState(0);
  const [flashWhite, setFlashWhite] = useState(false);
  const [completedSent, setCompletedSent] = useState(false);

  const activeVibe =
    E55_DATA.vibes.find((v) => v.id === selectedVibeId) || E55_DATA.vibes[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const w = 480;
    const h = 480;
    canvas.width = w;
    canvas.height = h;

    let tick = 0;
    let rafId = 0;

    const renderFrame = () => {
      tick += 1;
      drawIllustratedAvatar(ctx, w, h, activeVibe, tick);
      drawFrameOverlay(ctx, w, h, selectedFilterId, tick);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeVibe, selectedFilterId]);

  const handlePickFilter = (filterId) => {
    triggerHaptic(10);
    setSelectedFilterId(filterId);
    setTriedFilters((prev) =>
      prev.includes(filterId) ? prev : [...prev, filterId]
    );
  };

  const handleSaveAvatarCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    triggerHaptic([16, 30, 16]);
    setFlashWhite(true);
    window.setTimeout(() => setFlashWhite(false), 180);

    const link = document.createElement("a");
    link.download = "Khushi_Avatar_Card.png";
    link.href = canvas.toDataURL("image/png");
    link.click();

    const nextCaptures = capturesCount + 1;
    setCapturesCount(nextCaptures);

    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#fde047", "#f472b6", "#fff"],
      });
    } catch {
      // Ignore
    }

    onShowToast?.("📸 Saved Khushi_Avatar_Card.png!", "gold");

    if (triedFilters.length >= 2 && nextCaptures >= 1 && !completedSent) {
      setCompletedSent(true);
      const favFilter =
        E55_DATA.filters.find((f) => f.id === selectedFilterId)?.label ||
        selectedFilterId;
      logChoice({
        section: "E55 Avatar Studio",
        action: "Avatar Card Saved",
        detail: `Vibe: ${activeVibe.label} | Frame: ${favFilter}`,
      });
      onComplete?.(`Created Avatar Card (${activeVibe.label} + ${favFilter})`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="glass-plum rounded-3xl p-5 sm:p-6">
        <h2 className="font-cursive text-3xl text-[#fde047] sm:text-4xl">
          {E55_DATA.title}
        </h2>
        <p className="mt-1 text-xs font-medium text-[#ffd7eb] sm:text-sm">
          {E55_DATA.subtitle}
        </p>

        {/* 3 Switchable Avatar Vibes */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {E55_DATA.vibes.map((v) => {
            const active = v.id === selectedVibeId;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setSelectedVibeId(v.id);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold ${
                  active
                    ? "border-[#fde047] bg-[#fde047]/20 text-[#fde047]"
                    : "border-white/20 bg-white/10 text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> {v.label}
              </button>
            );
          })}
        </div>

        {/* Square Avatar Canvas */}
        <div className="relative mx-auto mt-4 aspect-square w-full max-w-[340px] overflow-hidden rounded-3xl border-2 border-[#fde047]/55 bg-[#0b0412] shadow-2xl">
          <canvas ref={canvasRef} className="h-full w-full object-cover" />
          {flashWhite && (
            <div className="pointer-events-none absolute inset-0 bg-white/85" />
          )}
        </div>

        {/* 5 Frame Overlays */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {E55_DATA.filters.map((f) => {
            const active = f.id === selectedFilterId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handlePickFilter(f.id)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold ${
                  active
                    ? "border-[#fde047] bg-[#fde047] text-[#17061b]"
                    : "border-white/15 bg-white/8 text-white hover:bg-white/15"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Save Button */}
        <div className="mt-5">
          <m.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleSaveAvatarCard}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f472b6] to-[#fde047] px-6 py-3 text-xs font-extrabold text-[#17061b] shadow-lg"
          >
            <Download className="h-4 w-4" /> 📸 Save Avatar Card (PNG)
          </m.button>
          <p className="mt-2 text-[11px] text-[#ffd7eb]/80">
            Frames Tried: {triedFilters.length}/5 (Min 2 + 1 save)
          </p>
        </div>

        {completedSent && (
          <p className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Avatar Studio Completed!
          </p>
        )}
      </div>
    </div>
  );
}
