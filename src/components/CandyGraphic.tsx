import React from 'react';
import { CandyColor, SpecialType } from '../game/types';

export const CANDY_HEX: Record<CandyColor, string> = {
  ruby: '#E11D48',
  lemon: '#F59E0B',
  emerald: '#10B981',
  sapphire: '#2563EB',
  tangerine: '#EA580C',
  amethyst: '#7C3AED',
};

interface CandyGraphicProps {
  color: CandyColor;
  special?: SpecialType;
  className?: string;
}

export const CandyGraphic: React.FC<CandyGraphicProps> = ({
  color,
  special = 'none',
  className = 'w-full h-full',
}) => {
  if (special === 'color-bomb') {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        aria-label="قنبلة الألوان"
      >
        <defs>
          <radialGradient id="truffleGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#6B4423" />
            <stop offset="55%" stopColor="#3B2110" />
            <stop offset="100%" stopColor="#1D0E06" />
          </radialGradient>
        </defs>
        <circle
          cx="32"
          cy="33"
          r="24"
          fill="rgba(0,0,0,0.32)"
        />
        <circle
          cx="32"
          cy="31"
          r="23"
          fill="url(#truffleGrad)"
          stroke="#FDE68A"
          strokeWidth="2.5"
        />
        <circle
          cx="32"
          cy="31"
          r="18.5"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        {/* Rainbow jewel sprinkles */}
        <circle cx="23" cy="22" r="3.4" fill="#FB7185" />
        <circle cx="40" cy="21" r="3.2" fill="#FBBF24" />
        <circle cx="32" cy="30" r="4" fill="#34D399" stroke="#ECFDF5" strokeWidth="1" />
        <circle cx="21" cy="36" r="3.2" fill="#60A5FA" />
        <circle cx="42" cy="37" r="3.4" fill="#A78BFA" />
        <circle cx="31" cy="43" r="3.1" fill="#FB923C" />
        {/* Crisp top highlight */}
        <ellipse
          cx="25"
          cy="17"
          rx="6.5"
          ry="2.6"
          transform="rotate(-22 25 17)"
          fill="rgba(255,255,255,0.28)"
        />
      </svg>
    );
  }

  const renderShape = () => {
    switch (color) {
      case 'ruby':
        // Faceted strawberry / ruby heart-drop
        return (
          <g>
            <path
              d="M32 54 C17 44 10 34 10 23 C10 14 17 9 24.5 9 C28.5 9 30.8 11 32 13.5 C33.2 11 35.5 9 39.5 9 C47 9 54 14 54 23 C54 34 47 44 32 54 Z"
              fill="#E11D48"
              stroke="#FFE4E6"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M32 49 C20 41 14 33 14 23.5 C14 17 19 13 24.5 13 C28 13 30.5 15 32 17.5"
              fill="#F43F5E"
              opacity="0.7"
            />
            <path
              d="M23 18 L28 24 L21 28 Z"
              fill="#FDA4AF"
              opacity="0.45"
            />
            <ellipse
              cx="22"
              cy="16.5"
              rx="4.2"
              ry="2"
              transform="rotate(-25 22 16.5)"
              fill="rgba(255,255,255,0.65)"
            />
          </g>
        );

      case 'lemon':
        // Faceted golden citrus hexagon
        return (
          <g>
            <polygon
              points="32,7 53,19 53,43 32,55 11,43 11,19"
              fill="#D97706"
              stroke="#FEF3C7"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="32,10 50,20.5 50,41.5 32,52 14,41.5 14,20.5"
              fill="#F59E0B"
            />
            <polygon
              points="32,16 44,23 44,39 32,46 20,39 20,23"
              fill="#FBBF24"
            />
            <polygon
              points="32,16 44,23 32,31 20,23"
              fill="#FDE68A"
              opacity="0.65"
            />
            <ellipse
              cx="24"
              cy="17"
              rx="4.5"
              ry="1.8"
              transform="rotate(-28 24 17)"
              fill="rgba(255,255,255,0.72)"
            />
          </g>
        );

      case 'emerald':
        // Rounded square mint-apple gem with leaf notch
        return (
          <g>
            <rect
              x="11"
              y="12"
              width="42"
              height="42"
              rx="12"
              fill="#059669"
              stroke="#D1FAE5"
              strokeWidth="2"
            />
            <rect
              x="14.5"
              y="15.5"
              width="35"
              height="35"
              rx="9"
              fill="#10B981"
            />
            <path
              d="M32 10 C32 6 38 5 40 9 C38 12 34 12 32 10 Z"
              fill="#A7F3D0"
            />
            <rect
              x="21"
              y="22"
              width="22"
              height="22"
              rx="5"
              fill="#34D399"
              opacity="0.65"
            />
            <ellipse
              cx="23"
              cy="20"
              rx="5"
              ry="2"
              transform="rotate(-20 23 20)"
              fill="rgba(255,255,255,0.65)"
            />
          </g>
        );

      case 'sapphire':
        // Tall octagonal sapphire lozenge
        return (
          <g>
            <polygon
              points="32,7 48,17 52,32 48,47 32,56 16,47 12,32 16,17"
              fill="#1D4ED8"
              stroke="#DBEAFE"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="32,11 45,19 48,32 45,45 32,52 19,45 16,32 19,19"
              fill="#2563EB"
            />
            <polygon
              points="32,17 41,32 32,46 23,32"
              fill="#60A5FA"
              opacity="0.7"
            />
            <ellipse
              cx="24"
              cy="18"
              rx="4"
              ry="1.8"
              transform="rotate(-32 24 18)"
              fill="rgba(255,255,255,0.72)"
            />
          </g>
        );

      case 'tangerine':
        // Warm caramel-orange fluted disc with swirl lines
        return (
          <g>
            <circle
              cx="32"
              cy="32"
              r="22"
              fill="#C2410C"
              stroke="#FFEDD5"
              strokeWidth="2"
            />
            <circle cx="32" cy="31" r="19" fill="#EA580C" />
            <circle cx="32" cy="31" r="13.5" fill="#F97316" />
            <path
              d="M32 20 A11 11 0 0 1 43 31 M32 42 A11 11 0 0 1 21 31"
              fill="none"
              stroke="#FED7AA"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <ellipse
              cx="24"
              cy="19"
              rx="4.8"
              ry="2.1"
              transform="rotate(-26 24 19)"
              fill="rgba(255,255,255,0.68)"
            />
          </g>
        );

      case 'amethyst':
        // Crowned royal violet shield/prism
        return (
          <g>
            <polygon
              points="32,8 53,24 44,52 20,52 11,24"
              fill="#6D28D9"
              stroke="#EDE9FE"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="32,12 49,25 41.5,49 22.5,49 15,25"
              fill="#7C3AED"
            />
            <polygon
              points="32,17 42,27 32,44 22,27"
              fill="#A78BFA"
              opacity="0.65"
            />
            <ellipse
              cx="25"
              cy="19"
              rx="4"
              ry="1.7"
              transform="rotate(-28 25 19)"
              fill="rgba(255,255,255,0.68)"
            />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Subtle drop shadow */}
      <ellipse cx="32" cy="56" rx="15" ry="3.5" fill="rgba(0,0,0,0.28)" />

      {/* Wrapped foil wings behind candy */}
      {special === 'wrapped' && (
        <g>
          <polygon
            points="5,18 16,26 16,38 5,46"
            fill="#FDE68A"
            stroke="#B45309"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon
            points="59,18 48,26 48,38 59,46"
            fill="#FDE68A"
            stroke="#B45309"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {renderShape()}

      {/* Striped Horizontal Overlay */}
      {special === 'striped-h' && (
        <g opacity="0.92">
          <rect
            x="14"
            y="22"
            width="36"
            height="4.5"
            rx="2.2"
            fill="#FFFFFF"
          />
          <rect
            x="14"
            y="30"
            width="36"
            height="4.5"
            rx="2.2"
            fill="#FEF08A"
          />
          <rect
            x="14"
            y="38"
            width="36"
            height="4.5"
            rx="2.2"
            fill="#FFFFFF"
          />
        </g>
      )}

      {/* Striped Vertical Overlay */}
      {special === 'striped-v' && (
        <g opacity="0.92">
          <rect
            x="22"
            y="14"
            width="4.5"
            height="36"
            rx="2.2"
            fill="#FFFFFF"
          />
          <rect
            x="30"
            y="14"
            width="4.5"
            height="36"
            rx="2.2"
            fill="#FEF08A"
          />
          <rect
            x="38"
            y="14"
            width="4.5"
            height="36"
            rx="2.2"
            fill="#FFFFFF"
          />
        </g>
      )}

      {/* Wrapped Bomb Golden Frame */}
      {special === 'wrapped' && (
        <g>
          <rect
            x="11"
            y="11"
            width="42"
            height="42"
            rx="11"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2.8"
          />
          <circle
            cx="32"
            cy="32"
            r="6.5"
            fill="#FEF08A"
            stroke="#92400E"
            strokeWidth="1.5"
          />
        </g>
      )}
    </svg>
  );
};
