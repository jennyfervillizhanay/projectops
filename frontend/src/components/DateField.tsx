import { useState } from 'react';
import { date } from '../lib/metrics';
/** Conserva el selector nativo y presenta siempre la fecha en formato español. */
export function DateField({
  label,
  value,
  defaultValue = '',
  onValueChange,
  name,
  required = false,
}: {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
}) {
  const [local, setLocal] = useState(defaultValue);
  const current = value === undefined ? local : value;
  return (
    <span className="date-control">
      <span aria-hidden="true">{current ? date(current) : 'DD/MM/AAAA'}</span>
      <input
        type="date"
        aria-label={label}
        name={name}
        value={current}
        required={required}
        onChange={(e) => {
          setLocal(e.target.value);
          onValueChange?.(e.target.value);
        }}
      />
    </span>
  );
}
