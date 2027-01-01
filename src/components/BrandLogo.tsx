import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded-lg py-1 cursor-pointer"
      aria-label="YouTube Imran Home"
    >
      <svg
        width="30"
        height="22"
        viewBox="0 0 30 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="30" height="22" rx="6" fill="#DC2626" />
        <path d="M12.2 6.8L20.4 11L12.2 15.2V6.8Z" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="text-[19px] font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
          YouTube <span className="text-red-600">Imran</span>
        </span>
      )}
    </button>
  );
};
