import type { ReactNode } from 'react';

export type CatMood = 'happy' | 'cheer' | 'thinking' | 'remind' | 'concerned' | 'care';

interface CatMascotProps {
  mood: CatMood;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  title?: string;
  message?: ReactNode;
  variant?: 'inline' | 'banner' | 'avatar';
  tone?: 'cream' | 'sage' | 'blue' | 'yellow' | 'red';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-36 h-36',
};

const TONE_MAP = {
  cream: {
    wrap: 'bg-[#FAF6EE] border-[#E7DCC7]',
    title: 'text-[#4F4229]',
    text: 'text-[#5C503B]',
    tail: 'bg-[#FAF6EE] border-[#E7DCC7]',
  },
  sage: {
    wrap: 'bg-[#EDF4F0] border-[#CEE0D6]',
    title: 'text-[#1C4735]',
    text: 'text-[#3B574A]',
    tail: 'bg-[#EDF4F0] border-[#CEE0D6]',
  },
  blue: {
    wrap: 'bg-[#EDF4F8] border-[#CADCE7]',
    title: 'text-[#1E475E]',
    text: 'text-[#3C5C6E]',
    tail: 'bg-[#EDF4F8] border-[#CADCE7]',
  },
  yellow: {
    wrap: 'bg-[#FDF5E4] border-[#E8CFA0]',
    title: 'text-[#6B4709]',
    text: 'text-[#6F5220]',
    tail: 'bg-[#FDF5E4] border-[#E8CFA0]',
  },
  red: {
    wrap: 'bg-[#FCEBEA] border-[#E6BAB7]',
    title: 'text-[#892C27]',
    text: 'text-[#6E2A26]',
    tail: 'bg-[#FCEBEA] border-[#E6BAB7]',
  },
};

