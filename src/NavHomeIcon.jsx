import React from 'react';

export const NavHomeIcon = ({ size = 24, strokeWidth = 1.6, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3 L20.5 8.5 L18.5 19 A 1.5 1.5 0 0 1 17 20 H 7 A 1.5 1.5 0 0 1 5.5 19 L3.5 8.5 Z" />
    <path d="M9.5 15.5 H14.5" strokeLinecap="square"/>
  </svg>
);
