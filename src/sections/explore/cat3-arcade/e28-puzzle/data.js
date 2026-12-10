export const E28_DATA = {
  optionalPhotoPath: "explore/e28-puzzle/puzzle-1.jpg",
};

/**
 * Generates a high-resolution Dreamy Yellow Rose & Butterflies canvas artwork
 * so the 3x3 puzzle is always crisp and playable even without a custom file.
 */
export function generateDreamyRoseArtworkDataUrl() {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(300, 260, 40, 300, 300, 420);
  grad.addColorStop(0, "#3b1136");
  grad.addColorStop(0.55, "#190721");
  grad.addColorStop(1, "#09030d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 600, 600);

  // Twinkling sparkles
  for (let i = 0; i < 42; i += 1) {
    const x = ((i * 137) % 560) + 20;
    const y = ((i * 89) % 560) + 20;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,224,102,0.75)" : "rgba(255,126,179,0.7)";
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Stem & Leaves
  ctx.strokeStyle = "#4ade80";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(300, 330);
  ctx.quadraticCurveTo(285, 430, 305, 520);
  ctx.stroke();

  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.ellipse(255, 425, 36, 16, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(342, 455, 36, 16, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Yellow Rose Petals
  const petals = [
    [300, 240, 95, "#eab308"],
    [255, 250, 72, "#facc15"],
    [345, 250, 72, "#facc15"],
    [300, 200, 74, "#fde047"],
    [300, 255, 58, "#fef08a"],
    [300, 242, 34, "#fff7cc"],
  ];
  petals.forEach(([x, y, r, color]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Butterflies
  ctx.font = "46px Arial";
  ctx.textAlign = "center";
  ctx.fillText("🦋", 145, 165);
  ctx.fillText("🦋", 460, 185);
  ctx.fillText("💛", 300, 560);

  return canvas.toDataURL("image/png");
}
