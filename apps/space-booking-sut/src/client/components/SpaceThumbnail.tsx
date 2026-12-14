import { useEffect, useState } from 'react';
import { Building2, MapPin } from 'lucide-react';

export interface SpaceThumbnailInput {
  id: string;
  name: string;
  city: string;
  imageUrl?: string;
  category?: string;
  rating?: number;
}

interface SpaceThumbnailProps {
  space: SpaceThumbnailInput;
  compact?: boolean;
}

const CITY_GRADIENTS: Record<string, string> = {
  Jakarta: 'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)',
  Bandung: 'linear-gradient(135deg, #14532d 0%, #0d9488 100%)',
  Yogyakarta: 'linear-gradient(135deg, #1e293b 0%, #0f766e 100%)',
  Surabaya: 'linear-gradient(135deg, #1e1b4b 0%, #0f766e 100%)',
};

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #0f172a 0%, #0f766e 100%)';

export function SpaceThumbnail({ space, compact = false }: SpaceThumbnailProps) {
  const imageSrc = space.imageUrl || `/images/spaces/${space.id}.webp`;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  const fallbackGradient = CITY_GRADIENTS[space.city] ?? DEFAULT_GRADIENT;

  return (
    <div
      className={`space-thumb${compact ? ' space-thumb--compact' : ''}`}
      style={{ background: fallbackGradient }}
    >
      {imgError ? (
        <div className="space-thumb-fallback" aria-hidden="true">
          <Building2 size={compact ? 22 : 34} />
        </div>
      ) : (
        <img
          src={imageSrc}
          alt={space.name}
          loading="lazy"
          className="space-thumb-img"
          onError={() => setImgError(true)}
        />
      )}

      {!compact ? (
        <div className="space-thumb-overlay">
          <span className="thumb-pill">
            <MapPin size={12} aria-hidden="true" />
            {space.city}
          </span>
          <div className="thumb-badges-right">
            {space.category ? (
              <span className="thumb-pill thumb-pill--dark">{space.category}</span>
            ) : null}
            {typeof space.rating === 'number' ? (
              <span className="thumb-pill thumb-pill--dark">{space.rating.toFixed(1)}★</span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
