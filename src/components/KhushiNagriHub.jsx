import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { m, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import {
  Map as MapIcon,
  LayoutGrid,
  ArrowLeft,
  Lock,
  X,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Sparkles,
} from "lucide-react";
import {
  TOWN_STAGE_SIZE,
  TOWN_LANDMARKS,
  TOWN_NPCS,
  ALARM_GHAR_DATA,
  BUTTERFLY_GUIDE_COPY,
  EXPLORE_CATEGORIES,
  EXPLORE_ITEMS,
} from "../sections/explore/khushiNagriData";
import { SECRET_VAULTS } from "../config/keysConfig";
import { triggerHaptic } from "../engine/hapticsEngine";
import { logChoice } from "../engine/choiceLogger";

const TOTAL_TRACKABLE_SPOTS =
  TOWN_LANDMARKS.length + TOWN_NPCS.length + 1; // 8 landmarks + 3 NPCs + Alarm Ghar = 12

function PinkLotusSvg() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="mx-auto h-9 w-9 drop-shadow-[0_0_10px_rgba(244,114,182,0.8)]"
      aria-hidden="true"
    >
      {/* Lily pad base */}
      <ellipse cx="24" cy="36" rx="18" ry="5" fill="#15803d" opacity="0.85" />
      {/* Outer petals */}
      <path
        d="M24 33 C14 33 7 25 10 17 C15 19 20 24 24 33 Z"
        fill="#ec4899"
      />
      <path
        d="M24 33 C34 33 41 25 38 17 C33 19 28 24 24 33 Z"
        fill="#ec4899"
      />
      {/* Mid petals */}
      <path
        d="M24 33 C16 28 14 16 18 11 C21 15 23 22 24 33 Z"
        fill="#f472b6"
      />
      <path
        d="M24 33 C32 28 34 16 30 11 C27 15 25 22 24 33 Z"
        fill="#f472b6"
      />
      {/* Center petal */}
      <path
        d="M24 33 C19 24 20 12 24 7 C28 12 29 24 24 33 Z"
        fill="#fbcfe8"
      />
      <circle cx="24" cy="24" r="2.2" fill="#fde047" />
    </svg>
  );
}

function CuteEarthwormSvg() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-7 w-7 drop-shadow-[0_0_6px_rgba(251,146,60,0.7)]"
      aria-hidden="true"
    >
      <path
        d="M6 27 Q11 16 17 24 T28 20 Q33 17 34 22"
        fill="none"
        stroke="#fb7185"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M12 21 L12 23 M19 23 L19 25 M26 20 L26 22"
        stroke="#9f1239"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="32.5" cy="18.5" r="1.4" fill="#ffffff" />
      <circle cx="32.8" cy="18.5" r="0.7" fill="#17061b" />
    </svg>
  );
}

