import React from 'react';
import Decimal from 'break_infinity.js';

/** Display a number using break_infinity.js formatting.
 *  Values < 1000 shown as integer. Larger values as "1.23e5" format. */
export function BigNumberDisplay({ value, className = '' }: {
  value: number | Decimal;
  className?: string;
}) {
  const d = value instanceof Decimal ? value : new Decimal(value);
  const formatted = d.lt(1000) ? d.toFixed(0) : d.toExponential(2);
  return (
    <span className={`font-mono font-bold text-emerald-400 ${className}`}>
      {formatted}
    </span>
  );
}
