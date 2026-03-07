import React from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
  label?: string;
  color?: 'indigo' | 'emerald' | 'amber' | 'red';
  showPercentage?: boolean;
}

export function ProgressBar({
  current,
  total,
  label,
  color = 'indigo',
  showPercentage = true,
}: ProgressBarProps) {
  const percentage = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  const colors = {
    indigo: 'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
  };

  return (
    <div className="w-full">
      {label && <div className="text-xs text-slate-400 mb-1">{label}</div>}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full ${colors[color]} transition-all duration-300 ease-out`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        {showPercentage && (
          <div className="text-xs font-mono text-slate-400 min-w-12 text-right">
            {percentage}%
          </div>
        )}
      </div>
    </div>
  );
}
