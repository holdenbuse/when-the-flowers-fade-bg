"use client";

import { useId, useRef } from "react";
import { Icon, type IconName } from "@/components/ui/icons";

export function StatControl({
  label,
  value,
  max,
  icon = "sparkle",
  disabled,
  wide,
  onDelta,
  onSet,
}: {
  label: string;
  value: number;
  max?: number;
  icon?: IconName;
  disabled?: boolean;
  wide?: boolean;
  onDelta: (amount: number) => void;
  onSet: (amount: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const labelId = useId();
  function commit() {
    const next = Number(input.current?.value);
    if (input.current && Number.isInteger(next) && next !== value) onSet(next);
  }
  return (
    <fieldset className={`stat-row${wide ? " wide" : ""}`} aria-labelledby={labelId}>
      <legend className="visually-hidden">{label}</legend>
      <p className="stat-label" id={labelId}>
        <Icon name={icon} />
        {label}
      </p>
      <div className="stat-value">
        <input
          ref={input}
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={`${label} value`}
          defaultValue={value}
          key={`${label}-${value}`}
          disabled={disabled}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
          }}
        />
        {max !== undefined ? <span className="stat-max">/ {max}</span> : null}
        <button type="button" className="secondary stat-set" disabled={disabled} onClick={commit} aria-label={`Set ${label}`}>
          <Icon name="check" size={18} />
        </button>
      </div>
      <div className="stat-controls">
        <button type="button" className="minus" disabled={disabled} onClick={() => onDelta(-5)} aria-label={`${label} minus 5`}>−5</button>
        <button type="button" className="minus" disabled={disabled} onClick={() => onDelta(-1)} aria-label={`${label} minus 1`}>−1</button>
        <button type="button" className="plus" disabled={disabled} onClick={() => onDelta(1)} aria-label={`${label} plus 1`}>+1</button>
        <button type="button" className="plus" disabled={disabled} onClick={() => onDelta(5)} aria-label={`${label} plus 5`}>+5</button>
      </div>
    </fieldset>
  );
}