function CatSvg({ mood, className }: { mood: CatMood; className?: string }) {
  // Subtle ear angle variation for expressive body language
  const earTransformLeft =
    mood === 'concerned' || mood === 'care' ? 'rotate(-8 42 42)' : 'rotate(0 42 42)';
  const earTransformRight =
    mood === 'concerned' || mood === 'care' ? 'rotate(8 98 42)' : 'rotate(0 98 42)';

  const bodyAnim =
    mood === 'cheer'
      ? 'cat-bounce'
      : mood === 'remind'
        ? 'cat-wiggle'
        : 'cat-float';

  const scarfColor =
    mood === 'care'
      ? '#C86D67'
      : mood === 'concerned'
        ? '#D4A553'
        : mood === 'thinking' || mood === 'remind'
          ? '#6EA0BC'
          : '#5C927E';

  const cheekColor =
    mood === 'care'
      ? '#F2B8B5'
      : mood === 'concerned'
        ? '#F4CEB6'
        : '#F6C2BD';

  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className ?? ''} select-none shrink-0`}
      role="img"
      aria-label={`Maskot kucing Mochi ekspresi ${mood}`}
    >
      {/* Soft pastel halo circle behind mascot */}
      <circle
        cx="70"
        cy="72"
        r="58"
        fill={
          mood === 'care'
            ? '#F9E1DF'
            : mood === 'concerned'
              ? '#FBF0D9'
              : mood === 'thinking' || mood === 'remind'
                ? '#E3EFF6'
                : '#E4F1EA'
        }
      />

      {/* Tail (gently swaying) */}
      <g className="cat-tail" style={{ transformOrigin: '98px 104px' }}>
        <path
          d="M96 105 C116 105 123 89 116 77 C113 72 106 75 109 82 C112 89 107 97 95 97"
          fill="#FFFDF8"
          stroke="#2E3D37"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="113" cy="77" r="3" fill="#E8DCC6" />
      </g>

      <g className={bodyAnim} style={{ transformOrigin: '70px 100px' }}>
        {/* Body */}
        <path
          d="M44 96 C40 112 45 124 70 124 C95 124 100 112 96 96 C94 87 84 84 70 84 C56 84 46 87 44 96Z"
          fill="#FFFDF8"
          stroke="#2E3D37"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Warm cream belly patch */}
        <ellipse cx="70" cy="108" rx="16" ry="11" fill="#F5EEE1" />

        {/* Care heart held softly on chest */}
        {mood === 'care' && (
          <path
            d="M70 113 C70 113 59 105.5 59 99.5 C59 96 62 93.5 65 93.5 C67.3 93.5 69.2 94.8 70 96.6 C70.8 94.8 72.7 93.5 75 93.5 C78 93.5 81 96 81 99.5 C81 105.5 70 113 70 113Z"
            fill="#E07D77"
            stroke="#2E3D37"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}

        {/* Scarf */}
        <path
          d="M46 86 C54 93 86 93 94 86 C96 89 96 93 92 95 C83 99 57 99 48 95 C44 93 44 89 46 86Z"
          fill={scarfColor}
          stroke="#2E3D37"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M78 94 L83 107 C83.5 108.5 81.5 110 79.5 109.5 L75 107 L72 95"
          fill={scarfColor}
          stroke="#2E3D37"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Ears */}
        <g transform={earTransformLeft}>
          <path
            d="M35 58 L30 27 C29.5 23.5 33.5 21.5 36.5 23.5 L56 38 Z"
            fill="#FFFDF8"
            stroke="#2E3D37"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M38 50 L36 32 L50 42 Z" fill="#F2C8C2" />
        </g>

        <g transform={earTransformRight}>
          <path
            d="M105 58 L110 27 C110.5 23.5 106.5 21.5 103.5 23.5 L84 38 Z"
            fill="#FFFDF8"
            stroke="#2E3D37"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M102 50 L104 32 L90 42 Z" fill="#F2C8C2" />
        </g>

        {/* Head */}
        <ellipse
          cx="70"
          cy="64"
          rx="39"
          ry="31"
          fill="#FFFDF8"
          stroke="#2E3D37"
          strokeWidth="3.2"
        />

        {/* Subtle tabby forehead stripes in soft sage/taupe */}
        <path
          d="M62 36 C63 41 63 44 62 46"
          stroke="#D7CCB8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M70 34 C70 39 70 43 70 46"
          stroke="#D7CCB8"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M78 36 C77 41 77 44 78 46"
          stroke="#D7CCB8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Rosy cheeks */}
        <ellipse cx="47" cy="70" rx="6.5" ry="4" fill={cheekColor} opacity="0.72" />
        <ellipse cx="93" cy="70" rx="6.5" ry="4" fill={cheekColor} opacity="0.72" />

        {/* Eyes by mood */}
        {mood === 'happy' && (
          <>
            <path d="M49 62 C52 56.5 58 56.5 61 62" stroke="#2E3D37" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M79 62 C82 56.5 88 56.5 91 62" stroke="#2E3D37" strokeWidth="3.2" strokeLinecap="round" />
          </>
        )}

        {mood === 'cheer' && (
          <>
            <circle cx="54" cy="61" r="5" fill="#2E3D37" />
            <circle cx="55.8" cy="59.2" r="2" fill="#FFFFFF" />
            <circle cx="86" cy="61" r="5" fill="#2E3D37" />
            <circle cx="87.8" cy="59.2" r="2" fill="#FFFFFF" />
          </>
        )}

        {mood === 'thinking' && (
          <>
            <circle cx="56" cy="60" r="4.3" fill="#2E3D37" />
            <circle cx="57.4" cy="58.6" r="1.6" fill="#FFFFFF" />
            <circle cx="88" cy="60" r="4.3" fill="#2E3D37" />
            <circle cx="89.4" cy="58.6" r="1.6" fill="#FFFFFF" />
            <path d="M81 51 L91 49" stroke="#2E3D37" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {mood === 'remind' && (
          <>
            <circle cx="54" cy="61" r="4.8" fill="#2E3D37" />
            <circle cx="55.5" cy="59.3" r="1.9" fill="#FFFFFF" />
            <circle cx="86" cy="61" r="4.8" fill="#2E3D37" />
            <circle cx="87.5" cy="59.3" r="1.9" fill="#FFFFFF" />
            <path d="M48 52 L57 50" stroke="#2E3D37" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M92 52 L83 50" stroke="#2E3D37" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {mood === 'concerned' && (
          <>
            <circle cx="54" cy="62" r="4.2" fill="#2E3D37" />
            <circle cx="55.4" cy="60.6" r="1.5" fill="#FFFFFF" />
            <circle cx="86" cy="62" r="4.2" fill="#2E3D37" />
            <circle cx="87.4" cy="60.6" r="1.5" fill="#FFFFFF" />
            <path d="M47 54 L57 51" stroke="#2E3D37" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M93 54 L83 51" stroke="#2E3D37" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {mood === 'care' && (
          <>
            <circle cx="54" cy="61" r="4.6" fill="#2E3D37" />
            <circle cx="55.5" cy="59.2" r="1.9" fill="#FFFFFF" />
            <circle cx="52.6" cy="63" r="1" fill="#FFFFFF" opacity="0.8" />
            <circle cx="86" cy="61" r="4.6" fill="#2E3D37" />
            <circle cx="87.5" cy="59.2" r="1.9" fill="#FFFFFF" />
            <circle cx="84.6" cy="63" r="1" fill="#FFFFFF" opacity="0.8" />
            <path d="M47 53 L57 50" stroke="#2E3D37" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M93 53 L83 50" stroke="#2E3D37" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {/* Nose */}
        <path
          d="M66.5 66.5 C66.5 65 73.5 65 73.5 66.5 C73.5 68.5 71 70 70 70 C69 70 66.5 68.5 66.5 66.5Z"
          fill="#E59891"
        />

        {/* Mouth by mood */}
        {(mood === 'happy' || mood === 'cheer') && (
          <path
            d="M62 72.5 C64.5 76.5 68.5 75.5 70 71.5 C71.5 75.5 75.5 76.5 78 72.5"
            stroke="#2E3D37"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {mood === 'thinking' && (
          <path
            d="M65 73.5 C68 75 72 75 75 73"
            stroke="#2E3D37"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}

        {mood === 'remind' && (
          <circle cx="70" cy="74.5" r="3" fill="#F2B8B5" stroke="#2E3D37" strokeWidth="2.2" />
        )}

        {(mood === 'concerned' || mood === 'care') && (
          <path
            d="M63.5 75 C66 72.5 68.5 72.5 70 72.5 C71.5 72.5 74 72.5 76.5 75"
            stroke="#2E3D37"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}

        {/* Whiskers */}
        <path d="M36 65 L25 63" stroke="#7A8A83" strokeWidth="2" strokeLinecap="round" />
        <path d="M36 70 L25 71.5" stroke="#7A8A83" strokeWidth="2" strokeLinecap="round" />
        <path d="M104 65 L115 63" stroke="#7A8A83" strokeWidth="2" strokeLinecap="round" />
        <path d="M104 70 L115 71.5" stroke="#7A8A83" strokeWidth="2" strokeLinecap="round" />

        {/* Waving paw for cheer / remind */}
        {(mood === 'cheer' || mood === 'happy') && (
          <g className="cat-wave" style={{ transformOrigin: '38px 98px' }}>
            <path
              d="M44 98 C35 96 29 88 31 81 C32.5 76.5 39 77 41.5 82 L47 93"
              fill="#FFFDF8"
              stroke="#2E3D37"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="36" cy="83.5" r="2.2" fill="#F2C8C2" />
          </g>
        )}

        {/* Paws resting for other moods */}
        {mood !== 'care' && mood !== 'cheer' && mood !== 'happy' && (
          <>
            <ellipse cx="55" cy="121" rx="7.5" ry="5" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.8" />
            <ellipse cx="85" cy="121" rx="7.5" ry="5" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.8" />
          </>
        )}

        {(mood === 'cheer' || mood === 'happy') && (
          <>
            <ellipse cx="56" cy="121" rx="7.5" ry="5" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.8" />
            <ellipse cx="84" cy="121" rx="7.5" ry="5" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.8" />
          </>
        )}

        {mood === 'care' && (
          <>
            <ellipse cx="56" cy="106" rx="6" ry="5.2" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.5" />
            <ellipse cx="84" cy="106" rx="6" ry="5.2" fill="#FFFDF8" stroke="#2E3D37" strokeWidth="2.5" />
          </>
        )}

        {/* Small floating accents */}
        {mood === 'remind' && (
          <g transform="translate(105 22)">
            <circle cx="10" cy="10" r="10" fill="#356783" />
            <text
              x="10"
              y="14.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="13"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              !
            </text>
          </g>
        )}

        {mood === 'thinking' && (
          <g fill="#6EA0BC">
            <circle cx="107" cy="30" r="3.2" />
            <circle cx="115" cy="21" r="4.5" />
          </g>
        )}

        {mood === 'cheer' && (
          <g fill="#E6A954">
            <path d="M108 26 L110.5 31 L115.5 32.5 L111 35.5 L110 40.5 L106.5 36.8 L101.5 37 L104 32.5 L102 27.5 L106.5 29.8 Z" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function CatMascot({
  mood,
  size = 'md',
  title,
  message,
  variant = 'banner',
  tone = 'cream',
  className = '',
}: CatMascotProps) {
  const palette = TONE_MAP[tone];

  if (variant === 'avatar' || (!title && !message)) {
    return <CatSvg mood={mood} className={`${SIZE_MAP[size]} ${className}`} />;
  }

  return (
    <div
      className={`rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3.5 sm:gap-4 ${palette.wrap} ${className}`}
    >
      <CatSvg mood={mood} className={SIZE_MAP[size]} />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && (
          <div className={`text-sm font-semibold leading-snug ${palette.title}`}>{title}</div>
        )}
        {message && (
          <div className={`text-xs sm:text-[13px] leading-relaxed ${palette.text}`}>{message}</div>
        )}
      </div>
    </div>
  );
}
