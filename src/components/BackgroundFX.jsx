import { useEffect, useMemo, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import { GLOBAL_CONFIG } from "../config/globalConfig";
import { audioEngine } from "../engine/audioEngine";

const STAR_STRINGS = [
  { id: 0, drop: 26, type: "star", size: 15 },
  { id: 1, drop: 44, type: "orb", size: 9 },
  { id: 2, drop: 62, type: "star", size: 18 }, // 3rd light -> Key #03
  { id: 3, drop: 34, type: "orb", size: 8 },
  { id: 4, drop: 54, type: "star", size: 14 },
  { id: 5, drop: 22, type: "orb", size: 7 },
  { id: 6, drop: 48, type: "star", size: 16 },
  { id: 7, drop: 30, type: "orb", size: 9 },
  { id: 8, drop: 58, type: "star", size: 15 },
  { id: 9, drop: 36, type: "orb", size: 8 },
  { id: 10, drop: 50, type: "star", size: 16 },
  { id: 11, drop: 24, type: "orb", size: 8 },
];

export function BackgroundFX({
  onUnlockKey,
  onShowToast,
  foundKeys = [],
  theme,
  overlayFooter = false,
}) {
  const [bassEnergy, setBassEnergy] = useState(0);
  const [bulb3Taps, setBulb3Taps] = useState(0);
  const [showGoldenButterfly, setShowGoldenButterfly] = useState(false);
  const [butterflyRunId, setButterflyRunId] = useState(0);
  const [idleToastOpen, setIdleToastOpen] = useState(false);
  const [ulluToastOpen, setUlluToastOpen] = useState(false);
  const idleTimerRef = useRef(null);

  const fairyGlowColor = theme?.fairyGlow || "#ffd700";
  const accentColor = theme?.accent || "#ff7eb3";

  const fairyDust = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 17 + 5) % 95}%`,
        top: `${(i * 29 + 9) % 90}%`,
        size: 3 + (i % 3) * 2,
        delay: (i % 8) * 0.55,
        duration: 3.2 + (i % 5) * 0.65,
      })),
    []
  );

  const outlineHearts = useMemo(
    () => [
      { id: "h1", left: "10%", top: "24%", dur: 7.5, delay: 0.2 },
      { id: "h2", left: "86%", top: "22%", dur: 8.2, delay: 1.4 },
      { id: "h3", left: "18%", top: "74%", dur: 9.0, delay: 2.1 },
      { id: "h4", left: "78%", top: "68%", dur: 7.8, delay: 0.9 },
      { id: "h5", left: "52%", top: "18%", dur: 8.5, delay: 1.8 },
    ],
    []
  );

  const cornerButterflies = useMemo(
    () => [
      { id: "cb1", left: "6%", top: "19%", dx: 55, dy: -65, dur: 13 },
      { id: "cb2", left: "87%", top: "28%", dx: -60, dy: -55, dur: 15 },
      { id: "cb3", left: "12%", top: "78%", dx: 70, dy: -85, dur: 16 },
      { id: "cb4", left: "84%", top: "76%", dx: -68, dy: -75, dur: 14 },
    ],
    []
  );

  useEffect(() => {
    return audioEngine.subscribeEnergy((energy) => {
      setBassEnergy(energy);
    });
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setButterflyRunId((c) => c + 1);
      setShowGoldenButterfly(true);
    }, GLOBAL_CONFIG.goldenButterflyIntervalMs);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const resetIdleTimer = () => {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setIdleToastOpen(true);
      }, GLOBAL_CONFIG.inactivityDelayMs);
    };

    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((evt) =>
      window.addEventListener(evt, resetIdleTimer, { passive: true })
    );
    resetIdleTimer();

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, []);

  const handleLightTap = (index) => {
    if (index !== 2) return;
    const next = bulb3Taps + 1;
    setBulb3Taps(next);
    if (next >= 3) {
      setBulb3Taps(0);
      onUnlockKey?.("key-03");
    } else if (!foundKeys.includes("key-03")) {
      onShowToast?.(`✨ Hanging Star #3 twinkled! (${next}/3)`, "info");
    }
  };

  const handleGoldenButterflyTap = () => {
    setShowGoldenButterfly(false);
    onUnlockKey?.("key-02");
  };

  const handleFooterUlluTap = () => {
    setUlluToastOpen(true);
    window.setTimeout(() => setUlluToastOpen(false), 3200);
    onUnlockKey?.("key-06");
  };

  const handleSleepIconTap = () => {
    setIdleToastOpen(false);
    onUnlockKey?.("key-07");
  };

  const glowBoost = 0.78 + bassEnergy * 0.55;

  return (
    <>
      {/* Ambient Fairy Dust, Outline Hearts, Corner Butterflies & Bottom Haze */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Warm gold-pink ambient haze along bottom edge */}
        <div
          style={{
            background: `radial-gradient(ellipse 75% 30% at 50% 100%, color-mix(in srgb, ${accentColor} 22%, transparent), transparent 72%), radial-gradient(ellipse 55% 24% at 50% 100%, color-mix(in srgb, ${fairyGlowColor} 16%, transparent), transparent 75%)`,
          }}
          className="theme-surface-transition absolute inset-x-0 bottom-0 h-56"
        />

        {/* Warm fairy dust particles */}
        {fairyDust.map((sp) => (
          <m.span
            key={sp.id}
            style={{
              left: sp.left,
              top: sp.top,
              width: sp.size,
              height: sp.size,
              backgroundColor: sp.id % 3 === 0 ? accentColor : fairyGlowColor,
              boxShadow: `0 0 10px ${sp.id % 3 === 0 ? accentColor : fairyGlowColor}`,
            }}
            animate={{
              opacity: [0.1, 0.8, 0.14],
              scale: [0.65, 1.25, 0.75],
              y: [0, -10, 0],
            }}
            transition={{
              duration: sp.duration,
              delay: sp.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute rounded-full"
          />
        ))}

        {/* Tiny glowing outline hearts (♡) */}
        {outlineHearts.map((h) => (
          <m.span
            key={h.id}
            style={{
              left: h.left,
              top: h.top,
              color: accentColor,
              textShadow: `0 0 10px ${accentColor}`,
            }}
            animate={{
              opacity: [0.18, 0.58, 0.2],
              y: [0, -12, 0],
              scale: [0.9, 1.12, 0.92],
            }}
            transition={{
              duration: h.dur,
              delay: h.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute select-none text-sm"
          >
            ♡
          </m.span>
        ))}

        {/* Soft glowing pink corner butterflies */}
        {cornerButterflies.map((b, idx) => (
          <m.div
            key={b.id}
            style={{
              left: b.left,
              top: b.top,
              filter: `drop-shadow(0 0 10px ${accentColor})`,
            }}
            animate={{
              x: [0, b.dx, b.dx * 0.35, 0],
              y: [0, b.dy, b.dy * 0.45, 0],
              rotate: [-10, 12, -8, -10],
              opacity: [0.3, 0.72, 0.42, 0.3],
            }}
            transition={{
              duration: b.dur,
              delay: idx * 1.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute select-none text-base sm:text-xl"
          >
            <span style={{ color: accentColor }}>🦋</span>
          </m.div>
        ))}
      </div>

      {/* Top Hanging Star Fairy Lights (thin gold strings + 5-point gold stars + warm bokeh orbs) */}
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-20 flex justify-center overflow-hidden">
        <div className="relative flex w-full max-w-7xl items-start justify-between px-3 sm:px-8">
          {STAR_STRINGS.map((item, idx) => {
            const isThird = idx === 2;
            const lightColor = idx % 4 === 1 ? accentColor : fairyGlowColor;
            return (
              <div key={item.id} className="flex flex-col items-center">
                {/* Delicate thin vertical gold string */}
                <div
                  style={{
                    height: `${item.drop}px`,
                    background: `linear-gradient(to bottom, rgba(255,215,0,0.18), ${fairyGlowColor})`,
                  }}
                  className="w-[1px] opacity-65"
                />
                <m.button
                  type="button"
                  aria-label={`Hanging fairy light ${idx + 1}`}
                  onClick={() => handleLightTap(idx)}
                  animate={{
                    opacity: [0.58, Math.min(1, 0.9 * glowBoost), 0.62],
                    scale: isThird
                      ? [1, 1.12 + bassEnergy * 0.25, 1]
                      : [0.94, 1.06 + bassEnergy * 0.16, 0.94],
                  }}
                  transition={{
                    duration: 1.9 + (idx % 4) * 0.35,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  whileTap={{ scale: 1.35 }}
                  style={{
                    filter: `drop-shadow(0 0 ${isThird ? 12 : 8}px ${lightColor})`,
                  }}
                  className="pointer-events-auto -mt-0.5 cursor-pointer focus:outline-none"
                >
                  {item.type === "star" ? (
                    <svg
                      width={item.size}
                      height={item.size}
                      viewBox="0 0 24 24"
                      fill={lightColor}
                    >
                      <path d="M12 2.2l2.85 6.08 6.65.82-4.9 4.58 1.28 6.58L12 17.02l-5.88 3.24 1.28-6.58-4.9-4.58 6.65-.82L12 2.2z" />
                    </svg>
                  ) : (
                    <span
                      style={{
                        width: item.size,
                        height: item.size,
                        backgroundColor: lightColor,
                        boxShadow: `0 0 12px ${lightColor}`,
                      }}
                      className="block rounded-full"
                    />
                  )}
                </m.button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Golden Butterfly (Key #02) every 25s */}
      <AnimatePresence>
        {showGoldenButterfly && (
          <m.button
            key={butterflyRunId}
            type="button"
            aria-label="Catch Sunehri Titli"
            onClick={handleGoldenButterflyTap}
            initial={{ x: "-10vw", y: "35vh", opacity: 0, scale: 0.8 }}
            animate={{
              x: ["0vw", "35vw", "70vw", "105vw"],
              y: ["36vh", "22vh", "44vh", "24vh"],
              opacity: [0, 1, 1, 0],
              rotate: [-12, 14, -10, 12],
              scale: [0.95, 1.25, 1.05, 1.15],
            }}
            exit={{ opacity: 0, scale: 1.6 }}
            transition={{ duration: 7.5, ease: "easeInOut" }}
            onAnimationComplete={() => setShowGoldenButterfly(false)}
            className="fixed left-0 top-0 z-50 cursor-pointer select-none rounded-full bg-[#ffd700]/20 p-2.5 text-3xl shadow-[0_0_26px_rgba(255,215,0,0.95)] ring-2 ring-[#ffe066]/70 backdrop-blur-sm"
          >
            ✨🦋
          </m.button>
        )}
      </AnimatePresence>

      {/* 35s Inactivity Idle Toast (Key #07 on 💤 tap) */}
      <AnimatePresence>
        {idleToastOpen && (
          <m.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            className="fixed bottom-16 right-4 z-50 w-[92vw] max-w-[440px] rounded-2xl border-2 border-[#ffd700]/65 bg-[#1c0c24]/95 p-5 shadow-[0_0_38px_rgba(255,126,179,0.42),0_18px_46px_rgba(0,0,0,0.78)] backdrop-blur-xl sm:p-6"
          >
            <div className="flex items-start gap-4">
              <m.button
                type="button"
                aria-label="Sleepy Zzz icon"
                onClick={handleSleepIconTap}
                animate={{
                  boxShadow: [
                    "0 0 12px rgba(255,215,0,0.45)",
                    "0 0 26px rgba(255,126,179,0.75)",
                    "0 0 12px rgba(255,215,0,0.45)",
                  ],
                }}
                transition={{ duration: 2.2, repeat: Infinity }}
                whileTap={{ scale: 1.2 }}
                className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[#ffd700]/60 bg-[#ffd700]/15 text-3xl"
              >
                💤
              </m.button>
              <div className="flex-1">
                <p className="text-base font-medium leading-relaxed text-white sm:text-lg">
                  {GLOBAL_CONFIG.idleToastMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setIdleToastOpen(false)}
                  className="mt-3 inline-flex cursor-pointer items-center rounded-full bg-gradient-to-r from-[#ff7eb3] to-[#f472b6] px-4 py-2 text-sm font-semibold text-[#17061b] shadow-md hover:brightness-105"
                >
                  Jaag rahi hoon! 👀
                </button>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Animated Footer Ullu Toast */}
      <AnimatePresence>
        {ulluToastOpen && (
          <m.div
            initial={{ opacity: 0, y: 18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.9 }}
            className="fixed bottom-14 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#ffe066]/45 bg-[#220e2a]/95 px-4 py-2 text-xs font-medium text-[#ffe066] shadow-xl backdrop-blur-md"
          >
            🦉 Hoot Hoot! Ullu Ji ne dil se banaya hai yeh ♡
          </m.div>
        )}
      </AnimatePresence>

      {/* Subtle Bottom Footer Credit (Key #06) */}
      <footer
        className={
          overlayFooter
            ? "pointer-events-none relative z-20 -mt-10 bg-transparent py-2.5 text-center"
            : "relative z-10 mt-auto bg-transparent py-2.5 text-center"
        }
      >
        <m.button
          type="button"
          onClick={handleFooterUlluTap}
          whileTap={{ scale: 0.96 }}
          className="pointer-events-auto cursor-pointer rounded-full px-4 py-1 text-[11px] font-medium tracking-wide text-[#ffb6d5]/75 hover:text-[#ffe066]"
        >
          {GLOBAL_CONFIG.footerCredit}
        </m.button>
      </footer>
    </>
  );
}
