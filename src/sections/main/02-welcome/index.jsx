import { useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import { Star, CheckCircle2, Sparkles } from "lucide-react";
import { WELCOME_DATA } from "./data";
import { getTimeGreeting } from "../../../config/globalConfig";
import {
  SmartMediaImage,
  checkOptionalMediaExists,
  getMediaUrl,
} from "../../../utils/mediaHelper";
import { HapticTapWrapper, triggerHaptic } from "../../../engine/hapticsEngine";
import { logChoice } from "../../../engine/choiceLogger";

export default function Section02Welcome({
  onUnlockKey,
  onCompleteSection,
  isCompleted,
  previewMode = false,
}) {
  const [collectedOrder, setCollectedOrder] = useState([]);
  const [activeWishId, setActiveWishId] = useState(null);
  const [hasBgPhoto, setHasBgPhoto] = useState(false);
  const captionTapRef = useRef(0);
  const timeGreeting = getTimeGreeting();

  useEffect(() => {
    let active = true;
    checkOptionalMediaExists(WELCOME_DATA.bgImage).then((exists) => {
      if (active) setHasBgPhoto(exists);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCaptionTap = () => {
    if (previewMode) return;
    const now = Date.now();
    if (now - captionTapRef.current < 450) {
      triggerHaptic([15, 25, 15]);
      onUnlockKey?.("key-09");
      captionTapRef.current = 0;
    } else {
      captionTapRef.current = now;
    }
  };

  const handleWishStarClick = (wish) => {
    if (previewMode) return;
    triggerHaptic(15);
    setActiveWishId((prev) => (prev === wish.id ? null : wish.id));
    if (!collectedOrder.includes(wish.id)) {
      const next = [...collectedOrder, wish.id];
      setCollectedOrder(next);
      logChoice({
        section: "02 Welcome",
        action: "Wish Star Collected",
        detail: `${wish.label}: ${wish.text}`,
      });
    }
  };

  const allCollected = collectedOrder.length === WELCOME_DATA.wishes.length;
  const activeWish = WELCOME_DATA.wishes.find((w) => w.id === activeWishId);

  const handleStartJourney = () => {
    if (previewMode) return;
    triggerHaptic([20, 35, 20]);
    logChoice({
      section: "02 Welcome",
      action: "Wishes Collected",
      detail: `Collected all 5 wishes in order: ${collectedOrder.join(" -> ")}`,
      meta: { collectedOrder },
    });
    onCompleteSection?.(2, { advanceTo: 3 });
  };

  return (
    <div className="relative flex w-full flex-1 flex-col justify-center overflow-hidden">
      {/* Full-Bleed Edge-to-Edge Background Scene OR Soft Silk SVG Corner Art */}
      {hasBgPhoto ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
        >
          <img
            src={getMediaUrl(WELCOME_DATA.bgImage)}
            alt=""
            onError={() => setHasBgPhoto(false)}
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09030b]/55 via-[#150614]/35 to-[#09030b]/85" />
        </div>
      ) : (
        <DreamyCornerDecorations />
      )}

      {/* Main Hero Grid (Fits comfortably inside 100dvh on Desktop & Scrolls cleanly on 360px Mobile) */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center px-4 pb-10 pt-3 sm:px-6 lg:pb-10 lg:pt-2">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* LEFT COLUMN: Tilted (-6deg) Polaroid + Tiny Rose-Gold Heart Clip + Baby's Breath Sprig */}
          <div className="relative flex justify-center lg:col-span-5">
            {/* Soft twinkling baby's-breath sprig behind Polaroid */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 260"
              className="pointer-events-none absolute -left-2 -top-4 h-48 w-44 opacity-70 sm:left-4 lg:h-52"
            >
              <path
                d="M95 245 Q60 170 42 95 M70 165 Q30 135 18 105 M82 130 Q112 95 122 65"
                stroke="rgba(255,215,180,0.42)"
                strokeWidth="1.6"
                fill="none"
              />
              {[
                [42, 95],
                [18, 105],
                [122, 65],
                [56, 128],
                [92, 85],
                [35, 145],
                [108, 110],
              ].map(([cx, cy], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="5.5" fill="rgba(255,236,245,0.22)" />
                  <circle cx={cx} cy={cy} r="2.6" fill="#fff5fa" />
                </g>
              ))}
            </svg>

            <m.div
              initial={previewMode ? false : { opacity: 0, y: 18, rotate: -6 }}
              animate={{ opacity: 1, y: 0, rotate: -6 }}
              whileHover={previewMode ? undefined : { rotate: -2, scale: 1.02 }}
              transition={{ duration: 0.55 }}
              className="polaroid-card relative w-full max-w-[235px] rounded-md p-3 pb-4 sm:max-w-[255px] lg:max-w-[268px]"
            >
              {/* Tiny Rose-Gold Heart Clip at Top-Center */}
              <div className="pointer-events-none absolute -top-3.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#ffd700]/75 bg-gradient-to-br from-[#ff9ec7] to-[#e0a800] text-[11px] text-[#2a091d] shadow-[0_4px_12px_rgba(255,126,179,0.5)]">
                  ♡
                </div>
              </div>

              <div className="aspect-[4/5] w-full overflow-hidden rounded-xs bg-[#140718]">
                <SmartMediaImage
                  relativePath={WELCOME_DATA.polaroidImage}
                  alt="Khushi Ji Birthday Polaroid"
                  required={true}
                  className="h-full w-full object-cover"
                  placeholderClassName="h-full w-full rounded-none border-0"
                />
              </div>

              <button
                type="button"
                onClick={handleCaptionTap}
                onDoubleClick={() => !previewMode && onUnlockKey?.("key-09")}
                className="mt-2.5 block w-full cursor-pointer select-none text-center font-cursive text-2xl font-bold text-[#4a183b] hover:text-[#b52267] sm:text-3xl"
                title="Double-tap for a secret!"
              >
                {WELCOME_DATA.polaroidCaption}
              </button>
            </m.div>
          </div>

          {/* RIGHT/CENTER COLUMN: Dreamy Neon Hero + 5 Wishes Row + CTA + Signature */}
          <div className="flex flex-col items-center text-center lg:col-span-7">
            <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#ffd700]/30 bg-[#ffd700]/10 px-3 py-0.5 text-[11px] font-medium text-[#ffe066]">
              <Sparkles className="h-3 w-3" /> {timeGreeting}
            </span>

            {/* 1. Delicate top cursive line */}
            <p className="font-cursive text-xl font-semibold text-[#f7d8e8] sm:text-2xl lg:text-3xl">
              {WELCOME_DATA.topCursiveLine}
            </p>

            {/* 2. Large glowing neon rose-pink cursive title + luminous heart swoosh */}
            <div className="relative mt-0.5 inline-flex items-center justify-center">
              <h1 className="neon-rose-title font-cursive text-5xl font-bold leading-none sm:text-6xl lg:text-[72px]">
                {WELCOME_DATA.heroMainTitle}
              </h1>
              <m.span
                aria-hidden="true"
                animate={{ scale: [1, 1.15, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 2.2, repeat: Infinity }}
                className="neon-rose-title ml-2 -mt-5 font-cursive text-2xl sm:text-3xl"
              >
                ♡
              </m.span>
            </div>

            {/* 3. Sub-title in warm champagne-pink cursive */}
            <p className="champagne-cursive mt-0.5 font-cursive text-3xl font-bold sm:text-4xl lg:text-[42px]">
              {WELCOME_DATA.heroSubTitle}
            </p>

            {/* 4. Soft centered paragraph */}
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#f7d8e8]/90 sm:text-sm">
              {WELCOME_DATA.heroParagraph}
            </p>

            {/* 5. Compact, non-cluttering 5 Birthday Wishes Star Row */}
            <div className="mt-4 w-full max-w-lg">
              <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#ffe066]">
                <span>{WELCOME_DATA.wishesPrompt}</span>
                <span className="rounded-full border border-[#ffd700]/35 bg-[#ffd700]/12 px-2 py-0.5 text-[10px] font-bold">
                  {collectedOrder.length}/5
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                {WELCOME_DATA.wishes.map((wish, idx) => {
                  const isCollected = collectedOrder.includes(wish.id);
                  const isSelected = activeWishId === wish.id;
                  return (
                    <m.button
                      key={wish.id}
                      type="button"
                      onClick={() => handleWishStarClick(wish)}
                      animate={
                        previewMode
                          ? undefined
                          : { y: [0, idx % 2 === 0 ? -2.5 : 2.5, 0] }
                      }
                      transition={{
                        duration: 2.5 + idx * 0.25,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      whileTap={{ scale: 0.92 }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        isSelected
                          ? "border-[#ffd700] bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] text-[#17061b] shadow-[0_0_20px_rgba(255,215,0,0.6)]"
                          : isCollected
                            ? "border-[#7ef7b8]/55 bg-[#123024]/80 text-[#a5ffd0]"
                            : "border-[#ffd700]/45 bg-[#24102b]/85 text-[#ffe066] shadow-[0_0_14px_rgba(255,215,0,0.2)] hover:border-[#ff7eb3]"
                      }`}
                    >
                      {isCollected ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Star className="h-3.5 w-3.5 fill-current" />
                      )}
                      <span>
                        {wish.emoji} {wish.label}
                      </span>
                    </m.button>
                  );
                })}
              </div>

              {/* Sleek inline floating glass wish card */}
              <AnimatePresence mode="wait">
                {activeWish && (
                  <m.div
                    key={activeWish.id}
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22 }}
                    className="glass-plum mx-auto mt-2.5 max-w-md rounded-2xl border-[#ffd700]/40 px-4 py-2 text-center"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffe066]">
                      {activeWish.emoji} {activeWish.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#fff5fb] sm:text-sm">
                      {activeWish.text}
                    </p>
                  </m.div>
                )}
              </AnimatePresence>
            </div>

            {/* 6. Hero CTA Pill Button */}
            <div className="relative mt-4 flex items-center justify-center gap-3">
              <span
                aria-hidden="true"
                className="hidden select-none text-xs tracking-widest text-[#ffe066]/75 sm:inline"
              >
                ✦ ✧ ─
              </span>

              <HapticTapWrapper
                disabled={(!allCollected && !isCompleted) || previewMode}
                onTap={handleStartJourney}
              >
                <m.button
                  type="button"
                  disabled={(!allCollected && !isCompleted) || previewMode}
                  animate={
                    allCollected || isCompleted
                      ? {
                          boxShadow: [
                            "0 0 18px rgba(255,126,179,0.45)",
                            "0 0 34px rgba(255,215,0,0.7)",
                            "0 0 18px rgba(255,126,179,0.45)",
                          ],
                        }
                      : undefined
                  }
                  transition={{ duration: 1.9, repeat: Infinity }}
                  className={`rounded-full border px-7 py-2.5 text-sm font-bold ${
                    allCollected || isCompleted
                      ? "cursor-pointer border-[#ffd700]/70 bg-gradient-to-r from-[#3a122e] via-[#4f163b] to-[#3a122e] text-[#ffe6f2] shadow-[0_0_28px_rgba(255,126,179,0.4)]"
                      : "cursor-not-allowed border-white/15 bg-white/[0.06] text-white/40"
                  }`}
                >
                  {WELCOME_DATA.ctaLabel}
                </m.button>
              </HapticTapWrapper>

              <span
                aria-hidden="true"
                className="hidden select-none text-xs tracking-widest text-[#ffe066]/75 sm:inline"
              >
                ─ ✧ ✦
              </span>
            </div>

            {/* 7. Bottom delicate glowing divider + signature */}
            <div className="mt-4 flex w-full max-w-xs items-center gap-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#ff7eb3]/55 to-[#ffd700]/65" />
              <span className="text-xs text-[#ffb6d5] text-glow-rose">♡</span>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#ff7eb3]/55 to-[#ffd700]/65" />
            </div>
            <p className="mt-1 font-cursive text-2xl font-semibold text-[#f7d8e8]/90 sm:text-3xl">
              {WELCOME_DATA.footerSignature}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Rich layered SVG + soft translucent glow corner art rendered when welcome-bg-1.jpg is not added yet.
 * Seamlessly fades into the bottom viewport edge with zero harsh cutoff seam.
 */
function DreamyCornerDecorations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* Seamless soft rose-silk bottom ambient haze */}
      <div
        style={{
          background:
            "radial-gradient(ellipse 85% 45% at 50% 100%, rgba(255,126,179,0.22) 0%, rgba(255,215,0,0.08) 45%, rgba(14,5,18,0) 78%)",
        }}
        className="absolute inset-x-0 bottom-0 h-56"
      />

      {/* Bottom-Left: Layered Gift Boxes & Warm Glowing Fairy-Light Mason Jar */}
      <svg
        viewBox="0 0 280 220"
        className="absolute -bottom-3 -left-4 h-44 w-56 opacity-90 sm:left-0 sm:h-52 sm:w-64"
        style={{
          maskImage: "linear-gradient(to top, black 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 78%, transparent 100%)",
        }}
      >
        <defs>
          <radialGradient id="jarHalo" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#ff7eb3" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ff7eb3" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="giftBox1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5c1b47" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#26091e" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="giftBox2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3d1233" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#1c0717" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        <circle cx="172" cy="134" r="70" fill="url(#jarHalo)" />

        {/* Gift Box 1 */}
        <rect
          x="22"
          y="132"
          width="70"
          height="66"
          rx="10"
          fill="url(#giftBox1)"
          stroke="#ff7eb3"
          strokeOpacity="0.45"
        />
        <rect
          x="18"
          y="121"
          width="78"
          height="15"
          rx="6"
          fill="#6e2153"
          fillOpacity="0.92"
        />
        <rect
          x="52"
          y="121"
          width="10"
          height="77"
          fill="#ff9ec7"
          fillOpacity="0.65"
        />
        <path
          d="M57 121 C41 103, 29 114, 49 121 C69 114, 73 103, 57 121 Z"
          fill="#fde047"
          fillOpacity="0.82"
        />

        {/* Smaller Gift Box 2 */}
        <rect
          x="80"
          y="154"
          width="48"
          height="44"
          rx="8"
          fill="url(#giftBox2)"
          stroke="#ffe066"
          strokeOpacity="0.45"
        />
        <rect
          x="100"
          y="154"
          width="8"
          height="44"
          fill="#fde047"
          fillOpacity="0.6"
        />

        {/* Glowing Fairy-Light Mason Jar */}
        <rect
          x="140"
          y="92"
          width="62"
          height="92"
          rx="16"
          fill="rgba(255,215,0,0.1)"
          stroke="rgba(255,224,102,0.55)"
          strokeWidth="1.5"
        />
        <rect
          x="148"
          y="81"
          width="46"
          height="11"
          rx="5"
          fill="rgba(255,215,0,0.48)"
        />
        <path
          d="M171 149 C157 136, 151 124, 160 117 C166 113, 171 120, 171 120 C171 120, 176 113, 182 117 C191 124, 185 136, 171 149 Z"
          fill="#ff7eb3"
          opacity="0.92"
        />
        <circle cx="156" cy="110" r="2.2" fill="#ffe066" />
        <circle cx="186" cy="133" r="2.4" fill="#ffe066" />
        <circle cx="162" cy="162" r="2" fill="#ffe066" />
      </svg>

      {/* Bottom-Right: Dreamy Translucent Pink Rose Bouquet */}
      <svg
        viewBox="0 0 260 220"
        className="absolute -bottom-3 -right-4 h-44 w-52 opacity-90 sm:right-0 sm:h-52 sm:w-64"
        style={{
          maskImage: "linear-gradient(to top, black 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 78%, transparent 100%)",
        }}
      >
        <defs>
          <radialGradient id="roseHalo" cx="58%" cy="58%" r="55%">
            <stop offset="0%" stopColor="#ff7eb3" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#fde047" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ff7eb3" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bouquetWrap" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4c153d" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#1e0819" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        <circle cx="152" cy="138" r="88" fill="url(#roseHalo)" />

        {/* Soft Bouquet Paper Wrap */}
        <path
          d="M126 205 L90 128 L208 112 L185 208 Z"
          fill="url(#bouquetWrap)"
          stroke="#ff7eb3"
          strokeOpacity="0.35"
        />
        <path
          d="M131 169 Q155 156 177 171"
          stroke="#fde047"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />

        {/* Layered Glowing Pink Roses */}
        {[
          [120, 124, 23, "#ff7eb3"],
          [154, 108, 26, "#ff9ec7"],
          [184, 125, 22, "#f472b6"],
          [139, 142, 20, "#ffb6d5"],
          [171, 144, 19, "#ff7eb3"],
        ].map(([cx, cy, r, fill], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r={r + 5} fill={fill} fillOpacity="0.16" />
            <circle cx={cx} cy={cy} r={r} fill={fill} fillOpacity="0.86" />
            <circle
              cx={cx}
              cy={cy}
              r={r * 0.56}
              fill="#ffd9ec"
              fillOpacity="0.42"
            />
            <circle
              cx={cx}
              cy={cy}
              r={r * 0.25}
              fill="#fff5fb"
              fillOpacity="0.7"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
