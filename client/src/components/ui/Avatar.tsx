import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { resolveMediaUrl } from '../../lib/api';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-xs',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-24 w-24 text-2xl sm:h-28 sm:w-28',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.slice(0, 2) || 'U').toUpperCase();
}

export function Avatar({ src, name, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);

  if (!resolved || failed) {
    return (
      <div
        aria-label={name}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-cyan-500 font-semibold text-white select-none ${SIZE_CLASSES[size]} ${className}`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={name}
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover bg-zinc-200 dark:bg-zinc-800 ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}

export function VerifiedBadge({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <BadgeCheck
      aria-label="Verified account"
      className={`inline-block shrink-0 text-brand-600 dark:text-brand-500 ${className}`}
    />
  );
}
