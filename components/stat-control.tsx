"use client";

export function StatControl({
  label,
  value,
  disabled,
  onDelta,
  onSet,
}: {
  label: string;
  value: number;
  disabled?: boolean;
  onDelta: (amount: number) => void;
  onSet: (amount: number) => void;
}) {
  return (
    <fieldset className="panel" style={{ margin: 0 }}>
      <legend>{label} <strong className="stat-chip">{value}</strong></legend>
      <div className="button-row">
        <button type="button" disabled={disabled} onClick={() => onDelta(-5)} aria-label={`${label} minus 5`}>-5</button>
        <button type="button" disabled={disabled} onClick={() => onDelta(-1)} aria-label={`${label} minus 1`}>-1</button>
        <button type="button" disabled={disabled} onClick={() => onDelta(1)} aria-label={`${label} plus 1`}>+1</button>
        <button type="button" disabled={disabled} onClick={() => onDelta(5)} aria-label={`${label} plus 5`}>+5</button>
      </div>
      <label>
        Set {label}
        <input
          inputMode="numeric"
          aria-label={`${label} value`}
          defaultValue={value}
          key={`${label}-${value}`}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            const next = Number((event.target as HTMLInputElement).value);
            if (Number.isInteger(next)) onSet(next);
          }}
        />
      </label>
      <button
        type="button"
        className="secondary"
        disabled={disabled}
        onClick={(event) => {
          const input = event.currentTarget.parentElement?.querySelector("input");
          const next = Number(input?.value);
          if (Number.isInteger(next)) onSet(next);
        }}
      >
        Set {label}
      </button>
    </fieldset>
  );
}
