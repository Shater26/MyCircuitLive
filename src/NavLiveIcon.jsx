import React from 'react';

export const NavLiveIcon = ({ size = 24, strokeWidth = 1.6, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 21 C 12 21 6 13.5 6 9 A 6 6 0 0 1 18 9 C 18 13.5 12 21 12 21 Z" />
    <circle cx="12" cy="9" r="2.5" />
    <path d="M12 21 L10.5 16 H13.5 Z" fill="currentColor" fillOpacity="0.4" stroke="none" />
  </svg>
);
