import React from 'react';

export const NavEventsIcon = ({ size = 24, strokeWidth = 1.6, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M5 8 C 5 6 6 5 8 5 H16 C 18 5 19 6 19 8 V16 C 19 18 18 19 16 19 H8 C 6 19 5 18 5 16 Z" />
    <path d="M15 19 C 14.5 16 16 14.5 19 15" />
    <path d="M8 3 V7 M16 3 V7" />
    <path d="M8 12 H14" strokeLinecap="square"/>
  </svg>
);
