import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';

// Custom select following the design language — no native <select> anywhere.
// options: [{ value, label }]
export default function Dropdown({ value, options, onChange, size = 'sm' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const current = options.find((o) => o.value === value);

  return (
    <div className={`dd ${size}`} ref={ref}>
      <button type="button" className={`dd-trigger${open ? ' open' : ''}`} onClick={() => setOpen((o) => !o)}>
        <span>{current?.label ?? value}</span>
        <CaretDown />
      </button>
      {open && (
        <div className="dd-menu">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`dd-item${o.value === value ? ' selected' : ''}`}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <span>{o.label}</span>
              {o.value === value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
