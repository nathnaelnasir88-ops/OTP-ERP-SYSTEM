import React, { useState } from 'react';

interface ClientLogoBadgeProps {
  name: string;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-6 h-6 rounded-md text-[10px]',
  sm: 'w-8 h-8 rounded-lg text-[11px]',
  md: 'w-10 h-10 rounded-xl text-xs',
  lg: 'w-12 h-12 rounded-xl text-sm'
};

function getInitials(name: string): string {
  const words = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'CL';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export const ClientLogoBadge: React.FC<ClientLogoBadgeProps> = ({
  name,
  logoUrl,
  size = 'sm',
  className = ''
}) => {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(logoUrl && logoUrl.trim() && !imgError);

  return (
    <div
      data-testid="client-logo-badge"
      className={`${SIZE_CLASSES[size]} shrink-0 overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center font-bold text-[#1d1d1f] select-none ${className}`}
      title={name}
    >
      {showImage ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover bg-white"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
};
