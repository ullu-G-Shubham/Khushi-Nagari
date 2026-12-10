export const E23_DATA = {
  shapes: [
    { id: "classic", label: "Classic 6x6" },
    { id: "heart", label: "Heart ♡" },
    { id: "crown", label: "Crown 👑" },
  ],
  compliments: [
    "Best Smile ✨",
    "Zero Makeup Glow",
    "Strong Soul 💛",
    "Pure Heart",
    "Iconic Chashma 👓",
  ],
};

// 6x6 masks for the 3 shapes
export const SHAPE_MASKS = {
  classic: Array(36).fill(true),
  heart: [
    false, true, true, false, true, true,
    true, true, true, true, true, true,
    true, true, true, true, true, true,
    false, true, true, true, true, false,
    false, false, true, true, false, false,
    false, false, false, false, false, false,
  ],
  crown: [
    true, false, false, false, false, true,
    true, true, false, false, true, true,
    true, true, true, true, true, true,
    true, true, true, true, true, true,
    true, true, true, true, true, true,
    false, true, true, true, true, false,
  ],
};
