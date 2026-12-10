import React from 'react';

export type MascotMood = 'happy' | 'waving' | 'thinking' | 'warning' | 'celebrate';

interface DompetMascotProps {
  mood?: MascotMood;
  size?: number;
  showCoins?: boolean;
  className?: string;
}

export const DompetMascot: React.FC<DompetMascotProps> = ({
  mood = 'happy',
  size = 120,
  showCoins = true,
  className = '',
}) => {
  const isWarning = mood === 'warning';
  const isCelebrate = mood === 'celebrate';
  const isThinking = mood === 'thinking';

  const bodyFill = isWarning ? '#F5B99F' : '#B9A2E8';
  const bodyShade = isWarning ? '#ECA485' : '#9E85D6';
  const flapFill = isWarning ? '#F9D3C2' : '#D8C8F4';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="Maskot DompetSadar bertopi toga"
    >
      {/* Soft pastel halo */}
      <circle cx="90" cy="96" r="70" fill="#FFF7E8" />
      <circle cx="90" cy="96" r="62" fill="#F4EEFC" fillOpacity="0.6" />

      {/* Orbiting coins & stars */}
      {showCoins && (
        <>
          <g className="animate-coin-spin">
            <circle cx="28" cy="72" r="11" fill="#F6D77A" stroke="#302B3A" strokeWidth="2.5" />
            <text x="28" y="76" textAnchor="middle" fontSize="10" fontWeight="800" fill="#302B3A">
              Rp
            </text>
          </g>
          <g className="animate-dompet-float" style={{ animationDelay: '0.8s' }}>
            <circle cx="154" cy="64" r="9.5" fill="#A8DCC5" stroke="#302B3A" strokeWidth="2.5" />
            <path d="M150 64L153 67L159 61" stroke="#302B3A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <path
            d="M36 132L38.5 137L44 138L39.5 141.5L40.5 147L36 144L31.5 147L32.5 141.5L28 138L33.5 137L36 132Z"
            fill="#F6D77A"
            stroke="#302B3A"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M148 124L150 128L154 129L151 132L152 136L148 134L144 136L145 132L142 129L146 128L148 124Z"
            fill="#9BCBF3"
            stroke="#302B3A"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Subtle shadow */}
      <ellipse cx="90" cy="154" rx="44" ry="7" fill="#E3DCF2" />

      {/* Mascot Arms */}
      {mood === 'waving' || isCelebrate ? (
        <>
          <path
            d="M44 106C31 99 27 88 32 80"
            stroke="#302B3A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="79" r="5" fill="#F5B99F" stroke="#302B3A" strokeWidth="2.5" />
          <path
            d="M136 106C149 99 153 88 148 80"
            stroke="#302B3A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="148" cy="79" r="5" fill="#F5B99F" stroke="#302B3A" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <path d="M44 112C35 115 33 124 38 128" stroke="#302B3A" strokeWidth="4" strokeLinecap="round" />
          <path d="M136 112C145 115 147 124 142 128" stroke="#302B3A" strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {/* Cute little feet */}
      <path d="M70 144V151" stroke="#302B3A" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M110 144V151" stroke="#302B3A" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="67" cy="152" rx="7" ry="4" fill="#302B3A" />
      <ellipse cx="113" cy="152" rx="7" ry="4" fill="#302B3A" />

      {/* Wallet Main Body */}
      <rect
        x="42"
        y="66"
        width="96"
        height="80"
        rx="22"
        fill={bodyFill}
        stroke="#302B3A"
        strokeWidth="3.5"
      />
      {/* Wallet bottom shade */}
      <path
        d="M44 124C44 135 52 144 64 144H116C128 144 136 135 136 124V128C136 138 128 144 116 144H64C52 144 44 138 44 128V124Z"
        fill={bodyShade}
      />

      {/* Wallet top flap / stitch accent */}
      <path
        d="M46 84C46 74 54 68 64 68H116C126 68 134 74 134 84V92C134 95 131 97 128 97H52C49 97 46 95 46 92V84Z"
        fill={flapFill}
        stroke="#302B3A"
        strokeWidth="3"
      />
      <path
        d="M54 75H126"
        stroke="#7B61B8"
        strokeWidth="1.8"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Wallet Clasp on right side */}
      <rect
        x="124"
        y="99"
        width="20"
        height="18"
        rx="8"
        fill="#F6D77A"
        stroke="#302B3A"
        strokeWidth="3"
      />
      <circle cx="133" cy="108" r="3" fill="#302B3A" />

      {/* Face: Eyes */}
      <g className="animate-dompet-blink">
        {isCelebrate ? (
          <>
            <path d="M66 112C68 107 74 107 76 112" stroke="#302B3A" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M100 112C102 107 108 107 110 112" stroke="#302B3A" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="71" cy="111" r="5" fill="#302B3A" />
            <circle cx="69.5" cy="109.2" r="1.7" fill="#FFFFFF" />
            <circle cx="105" cy="111" r="5" fill="#302B3A" />
            <circle cx="103.5" cy="109.2" r="1.7" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Cheek blushes */}
      <ellipse cx="60" cy="119" rx="6" ry="3.5" fill="#F5B99F" fillOpacity="0.85" />
      <ellipse cx="116" cy="119" rx="6" ry="3.5" fill="#F5B99F" fillOpacity="0.85" />

      {/* Face: Mouth */}
      {isWarning ? (
        <path
          d="M80 124C84 120 92 120 96 124"
          stroke="#302B3A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      ) : isThinking ? (
        <path
          d="M82 123H94"
          stroke="#302B3A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M79 119C82 126 94 126 97 119"
          stroke="#302B3A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}

      {/* Graduation Cap (Topi Toga Mahasiswa) */}
      <g>
        {/* Cap base */}
        <path
          d="M64 62L67 48H113L116 62C105 67 75 67 64 62Z"
          fill="#302B3A"
          stroke="#302B3A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Mortarboard diamond top */}
        <path
          d="M90 29L136 45L90 60L44 45L90 29Z"
          fill="#4A4259"
          stroke="#302B3A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Cap button */}
        <circle cx="90" cy="44" r="3.5" fill="#F6D77A" />
        {/* Tassel */}
        <g className="animate-tassel-sway">
          <path d="M90 44L122 50V66" stroke="#F6D77A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M118 66H126L124 75H120L118 66Z" fill="#F6D77A" stroke="#302B3A" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
};
