import { useEffect, useRef, useState } from 'react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatLabel(value) {
  if (!value || value === 'all') return 'All months';
  const [y, m] = value.split('-').map(Number);
  if (!y || !m) return 'All months';
  return `${FULL_MONTHS[m - 1]} ${y}`;
}

export default function MonthPicker({ value = 'all', onChange }) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const initialYear = value && value !== 'all' ? Number(value.split('-')[0]) : now.getFullYear();
  const [year, setYear] = useState(initialYear || now.getFullYear());
  const wrapRef = useRef(null);

  useEffect(() => {
    if (value && value !== 'all') {
      const y = Number(value.split('-')[0]);
      if (y) setYear(y);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = e => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = e => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function selectMonth(monthIndex) {
    const formatted = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    onChange(formatted);
    setOpen(false);
  }

  function selectThisMonth() {
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    setYear(y);
    onChange(`${y}-${String(m).padStart(2, '0')}`);
    setOpen(false);
  }

  const activeParts = value && value !== 'all' ? value.split('-').map(Number) : [0, 0];

  return (
    <div className="month-picker" ref={wrapRef}>
      <button
        type="button"
        className={`month-picker-btn${open ? ' open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span>{formatLabel(value)}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="mp-caret" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="month-popover" role="dialog" aria-label="Select month">
          <div className="mp-header">
            <button type="button" className="mp-nav" onClick={() => setYear(y => y - 1)} aria-label="Previous year">
              ‹
            </button>
            <strong>{year}</strong>
            <button type="button" className="mp-nav" onClick={() => setYear(y => y + 1)} aria-label="Next year">
              ›
            </button>
          </div>

          <div className="mp-grid">
            {MONTHS.map((label, idx) => {
              const isActive = activeParts[0] === year && activeParts[1] === idx + 1;
              const isCurrent = now.getFullYear() === year && now.getMonth() === idx;
              return (
                <button
                  key={label}
                  type="button"
                  className={`mp-cell${isActive ? ' active' : ''}${isCurrent && !isActive ? ' current' : ''}`}
                  onClick={() => selectMonth(idx)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mp-footer">
            <button
              type="button"
              className="mp-action"
              onClick={() => { onChange('all'); setOpen(false); }}
            >
              All months
            </button>
            <button
              type="button"
              className="mp-action primary"
              onClick={selectThisMonth}
            >
              This month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
