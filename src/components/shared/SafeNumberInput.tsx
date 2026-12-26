/**
 * @module    SafeNumberInput
 * @summary   Controlled numeric input that allows clearing/editing freely without snapping to min on empty, clamping cleanly on blur.
 * @exports   SafeNumberInput, SafeNumberInputProps
 * @reads     keine
 * @stateOps  keine
 * @depends   React
 * @notHere   Domain-specific validation logic -> caller
 */

import React, { useState } from 'react';

export interface SafeNumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'min' | 'max'> {
  value: number | string | undefined | null;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  fallback?: number;
  selectOnFocus?: boolean;
}

function clamp(num: number, min?: number, max?: number): number {
  let result = num;
  if (typeof min === 'number') result = Math.max(min, result);
  if (typeof max === 'number') result = Math.min(max, result);
  return result;
}

export const SafeNumberInput: React.FC<SafeNumberInputProps> = ({
  value,
  onValueChange,
  min,
  max,
  fallback,
  selectOnFocus = true,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const displayValue = draft !== null ? draft : value === null || value === undefined || value === '' ? '' : String(value);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setDraft(displayValue);
    if (selectOnFocus) {
      e.currentTarget.select();
    }
    onFocus?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);

    if (raw.trim() === '' || raw === '-') {
      return;
    }

    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      if ((min === undefined || parsed >= min) && (max === undefined || parsed <= max)) {
        onValueChange(parsed);
      }
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = draft ?? e.target.value;
    const parsed = parseInt(raw, 10);
    const defaultVal = fallback ?? (typeof value === 'number' && !Number.isNaN(value) ? value : min ?? 0);
    const committed = clamp(Number.isNaN(parsed) ? defaultVal : parsed, min, max);
    setDraft(null);
    onValueChange(committed);
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={displayValue}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  );
};