export default function KhushiNagriHub({
  progressState,
  onVisitTownSpot,
  onUnlockKey,
  onOpenVault,
  onOpenExploreItem,
  onBackToMain,
  onShowToast,
}) {
  const [viewMode, setViewMode] = useState("map"); // "map" | "categories"
  const [activeCategoryId, setActiveCategoryId] = useState("cat-1");
  const [drawerCatId, setDrawerCatId] = useState(null);
  const [vaultPalaceOpen, setVaultPalaceOpen] = useState(false);

  const [isDayMode, setIsDayMode] = useState(false);
  const [moonTaps, setMoonTaps] = useState(0);
  const [alarmPopupOpen, setAlarmPopupOpen] = useState(false);

  const [angoorClicks, setAngoorClicks] = useState(0);
  const [wormShaking, setWormShaking] = useState(false);
  const [butterflyIdle, setButterflyIdle] = useState(false);
  const [previewCake72, setPreviewCake72] = useState(false);

  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);

  const viewportRef = useRef(null);
  const idleTimerRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  // Smooth 60fps MotionValues for zero React re-renders during drag/zoom
  const panX = useMotionValue(0);
  const panY = useMotionValue(0);
  const zoomMv = useMotionValue(1);

  const getRelativeOffset = useCallback((val, axis, curZoom) => {
    const vp = viewportRef.current;
    const size = vp
      ? axis === "x"
        ? vp.clientWidth
        : vp.clientHeight
      : axis === "x"
        ? 1000
        : 600;
    const stageCenter =
      axis === "x" ? TOWN_STAGE_SIZE.centerX : TOWN_STAGE_SIZE.centerY;
    return size / 2 - stageCenter * curZoom;
  }, []);

  const skyX = useTransform([panX, zoomMv], ([x, z]) => {
    const base = getRelativeOffset(x, "x", z);
    return base + (x - base) * 0.25;
  });
  const skyY = useTransform([panY, zoomMv], ([y, z]) => {
    const base = getRelativeOffset(y, "y", z);
    return base + (y - base) * 0.25;
  });
  const midX = useTransform([panX, zoomMv], ([x, z]) => {
    const base = getRelativeOffset(x, "x", z);
    return base + (x - base) * 0.55;
  });
  const midY = useTransform([panY, zoomMv], ([y, z]) => {
    const base = getRelativeOffset(y, "y", z);
    return base + (y - base) * 0.55;
  });
  const fgX = useTransform([panX, zoomMv], ([x, z]) => {
    const base = getRelativeOffset(x, "x", z);
    return base + (x - base) * 1.15;
  });
  const fgY = useTransform([panY, zoomMv], ([y, z]) => {
    const base = getRelativeOffset(y, "y", z);
    return base + (y - base) * 1.15;
  });

  const clampPan = useCallback((x, y, z = zoomRef.current) => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 360;
    const vh = vp ? vp.clientHeight : 540;
    const scaledW = TOWN_STAGE_SIZE.width * z;
    const scaledH = TOWN_STAGE_SIZE.height * z;

    const minX = vw >= scaledW ? (vw - scaledW) / 2 : vw - scaledW;
    const maxX = vw >= scaledW ? (vw - scaledW) / 2 : 0;
    const minY = vh >= scaledH ? (vh - scaledH) / 2 : vh - scaledH;
    const maxY = vh >= scaledH ? (vh - scaledH) / 2 : 0;

    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }, []);

  const getFitScale = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 1000;
    const vh = vp ? vp.clientHeight : 600;
    return Math.max(
      0.28,
      Math.min(
        (vw - 20) / TOWN_STAGE_SIZE.width,
        (vh - 36) / TOWN_STAGE_SIZE.height,
        1
      )
    );
  }, []);

  const applyView = useCallback(
    (nextZoom, targetPanX, targetPanY) => {
      zoomRef.current = nextZoom;
      setZoom(nextZoom);
      zoomMv.set(nextZoom);
      const clamped = clampPan(targetPanX, targetPanY, nextZoom);
      panX.set(clamped.x);
      panY.set(clamped.y);
    },
    [clampPan, panX, panY, zoomMv]
  );

  const fitAllMap = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 1000;
    const vh = vp ? vp.clientHeight : 600;
    const fit = getFitScale();
    const cx = (vw - TOWN_STAGE_SIZE.width * fit) / 2;
    const cy = (vh - TOWN_STAGE_SIZE.height * fit) / 2;
    applyView(fit, cx, cy);
  }, [applyView, getFitScale]);

  const initResponsiveViewport = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 1000;
    const vh = vp ? vp.clientHeight : 600;

    if (vw >= 768) {
      // Desktop / tablet: Auto-fit all 8 landmarks, Moon & NPCs cleanly in view
      const fit = getFitScale();
      const cx = (vw - TOWN_STAGE_SIZE.width * fit) / 2;
      const cy = (vh - TOWN_STAGE_SIZE.height * fit) / 2;
      applyView(fit, cx, cy);
    } else {
      // Mobile: readable centered view with smooth 1-finger panning
      const mobileZoom = 0.72;
      const cx = vw / 2 - TOWN_STAGE_SIZE.centerX * mobileZoom;
      const cy = vh / 2 - TOWN_STAGE_SIZE.centerY * mobileZoom;
      applyView(mobileZoom, cx, cy);
    }
  }, [applyView, getFitScale]);

  const centerMap = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 360;
    const vh = vp ? vp.clientHeight : 540;
    const z = zoomRef.current;
    const clamped = clampPan(
      vw / 2 - TOWN_STAGE_SIZE.centerX * z,
      vh / 2 - TOWN_STAGE_SIZE.centerY * z,
      z
    );
    panX.set(clamped.x);
    panY.set(clamped.y);
  }, [clampPan, panX, panY]);

  const handleZoomStep = (delta) => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : 1000;
    const vh = vp ? vp.clientHeight : 600;
    const prevZ = zoomRef.current;
    const minZ = Math.min(0.45, getFitScale());
    const nextZ = Math.max(minZ, Math.min(1.35, Number((prevZ + delta).toFixed(2))));

    const worldCenterX = (vw / 2 - panX.get()) / prevZ;
    const worldCenterY = (vh / 2 - panY.get()) / prevZ;
    const nextX = vw / 2 - worldCenterX * nextZ;
    const nextY = vh / 2 - worldCenterY * nextZ;
    applyView(nextZ, nextX, nextY);
  };

  useEffect(() => {
    if (viewMode !== "map") return undefined;
    initResponsiveViewport();
    window.addEventListener("resize", initResponsiveViewport);
    return () => window.removeEventListener("resize", initResponsiveViewport);
  }, [initResponsiveViewport, viewMode]);

  // 10-second idle butterfly guide speech bubble
  const resetButterflyIdle = useCallback(() => {
    setButterflyIdle(false);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setButterflyIdle(true);
    }, BUTTERFLY_GUIDE_COPY.idleDelayMs);
  }, []);

  useEffect(() => {
    resetButterflyIdle();
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [resetButterflyIdle]);

  const handlePointerDown = (e) => {
    resetButterflyIdle();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: panX.get(),
      originY: panY.get(),
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }
    const next = clampPan(
      dragRef.current.originX + dx,
      dragRef.current.originY + dy,
      zoomRef.current
    );
    panX.set(next.x);
    panY.set(next.y);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  };

  const nudgeMap = (dx, dy) => {
    resetButterflyIdle();
    const next = clampPan(panX.get() + dx, panY.get() + dy, zoomRef.current);
    panX.set(next.x);
    panY.set(next.y);
  };

  const handleMoonSunToggle = () => {
    if (dragRef.current.moved) return;
    resetButterflyIdle();
    triggerHaptic(16);
    setIsDayMode((d) => !d);

    const nextTaps = moonTaps + 1;
    setMoonTaps(nextTaps);
    if (nextTaps >= 3) {
      setMoonTaps(0);
      onUnlockKey?.("key-25");
    }
  };

  const handleAlarmGharClick = () => {
    if (dragRef.current.moved) return;
    triggerHaptic(16);
    onVisitTownSpot?.(ALARM_GHAR_DATA.id);
    logChoice({
      section: "Khushi Nagri",
      action: "Day Secret Building",
      detail: "Visited Subah Ka Alarm Ghar ⏰",
    });
    setAlarmPopupOpen(true);
  };

  const handleLandmarkClick = (lm) => {
    if (dragRef.current.moved) return;
    resetButterflyIdle();
    triggerHaptic(15);
    onVisitTownSpot?.(lm.id);

    if (lm.type === "category") {
      setDrawerCatId(lm.categoryId);
    } else if (lm.type === "vaults") {
      setVaultPalaceOpen(true);
    } else if (lm.type === "monument") {
      onShowToast?.(
        `🎂 Grand Cake Chowk: ${progressState.completedExplore.length}/72 Explore surprises completed!`,
        "gold"
      );
    }
  };

  const handleNpcClick = (npc) => {
    if (dragRef.current.moved) return;
    resetButterflyIdle();
    onVisitTownSpot?.(npc.id);

    if (npc.id === "npc-ullu") {
      triggerHaptic(18);
      onShowToast?.(npc.toast, "gold");
      onUnlockKey?.(npc.keyId);
      return;
    }

    if (npc.id === "npc-angoor") {
      if (angoorClicks < 2) {
        triggerHaptic([14, 24]);
        setAngoorClicks((c) => c + 1);
        onShowToast?.(npc.dodgeToast, "warn");
      } else {
        triggerHaptic([18, 35, 18]);
        onShowToast?.(npc.catchToast, "gold");
        onUnlockKey?.(npc.keyId);
      }
      return;
    }

    if (npc.id === "npc-worm") {
      triggerHaptic([45, 30, 45, 30, 45]);
      setWormShaking(true);
      window.setTimeout(() => setWormShaking(false), 600);
      onShowToast?.(npc.toast, "warn");
      onUnlockKey?.(npc.keyId);
    }
  };

  const handleExploreItemClick = (item) => {
    triggerHaptic(14);
    if (item.implemented) {
      setDrawerCatId(null);
      onOpenExploreItem?.(item.id);
      return;
    }
    onShowToast?.(
      `${item.id} (${item.title}): Abhi nahi ji, yeh magic agle batch me khulega 😤✨`,
      "info"
    );
  };

  const visitedPct = Math.min(
    100,
    Math.round(
      (progressState.visitedTownSpots.length / TOTAL_TRACKABLE_SPOTS) * 100
    )
  );

  // Next unvisited landmark for butterfly guide
  const nextGuideLandmark = useMemo(() => {
    return (
      TOWN_LANDMARKS.find(
        (lm) => !progressState.visitedTownSpots.includes(lm.id)
      ) || TOWN_LANDMARKS[7]
    );
  }, [progressState.visitedTownSpots]);

  const activeCategoryMeta = EXPLORE_CATEGORIES.find(
    (c) => c.id === (drawerCatId || activeCategoryId)
  );
  const drawerItems = EXPLORE_ITEMS.filter(
    (item) => item.catId === drawerCatId
  );
  const categoryTabItems = EXPLORE_ITEMS.filter(
    (item) => item.catId === activeCategoryId
  );

  const isCakeFinaleLit =
    previewCake72 || progressState.completedExplore.length === 72;

  const angoorNpc = TOWN_NPCS.find((n) => n.id === "npc-angoor");
  const angoorPos =
    angoorClicks === 0
      ? { x: angoorNpc.x, y: angoorNpc.y }
      : angoorNpc.altSpots[(angoorClicks - 1) % angoorNpc.altSpots.length];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-5">
      {/* Top Mode & Stats Bar */}
      <div className="glass-plum mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              viewMode === "map"
                ? "bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] text-[#17061b]"
                : "bg-white/8 text-white/80 hover:bg-white/15"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" /> 🗺️ Night Town Map
          </button>

          <button
            type="button"
            onClick={() => setViewMode("categories")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              viewMode === "categories"
                ? "bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] text-[#17061b]"
                : "bg-white/8 text-white/80 hover:bg-white/15"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> 📂 6 Categories (
            {progressState.completedExplore.length}/72)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="rounded-full border border-[#ff7eb3]/35 bg-[#ff7eb3]/12 px-2.5 py-1 text-[#ffd1e6]">
            👣 Ghoomi hui jagah: {visitedPct}%
          </span>
          <span className="rounded-full border border-[#ffd700]/35 bg-[#ffd700]/12 px-2.5 py-1 text-[#ffe066]">
            🧩 Explore Puzzle: {progressState.explorePuzzlePieces.length}/72
          </span>
          {progressState.creatorMode && viewMode === "map" && (
            <button
              type="button"
              onClick={() => setPreviewCake72((p) => !p)}
              className="cursor-pointer rounded-full border border-[#7ef7b8]/45 bg-[#133526] px-2.5 py-1 text-[#a5ffd0]"
            >
              {previewCake72 ? "Exit 72/72 Preview" : "DEV: Preview 72/72 Cake"}
            </button>
          )}
          <button
            type="button"
            onClick={onBackToMain}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-3 w-3" /> Back to Main
          </button>
        </div>
      </div>

      {/* VIEW 1: AUTO-FIT + PANNABLE PARALLAX NIGHT TOWN MAP */}
      {viewMode === "map" ? (
        <m.div
          ref={viewportRef}
          animate={
            wormShaking ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }
          }
          transition={{ duration: 0.45 }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`theme-surface-transition relative h-[72vh] min-h-[540px] max-h-[820px] w-full cursor-grab touch-none select-none overflow-hidden rounded-3xl border border-[#ffd700]/35 active:cursor-grabbing ${
            isDayMode
              ? "bg-gradient-to-b from-[#3d1734] via-[#6e2d51] to-[#2e1026]"
              : "bg-gradient-to-b from-[#070210] via-[#170924] to-[#0b0414]"
          }`}
        >
          {/* LAYER 1 (0.25x): Far Sky Stars + Moon/Sun Toggle + Distant Hills */}
          <m.div
            style={{ x: skyX, y: skyY, scale: zoomMv, transformOrigin: "0 0" }}
            className="pointer-events-none absolute left-0 top-0 h-[860px] w-[1400px]"
          >
            {/* Distant Hills */}
            <svg
              viewBox="0 0 1400 380"
              className="absolute bottom-[320px] left-0 w-full opacity-55"
            >
              <path
                d="M0 300 Q210 140 460 260 T940 220 T1400 270 L1400 380 L0 380 Z"
                fill={isDayMode ? "#4c1b3e" : "#120722"}
              />
            </svg>

            {/* Twinkling Stars */}
            {Array.from({ length: 34 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 43 + 25) % 1360}px`,
                  top: `${(i * 27 + 18) % 240}px`,
                }}
                className="absolute h-1.5 w-1.5 rounded-full bg-[#ffe066]/75 shadow-[0_0_8px_#ffd700]"
              />
            ))}

            {/* Interactive Moon / Day Sun Toggle (Key #25 on 3 taps) */}
            <m.button
              type="button"
              onClick={handleMoonSunToggle}
              whileTap={{ scale: 1.2 }}
              className="pointer-events-auto absolute left-[660px] top-[34px] flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border border-[#ffe066]/55 bg-[#ffe066]/15 text-4xl shadow-[0_0_50px_rgba(255,215,0,0.65)] backdrop-blur-sm"
              title="Tap to switch Day/Night (3x for a secret!)"
            >
              {isDayMode ? "☀️" : "🌙"}
            </m.button>
          </m.div>

          {/* LAYER 2 (0.55x): Mid Horizon Silhouetted Arches & Fairy Cables */}
          <m.div
            style={{ x: midX, y: midY, scale: zoomMv, transformOrigin: "0 0" }}
            className="pointer-events-none absolute left-0 top-0 h-[860px] w-[1400px]"
          >
            <svg viewBox="0 0 1400 860" className="h-full w-full opacity-45">
              <path
                d="M0 400 L160 310 L290 400 L450 280 L610 400 L780 290 L950 400 L1130 270 L1290 400 L1400 320 L1400 460 L0 460 Z"
                fill={isDayMode ? "#561d46" : "#1a0a2d"}
              />
              <path
                d="M120 340 Q420 390 720 325 T1280 335"
                stroke="#ffd700"
                strokeOpacity="0.45"
                strokeWidth="2"
                strokeDasharray="6 10"
                fill="none"
              />
            </svg>
          </m.div>

          {/* LAYER 3 (1.0x): Main Interactive Town, Cobblestone Paths, Footprints, 8 Landmarks, Day Alarm Ghar & 3 NPCs */}
          <m.div
            style={{ x: panX, y: panY, scale: zoomMv, transformOrigin: "0 0" }}
            className="absolute left-0 top-0 h-[860px] w-[1400px]"
          >
            {/* Cobblestone Glowing Paths connecting Center Cake Chowk to Landmarks */}
            <svg viewBox="0 0 1400 860" className="pointer-events-none absolute inset-0 h-full w-full">
              {TOWN_LANDMARKS.filter((l) => l.id !== "lm-cake-chowk").map((lm) => {
                const isVisited = progressState.visitedTownSpots.includes(lm.id);
                return (
                  <g key={`path-${lm.id}`}>
                    <line
                      x1={TOWN_STAGE_SIZE.centerX}
                      y1={440}
                      x2={lm.x}
                      y2={lm.y}
                      stroke={isVisited ? "#ff7eb3" : "#ffd700"}
                      strokeOpacity={isVisited ? 0.5 : 0.22}
                      strokeWidth={isVisited ? 4 : 2.5}
                      strokeDasharray="10 10"
                    />
                    {/* Pink Footprint Trails along visited paths */}
                    {isVisited &&
                      [0.3, 0.52, 0.74].map((t, idx) => (
                        <text
                          key={idx}
                          x={TOWN_STAGE_SIZE.centerX + (lm.x - TOWN_STAGE_SIZE.centerX) * t}
                          y={440 + (lm.y - 440) * t}
                          fontSize="16"
                          textAnchor="middle"
                        >
                          👣
                        </text>
                      ))}
                  </g>
                );
              })}
            </svg>

            {/* Town Fairy-Light Lamp Posts */}
            {[
              [520, 340],
              [880, 340],
              [520, 560],
              [880, 560],
              [700, 315],
            ].map(([lx, ly], i) => (
              <m.div
                key={i}
                style={{ left: lx, top: ly }}
                animate={
                  isCakeFinaleLit
                    ? { scale: [1, 1.35, 1], opacity: [0.7, 1, 0.7] }
                    : { opacity: [0.6, 0.95, 0.6] }
                }
                transition={{ duration: isCakeFinaleLit ? 0.9 : 2.4, repeat: Infinity }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-lg drop-shadow-[0_0_12px_#ffd700]"
              >
                🏮
              </m.div>
            ))}

            {/* 8 Iconic Landmarks */}
            {TOWN_LANDMARKS.map((lm) => {
              const isVisited = progressState.visitedTownSpots.includes(lm.id);
              const isCenterMonument = lm.id === "lm-cake-chowk";
              const isLotusPond = lm.id === "lm-cat-4";
              return (
                <m.button
                  key={lm.id}
                  type="button"
                  style={{ left: lm.x, top: lm.y }}
                  onClick={() => handleLandmarkClick(lm)}
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.94 }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl border p-3 text-center shadow-2xl backdrop-blur-md ${
                    isCenterMonument
                      ? isCakeFinaleLit
                        ? "border-[#ffd700] bg-gradient-to-br from-[#3e1435] to-[#2e2010] shadow-[0_0_45px_rgba(255,215,0,0.75)]"
                        : "border-[#ff7eb3]/55 bg-[#200c26]/90"
                      : isVisited
                        ? "border-[#ff7eb3]/65 bg-[#28102d]/92 shadow-[0_0_24px_rgba(255,126,179,0.35)]"
                        : "border-[#ffd700]/40 bg-[#190a21]/90 hover:border-[#ffd700]"
                  }`}
                >
                  <div className="text-3xl">
                    {isCenterMonument && isCakeFinaleLit ? (
                      "🎂✨🎆"
                    ) : isLotusPond ? (
                      <PinkLotusSvg />
                    ) : (
                      lm.icon
                    )}
                  </div>
                  <p className="mt-1 whitespace-nowrap text-xs font-bold text-[#ffe066]">
                    {lm.title}
                  </p>
                  <p className="whitespace-nowrap text-[10px] text-[#ffb6d5]/85">
                    {isCenterMonument
                      ? `${progressState.completedExplore.length}/72 Completed`
                      : lm.subtitle}
                  </p>
                </m.button>
              );
            })}

            {/* Day-Only Secret Building: Subah Ka Alarm Ghar */}
            <AnimatePresence>
              {isDayMode && (
                <m.button
                  type="button"
                  style={{ left: ALARM_GHAR_DATA.x, top: ALARM_GHAR_DATA.y }}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleAlarmGharClick}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl border border-[#ffe066] bg-gradient-to-br from-[#4a1c3a] to-[#342211] p-3 text-center shadow-[0_0_28px_rgba(255,224,102,0.7)]"
                >
                  <div className="text-2xl">⏰🏠</div>
                  <p className="mt-1 whitespace-nowrap text-xs font-bold text-[#ffe066]">
                    {ALARM_GHAR_DATA.title}
                  </p>
                  <p className="text-[10px] text-[#fff2d6]">Day Secret!</p>
                </m.button>
              )}
            </AnimatePresence>

            {/* 3 Hidden Town NPCs (Keys #26, #27, #28) */}
            {TOWN_NPCS.map((npc) => {
              const pos =
                npc.id === "npc-angoor" ? angoorPos : { x: npc.x, y: npc.y };
              const found = progressState.foundKeys.includes(npc.keyId);
              const isWorm = npc.id === "npc-worm";
              return (
                <m.button
                  key={npc.id}
                  type="button"
                  animate={{ left: pos.x, top: pos.y }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleNpcClick(npc)}
                  title={npc.label}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border p-2 text-2xl shadow-xl ${
                    found
                      ? "border-[#ffd700]/75 bg-[#2a171c]/90 opacity-80"
                      : "border-white/25 bg-[#1a0a22]/85 hover:border-[#ffd700]"
                  }`}
                >
                  {isWorm ? <CuteEarthwormSvg /> : npc.emoji}
                </m.button>
              );
            })}

            {/* Animated Butterfly Guide near next unvisited landmark */}
            <m.div
              animate={{
                left: nextGuideLandmark.x + 80,
                top: nextGuideLandmark.y - 52,
                y: [0, -10, 0],
              }}
              transition={{
                left: { duration: 1.2 },
                top: { duration: 1.2 },
                y: { duration: 2.1, repeat: Infinity },
              }}
              className="pointer-events-none absolute z-20"
            >
              <div className="relative flex items-center gap-2">
                <span className="text-2xl drop-shadow-[0_0_12px_#ff7eb3]">
                  🦋
                </span>
                <AnimatePresence>
                  {butterflyIdle && (
                    <m.div
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-52 rounded-2xl border border-[#ff7eb3]/50 bg-[#1a0921]/95 px-3 py-2 text-[11px] leading-snug text-[#ffe9f4] shadow-xl"
                    >
                      {BUTTERFLY_GUIDE_COPY.idleBubble}
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </m.div>
          </m.div>

          {/* LAYER 4 (1.15x): Foreground Sparkles */}
          <m.div
            style={{ x: fgX, y: fgY, scale: zoomMv, transformOrigin: "0 0" }}
            className="pointer-events-none absolute left-0 top-0 h-[860px] w-[1400px]"
          >
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 103 + 60) % 1300}px`,
                  top: `${(i * 71 + 80) % 760}px`,
                }}
                className="absolute text-sm opacity-50"
              >
                {i % 2 === 0 ? "🌸" : "✨"}
              </span>
            ))}
          </m.div>

          {/* Map Accessibility & Zoom Controls Overlay */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-end justify-between gap-2">
            <div className="pointer-events-auto rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[10px] text-[#ffe9f4] backdrop-blur-md">
              Drag / Pan • Tap Moon 🌙 for Day Mode ({Math.round(zoom * 100)}%)
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* Manual Zoom Controls (- / Fit All / +) */}
              <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-black/60 p-1 backdrop-blur-md">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => handleZoomStep(-0.15)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/85 hover:bg-white/15"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={fitAllMap}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#ff7eb3]/20 px-2 py-1 text-[10px] font-bold text-[#ffd1e6] hover:bg-[#ff7eb3]/30"
                  title="Fit Entire Town"
                >
                  <Maximize2 className="h-3 w-3" /> Fit All
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => handleZoomStep(0.15)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/85 hover:bg-white/15"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Pan Pad */}
              <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-black/60 p-1 backdrop-blur-md">
                <button
                  type="button"
                  aria-label="Pan left"
                  onClick={() => nudgeMap(180, 0)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/80 hover:bg-white/15"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Pan up"
                  onClick={() => nudgeMap(0, 140)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/80 hover:bg-white/15"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Center map"
                  onClick={centerMap}
                  className="cursor-pointer rounded-lg bg-[#ffd700]/20 p-1.5 text-[#ffe066] hover:bg-[#ffd700]/30"
                  title="Center on Cake Chowk"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Pan down"
                  onClick={() => nudgeMap(0, -140)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/80 hover:bg-white/15"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Pan right"
                  onClick={() => nudgeMap(-180, 0)}
                  className="cursor-pointer rounded-lg p-1.5 text-white/80 hover:bg-white/15"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </m.div>
      ) : (
        /* VIEW 2: 6 CATEGORIES EXPLORE LIST (E01-E72) */
        <div className="glass-plum rounded-3xl p-4 sm:p-6">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-3">
            {EXPLORE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
                  activeCategoryId === cat.id
                    ? "border-[#ffd700] bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] text-[#17061b]"
                    : "border-white/15 bg-white/8 text-white/85 hover:bg-white/15"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                <span className="opacity-70">({cat.range})</span>
              </button>
            ))}
          </div>

          {activeCategoryMeta && (
            <p className="mb-4 text-xs text-[#ffb6d5]">
              {activeCategoryMeta.icon} {activeCategoryMeta.description}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryTabItems.map((item) => (
              <ExploreItemCard
                key={item.id}
                item={item}
                isCompleted={progressState.completedExplore.includes(item.id)}
                onClick={() => handleExploreItemClick(item)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Category Section Drawer (from Landmarks 1-6) */}
      <AnimatePresence>
        {drawerCatId && activeCategoryMeta && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerCatId(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <m.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#ffd700]/25 bg-[#120718] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-[#1a0a21] px-4 py-4">
                <div>
                  <h3 className="text-base font-bold text-[#ffe066]">
                    {activeCategoryMeta.icon} {activeCategoryMeta.name}
                  </h3>
                  <p className="text-xs text-[#ffb6d5]">
                    {activeCategoryMeta.range} • {activeCategoryMeta.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerCatId(null)}
                  className="cursor-pointer rounded-full p-2 text-white/75 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {drawerItems.map((item) => (
                  <ExploreItemCard
                    key={item.id}
                    item={item}
                    isCompleted={progressState.completedExplore.includes(item.id)}
                    onClick={() => handleExploreItemClick(item)}
                  />
                ))}
              </div>
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Royal Vaults Palace Modal */}
      <AnimatePresence>
        {vaultPalaceOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setVaultPalaceOpen(false)}
              className="fixed inset-0 bg-black/78 backdrop-blur-sm"
            />
            <m.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="glass-plum relative z-10 w-full max-w-lg rounded-3xl border-[#ffd700]/50 p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-cursive text-3xl text-[#ffe066]">
                    🔐 Royal Vaults Palace
                  </h3>
                  <p className="text-xs text-[#ffb6d5]">
                    Keys Collected: {progressState.foundKeys.length}/28
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVaultPalaceOpen(false)}
                  className="cursor-pointer rounded-full p-2 text-white/75 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {SECRET_VAULTS.map((v) => {
                  const unlocked =
                    progressState.creatorMode ||
                    progressState.foundKeys.length >= v.requiredKeys;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setVaultPalaceOpen(false);
                        onOpenVault?.(v.id);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 text-left ${
                        unlocked
                          ? "border-[#ffd700]/60 bg-[#291326] hover:bg-[#341830]"
                          : "border-white/12 bg-black/35 opacity-80"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#ffe066]">
                          {v.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#ffe9f4]/75">
                          {v.teaser}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white">
                        {unlocked ? "Open ✨" : `🔒 ${v.requiredKeys} Keys`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>

      {/* Day-Only Alarm Ghar Popup */}
      <AnimatePresence>
        {alarmPopupOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAlarmPopupOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <m.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="glass-plum relative z-10 max-w-sm rounded-3xl border-[#ffe066]/55 p-6 text-center"
            >
              <div className="text-4xl">⏰😴</div>
              <h3 className="mt-2 text-base font-bold text-[#ffe066]">
                {ALARM_GHAR_DATA.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#fff5fb]">
                {ALARM_GHAR_DATA.popupMessage}
              </p>
              <button
                type="button"
                onClick={() => setAlarmPopupOpen(false)}
                className="mt-5 cursor-pointer rounded-xl bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] px-5 py-2 text-xs font-bold text-[#17061b]"
              >
                Haan Utth Gayi! 😂
              </button>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ExploreItemCard({ item, isCompleted, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/12 bg-black/35 p-3.5 text-left hover:border-[#ff7eb3]/45"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ffd700]/30 bg-[#ffd700]/10 text-xl">
          {item.icon}
        </span>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold text-[#ffe066]">
              {item.id}
            </span>
            <p className="text-xs font-bold text-white">{item.title}</p>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#f7d8e8]/75">
            {item.teaser}
          </p>
        </div>
      </div>

      {!item.implemented ? (
        <m.span
          animate={{ rotate: [-6, 6, -6] }}
          transition={{ duration: 2.2, repeat: Infinity }}
          className="shrink-0 rounded-full border border-white/15 bg-white/8 p-1.5 text-[#ffe066]/80"
          title="Coming in Batches 4–10"
        >
          <Lock className="h-3.5 w-3.5" />
        </m.span>
      ) : (
        <span className="shrink-0 text-xs font-bold text-[#7ef7b8]">
          {isCompleted ? "✅" : <Sparkles className="h-4 w-4 text-[#ffe066]" />}
        </span>
      )}
    </button>
  );
}
