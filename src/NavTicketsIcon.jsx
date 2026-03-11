import React from 'react';

export const NavTicketsIcon = ({ size = 24, strokeWidth = 1.5, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M7 4 H17 C 18.5 4 19 4.5 19 6 V8 C 19 9 18.5 9.5 17.5 10 C 16.5 10.5 16.5 13.5 17.5 14 C 18.5 14.5 19 15 19 16 V18 C 19 19.5 18.5 20 17 20 H7 C 5.5 20 5 19.5 5 18 V16 C 5 15 5.5 14.5 6.5 14 C 7.5 13.5 7.5 10.5 6.5 10 C 5.5 9.5 5 9 5 8 V6 C 5 4.5 5.5 4 7 4 Z" />
    <line x1="12" y1="5" x2="12" y2="19" strokeDasharray="2.5 3.5" />
  </svg>
);
