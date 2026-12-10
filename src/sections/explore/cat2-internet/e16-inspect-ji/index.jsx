import { useState } from "react";
import { m } from "motion/react";
import { Code2, Play, CheckCircle2, AlertCircle } from "lucide-react";
import { E16_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

export default function E16InspectJi({ onComplete, onShowToast }) {
  const [titleText, setTitleText] = useState("Rasgulla Ji");
  const [glowMode, setGlowMode] = useState("natural");
  const [makeupInput, setMakeupInput] = useState("0");
  const [ulluStatus, setUlluStatus] = useState("Cute Ullu");

  const [styleSwagMax, setStyleSwagMax] = useState(true);
  const [styleRounded, setStyleRounded] = useState(true);
  const [styleSparkleAura, setStyleSparkleAura] = useState(false);

  const [devTab, setDevTab] = useState("elements"); // "elements" | "styles" | "console"
  const [consoleLogs, setConsoleLogs] = useState([
    { type: "info", text: "DevTools attached to KhushiUniverse.app ✨" },
  ]);
  const [consoleErrorBadge, setConsoleErrorBadge] = useState(false);
  const [editCount, setEditCount] = useState(0);
  const [auditPassed, setAuditPassed] = useState(false);

  const checkCompletion = (nextEdits, nextAudit) => {
    if (nextEdits >= 3 && nextAudit) {
      onComplete?.(
        `Inspect Ji: "${titleText}" (${glowMode}) + Audit Passed`
      );
    }
  };

  const recordEdit = (desc) => {
    const next = editCount + 1;
    setEditCount(next);
    logChoice({
      section: "E16 Inspect Ji",
      action: "DOM/CSS Edit",
      detail: desc,
    });
    checkCompletion(next, auditPassed);
  };

  const handleTitleChange = (val) => {
    setTitleText(val);
    recordEdit(`title="${val}"`);
  };

  const handleGlowChange = (val) => {
    triggerHaptic(12);
    setGlowMode(val);
    recordEdit(`glow="${val}"`);
  };

  const handleMakeupAttempt = (val) => {
    setMakeupInput(val);
    if (val !== "0" && val.trim() !== "") {
      triggerHaptic([20, 20]);
      onShowToast?.(
        "Natural glow already at 1000%, makeup override ignored ✨",
        "gold"
      );
      setConsoleLogs((prev) => [
        ...prev,
        {
          type: "warn",
          text: `Warning: makeup="${val}" blocked — natural glow already 1000%!`,
        },
      ]);
      window.setTimeout(() => setMakeupInput("0"), 450);
      recordEdit("makeup override blocked");
    }
  };

  const handleUlluChange = (val) => {
    setUlluStatus(val);
    if (val.toLowerCase().includes("genius")) {
      triggerHaptic([25, 30]);
      setConsoleErrorBadge(true);
      setConsoleLogs((prev) => [
        ...prev,
        {
          type: "error",
          text: "Uncaught TypeError: Ullu Ji cannot be a genius! (Nice try 😂)",
        },
      ]);
    }
    recordEdit(`ullu="${val}"`);
  };

  const handleRunAudit = () => {
    triggerHaptic([18, 30, 18]);
    setConsoleErrorBadge(false);
    setConsoleLogs((prev) => [
      ...prev,
      { type: "info", text: '> runAudit("Khushi Ji")' },
      { type: "info", text: "1/3 Checking Smile Brightness... 1000%" },
      { type: "info", text: "2/3 Checking Chashma Swag... MAX" },
      {
        type: "success",
        text: "✔ No bugs found, sirf ek perfect person! 💛",
      },
    ]);
    setAuditPassed(true);
    onShowToast?.("✔ No bugs found, sirf ek perfect person! 💛", "gold");
    checkCompletion(editCount, true);
  };

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-12">
      {/* LEFT / TOP: Live Mini Profile Card */}
      <div className="lg:col-span-5">
        <div
          className={`relative overflow-hidden border p-6 text-center ${
            styleRounded ? "rounded-3xl" : "rounded-md"
          } ${
            glowMode === "blinding-gold"
              ? "border-[#ffd700] bg-gradient-to-br from-[#35240d] to-[#1a0b1d] shadow-[0_0_55px_rgba(255,215,0,0.55)]"
              : glowMode === "rose-aura"
                ? "border-[#ff7eb3] bg-gradient-to-br from-[#38102b] to-[#17071b] shadow-[0_0_55px_rgba(255,126,179,0.55)]"
                : "border-[#38bdf8]/45 bg-[#140a21] shadow-xl"
          } ${styleSparkleAura ? "ring-2 ring-[#ffe066]/75" : ""}`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ffd700]/45 bg-black/35 text-3xl">
            {styleSwagMax ? "👓✨" : "😊"}
          </div>
          <h3 className="mt-3 font-cursive text-4xl text-[#ffe066] text-glow-gold">
            {titleText || "Rasgulla Ji"}
          </h3>
          <p className="mt-1 text-xs text-[#ffb6d5]">
            Glow: <span className="font-bold">{glowMode}</span> • Makeup:{" "}
            <span className="font-bold">0%</span>
          </p>
          <p className="mt-1 text-[11px] text-[#7dd3fc]">
            Chashma Swag: {styleSwagMax ? "MAX 🕶️" : "Normal"}
          </p>

          {/* Ullu Ji Mini Bestie Badge */}
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs">
            <span>🦉</span>
            <span className="font-semibold text-white/90">
              Bestie: {ulluStatus}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#ffb6d5]">
          <span>Live Edits: {editCount}/3 min</span>
          <span>Console Audit: {auditPassed ? "Passed ✓" : "Pending"}</span>
        </div>
      </div>

      {/* RIGHT / BOTTOM: Dark-Mode DevTools Panel */}
      <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0c0e14] shadow-2xl lg:col-span-7">
        {/* DevTools Tabs */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#141821] px-4 py-2.5">
          <div className="flex gap-2">
            {[
              { id: "elements", label: "Elements" },
              { id: "styles", label: "Styles" },
              { id: "console", label: "Console", hasErr: consoleErrorBadge },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setDevTab(t.id);
                  if (t.id === "console") setConsoleErrorBadge(false);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-xs font-semibold ${
                  devTab === t.id
                    ? "bg-[#38bdf8]/20 text-[#7dd3fc]"
                    : "text-white/65 hover:bg-white/10"
                }`}
              >
                <span>{t.label}</span>
                {t.hasErr && (
                  <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                )}
              </button>
            ))}
          </div>
          <Code2 className="h-4 w-4 text-white/45" />
        </div>

        <div className="p-4 sm:p-5">
          {devTab === "elements" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5 leading-loose text-[#e2e8f0]">
                <p>
                  &lt;<span className="text-[#f472b6]">div</span>{" "}
                  class=&quot;khushi-ji&quot; makeup=&quot;
                  <input
                    type="text"
                    value={makeupInput}
                    onChange={(e) => handleMakeupAttempt(e.target.value)}
                    className="w-10 rounded border border-white/20 bg-white/10 px-1 text-center text-[#ffe066]"
                  />
                  &quot; glow=&quot;
                  <span className="text-[#7ef7b8]">{glowMode}</span>&quot;&gt;
                </p>
                <p className="pl-4">
                  &lt;<span className="text-[#f472b6]">h2</span>{" "}
                  id=&quot;title&quot;&gt;
                  <input
                    type="text"
                    value={titleText}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-36 rounded border border-[#38bdf8]/40 bg-white/10 px-1.5 text-[#ffe066]"
                  />
                  &lt;/<span className="text-[#f472b6]">h2</span>&gt;
                </p>
                <p className="pl-4">
                  &lt;<span className="text-[#f472b6]">div</span>{" "}
                  class=&quot;ullu-ji&quot; role=&quot;bestie&quot;&gt;Status:{" "}
                  <input
                    type="text"
                    value={ulluStatus}
                    onChange={(e) => handleUlluChange(e.target.value)}
                    className="w-32 rounded border border-white/20 bg-white/10 px-1.5 text-[#bae6fd]"
                  />
                  &lt;/<span className="text-[#f472b6]">div</span>&gt;
                </p>
                <p>&lt;/<span className="text-[#f472b6]">div</span>&gt;</p>
              </div>

              {/* Quick Edit Chips */}
              <div className="space-y-2 font-sans">
                <p className="text-[11px] font-bold text-[#ffb6d5]">
                  Quick-Edit Chips (1-Tap):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {E16_DATA.titlePresets.map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => handleTitleChange(tp)}
                      className="cursor-pointer rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] text-white hover:border-[#ffd700]"
                    >
                      Title: {tp}
                    </button>
                  ))}
                  {E16_DATA.glowOptions.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleGlowChange(g)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] ${
                        glowMode === g
                          ? "border-[#ff7eb3] bg-[#ff7eb3]/20 text-[#ffd1e6]"
                          : "border-white/15 bg-white/8 text-white/80"
                      }`}
                    >
                      glow=&quot;{g}&quot;
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleUlluChange("genius")}
                    className="cursor-pointer rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-200"
                  >
                    Set Ullu=&quot;genius&quot;
                  </button>
                </div>
              </div>
            </div>
          )}

          {devTab === "styles" && (
            <div className="space-y-2.5 font-mono text-xs">
              {[
                {
                  label: "chashma-swag: max;",
                  checked: styleSwagMax,
                  toggle: () => {
                    setStyleSwagMax((v) => !v);
                    recordEdit("chashma-swag");
                  },
                },
                {
                  label: "border-radius: 24px;",
                  checked: styleRounded,
                  toggle: () => {
                    setStyleRounded((v) => !v);
                    recordEdit("border-radius");
                  },
                },
                {
                  label: "sparkle-aura: 100%;",
                  checked: styleSparkleAura,
                  toggle: () => {
                    setStyleSparkleAura((v) => !v);
                    recordEdit("sparkle-aura");
                  },
                },
              ].map((rule) => (
                <label
                  key={rule.label}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/35 p-3 text-[#7dd3fc]"
                >
                  <input
                    type="checkbox"
                    checked={rule.checked}
                    onChange={rule.toggle}
                    className="accent-[#ff7eb3]"
                  />
                  <span>{rule.label}</span>
                </label>
              ))}
            </div>
          )}

          {devTab === "console" && (
            <div className="space-y-3 font-mono text-xs">
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-black/45 p-3">
                {consoleLogs.map((log, i) => (
                  <p
                    key={i}
                    className={
                      log.type === "error"
                        ? "text-red-400"
                        : log.type === "warn"
                          ? "text-amber-300"
                          : log.type === "success"
                            ? "font-bold text-[#7ef7b8]"
                            : "text-[#bae6fd]"
                    }
                  >
                    {log.text}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={handleRunAudit}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff7eb3] to-[#ffd700] px-4 py-2 font-sans text-xs font-bold text-[#17061b]"
              >
                <Play className="h-3.5 w-3.5" /> &gt; runAudit(&quot;Khushi
                Ji&quot;)
              </button>
            </div>
          )}

          {editCount >= 3 && auditPassed && (
            <m.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-[#7ef7b8]/50 bg-[#123325] px-3.5 py-2 text-xs font-bold text-[#a5ffd0]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" /> Inspect Ji Mastered!
              Explore Mystery Piece Unlocked!
            </m.div>
          )}
        </div>
      </div>
    </div>
  );
}
