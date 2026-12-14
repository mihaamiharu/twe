import { MapPin } from 'lucide-react';

interface SpaceThumbnailProps {
  spaceId: string;
  city: string;
  compact?: boolean;
}

interface SpaceVisualConfig {
  accentFrom: string;
  accentTo: string;
  highlight: string;
  renderScene: () => React.ReactNode;
}

const SPACE_VISUALS: Record<string, SpaceVisualConfig> = {
  'space-jkt-merdeka': {
    accentFrom: '#0f172a',
    accentTo: '#134e4a',
    highlight: 'Lt. 12 · 4.9★',
    renderScene: () => (
      <>
        <rect x="24" y="20" width="272" height="120" rx="10" fill="rgba(255,255,255,0.06)" />
        {/* Glass skyline window */}
        <rect x="38" y="30" width="110" height="54" rx="4" fill="rgba(45,212,191,0.16)" stroke="rgba(94,234,212,0.4)" />
        <line x1="74" y1="30" x2="74" y2="84" stroke="rgba(94,234,212,0.28)" />
        <line x1="112" y1="30" x2="112" y2="84" stroke="rgba(94,234,212,0.28)" />
        {/* Wall screen */}
        <rect x="172" y="32" width="106" height="50" rx="5" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.5" />
        <rect x="184" y="42" width="52" height="6" rx="3" fill="#5eead4" opacity="0.85" />
        <rect x="184" y="54" width="76" height="4" rx="2" fill="#99f6e4" opacity="0.45" />
        <rect x="184" y="63" width="60" height="4" rx="2" fill="#99f6e4" opacity="0.45" />
        {/* Conference table & chairs */}
        <rect x="86" y="102" width="148" height="22" rx="11" fill="#e2e8f0" />
        <circle cx="106" cy="96" r="6" fill="#2dd4bf" />
        <circle cx="142" cy="96" r="6" fill="#2dd4bf" />
        <circle cx="178" cy="96" r="6" fill="#2dd4bf" />
        <circle cx="214" cy="96" r="6" fill="#2dd4bf" />
      </>
    ),
  },
  'space-jkt-sudirman': {
    accentFrom: '#1e1b4b',
    accentTo: '#0f766e',
    highlight: 'Main Hall · 4.8★',
    renderScene: () => (
      <>
        {/* Acoustic ceiling baffles */}
        <rect x="34" y="18" width="252" height="6" rx="3" fill="rgba(255,255,255,0.18)" />
        <rect x="48" y="28" width="224" height="5" rx="2.5" fill="rgba(255,255,255,0.12)" />
        {/* Large projection screen */}
        <rect x="70" y="40" width="180" height="58" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
        <path d="M95 82 L130 56 L160 72 L195 48 L225 66" fill="none" stroke="#2dd4bf" strokeWidth="2.5" strokeLinecap="round" />
        {/* Tiered auditorium rows */}
        <rect x="44" y="110" width="232" height="10" rx="5" fill="rgba(255,255,255,0.28)" />
        <rect x="30" y="126" width="260" height="12" rx="6" fill="rgba(255,255,255,0.42)" />
        <circle cx="160" cy="103" r="6" fill="#fbbf24" />
      </>
    ),
  },
  'space-bdg-dago': {
    accentFrom: '#14532d',
    accentTo: '#0d9488',
    highlight: 'Garden Loft · 4.9★',
    renderScene: () => (
      <>
        {/* Arched daylight windows */}
        <path d="M44 96 V48 a24 24 0 0 1 48 0 v48 Z" fill="rgba(167,243,208,0.25)" stroke="rgba(167,243,208,0.55)" />
        <path d="M108 96 V48 a24 24 0 0 1 48 0 v48 Z" fill="rgba(167,243,208,0.25)" stroke="rgba(167,243,208,0.55)" />
        {/* Whiteboard */}
        <rect x="178" y="34" width="102" height="58" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="190" y="46" width="32" height="16" rx="3" fill="#fde68a" />
        <rect x="230" y="46" width="36" height="16" rx="3" fill="#99f6e4" />
        <rect x="190" y="68" width="76" height="8" rx="3" fill="#e2e8f0" />
        {/* Plant & table */}
        <circle cx="52" cy="112" r="14" fill="#34d399" opacity="0.85" />
        <rect x="90" y="108" width="180" height="18" rx="8" fill="#fef3c7" />
      </>
    ),
  },
  'space-bdg-braga': {
    accentFrom: '#292524',
    accentTo: '#115e59',
    highlight: 'Executive · 4.9★',
    renderScene: () => (
      <>
        {/* Heritage paneling */}
        <rect x="28" y="24" width="264" height="112" rx="8" fill="rgba(255,255,255,0.05)" stroke="rgba(251,191,36,0.25)" />
        {/* Smart TV & brass frame */}
        <rect x="98" y="34" width="124" height="52" rx="5" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="160" cy="60" r="14" fill="none" stroke="#2dd4bf" strokeWidth="2" />
        <path d="M160 60 L170 50" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        {/* Long oak executive table */}
        <rect x="64" y="102" width="192" height="24" rx="10" fill="#d97706" opacity="0.85" />
        <rect x="82" y="96" width="24" height="6" rx="3" fill="#fde68a" />
        <rect x="148" y="96" width="24" height="6" rx="3" fill="#fde68a" />
        <rect x="214" y="96" width="24" height="6" rx="3" fill="#fde68a" />
      </>
    ),
  },
  'space-jog-malioboro': {
    accentFrom: '#1e293b',
    accentTo: '#0f766e',
    highlight: 'Focus Pod · 4.8★',
    renderScene: () => (
      <>
        {/* Acoustic wood slats */}
        <g stroke="rgba(251,191,36,0.28)" strokeWidth="4">
          <line x1="42" y1="24" x2="42" y2="128" />
          <line x1="56" y1="24" x2="56" y2="128" />
          <line x1="70" y1="24" x2="70" y2="128" />
          <line x1="84" y1="24" x2="84" y2="128" />
        </g>
        {/* Dual monitor desk */}
        <rect x="116" y="48" width="66" height="42" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
        <rect x="190" y="48" width="66" height="42" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.5" />
        <rect x="102" y="100" width="170" height="14" rx="6" fill="#e2e8f0" />
        {/* Warm pendant lamp */}
        <line x1="186" y1="16" x2="186" y2="32" stroke="#fcd34d" strokeWidth="2" />
        <path d="M172 36 h28 l-6 -8 h-16 z" fill="#fbbf24" />
      </>
    ),
  },
};

