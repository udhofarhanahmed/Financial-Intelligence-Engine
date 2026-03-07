import React from 'react';

interface HealthGaugeProps {
  score: number;
}

export function HealthGauge({ score }: HealthGaugeProps) {
  const clampedScore = Math.max(0, Math.min(100, score || 0));
  const angle = -135 + (clampedScore / 100) * 270;
  const color = clampedScore >= 70 ? '#10b981' : clampedScore >= 40 ? '#f59e0b' : '#ef4444';
  const label = clampedScore >= 70 ? 'HEALTHY' : clampedScore >= 40 ? 'CAUTION' : 'AT RISK';

  const toXY = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return [50 + r * Math.cos(rad), 50 + r * Math.sin(rad)];
  };

  const arcPath = (startDeg: number, endDeg: number, r: number) => {
    const [sx, sy] = toXY(startDeg, r);
    const [ex, ey] = toXY(endDeg, r);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`;
  };

  const [nx, ny] = toXY(angle, 32);

  return (
    <div className="relative w-40 h-40">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {/* Track */}
        <path d={arcPath(-135, 135, 38)} fill="none" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
        
        {/* Fill */}
        <path
          d={arcPath(-135, angle, 38)}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 4px ${color}80)` }}
        />
        
        {/* Zone ticks */}
        {[0, 40, 70, 100].map((v) => {
          const deg = -135 + (v / 100) * 270;
          const [x1, y1] = toXY(deg, 31);
          const [x2, y2] = toXY(deg, 45);
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth="1.5" />;
        })}

        {/* Needle */}
        <line x1="50" y1="50" x2={nx} y2={ny} stroke={color} strokeWidth="2" strokeLinecap="round" />
        <circle cx="50" cy="50" r="3" fill={color} />
      </svg>
      
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className="text-4xl font-black font-mono" style={{ color }}>
          {clampedScore.toFixed(0)}
        </div>
        <div className="text-xs font-bold tracking-widest mt-0.5" style={{ color }}>
          {label}
        </div>
      </div>
    </div>
  );
}
