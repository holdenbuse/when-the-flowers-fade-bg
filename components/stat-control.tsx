"use client";

import { useId } from "react";
import { Icon, type IconName } from "@/components/ui/icons";

export function StatControl({
  label,
  value,
  max,
  icon = "sparkle",
  disabled,
  wide,
  onDelta,
}: {
  label: string;
  value: number;
  max?: number;
  icon?: IconName;
  disabled?: boolean;
  wide?: boolean;
  onDelta: (amount: number) => void;
}) {
  const labelId = useId();
  return (
    <fieldset className={`stat-row${wide ? " wide" : ""}`} aria-label={label}>
      <legend className="visually-hidden" id={labelId}>{label}</legend>
      <button type="button" className="minus" disabled={disabled || value <= 0} onClick={() => onDelta(-1)} aria-label={`${label} minus 1`}>−</button>
      <p className="stat-readout">
        <span className="stat-label"><Icon name={icon} />{label}</span>
        <strong aria-label={`${label} value`}>{max !== undefined ? `${value} / ${max}` : value}</strong>
      </p>
      <button type="button" className="plus" disabled={disabled || (max !== undefined && value >= max)} onClick={() => onDelta(1)} aria-label={`${label} plus 1`}>+</button>
    </fieldset>
  );
}
