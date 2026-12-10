export const E30_DATA = {
  components: [
    { id: "dominoes", order: 0, label: "1. Mini Dominoes", icon: "🁢" },
    { id: "kitkat", order: 1, label: "2. Rolling KitKat 🍫", icon: "🍫" },
    { id: "ramp", order: 2, label: "3. Ramp", icon: "📐" },
    { id: "seesaw", order: 3, label: "4. Seesaw", icon: "⚖️" },
    { id: "fan", order: 4, label: "5. Tiny Fan 🌀", icon: "🌀" },
    { id: "bell", order: 5, label: "6. Golden Bell 🔔", icon: "🔔" },
  ],
  presets: [
    {
      id: "classic",
      label: "Classic Chaos",
      slots: ["dominoes", "kitkat", "ramp", "seesaw", "fan", "bell"],
    },
    {
      id: "turbo",
      label: "Turbo Ramayana",
      slots: ["kitkat", "dominoes", "ramp", "seesaw", "fan", "bell"],
    },
  ],
  winMessage:
    "Aapke ek chhote se action se itna hungama ho sakta hai... bilkul aapki ek 'Hlo pata hai aaj kya hua?' wali call ki tarah!",
};
