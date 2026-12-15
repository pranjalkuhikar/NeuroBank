const CONFETTI_PIECES = [
  { left: "6%", delay: "0s", dur: "2.3s", tx: "-18px", rot: "280deg", color: "bg-blue-500" },
  { left: "14%", delay: "0.25s", dur: "2.6s", tx: "22px", rot: "340deg", color: "bg-emerald-400" },
  { left: "23%", delay: "0.1s", dur: "2.1s", tx: "-12px", rot: "240deg", color: "bg-amber-400" },
  { left: "34%", delay: "0.35s", dur: "2.5s", tx: "16px", rot: "360deg", color: "bg-pink-500" },
  { left: "46%", delay: "0.05s", dur: "2.2s", tx: "-20px", rot: "300deg", color: "bg-indigo-500" },
  { left: "58%", delay: "0.3s", dur: "2.7s", tx: "18px", rot: "310deg", color: "bg-cyan-400" },
  { left: "69%", delay: "0.15s", dur: "2.3s", tx: "-14px", rot: "260deg", color: "bg-yellow-400" },
  { left: "78%", delay: "0.4s", dur: "2.4s", tx: "24px", rot: "390deg", color: "bg-violet-500" },
  { left: "88%", delay: "0.2s", dur: "2.2s", tx: "-16px", rot: "290deg", color: "bg-emerald-500" },
  { left: "94%", delay: "0.08s", dur: "2.5s", tx: "12px", rot: "320deg", color: "bg-rose-500" },
];

const CHEER_EMOJIS = [
  { emoji: "🎉", left: "10%", top: "24%", delay: "0s", dur: "2.1s", ex: "-10px", ex2: "-18px" },
  { emoji: "🥳", left: "22%", top: "16%", delay: "0.35s", dur: "2.4s", ex: "8px", ex2: "14px" },
  { emoji: "✨", left: "35%", top: "12%", delay: "0.15s", dur: "1.9s", ex: "-6px", ex2: "-12px" },
  { emoji: "🎊", left: "66%", top: "14%", delay: "0.25s", dur: "2.3s", ex: "10px", ex2: "16px" },
  { emoji: "👏", left: "79%", top: "20%", delay: "0.45s", dur: "2.2s", ex: "-8px", ex2: "-14px" },
  { emoji: "💸", left: "90%", top: "28%", delay: "0.1s", dur: "2.5s", ex: "6px", ex2: "12px" },
];

/**
 * Decorative confetti + cheering emoji sticker overlay shown on transfer success.
 */
const CelebrationBurst = ({ label = "Congratulations!" }) => {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {CONFETTI_PIECES.map((piece, idx) => (
          <span
            key={idx}
            style={{
              left: piece.left,
              top: "-12px",
              animationDelay: piece.delay,
              "--dur": piece.dur,
              "--tx": piece.tx,
              "--rot": piece.rot,
            }}
            className={`animate-confetti-fall absolute h-2.5 w-2 rounded-sm ${piece.color}`}
          />
        ))}

        {CHEER_EMOJIS.map((item, idx) => (
          <span
            key={idx}
            style={{
              left: item.left,
              top: item.top,
              animationDelay: item.delay,
              "--dur": item.dur,
              "--ex": item.ex,
              "--ex2": item.ex2,
            }}
            className="animate-emoji-cheer absolute select-none text-2xl sm:text-3xl"
          >
            {item.emoji}
          </span>
        ))}
      </div>

      <div className="animate-sticker-pop relative mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-amber-900 shadow-sm dark:border-amber-300/30 dark:from-amber-400/20 dark:via-yellow-400/15 dark:to-emerald-400/20 dark:text-amber-200">
        <span aria-hidden="true" className="text-base">
          🥳
        </span>
        <span>{label}</span>
        <span aria-hidden="true" className="text-base">
          🎉
        </span>
      </div>
    </>
  );
};

export default CelebrationBurst;