const DEFAULT_VISUAL: SpaceVisualConfig = {
  accentFrom: '#0f172a',
  accentTo: '#0f766e',
  highlight: 'Workspace · 4.8★',
  renderScene: () => (
    <>
      <rect x="44" y="34" width="232" height="72" rx="8" fill="rgba(255,255,255,0.08)" />
      <rect x="80" y="96" width="160" height="20" rx="8" fill="#e2e8f0" />
    </>
  ),
};

export function SpaceThumbnail({ spaceId, city, compact = false }: SpaceThumbnailProps) {
  const visual = SPACE_VISUALS[spaceId] ?? DEFAULT_VISUAL;

  return (
    <div
      className={`space-thumb${compact ? ' space-thumb--compact' : ''}`}
      style={{
        background: `linear-gradient(135deg, ${visual.accentFrom} 0%, ${visual.accentTo} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 320 156"
        className="space-thumb-svg"
        aria-hidden="true"
        focusable="false"
      >
        {visual.renderScene()}
      </svg>

      {!compact ? (
        <div className="space-thumb-overlay">
          <span className="thumb-pill">
            <MapPin size={12} aria-hidden="true" />
            {city}
          </span>
          <span className="thumb-pill thumb-pill--dark">{visual.highlight}</span>
        </div>
      ) : null}
    </div>
  );
}
