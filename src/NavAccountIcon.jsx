import React from 'react';

export const NavAccountIcon = ({ size = 24, strokeWidth = 1.6, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3 L20 7.5 V16.5 L12 21 L4 16.5 V7.5 Z" />
    <circle cx="12" cy="10" r="3.2" />
    <path d="M7 18 C8.5 15 10.5 14 12 14 C13.5 14 15.5 15 17 18" />
  </svg>
);
