import { useEffect, useMemo, useState } from "react";
import { m } from "motion/react";
import confetti from "canvas-confetti";
import { Eye, RotateCcw, CheckCircle2 } from "lucide-react";
import { E28_DATA, generateDreamyRoseArtworkDataUrl } from "./data";
import { checkOptionalMediaExists, getMediaUrl } from "../../../../utils/mediaHelper";
import { triggerHaptic } from "../../../../engine/hapticsEngine";
import { logChoice } from "../../../../engine/choiceLogger";

function createShuffledBoard() {
  const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Never start pre-solved
  if (arr.every((v, idx) => v === idx)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export default function E28Puzzle({ onComplete, onShowToast }) {
  const [tiles, setTiles] = useState(() => createShuffledBoard());
  const [selectedPos, setSelectedPos] = useState(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [peeking, setPeeking] = useState(false);
  const [solved, setSolved] = useState(false);

  const [hasCustomPhoto, setHasCustomPhoto] = useState(false);
  const [artMode, setArtMode] = useState("art"); // "art" | "photo"

  const roseArtUrl = useMemo(() => generateDreamyRoseArtworkDataUrl(), []);
  const photoUrl = getMediaUrl(E28_DATA.optionalPhotoPath);

  useEffect(() => {
    let active = true;
    checkOptionalMediaExists(E28_DATA.optionalPhotoPath).then((exists) => {
      if (active && exists) {
        setHasCustomPhoto(true);
        setArtMode("photo");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (solved) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [solved]);

  const activeImageUrl =
    artMode === "photo" && hasCustomPhoto ? photoUrl : roseArtUrl;

  const handleTileTap = (pos) => {
    if (solved) return;
    triggerHaptic(12);

    if (selectedPos === null) {
      setSelectedPos(pos);
      return;
    }

    if (selectedPos === pos) {
      setSelectedPos(null);
      return;
    }

    const next = [...tiles];
    [next[selectedPos], next[pos]] = [next[pos], next[selectedPos]];
    const nextMoves = moves + 1;
    setTiles(next);
    setSelectedPos(null);
    setMoves(nextMoves);

    if (next.every((v, i) => v === i)) {
      setSolved(true);
      triggerHaptic([20, 40, 25]);
      try {
        confetti({ particleCount: 95, spread: 85, origin: { y: 0.6 } });
      } catch {
        // Ignore
      }
      onShowToast?.("🧩 3x3 Puzzle Solved! Beautiful! ✨", "gold");
      logChoice({
        section: "E28 Puzzle",
        action: "Puzzle Solved",
        detail: `${nextMoves} moves in ${seconds}s`,
      });
      onComplete?.(`Solved 3x3 Puzzle in ${nextMoves} moves (${seconds}s)`);
    }
  };

  const handleReset = () => {
    setTiles(createShuffledBoard());
    setSelectedPos(null);
    setMoves(0);
    setSeconds(0);
    setSolved(false);
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="glass-plum rounded-3xl p-5 text-center sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[#fde047]">Moves: {moves}</span>
          <span className="text-[#ffb6d5]">⏱️ {seconds}s</span>
          {hasCustomPhoto && (
            <button
              type="button"
              onClick={() =>
                setArtMode((mMode) => (mMode === "photo" ? "art" : "photo"))
              }
              className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] text-white"
            >
              {artMode === "photo" ? "Switch: Rose Art" : "Switch: Photo"}
            </button>
          )}
        </div>

        {/* 3x3 Tap-to-Swap Grid */}
        <div
          className={`relative mx-auto aspect-square w-full max-w-[310px] overflow-hidden rounded-2xl border-2 border-[#fde047]/55 bg-[#0b0410] ${
            solved ? "gap-0" : "grid grid-cols-3 grid-rows-3 gap-[2px]"
          }`}
        >
          {peeking ? (
            <img
              src={activeImageUrl}
              alt="Original Peek"
              className="h-full w-full object-cover"
            />
          ) : solved ? (
            <m.img
              initial={{ scale: 0.98 }}
              animate={{ scale: 1 }}
              src={activeImageUrl}
              alt="Solved Puzzle"
              className="h-full w-full object-cover"
            />
          ) : (
            tiles.map((pieceId, pos) => {
              const col = pieceId % 3;
              const row = Math.floor(pieceId / 3);
              const isSelected = selectedPos === pos;

              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => handleTileTap(pos)}
                  style={{
                    backgroundImage: `url("${activeImageUrl}")`,
                    backgroundSize: "300% 300%",
                    backgroundPosition: `${col * 50}% ${row * 50}%`,
                  }}
                  className={`relative cursor-pointer ${
                    isSelected
                      ? "z-10 ring-3 ring-[#fde047] brightness-110"
                      : "hover:brightness-105"
                  }`}
                />
              );
            })
          )}
        </div>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onPointerDown={() => setPeeking(true)}
            onPointerUp={() => setPeeking(false)}
            onPointerLeave={() => setPeeking(false)}
            onPointerCancel={() => setPeeking(false)}
            className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border border-[#fde047]/45 bg-[#fde047]/15 px-4 py-2 text-xs font-bold text-[#fde047]"
          >
            <Eye className="h-3.5 w-3.5" /> 👀 Peek Original
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Shuffle
          </button>
        </div>

        {solved && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-bold text-[#7ef7b8]">
            <CheckCircle2 className="h-4 w-4" /> Complete Artwork Revealed!
          </p>
        )}
      </div>
    </div>
  );
}
