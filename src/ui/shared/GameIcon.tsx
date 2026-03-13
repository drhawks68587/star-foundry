import React, { useState } from 'react';

type IconCategory = 'resources' | 'buildings' | 'departments' | 'tech' | 'backgrounds';

const SIZES = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

interface GameIconProps {
  category: IconCategory;
  id: string;
  size?: keyof typeof SIZES;
  fallback?: string;
  className?: string;
}

/**
 * Renders a generated game art icon with emoji fallback.
 * Images are loaded from /assets/{category}/{id}.png.
 */
export function GameIcon({ category, id, size = 'md', fallback, className = '' }: GameIconProps) {
  const [failed, setFailed] = useState(false);
  const px = SIZES[size];

  if (failed && fallback) {
    return <span className={className} style={{ fontSize: px - 4, lineHeight: 1 }}>{fallback}</span>;
  }

  if (failed) return null;

  return (
    <img
      src={`/assets/${category}/${id}.png`}
      alt={id.replace(/_/g, ' ')}
      width={px}
      height={px}
      className={`inline-block object-contain ${className}`}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}
