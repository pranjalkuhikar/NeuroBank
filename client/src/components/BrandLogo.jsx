const BrandLogo = ({ inverse = false, compact = false, className = "" }) => (
  <span
    aria-label="NeuroBank"
    className={`inline-flex items-center gap-3 ${className}`}
  >
    <span
      className={`brand-logo-mark flex shrink-0 items-center justify-center rounded-2xl ${
        compact ? "h-9 w-9" : "h-11 w-11"
      } bg-blue-600 text-white`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        width={compact ? 17 : 21}
        height={compact ? 17 : 21}
        className={compact ? "h-[17px] w-[17px]" : "h-[21px] w-[21px]"}
        fill="none"
      >
        <path
          d="M9 31V9L29 31V9"
          stroke="#ffffff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3.2"
        />
        <path
          d="M19 20L24 15H31"
          stroke="#ffffff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
          opacity=".8"
        />
        <circle cx="32" cy="15" r="2" fill="#ffffff" />
      </svg>
    </span>
    <span
      className={`font-semibold tracking-[-0.045em] ${
        inverse ? "text-white" : "text-[#111111] dark:text-white"
      } ${compact ? "text-base" : "text-xl"}`}
    >
      <span className="font-extrabold">Neuro</span>
      <span className="font-medium">Bank</span>
    </span>
  </span>
);

export default BrandLogo;
