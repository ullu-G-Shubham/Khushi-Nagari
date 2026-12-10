import { useCallback, useEffect, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Lightbulb, CheckCircle2, RotateCcw } from "lucide-react";
import { E22_DATA } from "./data";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

/**
 * Duplicate-letter accurate Wordle evaluation.
 */
function evaluateGuess(guess, target) {
  const result = Array(6).fill("absent");
  const targetArr = target.split("");
  const used = Array(6).fill(false);

  // Pass 1: Exact greens
  for (let i = 0; i < 6; i += 1) {
    if (guess[i] === targetArr[i]) {
      result[i] = "correct";
      used[i] = true;
    }
  }
  // Pass 2: Present golds
  for (let i = 0; i < 6; i += 1) {
    if (result[i] === "correct") continue;
    const foundIdx = targetArr.findIndex(
      (ch, idx) => !used[idx] && ch === guess[i]
    );
    if (foundIdx !== -1) {
      result[i] = "present";
      used[foundIdx] = true;
    }
  }
  return result;
}

export default function E22KhushiDle({ onComplete, onUnlockKey, onShowToast }) {
  const [wordIdx, setWordIdx] = useState(0);
  const [guesses, setGuesses] = useState([]); // { word, states }[]
  const [currentGuess, setCurrentGuess] = useState("");
  const [roundState, setRoundState] = useState("playing"); // "playing" | "won" | "lost"
  const [showHint, setShowHint] = useState(false);
  const [solvedWords, setSolvedWords] = useState([]);
  const [attemptedSecond, setAttemptedSecond] = useState(false);

  const curEntry = E22_DATA.words[wordIdx];
  const target = curEntry.word;

  const selectWordIndex = (idx) => {
    setWordIdx(idx);
    setGuesses([]);
    setCurrentGuess("");
    setRoundState("playing");
    setShowHint(false);
    if (solvedWords.length >= 1) {
      setAttemptedSecond(true);
    }
  };

  const submitGuess = useCallback(() => {
    if (roundState !== "playing") return;
    if (currentGuess.length !== 6) {
      onShowToast?.("6 letters poora likho ji!", "warn");
      return;
    }

    const states = evaluateGuess(currentGuess, target);
    const nextGuesses = [...guesses, { word: currentGuess, states }];
    setGuesses(nextGuesses);
    setCurrentGuess("");
    triggerHaptic(15);

    if (solvedWords.length >= 1) {
      setAttemptedSecond(true);
    }

    if (currentGuess === target) {
      setRoundState("won");
      try {
        confetti({ particleCount: 75, spread: 75, origin: { y: 0.6 } });
      } catch {
        // Ignore
      }

      const nextSolved = solvedWords.includes(target)
        ? solvedWords
        : [...solvedWords, target];
      setSolvedWords(nextSolved);

      logChoice({
        section: "E22 Khushi-dle",
        action: "Word Solved",
        detail: `${target} in ${nextGuesses.length} guesses`,
      });

      if (E22_DATA.keyTriggerWords.includes(target)) {
        onShowToast?.(
          "6-letter inside-joke legend! Yeh lo bonus chabi 🗝️",
          "gold"
        );
        onUnlockKey?.("key-21");
      }

      if (nextSolved.length >= 2 || attemptedSecond) {
        onComplete?.(`Solved Khushi-dle: ${nextSolved.join(", ")}`);
      }
    } else if (nextGuesses.length >= 6) {
      setRoundState("lost");
      if (solvedWords.length >= 1) {
        onComplete?.(`Solved Khushi-dle: ${solvedWords.join(", ")}`);
      }
    }
  }, [
    roundState,
    currentGuess,
    target,
    guesses,
    solvedWords,
    attemptedSecond,
    onComplete,
    onUnlockKey,
    onShowToast,
  ]);

  const handleKeyPress = useCallback(
    (key) => {
      if (roundState !== "playing") return;
      if (key === "ENTER") {
        submitGuess();
      } else if (key === "⌫" || key === "BACKSPACE") {
        setCurrentGuess((g) => g.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && currentGuess.length < 6) {
        setCurrentGuess((g) => g + key);
      }
    },
    [roundState, currentGuess.length, submitGuess]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === "ENTER" || k === "BACKSPACE" || /^[A-Z]$/.test(k)) {
        e.preventDefault();
        handleKeyPress(k);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKeyPress]);

  // Compute keyboard letter colors
  const letterStatus = {};
  const priority = { absent: 1, present: 2, correct: 3 };
  guesses.forEach(({ word, states }) => {
    word.split("").forEach((ch, idx) => {
      const st = states[idx];
      if (!letterStatus[ch] || priority[st] > priority[letterStatus[ch]]) {
        letterStatus[ch] = st;
      }
    });
  });

  return (
    <div className="mx-auto max-w-lg">
      <div className="glass-plum rounded-3xl p-4 sm:p-6">
        {/* Word Selector Pills */}
        <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
          {E22_DATA.words.map((w, idx) => {
            const solved = solvedWords.includes(w.word);
            return (
              <button
                key={w.word}
                type="button"
                onClick={() => selectWordIndex(idx)}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  wordIdx === idx
                    ? "border-[#fde047] bg-[#fde047]/20 text-[#fde047]"
                    : solved
                      ? "border-[#7ef7b8]/50 bg-[#123325] text-[#a5ffd0]"
                      : "border-white/15 bg-white/8 text-white/75"
                }`}
              >
                {solved ? "✓ " : ""}Word #{idx + 1}
              </button>
            );
          })}
        </div>

        {/* 6x6 Grid */}
        <div className="mx-auto grid max-w-[300px] grid-rows-6 gap-1.5">
          {Array.from({ length: 6 }, (_, rowIdx) => {
            const committed = guesses[rowIdx];
            const isCurrentRow = rowIdx === guesses.length && roundState === "playing";
            const rowLetters = committed
              ? committed.word.split("")
              : isCurrentRow
                ? currentGuess.padEnd(6, " ").split("")
                : Array(6).fill(" ");

            return (
              <div key={rowIdx} className="grid grid-cols-6 gap-1.5">
                {rowLetters.map((ch, colIdx) => {
                  const st = committed?.states[colIdx];
                  return (
                    <m.div
                      key={colIdx}
                      animate={committed ? { rotateX: [90, 0] } : undefined}
                      transition={{ duration: 0.32, delay: colIdx * 0.04 }}
                      className={`flex aspect-square items-center justify-center rounded-xl border text-base font-extrabold ${
                        st === "correct"
                          ? "border-emerald-400 bg-emerald-600 text-white"
                          : st === "present"
                            ? "border-amber-300 bg-amber-500 text-[#17061b]"
                            : st === "absent"
                              ? "border-white/10 bg-[#1b0b22] text-white/45"
                              : ch !== " "
                                ? "border-[#fb7185] bg-[#24102b] text-white"
                                : "border-white/15 bg-black/30 text-white"
                      }`}
                    >
                      {ch === " " ? "" : ch}
                    </m.div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Hint (Unlocks after 3 failed guesses) */}
        <div className="mt-3 text-center">
          {guesses.length >= 3 && roundState === "playing" && (
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#fde047]/45 bg-[#fde047]/15 px-3 py-1 text-[11px] font-bold text-[#fde047]"
            >
              <Lightbulb className="h-3.5 w-3.5" /> 💡 Chhota Hint
            </button>
          )}
          {showHint && (
            <p className="mt-1.5 text-xs text-[#ffe066]">{curEntry.hint}</p>
          )}
        </div>

        {/* Result Banner */}
        {roundState !== "playing" && (
          <div className="mt-3 rounded-2xl border border-[#fde047]/45 bg-black/40 p-3 text-center">
            <p className="text-xs font-bold text-[#fde047]">
              {roundState === "won"
                ? `🎉 Sahi Jawab: ${target}!`
                : `Word tha: ${target} 😅`}
            </p>
            <button
              type="button"
              onClick={() => selectWordIndex((wordIdx + 1) % E22_DATA.words.length)}
              className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#fb7185] to-[#fde047] px-4 py-1.5 text-[11px] font-bold text-[#17061b]"
            >
              <RotateCcw className="h-3 w-3" /> Next 6-Letter Word →
            </button>
          </div>
        )}

        {/* On-Screen QWERTY */}
        <div className="mt-4 space-y-1.5">
          {E22_DATA.qwertyRows.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1">
              {row.map((k) => {
                const st = letterStatus[k];
                const isWide = k === "ENTER" || k === "⌫";
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleKeyPress(k)}
                    className={`cursor-pointer rounded-lg border py-2.5 text-[11px] font-bold ${
                      isWide ? "px-2.5" : "min-w-[28px] flex-1"
                    } ${
                      st === "correct"
                        ? "border-emerald-400 bg-emerald-600 text-white"
                        : st === "present"
                          ? "border-amber-300 bg-amber-500 text-[#17061b]"
                          : st === "absent"
                            ? "border-white/5 bg-white/5 text-white/35"
                            : "border-white/15 bg-white/12 text-white hover:bg-white/20"
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {solvedWords.length >= 2 && (
          <p className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Solved: {solvedWords.join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}
