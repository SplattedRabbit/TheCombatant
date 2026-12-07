/**
 * @module    AudioVuMeter
 * @summary   Compact 8-bar live RMS signal meter for DM WebRTC Table Audio controls.
 * @exports   AudioVuMeter
 */

import React from 'react';

const VU_BAR_COUNT = 8;

interface AudioVuMeterProps {
  level: number;
  compact?: boolean;
}

export const AudioVuMeter: React.FC<AudioVuMeterProps> = ({ level, compact = false }) => {
  const height = compact ? 12 : 16;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'flex-end',
        gap: '2px',
        height: `${height}px`,
        padding: '0 2px',
      }}
      title="Live audio input signal"
    >
      {Array.from({ length: VU_BAR_COUNT }).map((_, idx) => {
        const threshold = (idx + 1) / VU_BAR_COUNT;
        const active = level >= threshold * 0.85;
        const barColor = idx >= 6 ? '#dc2626' : idx >= 4 ? '#d97706' : '#16a34a';
        const barH = Math.max(3, Math.round(((idx + 2) / (VU_BAR_COUNT + 1)) * height));
        return (
          <span
            key={idx}
            style={{
              width: compact ? '2.5px' : '3px',
              height: `${barH}px`,
              borderRadius: '1px',
              background: active ? barColor : 'rgba(120, 90, 50, 0.2)',
              transition: 'background 80ms linear',
            }}
          />
        );
      })}
    </div>
  );
};

