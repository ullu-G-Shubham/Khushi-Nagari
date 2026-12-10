import { useState } from "react";
import { m } from "motion/react";
import { Sword, CheckCircle2 } from "lucide-react";
import { E44_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

export default function E44HeroCard({ onComplete, onShowToast }) {
  const [hairStyle, setHairStyle] = useState("long"); // "short" | "long"
  const [chashmaOn, setChashmaOn] = useState(true);
  const [auraMode, setAuraMode] = useState("rose"); // "rose" | "volcano"

  const [inspectedSkills, setInspectedSkills] = useState([]);
  const [activeSkill, setActiveSkill] = useState(null);
  const [customizedCount, setCustomizedCount] = useState(0);
  const [equipped, setEquipped] = useState(false);

  const handleToggleChashma = () => {
    triggerHaptic(14);
    const next = !chashmaOn;
    setChashmaOn(next);
    setCustomizedCount((c) => c + 1);
    if (!next) {
      onShowToast?.("Warning: Swag -50% without Chashma! 👓", "warn");
    }
  };

  const handleSkillClick = (sk) => {
    triggerHaptic(12);
    setActiveSkill(sk);
    if (!inspectedSkills.includes(sk.id)) {
      setInspectedSkills((prev) => [...prev, sk.id]);
    }
  };

  const canEquip = customizedCount >= 1 && inspectedSkills.length >= 2;

  const handleEquipHero = () => {
    triggerHaptic([20, 35, 20]);
    setEquipped(true);
    const cfg = `${hairStyle} hair | Chashma:${chashmaOn ? "ON" : "OFF"} | Aura:${auraMode}`;
    logChoice({
      section: "E44 Hero Card",
      action: "Hero Equipped",
      detail: cfg,
    });
    onComplete?.(`Hero Card Equipped (${cfg})`);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="glass-plum rounded-3xl border-[#fde047]/45 p-5 sm:p-7">
        <p className="text-center font-mono text-xs font-bold tracking-wider text-[#fde047]">
          {E44_DATA.header}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Live SVG Avatar + Customization Toggles */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div
              className={`relative flex h-56 w-56 items-center justify-center rounded-3xl border-2 p-4 ${
                auraMode === "volcano"
                  ? "border-orange-400 bg-gradient-to-b from-red-950/80 to-[#140518] shadow-[0_0_38px_rgba(249,115,22,0.5)]"
                  : "border-[#fde047] bg-gradient-to-b from-[#2b1130] to-[#110618] shadow-[0_0_38px_rgba(253,224,71,0.35)]"
              }`}
            >
              {/* Layered SVG RPG Character Avatar */}
              <svg viewBox="0 0 140 150" className="h-44 w-44">
                {/* Aura ring */}
                <circle
                  cx="70"
                  cy="75"
                  r="60"
                  fill="none"
                  stroke={auraMode === "volcano" ? "#fb923c" : "#fde047"}
                  strokeDasharray="6 6"
                  strokeWidth="2"
                />
                {/* Long hair back */}
                {hairStyle === "long" && (
                  <path
                    d="M35 65 Q30 120 42 132 L98 132 Q110 120 105 65 Z"
                    fill="#1f1024"
                  />
                )}
                {/* Short hair bob */}
                {hairStyle === "short" && (
                  <path
                    d="M36 62 Q34 94 46 98 L94 98 Q106 94 104 62 Z"
                    fill="#1f1024"
                  />
                )}
                {/* Face */}
                <circle cx="70" cy="68" r="28" fill="#ffd9c2" />
                {/* Crown / Rose */}
                <text x="70" y="34" fontSize="20" textAnchor="middle">
                  {auraMode === "volcano" ? "🌋" : "💛"}
                </text>
                {/* Eyes */}
                <circle cx="59" cy="66" r="3" fill="#17061b" />
                <circle cx="81" cy="66" r="3" fill="#17061b" />
                {/* Bada Gol Chashma */}
                {chashmaOn && (
                  <g stroke="#fde047" strokeWidth="2.5" fill="rgba(56,189,248,0.18)">
                    <circle cx="58" cy="66" r="10" />
                    <circle cx="82" cy="66" r="10" />
                    <line x1="68" y1="66" x2="72" y2="66" />
                  </g>
                )}
                {/* Smile */}
                <path
                  d="M60 80 Q70 88 80 80"
                  stroke="#b52267"
                  strokeWidth="2.5"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* 3 Toggles */}
            <div className="mt-4 flex w-full flex-col gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setHairStyle((h) => (h === "long" ? "short" : "long"));
                  setCustomizedCount((c) => c + 1);
                }}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-white"
              >
                Hair: {hairStyle === "long" ? "Long Hair Classic" : "Short Hair Swag"} ↻
              </button>
              <button
                type="button"
                onClick={handleToggleChashma}
                className="cursor-pointer rounded-xl border border-[#fde047]/45 bg-[#fde047]/15 px-3 py-2 text-[#fde047]"
              >
                👓 Bada Gol Chashma: {chashmaOn ? "ON ✨" : "OFF (-50% Swag)"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuraMode((a) => (a === "rose" ? "volcano" : "rose"));
                  setCustomizedCount((c) => c + 1);
                }}
                className="cursor-pointer rounded-xl border border-[#ff7eb3]/45 bg-[#ff7eb3]/15 px-3 py-2 text-[#ffd1e6]"
              >
                Aura: {auraMode === "rose" ? "💛 Yellow Rose Aura" : "🌋 Volcano Mode"}
              </button>
            </div>
          </div>

          {/* RIGHT: Stat Bars + 4 Special Skills */}
          <div className="space-y-4 lg:col-span-7">
            <div className="space-y-2.5">
              {E44_DATA.stats.map((st) => (
                <div key={st.label}>
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-white/90">{st.label}</span>
                    <span style={{ color: st.color }}>{st.value}</span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <m.div
                      initial={{ width: 0 }}
                      animate={{ width: `${st.pct}%` }}
                      transition={{ duration: 0.7 }}
                      style={{ backgroundColor: st.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-[#c084fc]">
                Special Passive Skills (Tap 2+ to inspect):
              </p>
              <div className="grid grid-cols-2 gap-2">
                {E44_DATA.skills.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => handleSkillClick(sk)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-bold ${
                      activeSkill?.id === sk.id
                        ? "border-[#fde047] bg-[#2a152e] text-[#fde047]"
                        : inspectedSkills.includes(sk.id)
                          ? "border-[#7ef7b8]/45 bg-[#123325] text-[#a5ffd0]"
                          : "border-white/15 bg-black/30 text-white"
                    }`}
                  >
                    {sk.name}
                  </button>
                ))}
              </div>
              {activeSkill && (
                <p className="mt-2 rounded-xl border border-[#fde047]/35 bg-black/35 p-3 text-xs text-[#ffe9f4]">
                  {activeSkill.desc}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!canEquip}
              onClick={handleEquipHero}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold ${
                canEquip
                  ? "cursor-pointer bg-gradient-to-r from-[#c084fc] via-[#fb7185] to-[#fde047] text-[#17061b] shadow-lg"
                  : "cursor-not-allowed bg-white/10 text-white/40"
              }`}
            >
              {equipped ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Hero Card Equipped ⚔️
                </>
              ) : (
                <>
                  <Sword className="h-4 w-4" /> Equip Hero Card ⚔️
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
