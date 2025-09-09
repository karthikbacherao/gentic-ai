import React from 'react';
import { SvgIcon } from '@mui/material';

// Create a custom EarthIcon component
const EarthIcon = (props) => (
  <SvgIcon {...props}>
    <defs>
      <linearGradient id="blueGreenGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4caf50" /> {/* Green */}
        <stop offset="100%" stopColor="#2196f3" /> {/* Blue */}
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#blueGreenGradient)" />
    {/* Add Earth-like shapes */}
    <path
      d="M12 2a10 10 0 0 0-8.5 15.25c.25-.5.5-.75 1-1.25 1.5-1.5 4.25.25 5.5-1.5 1.5-2-1-3-1.5-4.25-.25-.75.25-1.75 1.25-2.25 1-.5 2.5-.25 3.75 0 2.25.5 3.25-1.5 5.25-.75a10 10 0 0 0-6.75-5.5z"
      fill="#fff"
    />
  </SvgIcon>
);

export default function Favicon() {
  return (
    <EarthIcon
      style={{
        width: 48, // Set desired favicon size (can be adjusted for preview)
        height: 48,
      }}
    />
  );
}
