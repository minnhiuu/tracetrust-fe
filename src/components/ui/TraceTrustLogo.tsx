import type React from 'react';

interface TraceTrustLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const TraceTrustLogo: React.FC<TraceTrustLogoProps> = ({ size = 'md' }) => {
  const sizeClass =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  return (
    <img
      src="/logo.png"
      alt="TraceTrust"
      className={`${sizeClass} rounded-full object-contain bg-white shrink-0`}
    />
  );
};

export default TraceTrustLogo;
