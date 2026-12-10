import { useCallback, useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import {
  Lock,
  CheckCircle2,
  Music,
  Wrench,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { GLOBAL_CONFIG } from "../config/globalConfig";
import { MAIN_SECTIONS, EXPLORE_WORLD_META } from "../config/sectionsRegistry";
import { audioEngine } from "../engine/audioEngine";
import { triggerHaptic } from "../engine/hapticsEngine";
import { hardResetAllDataAndCache } from "../engine/storageEngine";

export function TopNavBar({
  progressState,
  activeSection,
  onSelectSection,
  onToggleCreatorMode,
  onOpenKeysHub,
  onOpenPuzzleBoard,
  onOpenDiary,
  onUnlockKey,
  onShowToast,
}) {
  const [audioState, setAudioState] = useState(audioEngine.getState());
  const [shakingTab, setShakingTab] = useState(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const trackRef = useRef(null);
  const pillRefs = useRef({});
  const dragRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    didDrag: false,
  });

  const creatorTapRef = useRef({ count: 0, timer: null });
  const lockedTapRef = useRef({ count: 0, timer: null });
  const musicTapRef = useRef({ count: 0, timer: null });
  const roastIdxRef = useRef(0);

  useEffect(() => {
    return audioEngine.subscribe(setAudioState);
  }, []);

  const updateScrollArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener("resize", updateScrollArrows);
    return () => window.removeEventListener("resize", updateScrollArrows);
  }, [updateScrollArrows, progressState.unlockedMainUpTo]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    const key = activeSection === "explore" ? "explore" : String(activeSection);
    const activeEl = pillRefs.current[key];
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
    const t = window.setTimeout(updateScrollArrows, 320);
    return () => window.clearTimeout(t);
  }, [activeSection, updateScrollArrows]);

  const handleTrackMouseDown = (e) => {
    const el = trackRef.current;
    if (!el) return;
    dragRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      didDrag: false,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!dragRef.current.isDown || !trackRef.current) return;
      const dx = e.pageX - dragRef.current.startX;
      if (Math.abs(dx) > 5) {
        dragRef.current.didDrag = true;
      }
      if (dragRef.current.didDrag) {
        trackRef.current.scrollLeft = dragRef.current.scrollLeft - dx;
      }
    };

    const handleMouseUp = () => {
      if (dragRef.current.isDown) {
        dragRef.current.isDown = false;
        window.setTimeout(() => {
          dragRef.current.didDrag = false;
        }, 0);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const scrollByAmount = (delta) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const handleBrandTap = () => {
    const ref = creatorTapRef.current;
    ref.count += 1;
    if (ref.timer) window.clearTimeout(ref.timer);
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 2200);

    if (ref.count >= GLOBAL_CONFIG.creatorTapCount) {
      ref.count = 0;
      triggerHaptic([20, 35, 20]);
      onToggleCreatorMode?.();
    }
  };

  const triggerLockedRoast = (tabId) => {
    triggerHaptic([25, 30, 25]);
    setShakingTab(tabId);
    window.setTimeout(() => setShakingTab(null), 500);

    const roast =
      GLOBAL_CONFIG.lockedSectionRoasts[
        roastIdxRef.current % GLOBAL_CONFIG.lockedSectionRoasts.length
      ];
    roastIdxRef.current += 1;
    onShowToast?.(roast, "warn");

    const ref = lockedTapRef.current;
    ref.count += 1;
    if (ref.timer) window.clearTimeout(ref.timer);
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 4500);

    if (ref.count >= 5) {
      ref.count = 0;
      onUnlockKey?.("key-04");
    }
  };

  const handleSectionPillClick = (sec) => {
    if (dragRef.current.didDrag) return;
    const isUnlocked =
      progressState.creatorMode || sec.number <= progressState.unlockedMainUpTo;

    if (!isUnlocked) {
      triggerLockedRoast(sec.number);
      return;
    }

    triggerHaptic(12);
    onSelectSection?.(sec.number);
  };

  const handleExplorePillClick = () => {
    if (dragRef.current.didDrag) return;
    const isExploreUnlocked =
      progressState.creatorMode ||
      progressState.exploreUnlocked ||
      progressState.completedMain.includes(10);

    if (!isExploreUnlocked) {
      triggerLockedRoast("explore");
      return;
    }

    triggerHaptic(14);
    onSelectSection?.("explore");
  };

  const handleMusicButtonClick = async () => {
    triggerHaptic(15);
    const ref = musicTapRef.current;
    ref.count += 1;
    if (ref.timer) window.clearTimeout(ref.timer);
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 2000);

    if (ref.count >= 5) {
      ref.count = 0;
      onUnlockKey?.("key-05");
    }

    const ok = await audioEngine.toggleBgMusic();
    if (!ok && audioEngine.hasError) {
      onShowToast?.(
        "Music file ready hone par play hoga: public/media/00-global/bg-song-1.mp3 🎵",
        "info"
      );
    }
  };

  const isExploreUnlocked =
    progressState.creatorMode ||
    progressState.exploreUnlocked ||
    progressState.completedMain.includes(10);

  const showResetBtn =
    GLOBAL_CONFIG.showDevResetButton || progressState.creatorMode;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/35 px-3 pt-4 pb-2 backdrop-blur-xl sm:px-5">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
          {/* Top Row Mobile / Left Desktop: Brand + Optional Royal Crown */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleBrandTap}
                className="inline-flex cursor-pointer select-none items-center gap-2 text-left"
              >
                <span className="text-lg leading-none text-[#ff7eb3] drop-shadow-[0_0_8px_rgba(255,126,179,0.85)]">
                  ♡
                </span>
                <span className="font-cursive bg-gradient-to-r from-[#ff9ec7] via-[#ffe4f2] to-[#ffe066] bg-clip-text text-2xl font-bold tracking-wide text-transparent drop-shadow-[0_0_12px_rgba(255,126,179,0.45)] sm:text-[28px]">
                  {GLOBAL_CONFIG.brandTitle.replace(/♡/g, "").trim()}
                </span>
                <span className="text-lg leading-none text-[#ff7eb3] drop-shadow-[0_0_8px_rgba(255,126,179,0.85)]">
                  ♡
                </span>
              </button>
              {progressState.royalCrownUnlocked && (
                <m.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1, rotate: [-6, 6, -6] }}
                  transition={{ rotate: { duration: 2.5, repeat: Infinity } }}
                  title="Royal Bestie Crown Unlocked!"
                  className="text-lg drop-shadow-[0_0_12px_rgba(255,215,0,0.85)]"
                >
                  👑
                </m.span>
              )}
              {progressState.creatorMode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#ffd700]/60 bg-[#ffd700]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#ffe066]">
                  <Wrench className="h-2.5 w-2.5" /> DEV
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 lg:hidden">
              <RightControls
                progressState={progressState}
                isExploreUnlocked={isExploreUnlocked}
                audioState={audioState}
                showResetBtn={showResetBtn}
                onOpenKeysHub={onOpenKeysHub}
                onOpenPuzzleBoard={onOpenPuzzleBoard}
                onOpenDiary={onOpenDiary}
                onExploreClick={handleExplorePillClick}
                onMusicClick={handleMusicButtonClick}
                onResetClick={() => setResetConfirmOpen(true)}
              />
            </div>
          </div>

          {/* Center Horizontally Scrollable Nav Pills */}
          <div className="relative flex min-w-0 flex-1 items-center">
            {canScrollLeft && (
              <button
                type="button"
                aria-label="Scroll sections left"
                onClick={() => scrollByAmount(-220)}
                className="z-10 mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/65 text-[#ffe066] shadow-md backdrop-blur-md hover:border-[#ff7eb3]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            <nav
              ref={trackRef}
              onScroll={updateScrollArrows}
              onMouseDown={handleTrackMouseDown}
              aria-label="Birthday Story Sections"
              className="no-scrollbar flex min-w-0 flex-1 touch-pan-x select-none items-center gap-2 overflow-x-auto scroll-smooth px-2 py-1"
            >
              {MAIN_SECTIONS.map((sec) => {
                const isCompleted = progressState.completedMain.includes(
                  sec.number
                );
                const isUnlocked =
                  progressState.creatorMode ||
                  sec.number <= progressState.unlockedMainUpTo;
                const isActive = activeSection === sec.number;
                const isShaking = shakingTab === sec.number;

                return (
                  <m.button
                    key={sec.id}
                    ref={(node) => {
                      pillRefs.current[String(sec.number)] = node;
                    }}
                    type="button"
                    onClick={() => handleSectionPillClick(sec)}
                    animate={
                      isShaking
                        ? { x: [0, -6, 6, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.35 }}
                    whileTap={{ scale: 0.94 }}
                    style={
                      isActive
                        ? {
                            borderColor: "var(--theme-accent)",
                            boxShadow:
                              "0 2px 14px color-mix(in srgb, var(--theme-accent) 40%, transparent)",
                          }
                        : undefined
                    }
                    className={`relative inline-flex flex-shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                      isActive
                        ? "bg-white/10 text-white"
                        : isUnlocked
                          ? "border-white/12 bg-white/[0.04] text-[#ffe3f1]/90 hover:border-white/30"
                          : "border-white/8 bg-white/[0.02] text-white/40"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3 w-3 text-[#7ef7b8]" />
                    ) : !isUnlocked ? (
                      <Lock className="h-2.5 w-2.5 text-[#ffe066]/65" />
                    ) : null}
                    <span>{sec.navLabel}</span>

                    {isActive && (
                      <span
                        style={{
                          background:
                            "linear-gradient(90deg, var(--theme-accent), var(--theme-secondary))",
                        }}
                        className="absolute -bottom-[1px] left-3 right-3 h-[2px] rounded-full"
                      />
                    )}
                  </m.button>
                );
              })}

              {/* Explore Pill */}
              <m.button
                ref={(node) => {
                  pillRefs.current.explore = node;
                }}
                type="button"
                onClick={handleExplorePillClick}
                animate={
                  shakingTab === "explore"
                    ? { x: [0, -6, 6, -5, 5, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.35 }}
                whileTap={{ scale: 0.94 }}
                style={
                  activeSection === "explore"
                    ? { borderColor: "var(--theme-secondary)" }
                    : undefined
                }
                className={`relative inline-flex flex-shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${
                  activeSection === "explore"
                    ? "bg-white/12 text-[#ffe066]"
                    : isExploreUnlocked
                      ? "border-[#ffd700]/40 bg-[#ffd700]/10 text-[#ffe066]"
                      : "border-white/8 bg-white/[0.02] text-white/40"
                }`}
              >
                {!isExploreUnlocked && (
                  <Lock className="h-2.5 w-2.5 text-[#ffe066]/65" />
                )}
                <span>{EXPLORE_WORLD_META.navLabel}</span>
                {activeSection === "explore" && (
                  <span
                    style={{
                      background:
                        "linear-gradient(90deg, var(--theme-secondary), var(--theme-accent))",
                    }}
                    className="absolute -bottom-[1px] left-3 right-3 h-[2px] rounded-full"
                  />
                )}
              </m.button>
            </nav>

            {canScrollRight && (
              <button
                type="button"
                aria-label="Scroll sections right"
                onClick={() => scrollByAmount(220)}
                className="z-10 ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/65 text-[#ffe066] shadow-md backdrop-blur-md hover:border-[#ff7eb3]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
            <RightControls
              progressState={progressState}
              isExploreUnlocked={isExploreUnlocked}
              audioState={audioState}
              showResetBtn={showResetBtn}
              onOpenKeysHub={onOpenKeysHub}
              onOpenPuzzleBoard={onOpenPuzzleBoard}
              onOpenDiary={onOpenDiary}
              onExploreClick={handleExplorePillClick}
              onMusicClick={handleMusicButtonClick}
              onResetClick={() => setResetConfirmOpen(true)}
            />
          </div>
        </div>
      </header>

      {/* Full Reset Confirmation Modal */}
      <AnimatePresence>
        {resetConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setResetConfirmOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <m.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="glass-plum relative z-10 w-full max-w-sm rounded-3xl border-red-400/40 p-5 text-center"
            >
              <p className="text-base font-bold text-[#ffe066]">
                🔄 Fresh Start Reset?
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#ffe9f4]/90">
                Saara progress aur cache delete karke Section 01 se fresh start
                karein?
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="flex-1 cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetConfirmOpen(false);
                    hardResetAllDataAndCache();
                  }}
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-red-500 to-rose-400 px-3 py-2 text-xs font-bold text-white shadow-lg"
                >
                  Yes, Reset All
                </button>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function RightControls({
  progressState,
  isExploreUnlocked,
  audioState,
  showResetBtn,
  onOpenKeysHub,
  onOpenPuzzleBoard,
  onOpenDiary,
  onExploreClick,
  onMusicClick,
  onResetClick,
}) {
  return (
    <>
      <button
        type="button"
        onClick={onOpenKeysHub}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-[#ffe066] hover:border-[#ffd700]/50"
        title="Open 28 Keys Hub"
      >
        <span>🗝️</span>
        <span>{progressState.foundKeys.length}/28</span>
      </button>

      <button
        type="button"
        onClick={onOpenPuzzleBoard}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-[#ffb6d5] hover:border-[#ff7eb3]/50"
        title="Open Mystery Puzzle Board"
      >
        <span>🧩</span>
        <span>{progressState.mainPuzzlePieces.length}/10</span>
      </button>

      <button
        type="button"
        onClick={onOpenDiary}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-[#fff0f7] hover:border-white/35"
        title="Open Choice Diary & Backup"
      >
        <span>📓</span>
      </button>

      <button
        type="button"
        onClick={onExploreClick}
        className={`inline-flex cursor-pointer items-center rounded-full border px-2 py-1 text-[11px] ${
          isExploreUnlocked
            ? "border-[#ffd700]/40 bg-[#ffd700]/10 text-[#ffe066]"
            : "border-white/10 bg-white/[0.03] text-white/45"
        }`}
        title="Khushi Nagri Explore"
      >
        <span>🌍</span>
      </button>

      <button
        type="button"
        onClick={onMusicClick}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#ff7eb3]/55 bg-[#2a0e22]/85 px-3 py-1 text-[11px] font-semibold text-[#ffd9ec] shadow-[0_0_16px_rgba(255,126,179,0.28)] hover:border-[#ffd700]/75"
        title="Play / Pause Music"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            audioState.isPlaying
              ? "animate-pulse bg-[#7ef7b8] shadow-[0_0_8px_#7ef7b8]"
              : "bg-[#ff7eb3]"
          }`}
        />
        <Music className="h-3 w-3 text-[#ff9ec7]" />
        <span className="hidden sm:inline">
          {audioState.isPlaying ? "Pause Music" : "Play Music"}
        </span>
      </button>

      {showResetBtn && (
        <button
          type="button"
          onClick={onResetClick}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-400/50 bg-rose-950/60 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/70"
          title="Temporary Dev Reset (Clear Cache & Progress)"
        >
          <RotateCcw className="h-3 w-3" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      )}
    </>
  );
}
