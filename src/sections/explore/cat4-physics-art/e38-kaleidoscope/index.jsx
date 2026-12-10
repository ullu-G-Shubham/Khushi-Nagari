import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Sparkles, CheckCircle2, Play, Pause } from "lucide-react";
import { E38_DATA } from "./data";
import { checkOptionalMediaExists, getMediaUrl } from "../../../../utils/mediaHelper";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function drawKaleidoscopeToContext(ctx, size, state, customImg) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.46;
  const slices = state.slices;
  const sliceAngle = (Math.PI * 2) / slices;

  // Background
  const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.55);
  bg.addColorStop(0, "#1c0b2b");
  bg.addColorStop(1, "#06040e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  for (let i = 0; i < slices; i += 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i * sliceAngle + state.angle);
    if (i % 2 === 1) ctx.scale(1, -1);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius + 4, 0, sliceAngle + 0.02);
    ctx.closePath();
    ctx.clip();

    if (state.pack.id === "photo-prism" && customImg) {
      ctx.save();
      ctx.rotate(state.shift * 0.02);
      ctx.drawImage(
        customImg,
        -radius * 0.5 + (state.shift % 40),
        -radius * 0.5,
        radius * 1.4,
        radius * 1.4
      );
      ctx.restore();
    } else {
      // Procedural prism gems
      for (let g = 0; g < state.gems.length; g += 1) {
        const gem = state.gems[g];
        const gx = (gem.r * radius) * Math.cos(gem.a + state.shift * 0.012);
        const gy = (gem.r * radius) * Math.sin(gem.a + state.shift * 0.012);
        ctx.fillStyle = gem.color;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(gx, gy, gem.size * (size / 360), 0, Math.PI * 2);
        ctx.fill();

        if (g % 3 === 0) {
          ctx.globalAlpha = 0.92;
          ctx.font = `${Math.round(18 * (size / 360))}px Arial`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(gem.glyph, gx, gy);
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  ctx.restore();

  // Golden circular frame
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = Math.max(3, size * 0.01);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function createRandomGems(pack) {
  return Array.from({ length: 16 }, (_, i) => ({
    r: 0.14 + ((i * 0.19) % 0.8),
    a: ((i * 0.42) % 0.9) * 0.8,
    size: 10 + (i % 5) * 6,
    color: pack.colors[i % pack.colors.length],
    glyph: pack.glyphs[i % pack.glyphs.length],
  }));
}

export default function E38Kaleidoscope({ onComplete, onShowToast }) {
  const [slices, setSlices] = useState(8);
  const [packId, setPackId] = useState("rose-gold");
  const [autoRotate, setAutoRotate] = useState(true);
  const [usedPacks, setUsedPacks] = useState(["rose-gold"]);
  const [savedOnce, setSavedOnce] = useState(false);
  const [lockedDone, setLockedDone] = useState(false);

  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const customImgRef = useRef(null);
  const dragRef = useRef({ active: false, lastX: 0 });

  const curPack =
    E38_DATA.gemPacks.find((p) => p.id === packId) || E38_DATA.gemPacks[0];

  const simRef = useRef({
    slices: 8,
    pack: curPack,
    angle: 0,
    shift: 0,
    autoRotate: true,
    gems: createRandomGems(curPack),
  });

  simRef.current.slices = slices;
  simRef.current.pack = curPack;
  simRef.current.autoRotate = autoRotate;

  useEffect(() => {
    let active = true;
    checkOptionalMediaExists(E38_DATA.optionalPhotoPath).then((exists) => {
      if (!active || !exists) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = getMediaUrl(E38_DATA.optionalPhotoPath);
      img.onload = () => {
        if (active) customImgRef.current = img;
      };
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const loop = () => {
      const dpr = window.devicePixelRatio || 1;
      const cssSize = canvas.clientWidth || 320;
      if (canvas.width !== Math.floor(cssSize * dpr)) {
        canvas.width = Math.floor(cssSize * dpr);
        canvas.height = Math.floor(cssSize * dpr);
      }

      if (simRef.current.autoRotate && !dragRef.current.active) {
        simRef.current.angle += 0.0045;
        simRef.current.shift += 0.35;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      drawKaleidoscopeToContext(ctx, cssSize, simRef.current, customImgRef.current);
      ctx.restore();

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePackSelect = (pack) => {
    triggerHaptic(12);
    setPackId(pack.id);
    simRef.current.gems = createRandomGems(pack);
    if (!usedPacks.includes(pack.id)) {
      setUsedPacks((prev) => [...prev, pack.id]);
    }
  };

  const handleShakeGems = () => {
    triggerHaptic(16);
    simRef.current.gems = createRandomGems(curPack);
    simRef.current.shift += 35;
  };

  const handleSaveWallpaper = () => {
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = 1080;
    exportCanvas.height = 1080;
    const ctx = exportCanvas.getContext("2d");
    drawKaleidoscopeToContext(ctx, 1080, simRef.current, customImgRef.current);

    ctx.fillStyle = "rgba(255, 224, 102, 0.9)";
    ctx.font = "italic bold 34px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText("For Khushi Ji ♡", 1030, 1035);

    const a = document.createElement("a");
    a.href = exportCanvas.toDataURL("image/png");
    a.download = "Khushi_Kaleidoscope.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setSavedOnce(true);
    onShowToast?.("📥 Khushi_Kaleidoscope.png saved!", "success");
  };

  const canLock = usedPacks.length >= 2 || savedOnce;

  const handleLockMandala = () => {
    triggerHaptic([18, 35, 18]);
    setLockedDone(true);
    logChoice({
      section: "E38 Kaleidoscope",
      action: "Mandala Saved",
      detail: `Gem Pack: ${curPack.label} • Slices: ${slices}`,
    });
    onComplete?.(`Kaleidoscope Mandala (${curPack.label})`);
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="glass-plum rounded-3xl p-4 text-center sm:p-6">
        {/* Slices + Auto-Rotate */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {E38_DATA.slicesOptions.map((sl) => (
              <button
                key={sl}
                type="button"
                onClick={() => setSlices(sl)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                  slices === sl
                    ? "border-[#fde047] bg-[#fde047]/20 text-[#fde047]"
                    : "border-white/15 bg-white/8 text-white/75"
                }`}
              >
                {sl} Mirrors
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRotate((a) => !a)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white"
          >
            {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoRotate ? "Auto-Rotate ON" : "Paused"}</span>
          </button>
        </div>

        {/* Circular Canvas Tube */}
        <div className="mx-auto aspect-square w-full max-w-[330px]">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              dragRef.current = { active: true, lastX: e.clientX };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              dragRef.current.lastX = e.clientX;
              simRef.current.angle += dx * 0.012;
              simRef.current.shift += dx * 0.8;
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            className="h-full w-full touch-none cursor-grab rounded-full active:cursor-grabbing"
          />
        </div>

        {/* Gem Packs */}
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {E38_DATA.gemPacks.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => handlePackSelect(pack)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold ${
                packId === pack.id
                  ? "border-[#ff7eb3] bg-[#ff7eb3]/20 text-[#ffd1e6]"
                  : "border-white/15 bg-white/8 text-white/80"
              }`}
            >
              {pack.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={handleShakeGems}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Shake Gems ✨
          </button>

          <button
            type="button"
            onClick={handleSaveWallpaper}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fde047]/55 bg-[#fde047]/15 px-4 py-2 text-xs font-bold text-[#fde047]"
          >
            <Download className="h-3.5 w-3.5" /> 📥 Save Wallpaper (PNG)
          </button>

          <button
            type="button"
            disabled={!canLock}
            onClick={handleLockMandala}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold ${
              canLock
                ? "cursor-pointer bg-gradient-to-r from-[#c084fc] to-[#fde047] text-[#17061b]"
                : "cursor-not-allowed bg-white/10 text-white/40"
            }`}
          >
            {lockedDone ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Mandala Locked ✓
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Lock My Mandala ✨
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
