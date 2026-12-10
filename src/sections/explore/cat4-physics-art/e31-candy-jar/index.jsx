import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import confetti from "canvas-confetti";
import { CheckCircle2, Sparkles } from "lucide-react";
import { E31_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

const JAR_W = 360;
const JAR_H = 420;

export default function E31CandyJar({
  progressState,
  onComplete,
  onUnlockKey,
  onShowToast,
}) {
  const [droppedCount, setDroppedCount] = useState(0);
  const [gravityId, setGravityId] = useState("down");
  const [changedGravity, setChangedGravity] = useState(false);
  const [sealed, setSealed] = useState(false);

  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const runnerRef = useRef(null);
  const rafRef = useRef(null);
  const keyBodyRef = useRef(null);
  const keyFoundRef = useRef(
    Boolean(progressState?.foundKeys?.includes("key-19"))
  );

  const createCandyBody = (kind, x, y) => {
    const { Bodies } = Matter;
    if (kind === "pill") {
      const text =
        E31_DATA.compliments[
          Math.floor(Math.random() * E31_DATA.compliments.length)
        ];
      const body = Bodies.rectangle(x, y, 110, 26, {
        restitution: 0.6,
        friction: 0.25,
        chamfer: { radius: 13 },
      });
      body.plugin = { kind: "pill", text };
      return body;
    }

    const emoji =
      kind === "kitkat" ? "🍫" : kind === "rose" ? "💛" : "🍦";
    const body = Bodies.circle(x, y, 19, {
      restitution: 0.65,
      friction: 0.2,
    });
    body.plugin = { kind, emoji };
    return body;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = JAR_W * dpr;
    canvas.height = JAR_H * dpr;
    const ctx = canvas.getContext("2d");

    const engine = Matter.Engine.create();
    engine.gravity.x = 0;
    engine.gravity.y = 1;
    engineRef.current = engine;

    const { Bodies, World, Runner, Mouse, MouseConstraint } = Matter;

    // Glass jar walls
    const wallOpts = { isStatic: true, restitution: 0.5, friction: 0.3 };
    const walls = [
      Bodies.rectangle(JAR_W / 2, JAR_H + 20, JAR_W + 40, 44, wallOpts), // bottom
      Bodies.rectangle(JAR_W / 2, -20, JAR_W + 40, 44, wallOpts), // top lid
      Bodies.rectangle(-20, JAR_H / 2, 44, JAR_H + 40, wallOpts), // left
      Bodies.rectangle(JAR_W + 20, JAR_H / 2, 44, JAR_H + 40, wallOpts), // right
    ];
    World.add(engine.world, walls);

    // Subtle glowing Key #19 resting near the bottom floor
    const keyBody = Bodies.circle(JAR_W / 2, JAR_H - 22, 16, {
      restitution: 0.45,
      friction: 0.4,
      density: 0.004,
    });
    keyBody.plugin = { kind: "key-19", emoji: "🗝️" };
    keyBodyRef.current = keyBody;
    World.add(engine.world, keyBody);

    // Pre-fill 14 candies/roses covering the bottom key
    const prefill = [];
    const kinds = ["kitkat", "rose", "icecream", "pill"];
    for (let i = 0; i < 14; i += 1) {
      const k = kinds[i % kinds.length];
      prefill.push(
        createCandyBody(k, 70 + (i % 5) * 52, 160 + Math.floor(i / 5) * 48)
      );
    }
    World.add(engine.world, prefill);

    // Pointer / Touch Drag Constraint
    const mouse = Mouse.create(canvas);
    mouse.pixelRatio = dpr;
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.22, render: { visible: false } },
    });
    World.add(engine.world, mouseConstraint);

    const runner = Runner.create();
    runnerRef.current = runner;
    Runner.run(runner, engine);

    const renderLoop = () => {
      ctx.save();
      ctx.scale(dpr, dpr);

      // Dark-gold glass jar backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, JAR_H);
      bg.addColorStop(0, "#12071d");
      bg.addColorStop(1, "#221026");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, JAR_W, JAR_H);

      // Draw all bodies
      const bodies = Matter.Composite.allBodies(engine.world);
      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        if (b.isStatic || !b.plugin) continue;

        ctx.save();
        ctx.translate(b.position.x, b.position.y);
        ctx.rotate(b.angle);

        if (b.plugin.kind === "pill") {
          ctx.fillStyle = "rgba(192, 132, 252, 0.25)";
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(-55, -13, 110, 26, 13);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffe066";
          ctx.font = "bold 10px Poppins, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(b.plugin.text, 0, 0);
        } else if (b.plugin.kind === "key-19") {
          ctx.shadowColor = "#fde047";
          ctx.shadowBlur = 16;
          ctx.font = "24px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🗝️", 0, 0);
        } else {
          ctx.font = "26px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(b.plugin.emoji, 0, 0);
        }

        ctx.restore();
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(renderLoop);
    };

    rafRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (runnerRef.current) Runner.stop(runnerRef.current);
      Mouse.clearSourceEvents(mouse);
      World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, []);

  const handleDropItem = (kind, customX = null, customY = null) => {
    if (!engineRef.current) return;
    triggerHaptic(12);
    const x = customX ?? 75 + Math.random() * (JAR_W - 150);
    const y = customY ?? 45;
    const body = createCandyBody(kind, x, y);
    Matter.World.add(engineRef.current.world, body);
    setDroppedCount((c) => c + 1);
  };

  const handleSetGravity = (mode) => {
    if (!engineRef.current) return;
    triggerHaptic(14);
    setGravityId(mode.id);
    setChangedGravity(true);
    engineRef.current.gravity.x = mode.gx;
    engineRef.current.gravity.y = mode.gy;
  };

  const handleCanvasTap = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || !keyBodyRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * JAR_W;
    const y = ((e.clientY - rect.top) / rect.height) * JAR_H;

    // Check if user tapped Key #19 directly
    const kb = keyBodyRef.current;
    if (Math.hypot(x - kb.position.x, y - kb.position.y) <= 28) {
      if (!keyFoundRef.current) {
        keyFoundRef.current = true;
        try {
          confetti({ particleCount: 70, spread: 75, origin: { y: 0.65 } });
        } catch {
          // Ignore
        }
        onUnlockKey?.("key-19");
      }
    }
  };

  const canSeal =
    (droppedCount >= 6 && changedGravity) || keyFoundRef.current;

  const handleSealJar = () => {
    triggerHaptic([18, 35, 18]);
    setSealed(true);
    logChoice({
      section: "E31 Candy Jar",
      action: "Jar Sealed",
      detail: `Dropped ${droppedCount} items • Gravity: ${gravityId}`,
    });
    onComplete?.(`Candy Jar Sealed (${droppedCount} treats dropped)`);
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="glass-plum rounded-3xl p-4 sm:p-6">
        {/* Drop Toolbar */}
        <div className="mb-3 flex flex-wrap justify-center gap-1.5">
          {E31_DATA.dropPresets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleDropItem(p.kind)}
              className="cursor-pointer rounded-full border border-[#fde047]/40 bg-[#25112c] px-3 py-1.5 text-xs font-bold text-[#fde047] hover:bg-[#34183d]"
            >
              + {p.label}
            </button>
          ))}
        </div>

        {/* Sleek Dark-Gold Glass Jar Canvas */}
        <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-3xl border-4 border-[#fde047]/45 shadow-[0_0_32px_rgba(192,132,252,0.28)]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasTap}
            className="block h-[420px] w-full touch-none cursor-grab active:cursor-grabbing"
          />
        </div>

        {/* Gravity Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {E31_DATA.gravityModes.map((gm) => (
            <button
              key={gm.id}
              type="button"
              onClick={() => handleSetGravity(gm)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold ${
                gravityId === gm.id
                  ? "border-[#38bdf8] bg-[#38bdf8]/20 text-[#bae6fd]"
                  : "border-white/15 bg-white/8 text-white/80"
              }`}
            >
              {gm.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 text-xs sm:flex-row">
          <span className="text-[#ffb6d5]">
            Dropped: {droppedCount}/6 • Toss candies aside to check bottom!
          </span>
          <button
            type="button"
            disabled={!canSeal}
            onClick={handleSealJar}
            className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 font-bold ${
              canSeal
                ? "cursor-pointer bg-gradient-to-r from-[#c084fc] to-[#fde047] text-[#17061b]"
                : "cursor-not-allowed bg-white/10 text-white/40"
            }`}
          >
            {sealed ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Jar Sealed ✓
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Seal My Candy Jar 💛
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
