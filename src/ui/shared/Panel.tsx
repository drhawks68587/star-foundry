import React from 'react';

export function Panel({ title, children, className = '' }: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-slate-800 border border-slate-700 rounded-lg p-4 ${className}`}>
      {title && <h2 className="text-xl font-semibold text-slate-200 mb-4">{title}</h2>}
      {children}
    </div>
  );
}
