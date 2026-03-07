import React from 'react';

interface BadgeProps {
  severity: 'HIGH' | 'MEDIUM' | 'STRENGTH' | 'INFO' | 'CRITICAL' | 'WARNING';
}

export function Badge({ severity }: BadgeProps) {
  const styles: Record<string, string> = {
    CRITICAL: 'bg-red-500/20 text-red-400 border border-red-500/30',
    HIGH: 'bg-red-500/20 text-red-400 border border-red-500/30',
    WARNING: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    MEDIUM: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    STRENGTH: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    INFO: 'bg-sky-500/20 text-sky-400 border border-sky-500/30',
  };

  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold tracking-wide ${styles[severity] || styles.INFO}`}>
      {severity}
    </span>
  );
}
