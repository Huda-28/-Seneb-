import React from 'react';

/**
 * Geometric Nile Faience + Electrum Gold + Lapis Lazuli architectural band
 * evoking Pharaonic temple lintels without visual clutter or height bloat.
 */
export function EgyptianFrieze({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`egypt-frieze-band ${className}`} />;
}

/**
 * Clean geometric Ankh & Solar Disc sanctuary seal for headers,
 * case report letterheads, and the PDPL/HIPAA sanctuary lock overlay.
 */
export function AnkhSanctuarySeal({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8"
        fill="#0E5A58"
        stroke="#C5933A"
        strokeWidth="1.5"
      />
      <rect
        x="4"
        y="4"
        width="28"
        height="28"
        rx="6"
        stroke="#C5933A"
        strokeOpacity="0.45"
        strokeWidth="0.75"
      />
      {/* Stylized Ankh (Key of Life & Healing) */}
      <ellipse
        cx="18"
        cy="12.2"
        rx="3.6"
        ry="4.4"
        stroke="#F6E6C2"
        strokeWidth="1.9"
      />
      <line
        x1="11.5"
        y1="18.2"
        x2="24.5"
        y2="18.2"
        stroke="#F6E6C2"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="18"
        y1="16.8"
        x2="18"
        y2="27.5"
        stroke="#F6E6C2"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Subtle geometric Lotus Blossom clinical divider mark
 */
export function LotusDivider({
  label,
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-px flex-1 bg-[#DFD2B8] dark:bg-[#34373D]" />
      <div className="inline-flex items-center gap-1.5 text-[#8A6220] dark:text-[#D4A24C]">
        <svg
          width="14"
          height="14"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 3C11.8 6.4 11.8 10.6 10 14C8.2 10.6 8.2 6.4 10 3Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M10 14C6.5 12.2 4.5 9.2 4.2 6.2C6.8 7 8.8 9.6 10 14Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M10 14C13.5 12.2 15.5 9.2 15.8 6.2C13.2 7 11.2 9.6 10 14Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <line
            x1="6"
            y1="16"
            x2="14"
            y2="16"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
        {label && (
          <span className="text-[11px] font-semibold tracking-wide text-[#6E5630] dark:text-[#D4A24C]">
            {label}
          </span>
        )}
      </div>
      <div className="h-px flex-1 bg-[#DFD2B8] dark:bg-[#34373D]" />
    </div>
  );
}
