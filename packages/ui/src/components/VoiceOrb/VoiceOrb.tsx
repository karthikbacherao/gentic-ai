import React from 'react';
import { Box } from '@mui/material';

export type VoiceOrbProps = {
  isActive?: boolean;
  size?: number;
  colorA?: string;
  colorB?: string;
};

export function VoiceOrb({ isActive = false, size = 96, colorA = '#22c1c3', colorB = '#0ea5e9' }: VoiceOrbProps) {
  return (
    <Box
      sx={{
        position: 'relative',
        width: size,
        height: size,
        mx: 'auto',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: `radial-gradient(circle at 30% 30%, ${colorA}, ${colorB})`,
          boxShadow: isActive ? `0 0 24px 8px rgba(14,165,233,0.35)` : '0 2px 8px rgba(0,0,0,0.12)',
          transform: isActive ? 'scale(1.03)' : 'scale(1)',
          transition: 'transform 200ms ease, box-shadow 200ms ease',
        }}
      />

      {/* Wave rings */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: `2px solid rgba(14,165,233,0.35)`,
          animation: isActive ? 'vo-wave 1.8s ease-out infinite' : 'none',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: `2px solid rgba(34,193,195,0.35)`,
          animation: isActive ? 'vo-wave 2.4s ease-out 0.5s infinite' : 'none',
        }}
      />

      {/* Inner pulse */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: size * 0.14,
          height: size * 0.14,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.75)',
          boxShadow: '0 0 12px rgba(255,255,255,0.6)',
          animation: isActive ? 'vo-pulse 1000ms ease-in-out infinite' : 'none',
        }}
      />

      <style jsx global>{`
        @keyframes vo-wave {
          0% { transform: scale(1); opacity: 0.45; }
          60% { opacity: 0.2; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes vo-pulse {
          0% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.25); }
          100% { transform: translate(-50%, -50%) scale(1); }
        }
      `}</style>
    </Box>
  );
}

export default VoiceOrb;


