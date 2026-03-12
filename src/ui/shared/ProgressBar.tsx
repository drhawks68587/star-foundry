import React from 'react';

export function ProgressBar({ value, color = 'bg-blue-500', label }: {
  value: number; // 0..1
  color?: string;
  label?: string;
}) {
  return (
    <div className="w-full">
      {label && <div className="text-xs text-slate-400 mb-1">{label}</div>}
      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-300`}
          style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
        />
      </div>
    </div>
  );
}
