import { useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Award, Download, CheckCircle2 } from "lucide-react";
import { E60_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function E60Report({ onComplete, onShowToast }) {
  const [completedSent, setCompletedSent] = useState(false);

  const finishReport = (actionLabel) => {
    if (!completedSent) {
      setCompletedSent(true);
      logChoice({
        section: "E60 Report",
        action: actionLabel,
        detail: "Annual Rasgulla Performance Report 2026 accepted",
      });
      onComplete?.("Accepted 2026 Annual Rasgulla Performance Report!");
    }
  };

  const handleDownloadCertificate = () => {
    triggerHaptic([16, 30, 16]);
    const out = document.createElement("canvas");
    out.width = 1200;
    out.height = 1600;
    const ctx = out.getContext("2d");

    // Deep plum-gold certificate backdrop
    const bg = ctx.createRadialGradient(600, 620, 80, 600, 800, 960);
    bg.addColorStop(0, "#2f1325");
    bg.addColorStop(0.65, "#190b18");
    bg.addColorStop(1, "#0b0509");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 1600);

    // Ornate Gold Borders
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 46, 46, 1108, 1508, 36);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 126, 179, 0.55)";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 70, 70, 1060, 1460, 28);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "76px sans-serif";
    ctx.fillText("🏆👑🌹", 600, 190);

    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText("OFFICIAL BIRTHDAY REPORT CERTIFICATE", 600, 275);

    ctx.fillStyle = "#ff9ec7";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("Session 2026 • Awarded to KHUSHI JI (Rasgulla Ji)", 600, 330);

    // Rows
    let ry = 415;
    E60_DATA.rows.forEach((row) => {
      drawRoundedRect(ctx, 110, ry, 980, 132, 22);
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 224, 102, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#fff5fb";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(row.subject, 145, ry + 54);

      ctx.fillStyle = "#ffd7eb";
      ctx.font = "22px sans-serif";
      ctx.fillText(row.note, 145, ry + 95);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffe066";
      ctx.font = "bold 26px monospace";
      ctx.fillText(row.grade, 1055, ry + 66);

      ry += 155;
    });

    // Principal Remark box
    drawRoundedRect(ctx, 110, 1215, 980, 145, 24);
    ctx.fillStyle = "rgba(255, 224, 102, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(
      'Principal Remark: "Thoda gussa kam karo, baaki duniya ki best insaan ho! 💛"',
      600,
      1298
    );

    ctx.fillStyle = "#7ef7b8";
    ctx.font = "bold 24px monospace";
    ctx.fillText(
      "★ STAMPED & APPROVED BY PRINCIPAL ULLU JI • KHUSHI NAGRI ★",
      600,
      1455
    );

    const link = document.createElement("a");
    link.download = "Khushi_Birthday_Certificate_2026.png";
    link.href = out.toDataURL("image/png");
    link.click();

    onShowToast?.(
      "📥 Downloaded Khushi_Birthday_Certificate_2026.png!",
      "gold"
    );
    finishReport("Downloaded Birthday Certificate PNG");
  };

  const handleAcceptReport = () => {
    triggerHaptic([18, 35, 18]);
    try {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.65 },
        colors: ["#ffe066", "#ff7eb3", "#7ef7b8"],
      });
    } catch {
      // Ignore
    }
    onShowToast?.("🏆 Report Card Accepted with Top Honors!", "gold");
    finishReport("Accepted Report Card");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="glass-plum rounded-3xl border-2 border-[#ffe066]/45 p-5 sm:p-7">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ffe066]/50 bg-[#ffe066]/15 text-[#ffe066]">
          <Award className="h-6 w-6" />
        </div>
        <h2 className="font-cursive text-3xl text-[#ffe066] sm:text-4xl">
          {E60_DATA.header}
        </h2>
        <p className="mt-1 text-xs text-[#ffd7eb] sm:text-sm">
          {E60_DATA.subtitle}
        </p>

        {/* Report Rows */}
        <div className="mt-5 space-y-2.5 text-left">
          {E60_DATA.rows.map((row, idx) => (
            <m.div
              key={row.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ffe066]/25 bg-black/40 p-3.5"
            >
              <div>
                <p className="text-xs font-extrabold text-white sm:text-sm">
                  {row.subject}
                </p>
                <p className="text-[11px] text-[#ffd7eb]/75">{row.note}</p>
              </div>
              <m.span
                initial={{ scale: 1.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: idx * 0.08 + 0.15 }}
                className="rounded-xl border border-[#ffe066]/55 bg-[#ffe066]/15 px-3 py-1 font-mono text-xs font-extrabold text-[#ffe066]"
              >
                {row.grade}
              </m.span>
            </m.div>
          ))}
        </div>

        {/* Principal Remark */}
        <div className="mt-4 rounded-2xl border border-[#ff7eb3]/45 bg-[#2a121b]/80 p-4 text-xs font-semibold leading-relaxed text-[#ffe066] sm:text-sm">
          {E60_DATA.principalRemark}
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleAcceptReport}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#ffe066] to-[#ff7eb3] px-5 py-2.5 text-xs font-extrabold text-[#17061b] shadow-lg"
          >
            <Award className="h-4 w-4" /> Accept Report Card 🏆
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleDownloadCertificate}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#ffe066]/60 bg-[#ffe066]/15 px-5 py-2.5 text-xs font-bold text-[#ffe066] hover:bg-[#ffe066]/25"
          >
            <Download className="h-4 w-4" /> 📥 Download Official Birthday
            Certificate (PNG)
          </m.button>
        </div>

        {completedSent && (
          <p className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Annual Report Card Completed!
          </p>
        )}
      </div>
    </div>
  );
}
